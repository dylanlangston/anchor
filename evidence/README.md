# Evidence for the OIDC mobile sweep PR

Captured against a local mock OIDC IdP (`/tmp/opencode/mock-idp.mjs`, Node,
no external service) running on the host LAN IP in **confidential client**
mode (token endpoint requires a client secret), plus a local Anchor server
build with `OIDC_CLIENT_SECRET` set, and an Android emulator (google_apis
image, headless).

## Screenshots

- `01-*` … `20-*` — #250 repro + fix (previous session): crash before,
  complete flow after.
- `118-before-*` — old app (v0.18-era code) against a confidential IdP:
  browser auth succeeds, on-device token exchange fails `invalid_client`.
- `118-after-*` — new app: server-brokered exchange, signed in, notes
  screen, account shows the IdP user.
- `238-01-signed-in.png` — last screen before the emulator's renderer
  bug (see notes).

## Recordings

- `118-before-confidential-client.mp4` — full sign-in attempt with the
  on-device exchange: browser flow works, exchange rejected.
- `118-after-confidential-client.mp4` — same IdP, new app: complete
  sign-in.

## Logs

- `crash-stacktrace.txt` — the #250 native crash (from the repro).
- `logcat-118-before.txt` / `logcat-118-after.txt` — the full flows.
  The "after" log shows `POST /api/auth/oidc/exchange/mobile-code → 201`
  with the Anchor session + the IdP id_token riding along.
- `anchor-server-118-exchange.log` — server side: route mapping + OIDC
  user creation from the brokered exchange.
- `test-server-grant.mjs` — standalone openid-client script that
  reproduces the server-side grant against the mock IdP.

## Known environment limitation

The headless emulator (SwiftShader) deterministically dies when scrolling
the in-app Settings screen (renderer crash, 4/4 attempts, also reproduces
on unrelated screens after heavy scrolling). The #238 logout demo could
not be screen-recorded for that reason; its behavior is covered by
`auth_repository_oidc_test.dart` (end-session request shape, password
sign-in skip, provider-failure resilience).
