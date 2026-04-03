<script lang="ts">
  import type { CookieArtifact } from '$lib/types.js';

  interface Props {
    cookies: CookieArtifact[];
  }

  let { cookies }: Props = $props();
  let expanded = $state<Set<string>>(new Set());

  function cookieKey(c: CookieArtifact): string {
    return `${c.domain}|${c.path}|${c.name}`;
  }

  function toggle(key: string) {
    if (expanded.has(key)) {
      expanded.delete(key);
    } else {
      expanded.add(key);
    }
    expanded = new Set(expanded);
  }

  function formatExpiry(cookie: CookieArtifact): string {
    if (cookie.session) return 'Session';
    if (cookie.expirationDate) {
      return new Date(cookie.expirationDate * 1000).toLocaleString();
    }
    return '--';
  }
</script>

{#if cookies.length === 0}
  <p class="empty">No cookies found for this page.</p>
{:else}
  <div class="accordion">
    {#each cookies as cookie (cookieKey(cookie))}
      {@const key = cookieKey(cookie)}
      {@const isOpen = expanded.has(key)}
      <div class="item" class:open={isOpen}>
        <button class="item-header" onclick={() => toggle(key)}>
          <span class="chevron">{isOpen ? '▼' : '▶'}</span>
          <span class="cookie-name">{cookie.name}</span>
          <span class="cookie-domain">{cookie.domain}</span>
          <div class="badges">
            {#if cookie.secure}<span class="badge secure">Secure</span>{/if}
            {#if cookie.httpOnly}<span class="badge httponly">HttpOnly</span>{/if}
            {#if cookie.sameSite !== 'unspecified'}
              <span class="badge samesite">{cookie.sameSite}</span>
            {/if}
          </div>
        </button>
        {#if isOpen}
          <div class="item-body">
            <div class="field">
              <span class="label">Value</span>
              <span class="value mono">{cookie.value}</span>
            </div>
            <div class="field">
              <span class="label">Domain</span>
              <span class="value">{cookie.domain}</span>
            </div>
            <div class="field">
              <span class="label">Path</span>
              <span class="value">{cookie.path}</span>
            </div>
            <div class="field">
              <span class="label">Expires</span>
              <span class="value">{formatExpiry(cookie)}</span>
            </div>
            <div class="field">
              <span class="label">Secure</span>
              <span class="value">{cookie.secure ? 'Yes' : 'No'}</span>
            </div>
            <div class="field">
              <span class="label">HttpOnly</span>
              <span class="value">{cookie.httpOnly ? 'Yes' : 'No'}</span>
            </div>
            <div class="field">
              <span class="label">SameSite</span>
              <span class="value">{cookie.sameSite}</span>
            </div>
          </div>
        {/if}
      </div>
    {/each}
  </div>
{/if}

<style>
  .accordion {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin-top: 8px;
  }
  .item {
    background: #1a1a2e;
    border-radius: 4px;
    overflow: hidden;
  }
  .item-header {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 8px 10px;
    background: none;
    border: none;
    color: #e0e0e0;
    cursor: pointer;
    font-size: 12px;
    text-align: left;
  }
  .item-header:hover {
    background: #222244;
  }
  .chevron {
    font-size: 9px;
    color: #888;
    width: 12px;
    flex-shrink: 0;
  }
  .cookie-name {
    font-weight: 600;
    color: #7eb8da;
    white-space: nowrap;
  }
  .cookie-domain {
    color: #666;
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }
  .badges {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }
  .badge {
    padding: 1px 5px;
    border-radius: 3px;
    font-size: 10px;
    font-weight: 500;
  }
  .badge.secure {
    background: #1a3a1a;
    color: #6ec06e;
  }
  .badge.httponly {
    background: #3a2a1a;
    color: #d4a050;
  }
  .badge.samesite {
    background: #1a2a3a;
    color: #6ea0d0;
  }
  .item-body {
    padding: 4px 10px 10px 30px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    border-top: 1px solid #2a2a4a;
  }
  .field {
    display: flex;
    gap: 12px;
    font-size: 11px;
  }
  .label {
    color: #888;
    width: 64px;
    flex-shrink: 0;
  }
  .value {
    color: #c0c0e0;
    word-break: break-all;
  }
  .value.mono {
    font-family: 'SF Mono', 'Menlo', monospace;
    font-size: 10px;
  }
  .empty {
    color: #888;
    padding: 16px;
  }
</style>
