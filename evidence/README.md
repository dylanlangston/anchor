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

## Round 2 — the #250 reporter's actual case (https)

The reporter's issuer used https, so the http crash was only part of the
story. The fatal class: AppAuth kills the process whenever the discovery
URL is not a *strict* https URL — including an issuer pasted with
leading whitespace. Node's `URL` strips the space (web flow keeps
working), Android's `Uri` yields no scheme, and
`DefaultConnectionBuilder`'s `IllegalArgumentException` escapes the
discovery AsyncTask. `SSLHandshakeException`s (private CA) are
IOExceptions and were always graceful — see
`logcat-250-https-selfsigned.txt`.

- `crash-stacktrace-space-issuer.txt` — the reproduction: FATAL
  AsyncTask #1, "only https connections are permitted", with an
  https-issuer config.
- `250-space-0*.png` — before: crash; after: trimmed, graceful.
- `250-final-full-flow.mp4` — the complete flow after the fix:
  whitespace-padded http issuer → trim → insecure discovery → RFC 9207
  `iss` callback → nonce-echoed id token → server-brokered exchange →
  signed in. (`logcat-250-final-flow.txt` shows the 215-byte
  code+verifier+nonce+iss POST → 201.)
- `logcat-250-https-selfsigned.txt` — proof the private-CA case was
  already graceful (not the crash); with the new
  `network_security_config`, AppAuth's discovery trusts a user-installed
  CA (the run in `250-tls-01-15s.png` reached the browser step through
  it).
