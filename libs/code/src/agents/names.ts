const AGENT_NAME_RE = /^[a-zA-Z0-9_\-\s]+$/;

export function validateAgentName(agentName: string): void {
  const trimmed = agentName.trim();
  if (!trimmed) {
    throw new Error("Agent name is required.");
  }
  if (!AGENT_NAME_RE.test(trimmed)) {
    throw new Error(
      `Invalid agent name: ${JSON.stringify(agentName)}. Use letters, numbers, hyphens, underscores, or spaces only.`,
    );
  }
}

export function isAgentDirEntry(name: string): boolean {
  return !name.startsWith(".");
}
