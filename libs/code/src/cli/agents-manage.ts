import { listAgents, createAgent, resetAgent, deleteAgent } from "../agents/store.js";
import { CLI_NAME } from "./constants.js";

function parseFlag(args: string[], name: string): string | undefined {
  const idx = args.indexOf(name);
  if (idx === -1) return undefined;
  const value = args[idx + 1];
  if (!value || value.startsWith("-")) return undefined;
  return value;
}

function agentNameFromArgs(
  args: string[],
  options: { allowPositional?: boolean } = {},
): string {
  const fromFlag = parseFlag(args, "--agent");
  if (fromFlag) return fromFlag;

  if (options.allowPositional) {
    const positional = args.find((a) => !a.startsWith("-"));
    if (positional) return positional;
  }

  console.error(`Missing --agent <name>`);
  process.exit(1);
}

export async function runAgentsManage(
  subcommand: string,
  args: string[],
): Promise<void> {
  switch (subcommand) {
    case "list":
    case "ls": {
      const agents = await listAgents();
      if (agents.length === 0) {
        console.log("No agents found.");
        console.log(`Create one with: ${CLI_NAME} agents create <name>`);
        return;
      }
      console.log("\nAvailable agents:\n");
      for (const a of agents) {
        const tags = [
          a.isDefault ? "(default profile)" : "",
          a.hasAgentsMd ? "" : "(incomplete)",
        ]
          .filter(Boolean)
          .join(" ");
        console.log(`  • ${a.name}${tags ? ` ${tags}` : ""}`);
        console.log(`    ${a.path}`);
      }
      console.log("");
      return;
    }
    case "create": {
      const name = agentNameFromArgs(args, { allowPositional: true });
      const dir = await createAgent(name, { force: args.includes("--force") });
      console.log(`Created agent: ${name}`);
      console.log(`Location: ${dir}`);
      return;
    }
    case "reset": {
      const name = agentNameFromArgs(args);
      await resetAgent(name, {
        sourceAgent: parseFlag(args, "--target") ?? parseFlag(args, "--from"),
        dryRun: args.includes("--dry-run"),
      });
      return;
    }
    case "delete": {
      const name = agentNameFromArgs(args);
      if (args.includes("--dry-run")) {
        console.log(`Would delete agent: ${name}`);
        console.log("No changes made.");
        return;
      }
      await deleteAgent(name);
      return;
    }
    default:
      console.error(
        `Usage: ${CLI_NAME} agents list | create <name> | reset --agent <name> | delete --agent <name>`,
      );
      process.exit(1);
  }
}
