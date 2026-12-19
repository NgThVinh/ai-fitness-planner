# KINETIQ

AI Workout Concierge built with React, TypeScript, Tauri 2 and Rust SQLite storage.

## Development

Install Bun, Rust and Tauri platform prerequisites. Android also requires Android Studio, SDK/NDK and Rust Android targets.

Run `bun install --frozen-lockfile`, then `bun run dev`. Normal builds start empty. Account, planning and AI services are under development. Unimplemented workflows display availability states.

## Explicit demo preview

Run `bun run dev:demo` for the browser preview.

For native previews run `bun run tauri dev --features demo --config src-tauri/tauri.demo.conf.json`. Replace `dev` with `android dev` for Android.

Enable both the frontend demo configuration and Rust feature together. Sample editing and chat remain illustrative and show a demo banner.

Native demos retain the existing kinetiq.db. Normal builds use kinetiq-app.db. Neither mode imports or deletes the other database.

## Checks

Run `bun run test`, `bun run build` and `bun run build:demo`. From src-tauri run `cargo test --locked`. Rust tests regenerate src/bindings.ts. Never edit generated bindings manually.

CI checks both frontend modes, Rust tests and binding freshness. Android release signing and physical-device validation remain separate release tasks.

See [PRD](docs/prd.md), [progress](docs/development_roadmap.md) and [offline contract](docs/offline_contract.md).

Native development builds retain line-level debug information and disable incremental compilation to limit disk usage. Set `CARGO_PROFILE_DEV_DEBUG=2` when full variable inspection is needed. Cargo regenerates removed build artifacts. Application databases are stored separately from `src-tauri/target`.
