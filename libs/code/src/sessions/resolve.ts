import type { SessionRecord } from "./types.js";
import type { ISessionStore } from "./store-types.js";

/**
 * Resolve a session by full id, or by unique id prefix (first 8+ chars).
 * When sessionId is omitted, returns the most recently updated session.
 */
export async function resolveSessionRecord(
  store: ISessionStore,
  sessionId?: string,
): Promise<SessionRecord | undefined> {
  if (!sessionId) {
    return store.latest();
  }

  const exact = await store.get(sessionId);
  if (exact) return exact;

  const all = await store.list();
  const matches = all.filter((s) => s.sessionId.startsWith(sessionId));
  if (matches.length === 1) return matches[0];
  return undefined;
}
