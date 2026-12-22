# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

An app for pinning live comment threads to an image: Next.js App Router, TypeScript, Liveblocks, dnd-kit, Tailwind 4. There is no database and no login.

## Commands

```bash
npm run dev                 # http://localhost:3000, needs LIVEBLOCKS_SECRET_KEY in .env.local
npm run format:check        # Prettier; `npm run format` fixes
npm run lint
npm run typecheck           # generates Next.js route types first, so don't run bare `tsc`
npm test                    # unit and component tests (Vitest, src/**/*.test.ts[x])
npm run test:coverage       # the same with coverage; CI fails below the floor in vitest.config.mts
npm run test:e2e            # browser tests (Playwright, e2e/)

npx vitest run src/features/comments/lib/anchor.test.ts               # one file
npx vitest run src/features/comments/lib/anchor.test.ts -t "<name>"   # one test
npx playwright test e2e/threads.spec.ts -g "<name>"                   # one browser test
```

- Browser tests make a production build, serve it on port 3210 and use the **real Liveblocks project** from `.env.local`. Each test creates its own `e2e-…` board and deletes it.
- They fail on any content security policy violation and hold a loading budget (`e2e/performance.spec.ts`).
- CI checks every pull request. A push to `main` only runs CI if its latest commit message contains `[build]`; only those pushes run the browser tests.

## Architecture

`src/features/image-canvas` (pan, zoom, image loading) knows nothing about comments. `src/features/comments` uses it only through its `index.ts`. Keep it that way. Rules that need no React live in `lib/` folders as pure functions with tests beside them.

**Data flow:** the Liveblocks client in the browser calls `POST /api/liveblocks-auth`. That reads or picks a demo user, creates the private room, remembers the user in a cookie and returns a token for that one room. After that the browser talks to Liveblocks directly. Threads store their position in metadata as `{ x, y }`.

`comments-board.tsx` connects everything. `use-interaction.ts` owns what is open: nothing, a new comment or one thread.

[ARCHITECTURE.md](ARCHITECTURE.md) has the reasons behind the design, [WALKTHROUGH.md](WALKTHROUGH.md) the full flow, and [PLAN.md](PLAN.md) the original plan and what changed.

## Things that break easily

- **Positions are fractions of the image (0–1), never pixels.** Convert with `toImagePosition` and `moveAnchor`.
- **The pan surface and the box holding the pins are siblings in `Stage`.** React events bubble out of popovers to React parents, so nesting pins in the surface makes clicks in a thread pan the image or start a comment.
- **Liveblocks' popovers ask to close on any press outside them.** `use-interaction.ts` decides which requests count. Don't let a popover control its own open state.
- **Create threads through `use-create-comment.ts`.** On a network failure Liveblocks removes the new thread without an error event; this hook notices and restores the text.
- **Read threads through `use-all-threads.ts`.** `useThreads` alone stops at 50.
- **`ThreadPin` is memoized.** Pass it the `thread` and a stable callback, not objects made during render. The same goes for the sensor options in `PinsLayer`.
- **The composer opens only when `useSelf` returns a user.** Before that its editor is read-only and typed text is lost.
- **`PinsLayer` and `NewComment` are loaded with `dynamic`,** which keeps Liveblocks' large UI package out of the first load. Don't import `@liveblocks/react-ui` from code that loads right away.
- **`fitStyle` (CSS) must match `fitCamera` (JavaScript),** or the image jumps when the app loads.
- **Liveblocks' stylesheet beats Tailwind classes,** because it isn't in a cascade layer. Use Tailwind's `!` suffix on Liveblocks components, or override in `globals.css`.
- **A new external server must be added to the content security policy** in `next.config.ts`.
- **Keep all `@liveblocks/*` packages on the same version.** ESLint stays on 9, because Next.js' lint plugins don't support 10.
- `agentRules` and `agentUpgrade` are off in `next.config.ts` on purpose, so `next dev` doesn't write an `AGENTS.md`.
