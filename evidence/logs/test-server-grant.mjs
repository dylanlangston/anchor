// Direct test of the server-brokered mobile code exchange against the mock
// IdP in confidential mode: simulate the app's authorize step, then redeem
// the code exactly the way OidcClientService.exchangeMobileCode does.
import * as client from '/home/dylan/Source/anchor-2/server/node_modules/.pnpm/openid-client@6.9.1/node_modules/openid-client/build/index.js';

const ISSUER = 'http://192.168.1.215:8443';
const CLIENT_ID = 'mock-client';
const CLIENT_SECRET = 'mock-secret';
const REDIRECT_URI = 'anchor://oidc/callback';

const config = await client.discovery(
  new URL(ISSUER),
  CLIENT_ID,
  {
    redirect_uris: [REDIRECT_URI],
    response_types: ['code'],
  },
  client.ClientSecretPost(CLIENT_SECRET),
  // Anchor's server passes this only for http:// issuers — testing WITH it
  // here to isolate the id_token-validation question from the protocol gate.
  { execute: [client.allowInsecureRequests] },
);

// PKCE, like AppAuth does on the device.
const verifier = client.randomPKCECodeVerifier();
const challenge = await client.calculatePKCECodeChallenge(verifier);
const state = 'test-state';

// The browser authorization step: hit /authorize and follow the redirect.
const authUrl = client
  .buildAuthorizationUrl(config, {
    redirect_uri: REDIRECT_URI,
    scope: 'openid email profile',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
  })
  .href;
console.log('authorize url:', authUrl);

const res = await fetch(authUrl, { redirect: 'manual' });
const location = res.headers.get('location');
console.log('redirect status:', res.status, '->', location);
const callbackUrl = new URL(location);

// Redeem like the server does (skipStateCheck + PKCE verifier).
const tokens = await client.authorizationCodeGrant(config, callbackUrl, {
  expectedState: client.skipStateCheck,
  pkceCodeVerifier: verifier,
});
console.log('EXCHANGE OK');
console.log('claims:', JSON.stringify(tokens.claims()));
const userinfo = await client.fetchUserInfo(
  config,
  tokens.access_token,
  tokens.claims().sub,
);
console.log('userinfo:', JSON.stringify(userinfo));
