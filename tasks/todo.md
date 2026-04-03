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

- [ ] Add `extension/api.html` with `window.AuthDoctor` global for programmatic access
- [ ] Create Playwright e2e test harness (`tests/e2e/`)
- [ ] Repurpose Tauri backend as local auth test server with cookie/JWT/WebAuthn endpoints
