# Image Comments

Leave comments on an image, like in a design tool. Click anywhere to pin a thread to that exact spot, then pan, zoom, reply and drag pins around. Everyone on the same board sees changes live.

Built with Next.js, TypeScript, [Liveblocks](https://liveblocks.io), dnd-kit and Tailwind CSS.

**About the starter code.** This is based on Liveblocks' [canvas comments example](https://github.com/liveblocks/liveblocks/tree/main/examples/nextjs-comments-canvas), but set up as a new project instead of a clone. It keeps the example's approach: a Liveblocks token endpoint, Liveblocks' own pins and threads, dnd-kit for dragging, and positions stored with each thread. The rest had to change. The example has no image, pan or zoom, stores positions in window pixels, always opens threads to the right, and picks a new random user for every token, so people couldn't edit their own comments after a reload.

**More documentation**

- [WALKTHROUGH.md](WALKTHROUGH.md): what happens, step by step, from opening the page to a saved comment
- [ARCHITECTURE.md](ARCHITECTURE.md): how the code is organised and why
- [PLAN.md](PLAN.md): the plan, and what changed while building

## Getting started

You need Node.js 24.15+ (or 26) and a free [Liveblocks](https://liveblocks.io) account.

```bash
npm install
cp .env.example .env.local
```

Copy your **secret** key (`sk_…`) from the [Liveblocks dashboard](https://liveblocks.io/dashboard/apikeys) into `.env.local`, then:

```bash
npm run dev
```

Open <http://localhost:3000>. To try it as two people, open the same address in a private window. There is no login: each browser gets a random demo user; if both get the same one, switch in the top left corner. `/?room=any-name` opens a separate board.

The secret key is the only setting. Liveblocks also has a public key (`pk_…`), but it can't be combined with a token endpoint, which this app uses because it can limit each visitor to one board.

## Using it

| To do this               | Do this                                                     |
| ------------------------ | ----------------------------------------------------------- |
| Comment                  | Click the image, or use the button in the corner            |
| Pan                      | Drag, or scroll                                             |
| Zoom                     | Use the buttons, or Ctrl/⌘ + scroll, or pinch on a trackpad |
| Move a comment           | Drag its pin                                                |
| Edit or delete a comment | Open the thread, then the "…" menu (your own comments only) |
| Become another demo user | Click your name in the top left corner                      |
| Close a thread           | Click the image, click the pin again, or press Escape       |

## How it works

```
src/
  app/                     routes: the page and the Liveblocks token endpoint
  features/image-canvas/   pan, zoom and image loading; knows nothing about comments
  features/comments/       pins, threads, new comments and their error handling
  components/ui/           shared buttons and messages
  lib/                     environment, demo users, board names
e2e/                       browser tests
```

Rules that need no React, such as camera maths, anchors and the flip, are plain functions in `lib/` folders with unit tests beside them.

**Comments stay on their spot.** A position is stored as a fraction of the image (`x: 0.5` is always the middle), never in pixels. Pins sit in a box that always has the same size and position as the image, at `left: x%; top: y%`. The browser then keeps them in place at any zoom, and pins don't change size.

**Threads open left or right.** [`thread-side.ts`](src/features/comments/lib/thread-side.ts) opens a thread to the right if it fits before the image's right edge, and otherwise on the side with more room. On phones it opens below the pin.

**A drag is not a click.** Moving less than 4 pixels counts as a click. Liveblocks closes a thread on any press outside it, which would include the start of a pan, so [`use-interaction.ts`](src/features/comments/hooks/use-interaction.ts) decides when things close. Text you haven't sent is only discarded with Escape.

**Pins are not inside the pan area.** React events travel from a popover to its React parents. If pins were nested in the pan area, clicking inside a thread would also pan the image, so the two are siblings.

**The image comes first.** The server sends the image already sized and centred with CSS, so it shows before any app code has loaded. The comment UI, with its rich text editor, is the largest part of the code and loads right after.

**No database.** Liveblocks stores the threads. The only server code is the [Liveblocks token endpoint](src/app/api/liveblocks-auth/route.ts), which the browser calls by itself and which keeps the secret key off the client, creates a board on first use and gives access to that one board, and a small [endpoint](src/app/api/demo-user/route.ts) that switches the demo user. The page itself is a prerendered shell. Comments aren't cached, because they are live data.

## Security

- The secret key is only read on the server. The browser gets a short-lived token for one user and one board.
- Boards are private in Liveblocks, so the project's public key can't open them.
- Board names from the URL and the token request are checked against one strict pattern.
- A [content security policy](next.config.ts) limits which servers the page can talk to and stops other sites from embedding it.

## When things go wrong

| Situation                   | What happens                                               |
| --------------------------- | ---------------------------------------------------------- |
| No or wrong kind of key     | The page explains how to set it                            |
| Liveblocks refuses access   | A message with a reload button                             |
| Connection lost             | A banner; sending is paused and your text stays            |
| New comment can't be saved  | It reopens in the same spot with your text                 |
| Other change can't be saved | It is undone, with a message                               |
| Comments can't be loaded    | A message with a reload button; the image still works      |
| Image doesn't load          | A retry button; commenting is off until it works           |
| Empty comment               | Can't be sent                                              |
| Anything unexpected         | An error page with a reload button                         |
| Comment without a position  | Skipped; a position outside the image is moved to its edge |

Liveblocks doesn't report a failed save when the network drops; the new comment just disappears. [`use-create-comment.ts`](src/features/comments/hooks/use-create-comment.ts) watches for that and restores the text.

## Tests

```bash
npm test                 # unit and component tests
npm run test:coverage    # the same, with a report in coverage/index.html
npm run lint
npm run typecheck
npx playwright install --only-shell chromium   # once
npm run test:e2e         # browser tests, against a production build
```

The browser tests use the Liveblocks project from `.env.local`. Each test creates its own board and deletes it afterwards. They also hold a loading budget, measured on a slowed-down phone profile: largest paint under 2.5 s, layout shift under 0.1, and at most 260 KB of compressed JavaScript before the image can be used.

Coverage only counts the unit and component tests, and fails below 80% of lines, statements and branches or 70% of functions. The wiring between components is left to the browser tests, so it shows up there as uncovered.

On GitHub, every pull request gets the quick checks and a build. A push to `main` runs those and the browser tests, but only if its latest commit message contains `[build]`. The browser tests get `LIVEBLOCKS_SECRET_KEY` from the `Development` environment.

## Known limits

- There are demo users instead of accounts. Anyone with the link can comment and move pins, and can switch to any demo user. Anyone can also create boards, without a rate limit. Real use needs a proper login, checked in the token endpoint.
- Liveblocks can serve a list of threads that is about ten seconds old. If you open a board, comment and reload within that time, the comment is saved but may take another reload to show.
- If the network drops while you send a _reply_, you get a message but have to type it again. Only new comments restore their text.
- A pin can't be moved in the moment before its new comment is saved. The move is undone, with a message.
- Touch screens zoom with the buttons, not by pinching.
- Each board shows the same sample image.
- Tested in Chromium and Firefox, not in Safari.

## AI usage

I used **Claude Code** (Claude Opus 5.6) to research the current Next.js and Liveblocks docs, plan the architecture, write most of the code, tests and documentation, and draft `RESPONSE.md`. I chose the stack and approved the plan before any code was written.

What it got wrong, and what changed:

- **New boards were broken.** It assumed Liveblocks creates a board early enough when you connect. In the browser, the first request for a new board's threads failed, and commenting then stayed disabled. The token endpoint now creates the board first.
- **Threads wouldn't open after posting.** The check for unsent text still looked at the composer that had just closed, because Liveblocks never clears that reference. It now ignores composers that are no longer on the page.
- **Typing too early lost text.** Clicking the image before the app had connected to Liveblocks opened a read-only editor. The editor now opens once it is connected.
- **ESLint 10 was the wrong choice.** Next.js' lint plugins only support version 9, so the project uses that.

- **Busy boards missed comments.** It used Liveblocks' thread list without noticing that it stops at 50. A board with 60 comments showed 52 pins. All pages are loaded now.
- **Some styles did nothing.** Liveblocks' stylesheet overrode the Tailwind classes that dim resolved pins and let you drag a pin with a finger. The classes were there, so the code looked right.

Except for the ESLint version, unit tests passed in all of these cases. They only showed up in a real browser, which is why the browser tests cover these flows.

## Credits

The Liveblocks token endpoint and use of Liveblocks' components started from their [canvas comments example](https://github.com/liveblocks/liveblocks/tree/main/examples/nextjs-comments-canvas) (Apache 2.0). The sample image is original and its data is made up.
