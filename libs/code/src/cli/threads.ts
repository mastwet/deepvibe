import {
  runSessionsCompact,
  runSessionsDelete,
  runSessionsExport,
  runSessionsList,
} from "./commands.js";
import { runSessionsResume } from "./sessions-resume.js";
import {
  parseSessionsDeleteArgs,
  parseSessionsListArgs,
} from "./sessions-list.js";

/** `threads` is an alias for `sessions` (Python `deepagents threads`). */
export async function runThreadsCommand(
  subcommand: string | undefined,
  rest: string[],
): Promise<void> {
  if (subcommand === "list" || subcommand === "ls") {
    const options = parseSessionsListArgs(rest);
    await runSessionsList(options);
    return;
  }
  if (subcommand === "resume") {
    await runSessionsResume(rest[0]);
    return;
  }
  if (subcommand === "export" && rest[0]) {
    await runSessionsExport(rest[0]);
    return;
  }
  if (subcommand === "compact" && rest[0]) {
    await runSessionsCompact(rest[0], {
      llm: rest.includes("--llm"),
      replace: rest.includes("--replace"),
    });
    return;
  }
  if (subcommand === "delete" && rest[0]) {
    const deleteOptions = parseSessionsDeleteArgs(rest.slice(1));
    await runSessionsDelete(rest[0], deleteOptions);
    return;
  }
  throw new Error("threads_usage");
}
