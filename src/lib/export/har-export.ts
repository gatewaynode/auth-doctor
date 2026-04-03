import type { RecordedSession, TimelineHeaderEvent, HeaderCapture } from '$lib/types.js';

/**
 * HAR 1.2 export — converts header timeline events into HAR format.
 * Only header events are included; cookies/navigation/webauthn are skipped
 * since HAR is specifically an HTTP archive format.
 */

interface HarHeader { name: string; value: string }
interface HarEntry {
  startedDateTime: string;
  time: number;
  request: {
    method: string;
    url: string;
    httpVersion: string;
    headers: HarHeader[];
    queryString: never[];
    cookies: never[];
    headersSize: number;
    bodySize: number;
  };
  response: {
    status: number;
    statusText: string;
    httpVersion: string;
    headers: HarHeader[];
    cookies: never[];
    content: { size: number; mimeType: string };
    redirectURL: string;
    headersSize: number;
    bodySize: number;
  };
  cache: Record<string, never>;
  timings: { send: number; wait: number; receive: number };
}

const AD_PAIR_WINDOW_MS = 5000;

/** Group request/response header captures by URL + time proximity */
function adPairCaptures(headerEvents: TimelineHeaderEvent[]): HarEntry[] {
  const requests = headerEvents.filter(e => e.data.direction === 'request');
  const responses = headerEvents.filter(e => e.data.direction === 'response');
  const usedResponses = new Set<string>();
  const entries: HarEntry[] = [];

  for (const req of requests) {
    const reqData = req.data;
    // Find closest response for same URL
    let bestResp: HeaderCapture | null = null;
    let bestDelta = Infinity;

    for (const resp of responses) {
      if (usedResponses.has(resp.id)) continue;
      if (resp.data.url !== reqData.url) continue;
      const delta = resp.data.timestamp - reqData.timestamp;
      if (delta >= 0 && delta < AD_PAIR_WINDOW_MS && delta < bestDelta) {
        bestResp = resp.data;
        bestDelta = delta;
        usedResponses.add(resp.id);
      }
    }

    entries.push(adBuildHarEntry(reqData, bestResp, bestDelta === Infinity ? 0 : bestDelta));
  }

  // Add unpaired responses
  for (const resp of responses) {
    if (usedResponses.has(resp.id)) continue;
    entries.push(adBuildHarEntry(null, resp.data, 0));
  }

  return entries.sort((a, b) =>
    new Date(a.startedDateTime).getTime() - new Date(b.startedDateTime).getTime(),
  );
}

function adBuildHarEntry(
  req: HeaderCapture | null,
  resp: HeaderCapture | null,
  time: number,
): HarEntry {
  const ts = req?.timestamp ?? resp?.timestamp ?? Date.now();
  return {
    startedDateTime: new Date(ts).toISOString(),
    time,
    request: {
      method: req?.method ?? resp?.method ?? 'GET',
      url: req?.url ?? resp?.url ?? '',
      httpVersion: 'HTTP/1.1',
      headers: (req?.headers ?? []).map(h => ({ name: h.name, value: h.value })),
      queryString: [],
      cookies: [],
      headersSize: -1,
      bodySize: -1,
    },
    response: {
      status: resp?.statusCode ?? 0,
      statusText: '',
      httpVersion: 'HTTP/1.1',
      headers: (resp?.headers ?? []).map(h => ({ name: h.name, value: h.value })),
      cookies: [],
      content: { size: 0, mimeType: '' },
      redirectURL: '',
      headersSize: -1,
      bodySize: -1,
    },
    cache: {},
    timings: { send: 0, wait: time, receive: 0 },
  };
}

/** Export a recorded session as a HAR 1.2 blob */
export function adExportSessionHar(session: RecordedSession): Blob {
  const headerEvents = session.events.filter(
    (e): e is TimelineHeaderEvent => e.kind === 'header',
  );

  const har = {
    log: {
      version: '1.2',
      creator: { name: 'Auth Doctor', version: '0.2.0' },
      entries: adPairCaptures(headerEvents),
    },
  };

  return new Blob(
    [JSON.stringify(har, null, 2)],
    { type: 'application/json' },
  );
}
