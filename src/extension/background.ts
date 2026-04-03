/// <reference types="chrome-types" />
import { MSG, AUTH_HEADERS, PORT_LIVE, LIVE } from '$lib/types.js';
import type {
  Message, CookieArtifact, TabInfo, StorageArtifact, StorageEntry,
  HeaderEntry, HeaderCapture, LiveMessage, TimelineEvent,
  WebAuthnEventData, AdConfig,
} from '$lib/types.js';
import { recorder } from './recording.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function adCookieFromChrome(c: chrome.cookies.Cookie): CookieArtifact {
  return {
    name: c.name,
    value: c.value,
    domain: c.domain,
    path: c.path,
    secure: c.secure,
    httpOnly: c.httpOnly,
    sameSite: c.sameSite as CookieArtifact['sameSite'],
    expirationDate: c.expirationDate,
    session: c.session,
  };
}

function adReadPageStorage(): StorageArtifact {
  function readStorage(storage: Storage): StorageEntry[] {
    const entries: StorageEntry[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key === null) continue;
      const value = storage.getItem(key) ?? '';
      entries.push({ key, value, size: key.length + value.length });
    }
    return entries;
  }
  return {
    localStorage: readStorage(window.localStorage),
    sessionStorage: readStorage(window.sessionStorage),
  };
}

// ---------------------------------------------------------------------------
// Header capture state — all prefixed to avoid bundler collisions
// ---------------------------------------------------------------------------

const AD_MAX_HEADERS_PER_TAB = 200;
const AD_MAX_WEBAUTHN_PER_TAB = 50;
const AD_CONFIG_KEY = 'ad:config';

const adHeaderBuffers = new Map<number, HeaderCapture[]>();
const adWebAuthnBuffers = new Map<number, WebAuthnEventData[]>();
const adLivePorts = new Map<chrome.runtime.Port, number>(); // port -> subscribed tabId

let adConfigCache: AdConfig | null = null;

const AD_DEFAULT_CONFIG: AdConfig = {
  ignoreDomains: [],
  customHeaders: [],
  autoRecordDomains: [],
};

async function adLoadConfig(): Promise<AdConfig> {
  if (adConfigCache) return adConfigCache;
  const result = await chrome.storage.local.get(AD_CONFIG_KEY);
  adConfigCache = (result[AD_CONFIG_KEY] as AdConfig | undefined) ?? { ...AD_DEFAULT_CONFIG };
  return adConfigCache;
}

// Invalidate cache when config changes externally
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[AD_CONFIG_KEY]) {
    adConfigCache = changes[AD_CONFIG_KEY].newValue ?? { ...AD_DEFAULT_CONFIG };
  }
});

function adFilterAuthHeaders(rawHeaders: chrome.webRequest.HttpHeader[]): HeaderEntry[] {
  const custom = adConfigCache?.customHeaders?.map(h => h.toLowerCase()) ?? [];
  return rawHeaders
    .filter(h => {
      const lower = h.name.toLowerCase();
      return AUTH_HEADERS.includes(lower as typeof AUTH_HEADERS[number]) || custom.includes(lower);
    })
    .map(h => ({ name: h.name, value: h.value ?? '' }));
}

function adIsIgnoredDomain(url: string): boolean {
  if (!adConfigCache?.ignoreDomains?.length) return false;
  try {
    const hostname = new URL(url).hostname;
    return adConfigCache.ignoreDomains.some(d =>
      hostname === d || hostname.endsWith('.' + d),
    );
  } catch {
    return false;
  }
}

function adPushHeader(capture: HeaderCapture) {
  if (adIsIgnoredDomain(capture.url)) return;
  let buf = adHeaderBuffers.get(capture.tabId);
  if (!buf) {
    buf = [];
    adHeaderBuffers.set(capture.tabId, buf);
  }
  buf.push(capture);
  if (buf.length > AD_MAX_HEADERS_PER_TAB) buf.shift();

  for (const [port, tabId] of adLivePorts) {
    if (tabId === capture.tabId) {
      port.postMessage({ type: LIVE.HEADER_CAPTURED, payload: capture });
    }
  }

  // Feed into recording if active
  if (recorder.getState() === 'recording' && recorder.getActiveTabId() === capture.tabId) {
    recorder.pushEvent({
      id: crypto.randomUUID(),
      timestamp: capture.timestamp,
      kind: 'header',
      data: capture,
    });
  }
}

