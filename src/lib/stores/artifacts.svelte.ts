import { MSG } from '$lib/types.js';
import type { CookieArtifact, StorageArtifact } from '$lib/types.js';
import { sendToBackground } from '$lib/messages.js';

/** Reactive artifact state using Svelte 5 runes */
function createArtifactStore() {
  let cookies = $state<CookieArtifact[]>([]);
  let storage = $state<StorageArtifact>({
    localStorage: [],
    sessionStorage: [],
  });
  let url = $state('');
  let loading = $state(false);
  let error = $state<string | null>(null);

  async function refresh(tabId: number) {
    loading = true;
    error = null;

    try {
      // Get tab URL first
      const tabInfo = await sendToBackground<{ tabId: number }, { tabId: number; url: string }>(
        MSG.TAB_INFO,
        { tabId },
      );
      url = tabInfo.url;

      // Fetch cookies and storage in parallel
      const [cookieResult, storageResult] = await Promise.all([
        sendToBackground<{ url: string }, CookieArtifact[]>(
          MSG.GET_COOKIES,
          { url: tabInfo.url },
        ),
        sendToBackground<{ tabId: number }, StorageArtifact>(
          MSG.GET_STORAGE,
          { tabId },
        ),
      ]);

      cookies = cookieResult;
      storage = storageResult;
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    } finally {
      loading = false;
    }
  }

  return {
    get cookies() { return cookies; },
    get storage() { return storage; },
    get url() { return url; },
    get loading() { return loading; },
    get error() { return error; },
    refresh,
  };
}

export const artifacts = createArtifactStore();
