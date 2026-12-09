# Evidence for PR #294 (MCP server)

Everything below was captured against a local build of this branch: the
NestJS server from `dist/` against a fresh PostgreSQL database, with
`MCP_ENABLED=true`, and the web app in production mode proxying to it.
Users, tokens, and notes are throwaway demo data created for the capture.

## Transcripts

- `transcript-mcp-session.txt` — a real MCP client session over Streamable
  HTTP, driven by `session.mjs` with the official TypeScript SDK and a
  read-write API token. Lists the ten tools, creates a checklist note
  (with the skipped-tag report), creates the tag, searches, reads the
  stored Delta, appends a line, ticks a checklist item in place, uploads
  a PNG inline as base64, lists the attachments, and then — with a
  read-only token — shows reads passing and `note_create` refused.
- `transcript-oauth-flow.txt` — the OAuth 2.1 flow over plain HTTP:
  RFC 8414 discovery, RFC 9728 protected-resource metadata, the JWKS
  keys, RFC 7591 dynamic client registration, the consent screen, the
  approve redirect with a single-use authorization code, the PKCE token
  exchange, a live MCP call with the issued access token, RFC 7009
  revocation of the refresh token, and the refresh grant then failing
  with `invalid_grant`. Access tokens are short-lived JWTs that age out;
  refresh tokens are what revocation kills.
- `audit-trail.txt` — the metadata-only audit rows the server emits for
  every tool call: who, which tool, which note, what outcome — never
  note content. Includes the honest `error` row (a tag that already
  existed) and the `refused` rows for the read-only token.
- `e2e-mcp-spec.txt` — the MCP e2e spec (11 tests) against real Postgres
  from the suite: tool listing, the full search/read/create/edit cycle,
  inline attachment upload, the read-only scope gate, history, the
  OAuth authorization-code + PKCE flow, consent denial, and the
  browser-cookie session path.

## Screenshots

- `notes-created-by-mcp.png` — the web app's note list with the note the
  MCP session created: real checkboxes ("All 2 done"), the appended
  paragraph, the `release` tag attached by name, and the attached image
  as the card's preview.
- `note-with-inline-attachment.png` — that note opened in the app: the
  title, the tag, and `release-banner.png` in the attachment row.
- `attachment-opened-in-viewer.png` — the attached image opened in the
  app's viewer, rendered whole: the bytes survived the inline upload.
- `admin-mcp-settings.png` — the admin Sign-in tab with the MCP section:
  an admin turns "Enable MCP server" on and the app confirms "MCP
  settings updated". The switch is interactive because this server runs
  without the `MCP_ENABLED` override.
- `admin-mcp-settings-env-locked.png` — the same section on a server
  started with `MCP_ENABLED=true`: the switch is on and locked, with the
  note "Set by `MCP_ENABLED` on the server. Remove it there to change it
  here."
- `oauth-consent-screen.png` — the consent screen the authorization
  endpoint serves to the signed-in browser: the client name and the
  requested access, with Approve/Deny.

The session transcript attaches a 72-byte test pixel; for the
screenshots that pixel was replaced with `release-banner-fixture.png`
(6 KB) through the same `note_attachments` upload action, so the
thumbnails show a real picture.

## Reproducing

`session.mjs` is the exact driver of the first transcript (run it from
`server/` with the SDK from its node_modules; point `BASE`/`PAT` at your
instance). The OAuth transcript is a shell script of `curl` calls against
the same endpoints, in order.
