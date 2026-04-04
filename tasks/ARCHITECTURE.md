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

## Companion Desktop App

The Tauri window serves as a standalone analysis workstation. The same SvelteKit codebase powers both the extension panel and the desktop app, distinguished at runtime.

### Runtime Detection

`src/lib/runtime.ts` exports `isDesktop()` (checks `window.__TAURI_INTERNALS__`) and `isExtension()` (checks `chrome.runtime`). Stores and components use these guards to switch data sources — Tauri `invoke()` calls behind `isDesktop()`, Chrome APIs behind `isExtension()`.

### App Shell

Desktop mode wraps all routes in `AppShell.svelte`:

```
┌──────────────────────────────────────────────────┐
│  StatusBar  [token: ●●●●af3c] [port: 17249] [3] │
├──────┬───────────────────────────────────────────┤
│      │                                           │
│  S   │   Main Content Area                       │
│  i   │                                           │
│  d   │   (SvelteKit route output)                │
│  e   │                                           │
│  b   │   Pages:                                  │
│  a   │   / .............. Dashboard (site cards)  │
│  r   │   /cookies ....... Cookie inspector       │
│      │   /headers ....... Header viewer          │
│  N   │   /storage ....... Storage browser        │
│  a   │   /webauthn ...... WebAuthn events        │
│  v   │   /timeline ...... Auth flow timeline     │
│      │   /security ...... Security assessment    │
│      │   /settings ...... App configuration      │
│      │                                           │
└──────┴───────────────────────────────────────────┘
```

### Theme System (Cyberpunk/Terminal)

CSS custom properties in `src/lib/theme/tokens.css`:

| Category | Properties |
|----------|-----------|
| Backgrounds | `--bg-base: #0a0a14`, `--bg-surface: #12122a`, `--bg-elevated: #1a1a2e` |
| Accents | `--accent-cyan: #00e5ff`, `--accent-green: #39ff14`, `--accent-purple: #bf00ff`, `--accent-amber: #ffab00` |
| Glow | `--glow-cyan`, `--glow-green` (box-shadow values) |
| Typography | `--font-mono` (JetBrains Mono / Fira Code / monospace fallback) |

All visualizations are CSS-only (no chart libraries).

### Data Flow (Extension → Desktop)

```
Browser Extension                    Companion App (Tauri)
┌────────────────┐                   ┌─────────────────────────────┐
│ Service Worker  │──POST /api/v1/──▶│ Axum HTTP Server (:17249)   │
│ (background.ts) │  artifacts,      │ ┌─────────────────────────┐ │
│                 │  headers,        │ │ Token Auth Middleware    │ │
│ Auth: X-Auth-  │  webauthn        │ └───────────┬─────────────┘ │
│ Doctor-Token   │                   │             ▼               │
└────────────────┘                   │ ┌─────────────────────────┐ │
                                     │ │ In-Memory State         │ │
                                     │ │ HashMap<String,SiteData>│ │
                                     │ └───────────┬─────────────┘ │
                                     │             ▼               │
                                     │ ┌─────────────────────────┐ │
                                     │ │ Persistence Layer       │ │
                                     │ │ ~/.auth-doctor/data/    │ │
                                     │ │ <url-hash>.json per site│ │
                                     │ └───────────┬─────────────┘ │
                                     │             ▼               │
                                     │ ┌─────────────────────────┐ │
                                     │ │ Analysis Engine         │ │
                                     │ │ • JWT decoder           │ │
                                     │ │ • Token classifier      │ │
                                     │ │ • Security assessor     │ │
                                     │ └───────────┬─────────────┘ │
                                     │             ▼               │
                                     │ ┌─────────────────────────┐ │
                                     │ │ Tauri Commands (IPC)    │ │
                                     │ │ → SvelteKit Desktop UI  │ │
                                     │ └─────────────────────────┘ │
                                     │             ▼               │
                                     │ ┌─────────────────────────┐ │
                                     │ │ Forwarding (optional)   │ │
                                     │ │ POST to external URL    │ │
                                     │ └─────────────────────────┘ │
                                     └─────────────────────────────┘
```

### Persistence

One JSON file per site at `~/.auth-doctor/data/<url-hash>.json`. Written async via `tokio::fs` on each data push. Loaded into memory on startup. No database dependency.

| What | Where |
|------|-------|
| Per-site artifact data | `~/.auth-doctor/data/<hash>.json` |
| In-memory working set | `AppState.sites: HashMap<String, SiteData>` |

### Analysis Engine (`src-tauri/src/analysis/`)

| Module | Purpose |
|--------|---------|
| `jwt_decoder.rs` | Base64url decode JWT header+payload, extract claims, no signature verification |
| `token_classifier.rs` | Classify values as JWT / SessionCookie / CsrfToken / ApiKey / OAuthBearer / Unknown |
| `security_assessor.rs` | Run checks on site data, produce `Vec<SecurityFinding>` with severity levels |

Token classification uses heuristics (name patterns, value structure) — no external services.

### Tauri Commands (Desktop)

| Command | Purpose |
|---------|---------|
| `get_connection_info` | Token + port for extension pairing |
| `get_sites` | Summary list of all captured sites |
| `get_site_detail` | Full SiteData for a URL |
| `get_site_cookies` | Cookies with optional flag filters |
| `get_site_headers` | Headers with direction/method/time filters |
| `get_site_storage` | Storage entries with key filter |
| `get_site_webauthn` | WebAuthn events for a site |
| `analyze_site` | Token classification + security findings + score |
| `decode_jwt` | Decode a raw JWT string |
| `classify_value` | Classify a name+value pair |
| `clear_site_data` | Remove one site's data |
| `clear_all_data` | Wipe everything |
| `export_site_json` | Full site data as JSON |
| `export_report` | Self-contained HTML report |
| `forward_site_data` | POST findings to external URL |

### Forwarding

Optional export of findings to an external HTTP endpoint for team-shared retention. Configured in settings (URL + optional auth header). Uses `reqwest` with `rustls-tls` — no OpenSSL dependency.

## Headless / Playwright Integration

Load the extension in Playwright via `chromium.launchPersistentContext` with `--load-extension`. Programmatic access through `extension/api.html` which exposes `window.AuthDoctor` — Playwright navigates to `chrome-extension://<id>/api.html` and calls methods via `page.evaluate()`.
