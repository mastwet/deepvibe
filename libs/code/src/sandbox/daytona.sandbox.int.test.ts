import { describe, expect, it } from "vitest";
import { createSandboxBackend } from "./factory.js";

const hasDaytona = Boolean(process.env.DAYTONA_API_KEY);

describe.skipIf(!hasDaytona)("daytona sandbox integration", () => {
  it("creates a daytona backend when creds are set", async () => {
    const handle = await createSandboxBackend(process.cwd(), {
      provider: "daytona",
    });
    expect(handle.provider).toBe("daytona");
    await handle.close();
  }, 120_000);
});
