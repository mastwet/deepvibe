/** Options when creating a new session metadata record. */
export interface SessionCreateOptions {
  model?: string;
  /** User agent profile name (`~/.deepvibe/agents/<name>/`). */
  agent?: string;
  gitBranch?: string;
}

/** Session record schema (Phase 2). Storage under ~/.deepvibe/sessions/ */
export interface SessionRecord {
  version: 1;
  sessionId: string;
  cwd: string;
  model?: string;
  agent?: string;
  gitBranch?: string;
  /** First user message snippet for `sessions list`. */
  title?: string;
  createdAt: string;
  updatedAt: string;
}
