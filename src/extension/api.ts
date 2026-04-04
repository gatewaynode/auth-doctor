/// <reference types="chrome-types" />

/**
 * Exposes window.AuthDoctor for programmatic access from Playwright.
 *
 * Usage from Playwright:
 *   const apiPage = await context.newPage();
 *   await apiPage.goto(`chrome-extension://${extensionId}/api.html`);
 *   const cookies = await apiPage.evaluate(() => window.AuthDoctor.getCookies('https://example.com'));
 */

import { MSG, PORT_LIVE, LIVE } from '$lib/types.js';
import type {
  CookieArtifact,
  StorageArtifact,
  HeaderCapture,
  TabInfo,
  RecordingState,
  RecordedSession,
  SessionMeta,
  AdConfig,
  TimelineEvent,
  LiveMessage,
  WebAuthnEventData,
  MessageType,
} from '$lib/types.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function send<T, R>(type: MessageType, payload: T): Promise<R> {
  return chrome.runtime.sendMessage({ type, payload });
}

// ---------------------------------------------------------------------------
// Live event subscription
// ---------------------------------------------------------------------------

export interface LiveSubscription {
  /** Unsubscribe and disconnect the port */
  disconnect: () => void;
}

type LiveHandler = (event: { type: string; payload: unknown }) => void;

function connectLive(tabId: number, handler: LiveHandler): LiveSubscription {
  const port = chrome.runtime.connect({ name: PORT_LIVE });

  port.onMessage.addListener((msg: LiveMessage) => {
    handler({ type: msg.type, payload: msg.payload });
  });

  port.postMessage({ type: LIVE.SUBSCRIBE, payload: { tabId } });

  return {
    disconnect() {
      port.postMessage({ type: LIVE.UNSUBSCRIBE, payload: { tabId } });
      port.disconnect();
    },
  };
}

// ---------------------------------------------------------------------------
// AuthDoctor API object
// ---------------------------------------------------------------------------

const AuthDoctor = {
  // -- Artifacts --

  async getCookies(url: string): Promise<CookieArtifact[]> {
    return send(MSG.GET_COOKIES, { url });
  },

  async getStorage(tabId: number): Promise<StorageArtifact> {
    return send(MSG.GET_STORAGE, { tabId });
  },

  async getHeaders(tabId: number): Promise<HeaderCapture[]> {
    return send(MSG.GET_HEADERS, { tabId });
  },

  async getTabInfo(tabId: number): Promise<TabInfo> {
    return send(MSG.TAB_INFO, { tabId });
  },

  // -- Permissions --

  async requestHeaderPermission(): Promise<{ granted: boolean }> {
    return send(MSG.REQUEST_HEADER_PERMISSION, {});
  },

  // -- Recording --

  async startRecording(
    tabId: number,
    url: string,
  ): Promise<{ ok: true; state: RecordingState }> {
    return send(MSG.START_RECORDING, { tabId, url });
  },

  async stopRecording(): Promise<{ ok: true; meta: SessionMeta | null }> {
    return send(MSG.STOP_RECORDING, {});
  },

  async getRecordingState(): Promise<{
    state: RecordingState;
    session: { id: string; startedAt: number; events: TimelineEvent[] } | null;
  }> {
    return send(MSG.GET_RECORDING_STATE, {});
  },

  // -- Sessions --

  async getSessions(): Promise<SessionMeta[]> {
    return send(MSG.GET_SESSIONS, {});
  },

  async getSession(id: string): Promise<RecordedSession | null> {
    return send(MSG.GET_SESSION, { id });
  },

  async deleteSession(id: string): Promise<{ ok: true }> {
    return send(MSG.DELETE_SESSION, { id });
  },

  // -- Config --

  async getConfig(): Promise<AdConfig> {
    return send(MSG.GET_CONFIG, {});
  },

  async saveConfig(config: AdConfig): Promise<{ ok: true }> {
    return send(MSG.SAVE_CONFIG, config);
  },

  // -- Live streaming --

  /**
   * Subscribe to live events for a tab. Returns an object with `disconnect()`.
   * The handler receives objects like `{ type: 'AD:HEADER_CAPTURED', payload: {...} }`.
   */
  connectLive,

  // -- Constants (useful for Playwright assertions) --

  MSG,
  LIVE,
} as const;

// Expose on window for Playwright page.evaluate() access
(window as unknown as Record<string, unknown>).AuthDoctor = AuthDoctor;

// Signal that the API is ready
document.dispatchEvent(new Event('authdoctor:ready'));
