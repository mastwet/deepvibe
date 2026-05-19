import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { SqliteSaver } from "@langchain/langgraph-checkpoint-sqlite";

export async function createSqliteCheckpointer(
  databasePath: string,
): Promise<SqliteSaver> {
  await mkdir(dirname(databasePath), { recursive: true });
  return SqliteSaver.fromConnString(databasePath);
}
