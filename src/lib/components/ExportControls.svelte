<script lang="ts">
  import type { RecordedSession } from '$lib/types.js';
  import { adExportSessionJson } from '$lib/export/json-export.js';
  import { adExportSessionHar } from '$lib/export/har-export.js';
  import { adTriggerDownload } from '$lib/export/download.js';

  let { session }: { session: RecordedSession } = $props();

  function domainFromUrl(url: string): string {
    try { return new URL(url).hostname; } catch { return 'unknown'; }
  }

  function dateStamp(): string {
    return new Date().toISOString().slice(0, 10);
  }

  function handleExportJson() {
    const blob = adExportSessionJson(session);
    adTriggerDownload(blob, `auth-doctor-${domainFromUrl(session.url)}-${dateStamp()}.json`);
  }

  function handleExportHar() {
    const blob = adExportSessionHar(session);
    adTriggerDownload(blob, `auth-doctor-${domainFromUrl(session.url)}-${dateStamp()}.har`);
  }
</script>

<div class="export-controls">
  <button onclick={handleExportJson} title="Export full session as JSON">Export JSON</button>
  <button onclick={handleExportHar} title="Export HTTP headers as HAR 1.2">Export HAR</button>
</div>

<style>
  .export-controls {
    display: flex;
    gap: 8px;
    padding: 6px 0;
    border-top: 1px solid #2a2a4a;
    margin-top: 4px;
  }
  button {
    padding: 4px 10px;
    background: #2a2a4a;
    color: #c0c0e0;
    border: 1px solid #3a3a5a;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
  }
  button:hover { background: #3a3a5a; }
</style>
