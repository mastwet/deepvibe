import { checkForUpdates } from "./version-check.js";
import { CLI_NAME, PACKAGE_NAME } from "./constants.js";

export interface UpdateOptions {
  checkOnly?: boolean;
}

export async function runUpdate(options: UpdateOptions = {}): Promise<void> {
  const version = await checkForUpdates();
  console.log(`${CLI_NAME} ${version.current}`);

  if (version.error) {
    console.log(`Update check failed: ${version.error}`);
    process.exit(options.checkOnly ? 2 : 0);
  }

  if (!version.latest) {
    console.log("Could not determine latest version from npm.");
    process.exit(options.checkOnly ? 2 : 0);
  }

  console.log(`npm latest: ${version.latest}`);

  if (version.updateAvailable) {
    console.log(`\nUpdate available:`);
    console.log(`  pnpm add -g ${PACKAGE_NAME}@${version.latest}`);
    process.exit(options.checkOnly ? 1 : 0);
  }

  console.log("Up to date.");
  process.exit(options.checkOnly ? 0 : 0);
}
