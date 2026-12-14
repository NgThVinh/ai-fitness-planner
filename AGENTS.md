# Repository Guidelines

## Project Structure & Module Organization

This repository contains the product plan and a React/TypeScript UI prototype for KINETIQ, an AI Workout Concierge.

- `docs/prd.md` contains the current product requirements, domain model, acceptance criteria, and open decisions.
- `AGENTS.md` provides contributor instructions.
- `src/pages/` contains screens, `src/components/` shared UI, and `src/styles/` shared styles and tokens.
- `src/mockData.ts` contains typed synthetic fixtures and the Home preview clock. Keep sample content out of page components.
- `src/models/` contains pure selectors for Home and Journey data; UI components render their results.
- `tests/` contains Bun tests for selectors and data-driven rendering.
- `src-tauri/` contains the Tauri application shell.
- `public/kinetiq.svg` is the primary app icon; `src-tauri/icon-manifest.json` configures generated platform icons and Android layers.

Keep planning documents in `docs/`. The planned product includes an iOS/Android app and backend API; Tauri 2 is under evaluation.

## Build, Test, and Development Commands

Use Bun from the repository root:

- `bun install` installs dependencies from `bun.lock`.
- `bun run dev` starts the Vite development server.
- `bun run build` checks TypeScript and builds the frontend.
- `bun run test` runs the Bun test suite.
- `bun run preview` serves the production frontend locally.
- `bun run icons` regenerates Tauri icons and web PNG icons from the SVG sources.

Useful repository checks:

- `rg --files docs` lists planning documents.
- `git status --short` identifies changed and untracked files.
- `git diff --check` checks tracked changes for whitespace errors.
- `git diff -- docs/ AGENTS.md` reviews unstaged changes to tracked documentation; inspect newly created files directly.

## Coding Style & Naming Conventions

Write Markdown in UTF-8 and preserve Vietnamese text and diacritics. Follow the PRD's heading hierarchy, tables, and numbered requirements. Use two spaces for nested list indentation and backticks for paths, commands, and identifiers.

Use descriptive snake_case document names; follow `prd.md` for versioned PRDs. Preserve domain names such as `Journey`, `WorkoutSession`, and `PlanRevision`, and existing snake_case schema fields. Language-specific conventions, formatters, and linters remain to be selected.

## Testing Guidelines

Use Bun's built-in test runner with `tests/*.test.ts` or `tests/*.test.tsx`; run it with `bun run test`. No coverage threshold is configured. Test meaningful data selection, time boundaries, empty states, and rendering with changed fixtures. For UI changes, check interactions and responsive layouts in a browser. For documentation changes, verify links and consistency with PRD sections 12 and 19.

## Commit & Pull Request Guidelines

The repository has no commits yet, so no historical convention is established. Use short, imperative, scoped messages, for example `docs: clarify plan adaptation rules`. Keep each commit focused.

Pull requests should explain the change, reference affected PRD sections and related issues when available, and report validation performed. Include screenshots for rendered-document or UI changes when they help review. Distinguish agreed decisions from proposals.

## Architecture & Data Handling

Keep Journey planning and user context separate from the AI conversation module; the MVP proposes running that module within the backend. Preserve voluntary tracking and confirmation for major plan changes. Use synthetic examples and keep credentials and personal health data out of committed files.
