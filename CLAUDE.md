# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Auth Doctor is a desktop development tool for inspecting and debugging website authentication/authorization artifacts (cookies, local storage, passkeys). Built with Tauri v2 + SvelteKit + TypeScript (frontend) and Rust (backend). Package manager is **bun**.

The project is in early stage — currently at the Tauri+SvelteKit scaffold with a placeholder greeting command.

## Build & Dev Commands

```bash
bun install                    # Install frontend dependencies
bun run tauri dev              # Run desktop app in dev mode (starts Vite on :1420 + Tauri window)
bun run tauri build            # Production build
bun run dev                    # Frontend-only dev server (no Tauri shell)
bun run build                  # Frontend-only production build
bun run check                  # Svelte type checking
bun run check:watch            # Svelte type checking (watch mode)
```

Rust backend (from `src-tauri/`):
```bash
cargo build                    # Build Rust backend
cargo test                     # Run Rust tests
cargo clippy                   # Lint Rust code
```

## Architecture

- **`src/`** — SvelteKit frontend (SPA mode via `adapter-static`, SSR disabled)
  - `routes/+page.svelte` — Main page component
  - `routes/+layout.ts` — Disables SSR for Tauri compatibility
  - Frontend calls Rust via `invoke()` from `@tauri-apps/api/core`
- **`src-tauri/`** — Rust backend (Tauri v2)
  - `src/lib.rs` — Tauri commands and app builder (entry point for command registration)
  - `src/main.rs` — Binary entry point
  - `tauri.conf.json` — App config (identifier: `com.john.auth-doctor`, dev port: 1420)
  - `capabilities/default.json` — Tauri permission declarations for the main window
- **`static/`** — Static assets served by Vite

### Frontend-Backend Communication

Tauri commands are defined as `#[tauri::command]` functions in `src-tauri/src/lib.rs`, registered in the `invoke_handler`, and called from Svelte via `await invoke("command_name", { args })`.

## Workflow Orchestration

### Plan Mode
- Enter plan mode for any non-trivial task (3+ steps or architectural decisions)
- If something goes sideways, STOP and re-plan immediately — don't keep pushing
- Use plan mode for verification steps, not just building
- Write detailed specs upfront to reduce ambiguity

### Subagent Strategy
- Use subagents liberally to keep the main context window clean
- Offload research, exploration, and parallel analysis to subagents
- One task per subagent for focused execution

### Verification Before Done
- Never mark a task complete without proving it works
- Diff behaviour between main and your changes when relevant
- Write tests that demonstrate real working code — no mocks, no always-true tests
- Run tests, check logs, demonstrate correctness

### Autonomous Bug Fixing
- When given a bug report: just fix it — don't ask for hand holding
- Point at logs, errors, failing tests — then resolve them
- Go fix failing CI tests without being told how

### Self-Improvement
- After any correction: update `tasks/lessons.md` with the pattern
- Review lessons at session start

## Task Management

1. Write plan to `tasks/todo.md` with checkable items
2. Check in before starting implementation
3. Mark items complete as you go
4. High-level summary at each step
5. Update `tasks/lessons.md` after corrections

## Core Principles

- **Simplicity First**: Make every change as simple as possible. Impact minimal code.
- **No Laziness**: Find root causes. No temporary fixes. Senior developer standards.
- **Minimal Impact**: Changes should only touch what's necessary.

## Development Guidelines

- **Small and Modular**: Keep files under 500 lines if feasible; use thoughtful composition
- **UNIX Philosophy**:
    - Make it easy to write, test, and run programs
    - Interactive instead of batch processing
    - Economy and elegance of design — assume limited resources of all types
    - Self-supporting system: avoid dependencies when possible, make our own helper functions and libraries
- Vite dev server runs on port 1420 (strict); HMR on 1421 when `TAURI_DEV_HOST` is set
- Vite ignores `src-tauri/` for file watching — Cargo handles its own rebuilds

## Security

- **Security First**: Always consider security implications and strongly bias towards secure code
- **Never Use Latest Dependencies**: Keep to N-1; never use packages less than 30 days old
- **Pin Dependencies**: Always pin and use the verification hash if possible
- **Thorough Reviews**: Run security, style, and architecture reviews regularly
