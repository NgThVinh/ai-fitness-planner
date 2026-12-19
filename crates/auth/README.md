# Native authentication protocol

This crate implements the testable PKCE authorization/callback core and native token exchange/refresh transport. It does not yet implement a complete sign-in feature.

Configure an HTTPS authorization endpoint, public client ID, native callback and scopes. The current callback format is `com.ngthvinh.kinetiq://auth/callback`, using the app's reverse-domain scheme. The application must register that callback with both its identity provider and platform deep-link adapter before enabling sign-in.

Start creates fresh operating-system randomness for the verifier and state, an S256 challenge and a ten-minute in-memory flow. Callback acceptance checks the exact endpoint and state, rejects duplicate parameters, and consumes successful or denied flows. Mismatched callbacks leave a legitimate pending flow intact. Expired flows discard verifier material. Successful exchange data has no Debug/Serialize implementation, uses zeroizing secret buffers and belongs in native HTTP code.

`transport::Transport` exchanges the accepted code at a configured HTTPS endpoint and verifies the returned access token through the configured authenticated account endpoint. It ignores ID tokens. Token responses require Bearer type, positive expiry and bounded nonempty credentials. HTTP redirects are disabled and responses are bounded. Raw provider errors are not exposed.

The native `Session` retains credentials in memory with zeroizing buffers and exposes account data separately. Refresh consumes the old session, checks provider endpoints and account identity, adopts a rotated refresh token or retains the existing one when replacement is omitted. A failed refresh requires the adapter to invalidate persisted old credentials and restart authentication. An API outage during exchange/refresh can therefore require sign-in again. The caller must serialize refresh attempts and save the new session before resuming its outbox.

The remaining platform adapter must open the system browser, accept cold/warm deep links and persist rotating tokens using protected platform storage. It must handle process termination by restarting sign-in when no valid pending flow is available. Do not store OAuth tokens or verifier material in browser localStorage or application logs. Persistent restoration, revocation and logout are not implemented here. The transport is not exposed through Tauri IPC yet.

Run `cargo test --locked --manifest-path crates/auth/Cargo.toml`. Tests include the RFC 7636 challenge vector, distinct random requests, endpoint and state mismatch, duplicates, expiry, denial and replay.

Transport tests use loopback HTTP endpoints through a private test constructor. Public deployment constructors require HTTPS. Tests exercise exchange form fields, API validation, refresh rotation, omitted replacements, identity/configuration switches, redirects, sanitized failures and malformed token contracts. No live provider is contacted.
