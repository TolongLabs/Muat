# Working on Muat

- Run `bun install --frozen-lockfile`, `bun run dev`, `bun run check` and `bun run build`.
  With Chromium installed, use `bun run test:e2e`. Keep unit tests next to the code.
- Match [Design](docs/DESIGN.md) and use strict TypeScript. The W1 scaffold owns the shell,
  tooling and shared UI, not `src/lib/muat/**`. Coordinate contract and scenario changes with
  their domain owners. Touch only your assigned files during parallel work.
- Create language models through `getModel()` in `src/lib/ai.ts`; don't import vendors
  elsewhere. Use `aiMode()` to label live and offline results. The fake model is a test seam,
  not a source of packing rules.
- Read server app settings through `env` in `src/lib/env.ts`, not `process.env`.
  Keep `.env.example` in sync and never commit credentials.
