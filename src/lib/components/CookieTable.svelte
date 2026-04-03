<script lang="ts">
  import type { CookieArtifact } from '$lib/types.js';

  interface Props {
    cookies: CookieArtifact[];
  }

  let { cookies }: Props = $props();
</script>

{#if cookies.length === 0}
  <p class="empty">No cookies found for this page.</p>
{:else}
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Value</th>
          <th>Domain</th>
          <th>Path</th>
          <th>Secure</th>
          <th>HttpOnly</th>
          <th>SameSite</th>
          <th>Expires</th>
        </tr>
      </thead>
      <tbody>
        {#each cookies as cookie (cookie.domain + cookie.path + cookie.name)}
          <tr>
            <td class="name">{cookie.name}</td>
            <td class="value" title={cookie.value}>{cookie.value}</td>
            <td>{cookie.domain}</td>
            <td>{cookie.path}</td>
            <td>{cookie.secure ? 'Yes' : 'No'}</td>
            <td>{cookie.httpOnly ? 'Yes' : 'No'}</td>
            <td>{cookie.sameSite}</td>
            <td>
              {#if cookie.session}
                Session
              {:else if cookie.expirationDate}
                {new Date(cookie.expirationDate * 1000).toLocaleString()}
              {:else}
                --
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}

<style>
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
    max-width: 200px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  td.name {
    font-weight: 500;
    color: #7eb8da;
  }
  .empty {
    color: #888;
    padding: 16px;
  }
</style>
