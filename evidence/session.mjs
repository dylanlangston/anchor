// Real MCP client session against the running Anchor server, for the PR
// evidence transcript. Uses the official TypeScript SDK over Streamable HTTP
// with the demo user's API token — the same path any MCP client takes.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const BASE = 'http://127.0.0.1:3001';
const PAT = 'e8a19a469d92f14b1f42fc4d81053b86684527e5af0003092ef1567206f3ade2';
const READONLY_PAT = 'e2e-readonly-pat';

const PNG_1PX = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000' +
    '0d49444154789c626001000000ffff03000006000557bfabd40000000049454e44ae426082',
  'hex',
);

const connect = (token) =>
  Client.connect(
    new Client({ name: 'evidence-session', version: '1.0.0' }),
    new StreamableHTTPClientTransport(new URL(`${BASE}/mcp`), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    }),
  );

const step = async (label, fn) => {
  console.log(`\n=== ${label} ===`);
  try {
    await fn();
  } catch (e) {
    console.log(`error: ${e.message}`);
  }
};

const show = (result) => {
  if (result.structuredContent) {
    console.log(JSON.stringify(result.structuredContent, null, 2));
  }
  for (const c of result.content ?? []) {
    if (c.type === 'text') console.log(c.text);
  }
};

const client = await connect(PAT);

await step('tools/list — the ten registered tools', async () => {
  const { tools } = await client.listTools();
  console.log(tools.map((t) => t.name).sort().join(', '));
});

let noteId;
await step('note_create — a checklist note with a tag', async () => {
  const created = await client.callTool({
    name: 'note_create',
    arguments: {
      title: 'Launch checklist',
      text: 'Ship the MCP release\n\n- [ ] write the changelog\n- [x] cut the release branch',
      tags: ['release'],
    },
  });
  show(created);
  noteId = created.structuredContent.id;
});

await step('tag_manage create — the tag note_create skipped', async () => {
  const created = await client.callTool({
    name: 'tag_manage',
    arguments: { action: 'create', name: 'release' },
  });
  show(created);
});

await step('note_search — find it back', async () => {
  const found = await client.callTool({
    name: 'note_search',
    arguments: { query: 'launch' },
  });
  show(found);
});

await step('note_get — what got stored', async () => {
  const got = await client.callTool({
    name: 'note_get',
    arguments: { noteId, mode: 'full' },
  });
  show(got);
});

await step('note_edit — a targeted line op (no full rewrite)', async () => {
  const edit = await client.callTool({
    name: 'note_edit',
    arguments: {
      noteId,
      edit_op: { op: 'append_line', text: '- [ ] announce it' },
    },
  });
  show(edit);
});

await step('note_attachments — inline base64 upload through the protocol', async () => {
  const upload = await client.callTool({
    name: 'note_attachments',
    arguments: {
      noteId,
      action: 'upload',
      filename: 'pixel.png',
      data: PNG_1PX.toString('base64'),
    },
  });
  show(upload);
});

await step('note_attachments list — the note now holds the file', async () => {
  const list = await client.callTool({
    name: 'note_attachments',
    arguments: { noteId, action: 'list' },
  });
  show(list);
});

await client.close();

const readonly = await connect(READONLY_PAT);
await step('read-only API token — reads pass, writes are refused', async () => {
  const search = await readonly.callTool({
    name: 'note_search',
    arguments: { query: 'launch' },
  });
  console.log(`note_search with the read-only token: isError=${search.isError}`);
  const refused = await readonly.callTool({
    name: 'note_create',
    arguments: { title: 'should not happen' },
  });
  console.log(`note_create with the read-only token: isError=${refused.isError}`);
  show(refused);
});
await readonly.close();

console.log('\n=== session complete ===');
process.exit(0);
