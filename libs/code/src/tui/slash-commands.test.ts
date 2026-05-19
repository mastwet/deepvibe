import { describe, expect, it } from "vitest";
import { parseSlashCommand } from "./slash-commands.js";

describe("parseSlashCommand", () => {
  it("recognizes quit", () => {
    expect(parseSlashCommand("/quit").type).toBe("quit");
  });

  it("recognizes interrupt", () => {
    expect(parseSlashCommand("/stop").type).toBe("interrupt");
  });

  it("passes through normal text", () => {
    expect(parseSlashCommand("hello").type).toBe("pass-through");
  });

  it("clear all clears transcript", () => {
    expect(parseSlashCommand("/clear all").type).toBe("clear-transcript");
  });

  it("resume switches session", () => {
    const r = parseSlashCommand("/resume abc123");
    expect(r.type).toBe("switch-session");
    if (r.type === "switch-session") {
      expect(r.sessionId).toBe("abc123");
    }
  });

  it("new starts fresh session", () => {
    expect(parseSlashCommand("/new").type).toBe("new-session");
  });
});
