import type { RecordedSession } from '$lib/types.js';

/** Export a recorded session as a JSON blob */
export function adExportSessionJson(session: RecordedSession): Blob {
  return new Blob(
    [JSON.stringify(session, null, 2)],
    { type: 'application/json' },
  );
}
