export interface TaskToolArgs {
  subagentType?: string;
  description?: string;
  prompt?: string;
}

export function parseTaskToolArgs(args: unknown): TaskToolArgs {
  if (!args || typeof args !== "object") return {};
  const record = args as Record<string, unknown>;
  return {
    subagentType:
      typeof record.subagent_type === "string"
        ? record.subagent_type
        : typeof record.subagentType === "string"
          ? record.subagentType
          : undefined,
    description:
      typeof record.description === "string" ? record.description : undefined,
    prompt: typeof record.prompt === "string" ? record.prompt : undefined,
  };
}
