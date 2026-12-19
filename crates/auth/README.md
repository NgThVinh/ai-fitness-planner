# Native authentication protocol

This crate implements the testable PKCE authorization/callback core and native token exchange/refresh transport. It does not yet implement a complete sign-in feature.

Configure an HTTPS authorization endpoint, public client ID, native callback and scopes. The current callback format is `com.ngthvinh.kinetiq://auth/callback`, using the app's reverse-domain scheme. The application must register that callback with both its identity provider and platform deep-link adapter before enabling sign-in.

Start creates fresh operating-system randomness for the verifier and state, an S256 challenge and a ten-minute in-memory flow. Callback acceptance checks the exact endpoint and state, rejects duplicate parameters, and consumes successful or denied flows. Mismatched callbacks leave a legitimate pending flow intact. Expired flows discard verifier material. Successful exchange data has no Debug/Serialize implementation, uses zeroizing secret buffers and belongs in native HTTP code.

`transport::Transport` exchanges the accepted code at a configured HTTPS endpoint and verifies the returned access token through the configured authenticated account endpoint. It ignores ID tokens. Token responses require Bearer type, positive expiry and bounded nonempty credentials. HTTP redirects are disabled and responses are bounded. Raw provider errors are not exposed.

The native `Session` retains credentials in memory with zeroizing buffers and exposes account data separately. Refresh consumes the old session, checks provider endpoints and account identity, adopts a rotated refresh token or retains the existing one when replacement is omitted. A failed refresh requires the adapter to invalidate persisted old credentials and restart authentication. An API outage during exchange/refresh can therefore require sign-in again. The caller must serialize refresh attempts and save the new session before resuming its outbox.

The Android adapter in `src-tauri/src/auth.rs` now opens the system browser through Tauri Opener, accepts warm deep links through the official deep-link plugin and exposes account status, begin-sign-in and local sign-out commands. Native exchange, refresh and logout share a mutex. A late callback after local logout or a cold start has no pending verifier and is ignored. Restart sign-in after process termination. Tokens remain in native memory; protected persistence, restoration and provider revocation/logout remain pending. Local sign-out does not end the provider's browser session. Desktop sign-in remains unavailable until a single-instance callback adapter is added.

For a configured Android build, set these **native build environment** variables before invoking Tauri (they are public deployment configuration, never client secrets):

| Variable | Value |
| --- | --- |
| `KINETIQ_AUTH_AUTHORIZATION_URL` | Provider HTTPS authorization endpoint |
| `KINETIQ_AUTH_TOKEN_URL` | Provider HTTPS token endpoint |
| `KINETIQ_AUTH_CLIENT_ID` | Registered native/public client ID |
| `KINETIQ_AUTH_SCOPES` | Space-separated provider-supported scopes, including the API scope; request offline access only if supported |
| `KINETIQ_AUTH_ACCOUNT_URL` | Deployed HTTPS backend `/v1/me` endpoint |

Register the exact redirect `com.ngthvinh.kinetiq://auth/callback` with the provider, enable authorization-code S256 PKCE for a public client, and issue access tokens for the backend's configured audience. No secret belongs in this build. Missing or invalid configuration leaves sign-in unavailable. The backend must already have the matching issuer/audience and trusted key or JWKS configuration. A provider has not been selected and a live login has not been verified.

The plugin configuration registers an Android custom-scheme intent filter restricted to host `auth` and path `/callback`. See the [official plugin source](https://github.com/tauri-apps/plugins-workspace/tree/v2/plugins/deep-link) and [Opener API](https://docs.rs/tauri-plugin-opener/latest/tauri_plugin_opener/struct.Opener.html). Custom schemes do not assert domain ownership; PKCE and state remain mandatory. Verified HTTPS app links can be added once a deployment domain is selected.

Run `cargo test --locked --manifest-path crates/auth/Cargo.toml`. Tests include the RFC 7636 challenge vector, distinct random requests, endpoint and state mismatch, duplicates, expiry, denial and replay.

Transport tests use loopback HTTP endpoints through a private test constructor. Public deployment constructors require HTTPS. Tests exercise exchange form fields, API validation, refresh rotation, omitted replacements, identity/configuration switches, redirects, sanitized failures and malformed token contracts. No live provider is contacted.
