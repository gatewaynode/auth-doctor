<script lang="ts">
  import { artifacts } from '$lib/stores/artifacts.svelte.js';
  import { headers } from '$lib/stores/headers.svelte.js';
  import { live } from '$lib/stores/live.svelte.js';
  import { recording } from '$lib/stores/recording.svelte.js';
  import { config } from '$lib/stores/config.svelte.js';
  import CookieAccordion from '$lib/components/CookieAccordion.svelte';
  import StorageTable from '$lib/components/StorageTable.svelte';
  import HeaderList from '$lib/components/HeaderList.svelte';
  import PermissionGate from '$lib/components/PermissionGate.svelte';
  import RecordingControls from '$lib/components/RecordingControls.svelte';
  import Timeline from '$lib/components/Timeline.svelte';
  import SessionList from '$lib/components/SessionList.svelte';
  import ConfigPanel from '$lib/components/ConfigPanel.svelte';
  import ExportControls from '$lib/components/ExportControls.svelte';

  type Tab = 'cookies' | 'storage' | 'headers' | 'recording';
  let activeTab = $state<Tab>('cookies');
  let tabId = $state<number | null>(null);
  let showConfig = $state(false);

  function initTab(id: number) {
    tabId = id;
    artifacts.refresh(id);
    headers.checkPermission();
    live.connect(id);
    recording.syncState();
    recording.loadSessions();
    config.load();
  }

  $effect(() => {
    // DevTools context: use inspected tab
    if (typeof chrome !== 'undefined' && chrome.devtools?.inspectedWindow) {
      initTab(chrome.devtools.inspectedWindow.tabId);
      return () => live.disconnect();
    }
    // Popup context: query active tab
    if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
        const tab = tabs[0];
        if (tab?.id) initTab(tab.id);
      });
      return () => live.disconnect();
    }
  });

  function handleRefresh() {
    if (tabId !== null) {
      artifacts.refresh(tabId);
    }
  }
</script>

<main>
  <header>
    <h1>Auth Doctor</h1>
    <span class="url">{artifacts.url || 'No page inspected'}</span>
    <button onclick={handleRefresh} disabled={artifacts.loading}>
      {artifacts.loading ? 'Loading...' : 'Refresh'}
    </button>
    <button class="gear-btn" onclick={() => (showConfig = !showConfig)} title="Settings">
      {showConfig ? 'x' : '\u2699'}
    </button>
  </header>

  {#if artifacts.error}
    <div class="error">{artifacts.error}</div>
  {/if}

  <nav>
    <button
      class="tab"
      class:active={activeTab === 'cookies'}
      onclick={() => (activeTab = 'cookies')}
    >
      Cookies ({artifacts.cookies.length})
    </button>
    <button
      class="tab"
      class:active={activeTab === 'storage'}
      onclick={() => (activeTab = 'storage')}
    >
      Storage ({artifacts.storage.localStorage.length + artifacts.storage.sessionStorage.length})
    </button>
    <button
      class="tab"
      class:active={activeTab === 'headers'}
      onclick={() => (activeTab = 'headers')}
    >
      Headers ({headers.captures.length})
    </button>
    <button
      class="tab"
      class:active={activeTab === 'recording'}
      onclick={() => (activeTab = 'recording')}
    >
      {#if recording.recordingState === 'recording'}
        <span class="rec-indicator"></span>
      {/if}
      Recording
    </button>
  </nav>

  <section class="content">
    {#if showConfig}
      <ConfigPanel onClose={() => (showConfig = false)} />
    {:else if activeTab === 'cookies'}
      <CookieAccordion cookies={artifacts.cookies} />
    {:else if activeTab === 'storage'}
      <StorageTable entries={artifacts.storage.localStorage} label="localStorage" />
      <StorageTable entries={artifacts.storage.sessionStorage} label="sessionStorage" />
    {:else if activeTab === 'headers'}
      {#if headers.permissionGranted === false}
        <PermissionGate />
      {:else if headers.permissionGranted === null}
        <p class="checking">Checking permissions...</p>
      {:else}
        <HeaderList captures={headers.captures} />
      {/if}
    {:else if activeTab === 'recording'}
      <RecordingControls {tabId} url={artifacts.url || ''} />
      {#if recording.recordingState !== 'idle' || recording.activeTimeline.length > 0}
        <Timeline events={recording.activeTimeline} />
        {#if recording.recordingState === 'stopped' && recording.loadedSession}
          <ExportControls session={recording.loadedSession} />
        {/if}
      {:else}
        <SessionList sessions={recording.sessions} />
      {/if}
    {/if}
  </section>
</main>

<style>
  :global(html) {
    width: 480px;
    min-height: 500px;
  }
  :global(body) {
    margin: 0;
    width: 480px;
    min-height: 500px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, monospace;
    background: #0d0d1a;
    color: #e0e0e0;
  }
  main {
    display: flex;
    flex-direction: column;
    min-height: 500px;
  }
  header {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    background: #12122a;
    border-bottom: 1px solid #2a2a4a;
  }
  h1 {
    font-size: 14px;
    margin: 0;
    color: #7eb8da;
  }
  .url {
    flex: 1;
    font-size: 11px;
    color: #888;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  header button {
    padding: 4px 12px;
    background: #2a2a4a;
    color: #c0c0e0;
    border: 1px solid #3a3a5a;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
  }
  header button:hover {
    background: #3a3a5a;
  }
  header button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .gear-btn {
    font-size: 16px;
    padding: 2px 8px;
    line-height: 1;
  }
  nav {
    display: flex;
    gap: 0;
    background: #12122a;
    border-bottom: 1px solid #2a2a4a;
  }
  .tab {
    padding: 6px 16px;
    background: none;
    color: #888;
    border: none;
    border-bottom: 2px solid transparent;
    cursor: pointer;
    font-size: 12px;
  }
  .tab:hover {
    color: #c0c0e0;
  }
  .tab.active {
    color: #7eb8da;
    border-bottom-color: #7eb8da;
  }
  .content {
    flex: 1;
    overflow-y: auto;
    padding: 0 12px 12px;
  }
  .error {
    padding: 8px 12px;
    background: #2a1a1a;
    color: #e06060;
    font-size: 12px;
  }
  .checking {
    color: #888;
    font-size: 12px;
    font-style: italic;
    padding: 16px 0;
  }
  .rec-indicator {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #e06060;
    margin-right: 4px;
    vertical-align: middle;
    animation: rec-pulse 1s ease-in-out infinite;
  }
  @keyframes rec-pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.3; }
  }
</style>