function adSetupHeaderCapture() {
  chrome.webRequest.onBeforeSendHeaders.addListener(
    (details) => {
      if (details.tabId < 0) return;
      const authHeaders = adFilterAuthHeaders(details.requestHeaders ?? []);
      if (authHeaders.length === 0) return;
      adPushHeader({
        id: crypto.randomUUID(),
        url: details.url,
        method: details.method,
        tabId: details.tabId,
        timestamp: Date.now(),
        direction: 'request',
        headers: authHeaders,
      });
    },
    { urls: ['<all_urls>'] },
    ['requestHeaders'],
  );

  chrome.webRequest.onHeadersReceived.addListener(
    (details) => {
      if (details.tabId < 0) return;
      const authHeaders = adFilterAuthHeaders(details.responseHeaders ?? []);
      if (authHeaders.length === 0) return;
      adPushHeader({
        id: crypto.randomUUID(),
        url: details.url,
        method: details.method,
        tabId: details.tabId,
        timestamp: Date.now(),
        direction: 'response',
        statusCode: details.statusCode,
        headers: authHeaders,
      });
    },
    { urls: ['<all_urls>'] },
    ['responseHeaders'],
  );
}

// ---------------------------------------------------------------------------
// WebAuthn event handling
// ---------------------------------------------------------------------------

function adPushWebAuthnEvent(tabId: number, data: WebAuthnEventData) {
  let buf = adWebAuthnBuffers.get(tabId);
  if (!buf) {
    buf = [];
    adWebAuthnBuffers.set(tabId, buf);
  }
  buf.push(data);
  if (buf.length > AD_MAX_WEBAUTHN_PER_TAB) buf.shift();

  // Broadcast to live subscribers
  for (const [port, subTabId] of adLivePorts) {
    if (subTabId === tabId) {
      port.postMessage({ type: LIVE.WEBAUTHN_CAPTURED, payload: data });
    }
  }

  // Feed into recording if active
  if (recorder.getState() === 'recording' && recorder.getActiveTabId() === tabId) {
    recorder.pushEvent({
      id: crypto.randomUUID(),
      timestamp: data.timestamp,
      kind: 'webauthn',
      data,
    });
  }
}

// Auto-enable header capture if permission was previously granted
chrome.permissions.contains(
  { permissions: ['webRequest'], origins: ['<all_urls>'] },
  (granted) => { if (granted) adSetupHeaderCapture(); },
);

// ---------------------------------------------------------------------------
// Recording — broadcast callbacks + resume
// ---------------------------------------------------------------------------

recorder.onEvent = (evt: TimelineEvent) => {
  const recTabId = recorder.getActiveTabId();
  for (const [port, tabId] of adLivePorts) {
    if (tabId === recTabId) {
      port.postMessage({ type: LIVE.TIMELINE_EVENT, payload: evt });
    }
  }
};

recorder.onStateChange = (recState, recSession) => {
  for (const [port] of adLivePorts) {
    port.postMessage({
      type: LIVE.RECORDING_STATE_CHANGED,
      payload: { state: recState, session: recSession ? { id: recSession.id, startedAt: recSession.startedAt } : null },
    });
  }
};

// Resume any in-progress recording after SW restart
recorder.resume();

// Pre-load config cache so header filtering is ready
adLoadConfig();

// ---------------------------------------------------------------------------
// Cookie change watching
// ---------------------------------------------------------------------------

chrome.cookies.onChanged.addListener((changeInfo) => {
  const cookieEvt = {
    removed: changeInfo.removed,
    cookie: adCookieFromChrome(changeInfo.cookie),
    cause: changeInfo.cause,
  };
  for (const [port] of adLivePorts) {
    port.postMessage({ type: LIVE.COOKIE_CHANGED, payload: cookieEvt });
  }

  // Feed into recording if active
  if (recorder.getState() === 'recording') {
    recorder.pushEvent({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      kind: 'cookie',
      data: cookieEvt,
    });
  }
});

// ---------------------------------------------------------------------------
// Navigation tracking
// ---------------------------------------------------------------------------

chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;

  const isRecordingTab = recorder.getState() === 'recording'
    && recorder.getActiveTabId() === details.tabId;

  if (isRecordingTab) {
    recorder.pushEvent({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      kind: 'navigation',
      data: {
        url: details.url,
        transitionType: details.transitionType,
        tabId: details.tabId,
      },
    });
  }

  // Auto-record trigger for configured domains
  if (recorder.getState() !== 'recording') {
    adLoadConfig().then(cfg => {
      if (cfg.autoRecordDomains.length === 0) return;
      try {
        const hostname = new URL(details.url).hostname;
        const shouldRecord = cfg.autoRecordDomains.some(d =>
          hostname === d || hostname.endsWith('.' + d),
        );
        if (shouldRecord) {
          recorder.start(details.tabId, details.url);
        }
      } catch { /* ignore invalid URLs */ }
    });
  }

  // Skip buffer deletion during recording to preserve context
  if (!isRecordingTab) {
    adHeaderBuffers.delete(details.tabId);
    adWebAuthnBuffers.delete(details.tabId);
  }
});

