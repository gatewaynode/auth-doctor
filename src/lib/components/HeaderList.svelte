<script lang="ts">
  import type { HeaderCapture } from '$lib/types.js';
  import { live } from '$lib/stores/live.svelte.js';

  let { captures }: { captures: HeaderCapture[] } = $props();
  let expanded = $state(new Set<string>());

  function toggle(id: string) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    expanded = next;
  }

  function truncateUrl(url: string, max = 60): string {
    try {
      const u = new URL(url);
      const path = u.pathname + u.search;
      return path.length > max ? path.slice(0, max) + '...' : path;
    } catch {
      return url.length > max ? url.slice(0, max) + '...' : url;
    }
  }

  function relativeTime(ts: number): string {
    const diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 5) return 'just now';
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  }
</script>

<div class="header-list">
  <div class="toolbar">
    <span class="count">{captures.length} capture{captures.length !== 1 ? 's' : ''}</span>
    {#if captures.length > 0}
      <button class="clear-btn" onclick={() => live.clearHeaders()}>Clear</button>
    {/if}
  </div>

  {#if captures.length === 0}
    <p class="empty">No auth headers captured yet. Browse a site with authentication to see headers.</p>
  {:else}
    {#each captures as capture (capture.id)}
      {@const isExpanded = expanded.has(capture.id)}
      <div class="capture" class:expanded={isExpanded}>
        <button class="capture-header" onclick={() => toggle(capture.id)}>
          <span class="direction" class:request={capture.direction === 'request'}
                class:response={capture.direction === 'response'}>
            {capture.direction === 'request' ? '\u2191' : '\u2193'}
          </span>
          <span class="method">{capture.method}</span>
          {#if capture.statusCode}
            <span class="status" class:ok={capture.statusCode < 400}
                  class:err={capture.statusCode >= 400}>{capture.statusCode}</span>
          {/if}
          <span class="url" title={capture.url}>{truncateUrl(capture.url)}</span>
          <span class="badge">{capture.headers.length}</span>
          <span class="time">{relativeTime(capture.timestamp)}</span>
        </button>

        {#if isExpanded}
          <div class="capture-details">
            {#each capture.headers as header}
              <div class="header-row">
                <span class="header-name">{header.name}</span>
                <span class="header-value" title={header.value}>{header.value}</span>
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {/each}
  {/if}
</div>

<style>
  .header-list { padding-top: 8px; }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 0 8px;
  }
  .count { font-size: 11px; color: #888; }
  .clear-btn {
    padding: 2px 10px;
    background: #2a2a4a;
    color: #c0c0e0;
    border: 1px solid #3a3a5a;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
  }
  .clear-btn:hover { background: #3a3a5a; }
  .empty { color: #666; font-size: 12px; font-style: italic; }
  .capture {
    border: 1px solid #2a2a4a;
    border-radius: 4px;
    margin-bottom: 4px;
    overflow: hidden;
  }
  .capture.expanded { border-color: #3a3a5a; }
  .capture-header {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 6px 10px;
    background: #1a1a2e;
    border: none;
    color: #e0e0e0;
    cursor: pointer;
    font-size: 12px;
    text-align: left;
  }
  .capture-header:hover { background: #222240; }
  .direction { font-weight: bold; font-size: 14px; }
  .direction.request { color: #7eb8da; }
  .direction.response { color: #a0d8a0; }
  .method {
    font-weight: 600;
    font-size: 11px;
    color: #c0c0e0;
    min-width: 36px;
  }
  .status {
    font-size: 11px;
    padding: 1px 5px;
    border-radius: 3px;
    font-weight: 600;
  }
  .status.ok { background: #1a3a1a; color: #80c080; }
  .status.err { background: #3a1a1a; color: #e06060; }
  .url {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: #999;
    font-size: 11px;
  }
  .badge {
    background: #2a2a4a;
    color: #7eb8da;
    padding: 1px 6px;
    border-radius: 8px;
    font-size: 10px;
    font-weight: 600;
  }
  .time { color: #666; font-size: 10px; white-space: nowrap; }
  .capture-details {
    padding: 6px 10px;
    background: #12122a;
    border-top: 1px solid #2a2a4a;
  }
  .header-row {
    display: flex;
    gap: 8px;
    padding: 3px 0;
    font-size: 11px;
    border-bottom: 1px solid #1a1a2e;
  }
  .header-row:last-child { border-bottom: none; }
  .header-name {
    color: #7eb8da;
    font-weight: 600;
    min-width: 140px;
    flex-shrink: 0;
  }
  .header-value {
    color: #c0c0e0;
    word-break: break-all;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
