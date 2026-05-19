/** Session record schema (Phase 2). Storage under ~/.deepvibe/sessions/ */
export interface SessionRecord {
  version: 1;
  sessionId: string;
  cwd: string;
  model?: string;
  /** First user message snippet for `sessions list`. */
  title?: string;
  createdAt: string;
  updatedAt: string;
}
