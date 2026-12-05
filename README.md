# Muat

**Adaptive Bulky Load Planner.** "Muat tak?" means "will it fit?" in Malay.

At a bulky-parcel dock, the loading plan lives in the loader's head. When a
carton arrives wider than declared, the plan breaks, and what the crew learns is
lost at the end of the shift. Muat turns a loader's note, in Malay or English,
into packing rules that quote the loader's words. It replans around cartons
already strapped in, shows the crew which carton waits and why, and keeps each
van's quirks on that van for the next crew.

Built at the Sea x OpenAI Regional Codex Hackathon, Malaysia, 5 December 2026.

## Run

Use Node.js 24 (the CI version) and the Bun version pinned in `package.json`.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). Plan, Crew View and Proof are scaffold pages.

No API key is needed to run the app. For live note interpretation once it is wired up, copy
`.env.example` to `.env.local` and set `OPENAI_API_KEY`. Set `OPENAI_BASE_URL` only if you need a
custom OpenAI Responses endpoint base. `AI_MODEL` defaults to `gpt-6.2-sol`. Without a key the
model is offline; set `AI_PROVIDER=fake` to force offline mode even when a key is present.

## Check

```sh
bun run check  # ESLint, TypeScript and Vitest
bun run build  # Production build
```

On a machine with browser downloads available, run `bunx playwright install chromium` once,
then `bun run test:e2e`. The smoke suite starts its own app on port 3100 in offline mode.

## Stack

Next.js 16 App Router, React 19, strict TypeScript, Bun, Tailwind CSS 4, shadcn/ui,
next-themes, Three.js, AI SDK with OpenAI and an offline model, Vitest, and Playwright.
See [Design](docs/DESIGN.md) for typography, theme tokens and accessibility guidance.
