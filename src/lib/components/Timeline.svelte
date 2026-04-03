<script lang="ts">
  import type { TimelineEvent } from '$lib/types.js';
  import { recording } from '$lib/stores/recording.svelte.js';

  let { events }: { events: TimelineEvent[] } = $props();
  let expanded = $state(new Set<string>());
  let filters = $state({ header: true, cookie: true, navigation: true, webauthn: true });
  let autoScroll = $state(true);
  let listEl: HTMLDivElement | undefined = $state();

  $effect(() => {
    // Auto-scroll on new events during live recording
    if (autoScroll && events.length > 0 && listEl) {
      listEl.scrollTop = listEl.scrollHeight;
    }
  });

  function toggle(id: string) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    expanded = next;
  }

  function filteredEvents(): TimelineEvent[] {
    return events.filter(e => filters[e.kind]);
  }

  function relativeTs(ts: number): string {
    const base = recording.startedAt ?? events[0]?.timestamp ?? ts;
    const diff = ts - base;
    const s = Math.floor(diff / 1000);
    const ms = diff % 1000;
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `+${m}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
  }

  function truncateUrl(url: string, max = 50): string {
    try {
      const u = new URL(url);
      const path = u.pathname + u.search;
      return path.length > max ? path.slice(0, max) + '...' : path;
    } catch {
      return url.length > max ? url.slice(0, max) + '...' : url;
    }
  }

  function eventSummary(e: TimelineEvent): string {
    switch (e.kind) {
      case 'header': {
        const d = e.data;
        const dir = d.direction === 'request' ? '\u2191' : '\u2193';
        const status = d.statusCode ? ` ${d.statusCode}` : '';
        const names = d.headers.map(h => h.name).join(', ');
        return `${dir} ${d.method} ${truncateUrl(d.url)}${status} [${names}]`;
      }
      case 'cookie': {
        const d = e.data;
        const action = d.removed ? 'removed' : 'set';
        return `Cookie ${action}: ${d.cookie.name} (${d.cause})`;
      }
      case 'navigation':
        return `Navigated to ${truncateUrl(e.data.url)} (${e.data.transitionType})`;
      case 'webauthn': {
        const d = e.data;
        const status = d.success ? 'ok' : 'fail';
        const rp = d.rpId ?? 'unknown';
        return `WebAuthn ${d.operation} ${rp} (${status})`;
      }
    }
  }

  function dotClass(kind: TimelineEvent['kind']): string {
    return `dot dot-${kind}`;
  }
</script>

<div class="timeline-container">
  <div class="filter-bar">
    <label>
      <input type="checkbox" bind:checked={filters.header} />
      <span class="dot-inline dot-header"></span> Headers
    </label>
    <label>
      <input type="checkbox" bind:checked={filters.cookie} />
      <span class="dot-inline dot-cookie"></span> Cookies
    </label>
    <label>
      <input type="checkbox" bind:checked={filters.navigation} />
      <span class="dot-inline dot-navigation"></span> Nav
    </label>
    <label>
      <input type="checkbox" bind:checked={filters.webauthn} />
      <span class="dot-inline dot-webauthn"></span> WebAuthn
    </label>
    {#if recording.recordingState === 'recording'}
      <label class="auto-scroll">
        <input type="checkbox" bind:checked={autoScroll} /> Auto-scroll
      </label>
    {/if}
  </div>

  <div class="timeline" bind:this={listEl}>
    {#if filteredEvents().length === 0}
      <p class="empty">No events yet.</p>
    {:else}
      {#each filteredEvents() as entry (entry.id)}
        {@const isExpanded = expanded.has(entry.id)}
        <div class="event" class:expanded={isExpanded}>
          <button class="event-row" onclick={() => toggle(entry.id)}>
            <span class={dotClass(entry.kind)}></span>
            <span class="ts">{relativeTs(entry.timestamp)}</span>
            <span class="summary">{eventSummary(entry)}</span>
          </button>
          {#if isExpanded}
            <div class="event-details">
              {#if entry.kind === 'header'}
                <div class="detail-section">
                  <div class="detail-label">URL</div>
                  <div class="detail-value">{entry.data.url}</div>
                </div>
                {#each entry.data.headers as header}
                  <div class="detail-row">
                    <span class="detail-name">{header.name}</span>
                    <span class="detail-val">{header.value}</span>
                  </div>
                {/each}
              {:else if entry.kind === 'cookie'}
                <div class="detail-row">
                  <span class="detail-name">Name</span>
                  <span class="detail-val">{entry.data.cookie.name}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-name">Value</span>
                  <span class="detail-val">{entry.data.cookie.value}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-name">Domain</span>
                  <span class="detail-val">{entry.data.cookie.domain}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-name">Action</span>
                  <span class="detail-val">{entry.data.removed ? 'Removed' : 'Set'} ({entry.data.cause})</span>
                </div>
              {:else if entry.kind === 'navigation'}
                <div class="detail-row">
                  <span class="detail-name">URL</span>
                  <span class="detail-val">{entry.data.url}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-name">Transition</span>
                  <span class="detail-val">{entry.data.transitionType}</span>
                </div>
              {:else if entry.kind === 'webauthn'}
                <div class="detail-row">
                  <span class="detail-name">Operation</span>
                  <span class="detail-val">{entry.data.operation}</span>
                </div>
                {#if entry.data.rpId}
                  <div class="detail-row">
                    <span class="detail-name">RP ID</span>
                    <span class="detail-val">{entry.data.rpId}</span>
                  </div>
                {/if}
                {#if entry.data.rpName}
                  <div class="detail-row">
                    <span class="detail-name">RP Name</span>
                    <span class="detail-val">{entry.data.rpName}</span>
                  </div>
                {/if}
                {#if entry.data.userName}
                  <div class="detail-row">
                    <span class="detail-name">User</span>
                    <span class="detail-val">{entry.data.userName}</span>
                  </div>
                {/if}
                <div class="detail-row">
                  <span class="detail-name">Status</span>
                  <span class="detail-val">{entry.data.success ? 'Success' : 'Failed'}{entry.data.error ? ': ' + entry.data.error : ''}</span>
                </div>
                {#if entry.data.credentialId}
                  <div class="detail-row">
                    <span class="detail-name">Credential ID</span>
                    <span class="detail-val">{entry.data.credentialId}</span>
                  </div>
                {/if}
                {#if entry.data.authenticatorAttachment}
                  <div class="detail-row">
                    <span class="detail-name">Attachment</span>
                    <span class="detail-val">{entry.data.authenticatorAttachment}</span>
                  </div>
                {/if}
                {#if entry.data.userVerification}
                  <div class="detail-row">
                    <span class="detail-name">User Verification</span>
                    <span class="detail-val">{entry.data.userVerification}</span>
                  </div>
                {/if}
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </div>
</div>

<style>
  .timeline-container { display: flex; flex-direction: column; flex: 1; }
  .filter-bar {
    display: flex;
    gap: 12px;
    padding: 6px 0;
    font-size: 11px;
    color: #888;
    border-bottom: 1px solid #2a2a4a;
    margin-bottom: 4px;
  }
  .filter-bar label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
  .filter-bar input[type="checkbox"] { width: 12px; height: 12px; accent-color: #7eb8da; }
  .auto-scroll { margin-left: auto; }
  .dot-inline {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .dot-inline.dot-header { background: #7eb8da; }
  .dot-inline.dot-cookie { background: #a0d8a0; }
  .dot-inline.dot-navigation { background: #daa07e; }
  .dot-inline.dot-webauthn { background: #da7eb8; }

  .timeline {
    flex: 1;
    overflow-y: auto;
    padding-left: 16px;
    border-left: 2px solid #2a2a4a;
    margin-left: 6px;
  }
  .empty { color: #666; font-size: 12px; font-style: italic; }
  .event {
    position: relative;
    margin-bottom: 2px;
  }
  .event-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    width: 100%;
    padding: 4px 6px;
    background: none;
    border: none;
    color: #e0e0e0;
    cursor: pointer;
    font-size: 11px;
    text-align: left;
    border-radius: 3px;
  }
  .event-row:hover { background: #1a1a2e; }
  .dot {
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-top: 3px;
    margin-left: -21px;
  }
  .dot-header { background: #7eb8da; }
  .dot-cookie { background: #a0d8a0; }
  .dot-navigation { background: #daa07e; }
  .dot-webauthn { background: #da7eb8; }
  .ts {
    color: #666;
    font-size: 10px;
    font-variant-numeric: tabular-nums;
    min-width: 70px;
    flex-shrink: 0;
  }
  .summary {
    color: #c0c0e0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .event-details {
    padding: 4px 8px 4px 60px;
    font-size: 11px;
    background: #12122a;
    border-radius: 0 0 3px 3px;
    margin-bottom: 2px;
  }
  .detail-section { margin-bottom: 4px; }
  .detail-label { color: #666; font-size: 10px; }
  .detail-value { color: #c0c0e0; word-break: break-all; }
  .detail-row {
    display: flex;
    gap: 8px;
    padding: 2px 0;
    border-bottom: 1px solid #1a1a2e;
  }
  .detail-row:last-child { border-bottom: none; }
  .detail-name {
    color: #7eb8da;
    font-weight: 600;
    min-width: 80px;
    flex-shrink: 0;
  }
  .detail-val {
    color: #c0c0e0;
    word-break: break-all;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
