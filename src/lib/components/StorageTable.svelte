<script lang="ts">
  import type { StorageEntry } from '$lib/types.js';

  interface Props {
    entries: StorageEntry[];
    label: string;
  }

  let { entries, label }: Props = $props();
</script>

<h3>{label} ({entries.length})</h3>

{#if entries.length === 0}
  <p class="empty">No {label.toLowerCase()} entries found.</p>
{:else}
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Key</th>
          <th>Value</th>
          <th>Size</th>
        </tr>
      </thead>
      <tbody>
        {#each entries as entry (entry.key)}
          <tr>
            <td class="key">{entry.key}</td>
            <td class="value" title={entry.value}>{entry.value}</td>
            <td class="size">{entry.size} B</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
  h3 {
    margin: 12px 0 4px;
    font-size: 13px;
    color: #a0a0c0;
  }
  .table-wrap {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }
  th, td {
    text-align: left;
    padding: 4px 8px;
    border-bottom: 1px solid #333;
    white-space: nowrap;
  }
  th {
    background: #1a1a2e;
    color: #a0a0c0;
    font-weight: 600;
    position: sticky;
    top: 0;
  }
  td.value {
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  td.key {
    font-weight: 500;
    color: #7eb8da;
  }
  td.size {
    color: #888;
    text-align: right;
  }
  .empty {
    color: #888;
    padding: 8px 0;
  }
</style>
