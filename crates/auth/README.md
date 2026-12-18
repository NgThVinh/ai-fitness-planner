# Native authentication protocol

This crate implements the testable PKCE authorization and callback core. It does not yet implement a complete sign-in feature.

Configure an HTTPS authorization endpoint, public client ID, native callback and scopes. The current callback format is `com.ngthvinh.kinetiq://auth/callback`, using the app's reverse-domain scheme. The application must register that callback with both its identity provider and platform deep-link adapter before enabling sign-in.

Start creates fresh operating-system randomness for the verifier and state, an S256 challenge and a ten-minute in-memory flow. Callback acceptance checks the exact endpoint and state, rejects duplicate parameters, and consumes successful or denied flows. Mismatched callbacks leave a legitimate pending flow intact. Expired flows discard verifier material. Successful exchange data has no Debug/Serialize implementation, uses zeroizing secret buffers and belongs in native HTTP code.

The remaining adapter must open the system browser, accept cold/warm deep links, exchange the code only at a configured trusted HTTPS token endpoint, verify API access, and persist rotating tokens using protected platform storage. It must handle process termination by restarting sign-in when no valid pending flow is available. Do not store OAuth tokens or verifier material in browser localStorage or application logs. Refresh, revocation and logout are not implemented here.

Run `cargo test --locked --manifest-path crates/auth/Cargo.toml`. Tests include the RFC 7636 challenge vector, distinct random requests, endpoint and state mismatch, duplicates, expiry, denial and replay.