// ---------------------------------------------------------------------------
// Port-based live streaming
// ---------------------------------------------------------------------------

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== PORT_LIVE) return;

  port.onMessage.addListener((msg: LiveMessage) => {
    switch (msg.type) {
      case LIVE.SUBSCRIBE: {
        const { tabId } = msg.payload as { tabId: number };
        adLivePorts.set(port, tabId);
        // Flush existing header buffer to new subscriber
        const buf = adHeaderBuffers.get(tabId) ?? [];
        for (const capture of buf) {
          port.postMessage({ type: LIVE.HEADER_CAPTURED, payload: capture });
        }
        break;
      }
      case LIVE.UNSUBSCRIBE:
        adLivePorts.delete(port);
        break;
      case LIVE.CLEAR_HEADERS: {
        const { tabId } = msg.payload as { tabId: number };
        adHeaderBuffers.delete(tabId);
        break;
      }
    }
  });

  port.onDisconnect.addListener(() => {
    adLivePorts.delete(port);
  });
});

// ---------------------------------------------------------------------------
// Request/response message handler
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener(
  (message: Message, _sender, sendResponse) => {
    switch (message.type) {
      case MSG.GET_COOKIES: {
        const { url } = message.payload as { url: string };
        chrome.cookies.getAll({ url }).then((cookies) => {
          sendResponse(cookies.map(adCookieFromChrome));
        });
        return true;
      }

      case MSG.GET_STORAGE: {
        const { tabId } = message.payload as TabInfo;
        chrome.scripting.executeScript({
          target: { tabId },
          func: adReadPageStorage,
        }).then((results) => {
          sendResponse(results[0]?.result ?? { localStorage: [], sessionStorage: [] });
        }).catch(() => {
          sendResponse({ localStorage: [], sessionStorage: [] });
        });
        return true;
      }

      case MSG.TAB_INFO: {
        const { tabId } = message.payload as { tabId: number };
        chrome.tabs.get(tabId).then((tab) => {
          sendResponse({ tabId: tab.id ?? tabId, url: tab.url ?? '' } satisfies TabInfo);
        });
        return true;
      }

      case MSG.GET_HEADERS: {
        const { tabId } = message.payload as { tabId: number };
        sendResponse(adHeaderBuffers.get(tabId) ?? []);
        return true;
      }

      case MSG.REQUEST_HEADER_PERMISSION: {
        chrome.permissions.request(
          { permissions: ['webRequest'], origins: ['<all_urls>'] },
        ).then((granted) => {
          if (granted) adSetupHeaderCapture();
          sendResponse({ granted });
        });
        return true;
      }

      case MSG.START_RECORDING: {
        const { tabId, url } = message.payload as { tabId: number; url: string };
        recorder.start(tabId, url);
        sendResponse({ ok: true, state: recorder.getState() });
        return true;
      }

      case MSG.STOP_RECORDING: {
        recorder.stop().then((meta) => {
          sendResponse({ ok: true, meta });
        });
        return true;
      }

      case MSG.GET_SESSIONS: {
        recorder.loadSessions().then((adSessions) => {
          sendResponse(adSessions);
        });
        return true;
      }

      case MSG.GET_SESSION: {
        const { id } = message.payload as { id: string };
        recorder.loadSession(id).then((adSession) => {
          sendResponse(adSession);
        });
        return true;
      }

      case MSG.DELETE_SESSION: {
        const { id } = message.payload as { id: string };
        recorder.deleteSession(id).then(() => {
          sendResponse({ ok: true });
        });
        return true;
      }

      case MSG.GET_RECORDING_STATE: {
        const adActiveSession = recorder.getActiveSession();
        sendResponse({
          state: recorder.getState(),
          session: adActiveSession
            ? { id: adActiveSession.id, startedAt: adActiveSession.startedAt, events: adActiveSession.events }
            : null,
        });
        return true;
      }

      case MSG.WEBAUTHN_EVENT: {
        const adWaPayload = message.payload as WebAuthnEventData & { tabId?: number };
        // The relay sends from a content script — _sender.tab has the tab info
        const adWaTabId = _sender.tab?.id ?? adWaPayload.tabId;
        if (adWaTabId != null && adWaTabId >= 0) {
          adPushWebAuthnEvent(adWaTabId, adWaPayload);
        }
        sendResponse({ ok: true });
        return true;
      }

      case MSG.GET_CONFIG: {
        adLoadConfig().then(cfg => sendResponse(cfg));
        return true;
      }

      case MSG.SAVE_CONFIG: {
        const adNewConfig = message.payload as AdConfig;
        adConfigCache = adNewConfig;
        chrome.storage.local.set({ [AD_CONFIG_KEY]: adNewConfig }).then(() => {
          sendResponse({ ok: true });
        });
        return true;
      }

      default:
        return false;
    }
  },
);
