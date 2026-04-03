/// <reference types="chrome-types" />
import type {
  RecordingState, TimelineEvent, RecordedSession, SessionMeta,
} from '$lib/types.js';

/**
 * Recording engine — class with #private fields ensures zero variable
 * leakage into the bundled top-scope regardless of how Rollup inlines modules.
 *
 * Storage keys are prefixed with "ad:" to avoid collisions.
 */
class RecordingEngine {
  // Storage keys
  static readonly #INDEX_KEY = 'ad:session-index';
  static readonly #ACTIVE_KEY = 'ad:active-recording';
  static readonly #SESSION_PREFIX = 'ad:session:';

  // Limits
  static readonly #MAX_EVENTS = 1000;
  static readonly #MAX_SESSIONS = 10;
  static readonly #FLUSH_MS = 30_000;
  static readonly #FLUSH_THRESHOLD = 50;

  // Runtime state — all #private, invisible outside the class
  #state: RecordingState = 'idle';
  #session: RecordedSession | null = null;
  #eventsSinceFlush = 0;
  #flushTimer: ReturnType<typeof setInterval> | null = null;

  // Callbacks set by background.ts
  #onEvent: ((evt: TimelineEvent) => void) | null = null;
  #onStateChange: ((s: RecordingState, sess: RecordedSession | null) => void) | null = null;

  // ------------------------------------------------------------------
  // Callback setters
  // ------------------------------------------------------------------

  set onEvent(cb: ((evt: TimelineEvent) => void) | null) { this.#onEvent = cb; }
  set onStateChange(cb: ((s: RecordingState, sess: RecordedSession | null) => void) | null) { this.#onStateChange = cb; }

  // ------------------------------------------------------------------
  // Persistence helpers
  // ------------------------------------------------------------------

  async #flush(): Promise<void> {
    if (!this.#session) return;
    await chrome.storage.session.set({ [RecordingEngine.#ACTIVE_KEY]: this.#session });
    this.#eventsSinceFlush = 0;
  }

  async #clearSessionStorage(): Promise<void> {
    await chrome.storage.session.remove(RecordingEngine.#ACTIVE_KEY);
  }

  async #loadIndex(): Promise<SessionMeta[]> {
    const result = await chrome.storage.local.get(RecordingEngine.#INDEX_KEY);
    return (result[RecordingEngine.#INDEX_KEY] as SessionMeta[] | undefined) ?? [];
  }

  async #saveIndex(index: SessionMeta[]): Promise<void> {
    await chrome.storage.local.set({ [RecordingEngine.#INDEX_KEY]: index });
  }

  #toMeta(s: RecordedSession): SessionMeta {
    return {
      id: s.id, tabId: s.tabId, url: s.url,
      startedAt: s.startedAt, stoppedAt: s.stoppedAt,
      eventCount: s.events.length,
    };
  }

  async #pruneOldest(index: SessionMeta[]): Promise<SessionMeta[]> {
    if (index.length <= RecordingEngine.#MAX_SESSIONS) return index;
    const sorted = [...index].sort((a, b) => a.startedAt - b.startedAt);
    const toRemove = sorted.slice(0, sorted.length - RecordingEngine.#MAX_SESSIONS);
    const removeIds = new Set(toRemove.map(s => s.id));
    await chrome.storage.local.remove(
      toRemove.map(s => `${RecordingEngine.#SESSION_PREFIX}${s.id}`),
    );
    return index.filter(s => !removeIds.has(s.id));
  }

  // ------------------------------------------------------------------
  // Recording API
  // ------------------------------------------------------------------

  start(tabId: number, url: string): void {
    if (this.#state === 'recording') return;

    this.#session = {
      id: crypto.randomUUID(), tabId, url,
      startedAt: Date.now(), stoppedAt: null, events: [],
    };
    this.#state = 'recording';
    this.#eventsSinceFlush = 0;

    this.#flushTimer = setInterval(() => this.#flush(), RecordingEngine.#FLUSH_MS);
    this.#flush();
    this.#onStateChange?.(this.#state, this.#session);
  }

  async stop(): Promise<SessionMeta | null> {
    if (this.#state !== 'recording' || !this.#session) return null;

    this.#session.stoppedAt = Date.now();
    this.#state = 'idle';

    if (this.#flushTimer) {
      clearInterval(this.#flushTimer);
      this.#flushTimer = null;
    }

    const meta = this.#toMeta(this.#session);
    const storageKey = `${RecordingEngine.#SESSION_PREFIX}${this.#session.id}`;
    await chrome.storage.local.set({ [storageKey]: this.#session });

    let index = await this.#loadIndex();
    index.push(meta);
    index = await this.#pruneOldest(index);
    await this.#saveIndex(index);
    await this.#clearSessionStorage();

    const stoppedSession = this.#session;
    this.#session = null;
    this.#onStateChange?.('idle', stoppedSession);

    return meta;
  }

  pushEvent(evt: TimelineEvent): void {
    if (this.#state !== 'recording' || !this.#session) return;

    if (this.#session.events.length >= RecordingEngine.#MAX_EVENTS) {
      this.#session.events.shift();
    }
    this.#session.events.push(evt);
    this.#eventsSinceFlush++;

    this.#onEvent?.(evt);

    if (this.#eventsSinceFlush >= RecordingEngine.#FLUSH_THRESHOLD) {
      this.#flush();
    }
  }

  getState(): RecordingState { return this.#state; }

  getActiveSession(): RecordedSession | null { return this.#session; }

  getActiveTabId(): number | null { return this.#session?.tabId ?? null; }

  // ------------------------------------------------------------------
  // Session CRUD
  // ------------------------------------------------------------------

  async loadSessions(): Promise<SessionMeta[]> {
    return this.#loadIndex();
  }

  async loadSession(id: string): Promise<RecordedSession | null> {
    const key = `${RecordingEngine.#SESSION_PREFIX}${id}`;
    const result = await chrome.storage.local.get(key);
    return (result[key] as RecordedSession | undefined) ?? null;
  }

  async deleteSession(id: string): Promise<void> {
    await chrome.storage.local.remove(`${RecordingEngine.#SESSION_PREFIX}${id}`);
    const index = await this.#loadIndex();
    await this.#saveIndex(index.filter(s => s.id !== id));
  }

  // ------------------------------------------------------------------
  // SW resume — restore in-progress recording after restart
  // ------------------------------------------------------------------

  async resume(): Promise<void> {
    const result = await chrome.storage.session.get(RecordingEngine.#ACTIVE_KEY);
    const saved = result[RecordingEngine.#ACTIVE_KEY] as RecordedSession | undefined;
    if (!saved || saved.stoppedAt !== null) return;

    this.#session = saved;
    this.#state = 'recording';
    this.#eventsSinceFlush = 0;

    this.#flushTimer = setInterval(() => this.#flush(), RecordingEngine.#FLUSH_MS);
    this.#onStateChange?.(this.#state, this.#session);
  }
}

/** Singleton — the only export from this module */
export const recorder = new RecordingEngine();
