# Auth Doctor — Architecture

## System Overview

Auth Doctor is a Chrome browser extension (Manifest V3) for inspecting authentication and authorization artifacts during web development. The Tauri/Rust backend serves as a local test server only.

## Execution Contexts

```
┌─────────────────────────────────────────────────┐
│  Web Page                                       │
│  ┌─────────────────────┐  ┌──────────────────┐  │
│  │ Content Script       │  │ MAIN World Script│  │
│  │ (ISOLATED world)     │←─│ webauthn-observer│  │
│  │ localStorage access  │  │ Proxy on         │  │
│  │ sessionStorage access│  │ navigator.creds  │  │
│  └──────────┬──────────┘  └──────────────────┘  │
└─────────────┼───────────────────────────────────┘
              │ chrome.runtime.sendMessage
              ▼
┌─────────────────────────────────────────────────┐
│  Service Worker (background.ts)                 │
│  • chrome.cookies API (get, onChanged)          │
│  • chrome.webRequest (auth header capture)      │
│  • chrome.webNavigation (recording timeline)    │
│  • Recording state machine                      │
│  • chrome.storage.local (sessions, config)      │
│  • Message router for all contexts              │
└──────────┬──────────────────────────────────────┘
           │ chrome.runtime messaging / ports
           ▼
┌─────────────────────────────────────────────────┐
│  DevTools Panel (SvelteKit SPA)                 │
│  • Primary UI — artifact viewer, timeline       │
│  • Svelte stores backed by chrome.runtime msgs  │
│  • Routes: /, /artifacts, /recording,           │
│            /config, /export                     │
└─────────────────────────────────────────────────┘
```

## Data Flow

1. **Cookies**: Service worker calls `chrome.cookies.getAll({url})` and listens on `chrome.cookies.onChanged`
2. **Storage**: Panel requests → service worker → `chrome.tabs.sendMessage(tabId)` → content script reads DOM storage → responds back up the chain
3. **HTTP Headers**: Service worker captures via `chrome.webRequest.onBeforeSendHeaders` (Authorization, Cookie) and `onHeadersReceived` (Set-Cookie, WWW-Authenticate), filtered to auth-relevant headers only
4. **WebAuthn**: MAIN world script wraps `navigator.credentials.create/get` via Proxy → `window.postMessage` → content script → service worker. Captures metadata only (rpId, challenge, transports), never private keys.

## Build Pipeline

Two separate Vite builds assembled into a single `extension/` output directory:

```
bun run build:panel     SvelteKit adapter-static → extension/panel/
bun run build:scripts   Vite library build       → extension/background.js, content.js, etc.
bun run build:extension Copy manifest.json, assemble extension/ directory
```

The SvelteKit build uses `adapter-static` with `ssr = false` (already configured). The scripts build uses a separate `vite.extension.config.ts` with multiple entry points.

## Storage

| What | Where | Key Pattern |
|------|-------|-------------|
| Live artifact data | Service worker memory | In-memory Maps, keyed by tabId |
| Recorded sessions | `chrome.storage.local` | `sessions:<id>` |
| Per-domain config | `chrome.storage.local` | `config:<domain>` |
| Extension preferences | `chrome.storage.local` | `prefs` |

Requires `unlimitedStorage` permission for recording mode.

## Tauri Test Server

`src-tauri/` provides a localhost server simulating auth scenarios:
- Cookie-based login flow
- JWT/Bearer token auth
- WebAuthn registration/authentication
- Multi-step redirects with Set-Cookie chains

Used for manual QA and Playwright e2e tests. Not part of the extension runtime.

## Headless / Playwright Integration

Load the extension in Playwright via `chromium.launchPersistentContext` with `--load-extension`. Programmatic access through `extension/api.html` which exposes `window.AuthDoctor` — Playwright navigates to `chrome-extension://<id>/api.html` and calls methods via `page.evaluate()`.
