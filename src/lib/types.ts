/** Core artifact types for Auth Doctor */

export interface CookieArtifact {
  name: string;
  value: string;
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: 'strict' | 'lax' | 'unspecified' | 'no_restriction';
  expirationDate?: number;
  session: boolean;
}

export interface StorageEntry {
  key: string;
  value: string;
  size: number;
}

export interface StorageArtifact {
  localStorage: StorageEntry[];
  sessionStorage: StorageEntry[];
}

export interface Artifacts {
  cookies: CookieArtifact[];
  storage: StorageArtifact;
  url: string;
  timestamp: number;
}

/** Auth-related header names to capture */
export const AUTH_HEADERS = [
  'authorization', 'cookie', 'set-cookie',
  'www-authenticate', 'proxy-authenticate', 'proxy-authorization',
  'x-csrf-token', 'x-xsrf-token', 'x-api-key',
  'access-control-allow-credentials',
  'access-control-allow-origin',
] as const;

export interface HeaderEntry {
  name: string;
  value: string;
}

export interface HeaderCapture {
  id: string;
  url: string;
  method: string;
  tabId: number;
  timestamp: number;
  direction: 'request' | 'response';
  statusCode?: number;
  headers: HeaderEntry[];
}

export interface CookieChangeEvent {
  removed: boolean;
  cookie: CookieArtifact;
  cause: string;
}

/**
 * All wire-format string constants are prefixed with "AD:" to prevent
 * collisions with any web page code, library, or other extension.
 */

/** Port-based live streaming protocol */
export const PORT_LIVE = 'ad:live';

export const LIVE = {
  SUBSCRIBE:              'AD:SUBSCRIBE',
  UNSUBSCRIBE:            'AD:UNSUBSCRIBE',
  CLEAR_HEADERS:          'AD:CLEAR_HEADERS',
  COOKIE_CHANGED:         'AD:COOKIE_CHANGED',
  HEADER_CAPTURED:        'AD:HEADER_CAPTURED',
  TIMELINE_EVENT:         'AD:TIMELINE_EVENT',
  RECORDING_STATE_CHANGED:'AD:RECORDING_STATE_CHANGED',
  WEBAUTHN_CAPTURED:      'AD:WEBAUTHN_CAPTURED',
} as const;

export interface LiveMessage<T = unknown> {
  type: string;
  payload: T;
}

/** Message types for chrome.runtime messaging */
export const MSG = {
  GET_COOKIES:              'AD:GET_COOKIES',
  GET_STORAGE:              'AD:GET_STORAGE',
  GET_HEADERS:              'AD:GET_HEADERS',
  COOKIES_RESULT:           'AD:COOKIES_RESULT',
  STORAGE_RESULT:           'AD:STORAGE_RESULT',
  TAB_INFO:                 'AD:TAB_INFO',
  REQUEST_HEADER_PERMISSION:'AD:REQUEST_HEADER_PERMISSION',
  START_RECORDING:          'AD:START_RECORDING',
  STOP_RECORDING:           'AD:STOP_RECORDING',
  GET_SESSIONS:             'AD:GET_SESSIONS',
  GET_SESSION:              'AD:GET_SESSION',
  DELETE_SESSION:            'AD:DELETE_SESSION',
  GET_RECORDING_STATE:      'AD:GET_RECORDING_STATE',
  WEBAUTHN_EVENT:           'AD:WEBAUTHN_EVENT',
  GET_CONFIG:               'AD:GET_CONFIG',
  SAVE_CONFIG:              'AD:SAVE_CONFIG',
} as const;

export type MessageType = (typeof MSG)[keyof typeof MSG];

export interface Message<T = unknown> {
  type: MessageType;
  payload: T;
}

export interface TabInfo {
  tabId: number;
  url: string;
}

// ---------------------------------------------------------------------------
// Recording / Timeline types
// ---------------------------------------------------------------------------

export type RecordingState = 'idle' | 'recording' | 'stopped';

export interface TimelineEventBase {
  id: string;
  timestamp: number;
}

export interface TimelineHeaderEvent extends TimelineEventBase {
  kind: 'header';
  data: HeaderCapture;
}

export interface TimelineCookieEvent extends TimelineEventBase {
  kind: 'cookie';
  data: CookieChangeEvent;
}

export interface TimelineNavigationEvent extends TimelineEventBase {
  kind: 'navigation';
  data: { url: string; transitionType: string; tabId: number };
}

export interface WebAuthnEventData {
  operation: 'create' | 'get';
  rpId?: string;
  rpName?: string;
  userName?: string;
  userDisplayName?: string;
  algorithms?: number[];
  authenticatorAttachment?: string;
  residentKey?: string;
  userVerification?: string;
  attestation?: string;
  allowCredentialsCount?: number;
  extensions?: Record<string, unknown>;
  timeout?: number;
  timestamp: number;
  success: boolean;
  error?: string;
  credentialId?: string;
  credentialType?: string;
  resultAttachment?: string;
}

export interface TimelineWebAuthnEvent extends TimelineEventBase {
  kind: 'webauthn';
  data: WebAuthnEventData;
}

export type TimelineEvent =
  | TimelineHeaderEvent
  | TimelineCookieEvent
  | TimelineNavigationEvent
  | TimelineWebAuthnEvent;

export interface RecordedSession {
  id: string;
  tabId: number;
  url: string;
  startedAt: number;
  stoppedAt: number | null;
  events: TimelineEvent[];
}

export interface SessionMeta {
  id: string;
  tabId: number;
  url: string;
  startedAt: number;
  stoppedAt: number | null;
  eventCount: number;
}

// ---------------------------------------------------------------------------
// Config types
// ---------------------------------------------------------------------------

export interface AdConfig {
  ignoreDomains: string[];
  customHeaders: string[];
  autoRecordDomains: string[];
}
