import { MSG } from '$lib/types.js';
import type { HeaderCapture } from '$lib/types.js';
import { sendToBackground } from '$lib/messages.js';

/** Reactive header capture state using Svelte 5 runes */
function createHeaderStore() {
  let captures = $state<HeaderCapture[]>([]);
  let permissionGranted = $state<boolean | null>(null);
  let loading = $state(false);

  async function checkPermission(): Promise<boolean> {
    return new Promise((resolve) => {
      chrome.permissions.contains(
        { permissions: ['webRequest'], origins: ['<all_urls>'] },
        (granted) => {
          permissionGranted = granted;
          resolve(granted);
        },
      );
    });
  }

  async function requestPermission(): Promise<boolean> {
    const result = await sendToBackground<Record<string, never>, { granted: boolean }>(
      MSG.REQUEST_HEADER_PERMISSION,
      {},
    );
    permissionGranted = result.granted;
    return result.granted;
  }

  async function loadExisting(tabId: number) {
    loading = true;
    const existing = await sendToBackground<{ tabId: number }, HeaderCapture[]>(
      MSG.GET_HEADERS,
      { tabId },
    );
    captures = existing;
    loading = false;
  }

  function pushCapture(capture: HeaderCapture) {
    captures = [...captures, capture];
  }

  function clear() {
    captures = [];
  }

  return {
    get captures() { return captures; },
    get permissionGranted() { return permissionGranted; },
    get loading() { return loading; },
    checkPermission,
    requestPermission,
    loadExisting,
    pushCapture,
    clear,
  };
}

export const headers = createHeaderStore();
