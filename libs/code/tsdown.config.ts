import { defineConfig } from "tsdown";

const external = (id: string) =>
  !id.startsWith(".") && !id.startsWith("/") && !/^[A-Za-z]:[\\/]/.test(id);

export default defineConfig([
  {
    entry: ["./src/index.ts", "./src/cli.ts"],
    format: ["esm"],
    dts: true,
    clean: true,
    sourcemap: true,
    outDir: "dist",
    platform: "node",
    external,
    noExternal: [/^@hermes\/ink$/],
  },
]);
