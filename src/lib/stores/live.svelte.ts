import { PORT_LIVE, LIVE } from '$lib/types.js';
import type { LiveMessage, HeaderCapture, TimelineEvent, RecordingState, WebAuthnEventData } from '$lib/types.js';
import { headers } from './headers.svelte.js';
import { artifacts } from './artifacts.svelte.js';
import { recording } from './recording.svelte.js';

/** Manages the long-lived port for streaming live updates */
function createLiveConnection() {
  let port: chrome.runtime.Port | null = null;
  let subscribedTabId: number | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  function connect(tabId: number) {
    disconnect();
    port = chrome.runtime.connect({ name: PORT_LIVE });
    subscribedTabId = tabId;

    port.onMessage.addListener((msg: LiveMessage) => {
      switch (msg.type) {
        case LIVE.HEADER_CAPTURED:
          headers.pushCapture(msg.payload as HeaderCapture);
          break;
        case LIVE.COOKIE_CHANGED:
          // Debounce cookie re-fetch to avoid thrashing
          if (debounceTimer) clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            if (subscribedTabId !== null) {
              artifacts.refresh(subscribedTabId);
            }
          }, 300);
          break;
        case LIVE.TIMELINE_EVENT:
          recording.pushTimelineEvent(msg.payload as TimelineEvent);
          break;
        case LIVE.RECORDING_STATE_CHANGED: {
          const p = msg.payload as { state: RecordingState; session: { id: string; startedAt: number } | null };
          recording.setRecordingState(p.state, p.session ? { startedAt: p.session.startedAt } : undefined);
          break;
        }
        case LIVE.WEBAUTHN_CAPTURED:
          // WebAuthn events flow into the recording timeline when recording is active
          // (the background SW already pushes them into the recorder — we just get the live broadcast)
          break;
      }
    });

    port.onDisconnect.addListener(() => {
      port = null;
      subscribedTabId = null;
    });

    port.postMessage({ type: LIVE.SUBSCRIBE, payload: { tabId } });
  }

  function disconnect() {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (port) {
      port.postMessage({ type: LIVE.UNSUBSCRIBE, payload: {} });
      port.disconnect();
      port = null;
      subscribedTabId = null;
    }
  }

  function clearHeaders() {
    if (port && subscribedTabId !== null) {
      port.postMessage({ type: LIVE.CLEAR_HEADERS, payload: { tabId: subscribedTabId } });
      headers.clear();
    }
  }

  return { connect, disconnect, clearHeaders };
}

export const live = createLiveConnection();
