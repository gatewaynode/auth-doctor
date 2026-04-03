import { MSG } from '$lib/types.js';
import type { RecordingState, TimelineEvent, SessionMeta, RecordedSession } from '$lib/types.js';
import { sendToBackground } from '$lib/messages.js';

/** Reactive recording state using Svelte 5 runes */
function createRecordingStore() {
  let recordingState = $state<RecordingState>('idle');
  let activeTimeline = $state<TimelineEvent[]>([]);
  let sessions = $state<SessionMeta[]>([]);
  let startedAt = $state<number | null>(null);
  let loading = $state(false);
  let loadedSession = $state<RecordedSession | null>(null);

  async function startRecording(tabId: number, url: string): Promise<void> {
    await sendToBackground<{ tabId: number; url: string }, { ok: boolean }>(
      MSG.START_RECORDING,
      { tabId, url },
    );
    recordingState = 'recording';
    startedAt = Date.now();
    activeTimeline = [];
    loadedSession = null;
  }

  async function stopRecording(): Promise<void> {
    await sendToBackground<Record<string, never>, { ok: boolean; meta: SessionMeta }>(
      MSG.STOP_RECORDING,
      {},
    );
    recordingState = 'idle';
    startedAt = null;
    // Refresh session list
    await loadSessions();
  }

  async function loadSessions(): Promise<void> {
    loading = true;
    const result = await sendToBackground<Record<string, never>, SessionMeta[]>(
      MSG.GET_SESSIONS,
      {},
    );
    sessions = result;
    loading = false;
  }

  async function loadSession(id: string): Promise<void> {
    loading = true;
    const result = await sendToBackground<{ id: string }, RecordedSession | null>(
      MSG.GET_SESSION,
      { id },
    );
    if (result) {
      activeTimeline = result.events;
      startedAt = result.startedAt;
      recordingState = 'stopped';
      loadedSession = result;
    }
    loading = false;
  }

  async function deleteSession(id: string): Promise<void> {
    await sendToBackground<{ id: string }, { ok: boolean }>(
      MSG.DELETE_SESSION,
      { id },
    );
    sessions = sessions.filter(s => s.id !== id);
  }

  function pushTimelineEvent(event: TimelineEvent): void {
    activeTimeline = [...activeTimeline, event];
  }

  function setRecordingState(state: RecordingState, sessionInfo?: { startedAt: number }): void {
    recordingState = state;
    if (state === 'idle' && !sessionInfo) {
      startedAt = null;
    }
    if (sessionInfo) {
      startedAt = sessionInfo.startedAt;
    }
  }

  /** Sync with service worker — catches up on active recording state + events after popup reopen */
  async function syncState(): Promise<void> {
    const result = await sendToBackground<
      Record<string, never>,
      { state: RecordingState; session: { id: string; startedAt: number; events: TimelineEvent[] } | null }
    >(MSG.GET_RECORDING_STATE, {});

    recordingState = result.state;
    if (result.session) {
      startedAt = result.session.startedAt;
      activeTimeline = result.session.events;
    } else {
      startedAt = null;
      activeTimeline = [];
    }
  }

  function clear(): void {
    recordingState = 'idle';
    activeTimeline = [];
    startedAt = null;
    loadedSession = null;
  }

  return {
    get recordingState() { return recordingState; },
    get activeTimeline() { return activeTimeline; },
    get sessions() { return sessions; },
    get startedAt() { return startedAt; },
    get loading() { return loading; },
    get loadedSession() { return loadedSession; },
    startRecording,
    stopRecording,
    loadSessions,
    loadSession,
    deleteSession,
    pushTimelineEvent,
    setRecordingState,
    syncState,
    clear,
  };
}

export const recording = createRecordingStore();
