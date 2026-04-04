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
} from '../../src/lib/types';

interface AuthDoctorAPI {
  getCookies(url: string): Promise<CookieArtifact[]>;
  getStorage(tabId: number): Promise<StorageArtifact>;
  getHeaders(tabId: number): Promise<HeaderCapture[]>;
  getTabInfo(tabId: number): Promise<TabInfo>;
  requestHeaderPermission(): Promise<{ granted: boolean }>;
  startRecording(tabId: number, url: string): Promise<{ ok: true; state: RecordingState }>;
  stopRecording(): Promise<{ ok: true; meta: SessionMeta | null }>;
  getRecordingState(): Promise<{
    state: RecordingState;
    session: { id: string; startedAt: number; events: TimelineEvent[] } | null;
  }>;
  getSessions(): Promise<SessionMeta[]>;
  getSession(id: string): Promise<RecordedSession | null>;
  deleteSession(id: string): Promise<{ ok: true }>;
  getConfig(): Promise<AdConfig>;
  saveConfig(config: AdConfig): Promise<{ ok: true }>;
  connectLive(
    tabId: number,
    handler: (event: { type: string; payload: unknown }) => void,
  ): { disconnect: () => void };
  MSG: Record<string, string>;
  LIVE: Record<string, string>;
}

declare global {
  interface Window {
    AuthDoctor: AuthDoctorAPI;
  }
}
