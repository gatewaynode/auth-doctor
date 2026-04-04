# Auth Doctor — Browser Extension Implementation

## Phase 1: MVP — View Cookies + Storage in DevTools Panel

- [x] Create `extension/manifest.json` (MV3 manifest with cookies, storage, activeTab permissions)
- [x] Create `vite.extension.config.ts` (separate Vite build for background/content/devtools scripts)
- [x] Add build scripts to `package.json` (`build:panel`, `build:scripts`, `build:extension`)
- [x] Update `svelte.config.js` to output panel build to `extension/panel/`
- [x] Define shared types in `src/lib/types.ts` (artifact models, message protocol)
- [x] Define messaging helpers in `src/lib/messages.ts`
- [x] Implement `src/extension/background.ts` (service worker: cookie capture, message routing)
- [x] Implement `src/extension/content.ts` (content script: localStorage/sessionStorage enumeration)
- [x] Implement `src/extension/devtools.ts` (bootstrap DevTools panel via chrome.devtools.panels.create)
- [x] Create `devtools.html` entry point (panel served via SvelteKit's `panel/index.html`)
- [x] Build artifact Svelte store (`src/lib/stores/artifacts.ts`)
- [x] Build `CookieTable.svelte` and `StorageTable.svelte` components
- [x] Rewrite `src/routes/+page.svelte` as tabbed artifact viewer
- [x] Manual test: load unpacked extension, verify panel shows cookies + storage

## Phase 2: HTTP Headers + Live Updates

- [x] Add `webRequest` as optional permission + `webNavigation` to manifest
- [x] Add header capture types, port protocol types, and MSG constants to `types.ts`
- [x] Implement header capture (`setupHeaderCapture`), cookie watching, port streaming, and permission request in `background.ts`
- [x] Create `headers.svelte.ts` store (permission check, header state)
- [x] Create `live.svelte.ts` (port lifecycle, event dispatch, debounced cookie refresh)
- [x] Build `HeaderList.svelte` accordion component
- [x] Build `PermissionGate.svelte` for opt-in permission flow
- [x] Add Headers tab to `+page.svelte`, wire live connection + cleanup
- [x] Build succeeds

## Phase 3: Recording Mode + Timeline

- [x] Implement recording state machine in service worker (idle → recording → stopped)
- [x] Add `chrome.webNavigation` tracking for timeline navigation markers
- [x] Build `Timeline.svelte`, `RecordingControls.svelte`, and `SessionList.svelte` components
- [x] Add Recording tab to `+page.svelte` with timeline view
- [x] Persist recorded sessions to `chrome.storage.local`
- [x] SW resilience: auto-flush to `chrome.storage.session`, resume on wake-up
- [x] Build succeeds

## Phase 4: WebAuthn, Config, Export

- [x] Add WebAuthn, Config, Export types to `src/lib/types.ts`
- [x] Implement `src/extension/webauthn-observer.ts` (MAIN world Proxy on navigator.credentials)
- [x] Implement `src/extension/webauthn-relay.ts` (ISOLATED world relay to background SW)
- [x] Update `vite.extension.config.ts` + `manifest.json` with content_scripts
- [x] Add WebAuthn + Config message handlers to `background.ts`
- [x] Build `src/lib/stores/config.svelte.ts` with per-domain settings store
- [x] Build `src/lib/components/ConfigPanel.svelte` (gear icon overlay in popup)
- [x] Update `Timeline.svelte` with webauthn event kind (purple dot, detail view)
- [x] Build export system: `json-export.ts`, `har-export.ts`, `download.ts`, `ExportControls.svelte`
- [x] Wire config + export + gear icon into `+page.svelte`
- [x] Build succeeds

## Phase 5: Playwright/Headless + Polish

- [x] Add `extension/api.html` with `window.AuthDoctor` global for programmatic access
- [x] Create Playwright e2e test harness (`tests/e2e/`)

## Phase 6: Companion App Shell & Theme

- [ ] Add runtime detection utility (`src/lib/runtime.ts`) — `isDesktop()` / `isExtension()` guards
- [ ] Create cyberpunk dark theme tokens (`src/lib/theme/tokens.css`) — dark backgrounds, neon accents (cyan/green/purple/amber), glow effects, monospace font stack
- [ ] Create global styles (`src/lib/theme/global.css`) — reset, scrollbar, selection, utility classes
- [ ] Build `AppShell.svelte` — left sidebar (collapsible), top status bar, main content area; hidden when `isExtension()`
- [ ] Build `Sidebar.svelte` — nav items: Dashboard, Cookies, Storage, Headers, WebAuthn, Timeline, Security, Settings; active state via `$page`
- [ ] Build `StatusBar.svelte` — connection token (masked), port, connected sites count, data-flow pulse indicator
- [ ] Add SvelteKit route group `(app)/` with layout wrapping content in `AppShell` when desktop
- [ ] Move current `+page.svelte` into `(app)/` route group
- [ ] Add placeholder routes: cookies, headers, storage, webauthn, timeline, security, settings
- [ ] Create `desktop.svelte.ts` store — calls `get_connection_info` and `get_sites` Tauri commands
- [ ] Update `tauri.conf.json` — 1200x800 default window, title "Auth Doctor"
- [ ] Verify extension build (`bun run build:extension`) still works unchanged

## Phase 7: Data Persistence & Querying

- [ ] Add file-based persistence (`src-tauri/src/persistence.rs`) — serialize `SiteData` to `~/.auth-doctor/data/<hash>.json`, load on startup
- [ ] Add analysis model types (`src-tauri/src/models/analysis.rs`) — `TokenClassification`, `SecurityFinding`, `SecuritySeverity`
- [ ] Make `SiteData` serializable — replace `Instant` with epoch millis, add `Serialize` derive
- [ ] Add Tauri command `get_site_detail` — full `SiteData` for a given URL
- [ ] Add Tauri commands `get_site_cookies`, `get_site_headers`, `get_site_storage`, `get_site_webauthn` — with optional filters (flags, direction, time range, key substring)
- [ ] Add Tauri commands `clear_site_data`, `clear_all_data`
- [ ] Add Tauri command `export_site_json` — full site data as JSON string
- [ ] Register all new commands in `lib.rs`
- [ ] Write Rust unit tests — persistence round-trip, filtering, serialization
- [ ] Add `dirs` crate to `Cargo.toml`

## Phase 8: Token Classification & Security Analysis

- [ ] Create `src-tauri/src/analysis/` module — `mod.rs`, `jwt_decoder.rs`, `token_classifier.rs`, `security_assessor.rs`
- [ ] Implement JWT decoder — split/base64url-decode header+payload, extract standard claims (`alg`, `exp`, `iss`, `sub`, etc.), handle malformed tokens gracefully
- [ ] Implement token classifier — classify cookie/header values as JWT, SessionCookie, CsrfToken, ApiKey, OAuthBearer, or Unknown via heuristics
- [ ] Implement security assessor — check cookie flags (Secure, HttpOnly, SameSite), header issues (credentials over HTTP, missing HSTS), JWT weaknesses (alg:none, HS256 public, expired, long expiry)
- [ ] Add Tauri command `analyze_site` — returns classified tokens + security findings + score
- [ ] Add Tauri command `decode_jwt` — decode a raw JWT string, return header/payload/expiry/assessment
- [ ] Add Tauri command `classify_value` — classify a name+value pair on demand
- [ ] Register commands, add `base64` crate to `Cargo.toml`
- [ ] Write Rust unit tests — JWT decode valid/invalid/expired, classification for each type, security findings for crafted test data

## Phase 9: Visualization, Filters & Forwarding

- [ ] Create `site.svelte.ts` store — selected site, site detail, analysis results via Tauri commands
- [ ] Create `filters.svelte.ts` store — domain, artifact type, time range, security status, token type filters
- [ ] Build dashboard (`+page.svelte`) — site cards with domain, artifact counts, security score badge, auto-refresh
- [ ] Build cookies page — table/accordion with flags, classification badges, sortable, filterable
- [ ] Build headers page — filterable list with direction, method, URL, expandable detail, time range slider
- [ ] Build storage page — key-value table grouped by site, search by key
- [ ] Build webauthn page — event list with operation, rpId, user, success/failure, expandable detail
- [ ] Build timeline page — vertical timeline with colored event markers, kind filters, time range, click-to-detail
- [ ] Build security page — score summary, severity breakdown (CSS-only chart), findings list grouped by severity
- [ ] Build `JwtInspector.svelte` — decoded header/payload as syntax-highlighted JSON, expiry countdown, algorithm badge
- [ ] Build `FilterBar.svelte` — horizontal bar with domain dropdown, type toggles, time range, status filter
- [ ] Build settings page — data directory, clear data, export preferences, forwarding endpoint config
- [ ] Add forwarding (`src-tauri/src/forward.rs`) — Tauri command `forward_site_data` POSTs site data to external URL via `reqwest`
- [ ] Add Tauri command `export_report` — self-contained HTML report with inline CSS
- [ ] Register all commands, add `reqwest` crate (with `rustls-tls`)
- [ ] Ensure all `.svelte` files stay under 500 lines — extract sub-components as needed
