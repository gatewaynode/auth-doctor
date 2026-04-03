<script lang="ts">
  import type { SessionMeta } from '$lib/types.js';
  import { recording } from '$lib/stores/recording.svelte.js';

  let { sessions }: { sessions: SessionMeta[] } = $props();
  let confirmDelete = $state<string | null>(null);

  function formatDate(ts: number): string {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  function formatDuration(start: number, end: number | null): string {
    if (!end) return 'in progress';
    const s = Math.floor((end - start) / 1000);
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${s % 60}s`;
  }

  function truncateUrl(url: string, max = 40): string {
    try {
      const u = new URL(url);
      const display = u.hostname + u.pathname;
      return display.length > max ? display.slice(0, max) + '...' : display;
    } catch {
      return url.length > max ? url.slice(0, max) + '...' : url;
    }
  }

  async function handleLoad(id: string) {
    await recording.loadSession(id);
  }

  async function handleDelete(id: string) {
    if (confirmDelete === id) {
      await recording.deleteSession(id);
      confirmDelete = null;
    } else {
      confirmDelete = id;
      // Reset confirm state after 3s
      setTimeout(() => { if (confirmDelete === id) confirmDelete = null; }, 3000);
    }
  }
</script>

<div class="session-list">
  {#if sessions.length === 0}
    <p class="empty">No recorded sessions yet. Start a recording to capture auth events.</p>
  {:else}
    <div class="list-header">
      <span>{sessions.length} saved session{sessions.length !== 1 ? 's' : ''}</span>
    </div>
    {#each sessions as session (session.id)}
      <div class="session-card">
        <div class="session-info">
          <div class="session-url" title={session.url}>{truncateUrl(session.url)}</div>
          <div class="session-meta">
            <span>{formatDate(session.startedAt)}</span>
            <span class="sep">&middot;</span>
            <span>{formatDuration(session.startedAt, session.stoppedAt)}</span>
            <span class="sep">&middot;</span>
            <span>{session.eventCount} events</span>
          </div>
        </div>
        <div class="session-actions">
          <button class="load-btn" onclick={() => handleLoad(session.id)}>Load</button>
          <button
            class="delete-btn"
            class:confirm={confirmDelete === session.id}
            onclick={() => handleDelete(session.id)}
          >
            {confirmDelete === session.id ? 'Confirm?' : 'Delete'}
          </button>
        </div>
      </div>
    {/each}
  {/if}
</div>

<style>
  .session-list { padding-top: 8px; }
  .empty { color: #666; font-size: 12px; font-style: italic; }
  .list-header {
    font-size: 11px;
    color: #888;
    padding-bottom: 6px;
  }
  .session-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 10px;
    background: #1a1a2e;
    border: 1px solid #2a2a4a;
    border-radius: 4px;
    margin-bottom: 4px;
  }
  .session-info { flex: 1; min-width: 0; }
  .session-url {
    font-size: 12px;
    color: #c0c0e0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .session-meta {
    font-size: 10px;
    color: #666;
    margin-top: 2px;
  }
  .sep { margin: 0 4px; }
  .session-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
    margin-left: 8px;
  }
  button {
    padding: 3px 10px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
    border: 1px solid;
  }
  .load-btn {
    background: #2a2a4a;
    color: #7eb8da;
    border-color: #3a3a5a;
  }
  .load-btn:hover { background: #3a3a5a; }
  .delete-btn {
    background: #2a2a4a;
    color: #888;
    border-color: #3a3a5a;
  }
  .delete-btn:hover { background: #3a2a2a; color: #e06060; }
  .delete-btn.confirm {
    background: #3a1a1a;
    color: #e06060;
    border-color: #5a2a2a;
  }
</style>
