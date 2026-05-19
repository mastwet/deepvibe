# Releasing `@deepvibe/code`

Manual publish steps for **v1.0.0**. Do **not** run `npm publish` from automation in this repo without explicit approval.

## Prerequisites

- Node.js ≥ 20
- Logged in to npm: `npm whoami` (must have publish rights on `@deepvibe/code`)
- Clean git tree on the release tag/branch
- `@hermes/ink` is **bundled** into `dist/` via `tsdown` `noExternal` (v1.0.1+). It is a devDependency only for local typecheck; npm publish no longer needs a registry copy of `@hermes/ink`.

## Build & verify (local)

From the monorepo root:

```bash
pnpm install
pnpm --filter @deepvibe/code build
```

From `libs/code`:

```bash
cd libs/code
node dist/cli.mjs --version          # expect 1.0.0
node dist/cli.mjs doctor             # optional: env + update check
npm pack --dry-run                   # inspect tarball file list
npm pack                             # creates deepvibe-code-1.0.0.tgz
tar -tf deepvibe-code-1.0.0.tgz | findstr dist/cli.mjs
```

Confirm the pack tarball includes `package/dist/cli.mjs` and the `deepvibe` bin links to it.

## Publish (manual only)

```bash
cd libs/code
npm publish --access public
```

`prepublishOnly` runs `pnpm build` automatically before publish.

## Post-publish smoke test

```bash
npm install -g @deepvibe/code@latest
deepvibe --version
deepvibe update --check
```

## Rollback

Unpublish is discouraged on npm. Prefer publishing a patch (e.g. `1.0.1`) with a fix.
