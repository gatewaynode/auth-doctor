<script lang="ts">
  import { headers } from '$lib/stores/headers.svelte.js';

  let requesting = $state(false);

  async function request() {
    requesting = true;
    await headers.requestPermission();
    requesting = false;
  }
</script>

{#if headers.permissionGranted === false}
  <div class="permission-gate">
    <div class="icon">&#128274;</div>
    <p class="title">Header capture requires additional permissions</p>
    <p class="detail">
      This allows Auth Doctor to observe HTTP auth headers
      (Authorization, Set-Cookie, WWW-Authenticate, etc.) on network requests.
    </p>
    <button onclick={request} disabled={requesting}>
      {requesting ? 'Requesting...' : 'Enable Header Capture'}
    </button>
  </div>
{/if}

<style>
  .permission-gate {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 32px 16px;
    text-align: center;
  }
  .icon { font-size: 32px; margin-bottom: 12px; }
  .title {
    font-size: 14px;
    color: #c0c0e0;
    margin: 0 0 8px;
    font-weight: 600;
  }
  .detail {
    font-size: 12px;
    color: #888;
    margin: 0 0 16px;
    max-width: 300px;
    line-height: 1.4;
  }
  button {
    padding: 8px 20px;
    background: #2a4a6a;
    color: #e0e0e0;
    border: 1px solid #3a5a7a;
    border-radius: 6px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 500;
  }
  button:hover { background: #3a5a7a; }
  button:disabled { opacity: 0.5; cursor: default; }
</style>
