<script lang="ts">
  import { config } from '$lib/stores/config.svelte.js';

  let { onClose }: { onClose: () => void } = $props();

  let newIgnoreDomain = $state('');
  let newCustomHeader = $state('');
  let newAutoRecordDomain = $state('');

  function handleAddIgnore() {
    config.addIgnoreDomain(newIgnoreDomain);
    newIgnoreDomain = '';
  }

  function handleAddHeader() {
    config.addCustomHeader(newCustomHeader);
    newCustomHeader = '';
  }

  function handleAddAutoRecord() {
    config.addAutoRecordDomain(newAutoRecordDomain);
    newAutoRecordDomain = '';
  }
</script>

<div class="config-panel">
  <div class="config-header">
    <h2>Settings</h2>
    <button class="back-btn" onclick={onClose}>Back</button>
  </div>

  <section>
    <h3>Ignored Domains</h3>
    <p class="hint">Headers from these domains will not be captured.</p>
    {#if config.ignoreDomains.length > 0}
      <ul class="item-list">
        {#each config.ignoreDomains as domain}
          <li>
            <span>{domain}</span>
            <button class="remove-btn" onclick={() => config.removeIgnoreDomain(domain)}>x</button>
          </li>
        {/each}
      </ul>
    {/if}
    <form class="add-row" onsubmit={(e) => { e.preventDefault(); handleAddIgnore(); }}>
      <input type="text" bind:value={newIgnoreDomain} placeholder="example.com" />
      <button type="submit" disabled={!newIgnoreDomain.trim()}>Add</button>
    </form>
  </section>

  <section>
    <h3>Custom Headers</h3>
    <p class="hint">Additional header names to capture (beyond the default auth headers).</p>
    {#if config.customHeaders.length > 0}
      <ul class="item-list">
        {#each config.customHeaders as header}
          <li>
            <span>{header}</span>
            <button class="remove-btn" onclick={() => config.removeCustomHeader(header)}>x</button>
          </li>
        {/each}
      </ul>
    {/if}
    <form class="add-row" onsubmit={(e) => { e.preventDefault(); handleAddHeader(); }}>
      <input type="text" bind:value={newCustomHeader} placeholder="x-custom-auth" />
      <button type="submit" disabled={!newCustomHeader.trim()}>Add</button>
    </form>
  </section>

  <section>
    <h3>Auto-Record Domains</h3>
    <p class="hint">Automatically start recording when navigating to these domains.</p>
    {#if config.autoRecordDomains.length > 0}
      <ul class="item-list">
        {#each config.autoRecordDomains as domain}
          <li>
            <span>{domain}</span>
            <button class="remove-btn" onclick={() => config.removeAutoRecordDomain(domain)}>x</button>
          </li>
        {/each}
      </ul>
    {/if}
    <form class="add-row" onsubmit={(e) => { e.preventDefault(); handleAddAutoRecord(); }}>
      <input type="text" bind:value={newAutoRecordDomain} placeholder="auth.example.com" />
      <button type="submit" disabled={!newAutoRecordDomain.trim()}>Add</button>
    </form>
  </section>
</div>

<style>
  .config-panel {
    padding: 8px 0;
  }
  .config-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
  }
  h2 {
    font-size: 14px;
    margin: 0;
    color: #7eb8da;
  }
  .back-btn {
    padding: 4px 12px;
    background: #2a2a4a;
    color: #c0c0e0;
    border: 1px solid #3a3a5a;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
  }
  .back-btn:hover { background: #3a3a5a; }
  section {
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #2a2a4a;
  }
  section:last-child { border-bottom: none; }
  h3 {
    font-size: 12px;
    margin: 0 0 2px;
    color: #c0c0e0;
  }
  .hint {
    font-size: 10px;
    color: #666;
    margin: 0 0 8px;
  }
  .item-list {
    list-style: none;
    padding: 0;
    margin: 0 0 8px;
  }
  .item-list li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 8px;
    background: #12122a;
    border-radius: 3px;
    margin-bottom: 2px;
    font-size: 11px;
    color: #c0c0e0;
  }
  .remove-btn {
    background: none;
    border: none;
    color: #e06060;
    cursor: pointer;
    font-size: 12px;
    padding: 0 4px;
    line-height: 1;
  }
  .remove-btn:hover { color: #ff8080; }
  .add-row {
    display: flex;
    gap: 6px;
  }
  .add-row input {
    flex: 1;
    padding: 4px 8px;
    background: #12122a;
    color: #e0e0e0;
    border: 1px solid #2a2a4a;
    border-radius: 3px;
    font-size: 11px;
  }
  .add-row input::placeholder { color: #555; }
  .add-row button {
    padding: 4px 10px;
    background: #2a2a4a;
    color: #c0c0e0;
    border: 1px solid #3a3a5a;
    border-radius: 3px;
    cursor: pointer;
    font-size: 11px;
  }
  .add-row button:hover { background: #3a3a5a; }
  .add-row button:disabled { opacity: 0.4; cursor: default; }
</style>
