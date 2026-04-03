/// <reference types="chrome-types" />
import type { Message, StorageArtifact, StorageEntry } from '$lib/types.js';

// Inlined to avoid ES module imports — content scripts are classic scripts
const GET_STORAGE = 'GET_STORAGE';

/** Read all entries from a Storage object */
function readStorage(storage: Storage): StorageEntry[] {
  const entries: StorageEntry[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key === null) continue;
    const value = storage.getItem(key) ?? '';
    entries.push({
      key,
      value,
      size: key.length + value.length,
    });
  }
  return entries;
}

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse) => {
    if (message.type === GET_STORAGE) {
      const artifact: StorageArtifact = {
        localStorage: readStorage(window.localStorage),
        sessionStorage: readStorage(window.sessionStorage),
      };
      sendResponse(artifact);
    }
    return false;
  },
);
