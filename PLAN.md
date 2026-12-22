# Plan

This is a shorter version of the plan written before the code, updated with what changed on the way. [ARCHITECTURE.md](ARCHITECTURE.md) describes the result.

## Goal

Click anywhere on an image to leave a comment, and have it stay on that exact spot. You can pan, zoom, reply, edit your own comments and drag pins, and everyone on the board sees it live.

**What matters most**

1. A comment never drifts from its spot, at any zoom, pan or window size.
2. Text you typed is not lost when something fails.

**Left out on purpose:** real accounts, a database, more than one image, and pinch zoom on touch screens.

## Choices made before starting

| Choice                              | Reason                                                                  |
| ----------------------------------- | ----------------------------------------------------------------------- |
| Next.js App Router and TypeScript   | The page and the server endpoints in one project                        |
| Liveblocks for comments             | Threads, replies, editing, mentions and live updates are ready to use   |
| `@dnd-kit/core` for dragging        | Used by the Liveblocks example; its successor wasn't at version 1.0 yet |
| No state library or database        | Liveblocks holds the threads, and little other state is left            |
| Positions as fractions of the image | Correct at every size without recalculating                             |
| An original SVG as the sample image | Sharp at every zoom, and no rights or real data to worry about          |

## Steps

All steps are done.

- [x] **1. Setup:** Next.js, Tailwind, ESLint, Prettier and tests
- [x] **2. Canvas:** sample image, camera maths, panning, zooming, and a retry if the image fails
- [x] **3. Liveblocks:** secret key check, demo users, boards and the token endpoint
- [x] **4. Comments:** click to comment, pins, threads, and rules for what opens and closes
- [x] **5. Thread side and pin dragging**
- [x] **6. Error handling:** connection banner, messages, and restoring text that wasn't saved
- [x] **7. Phones, touch and keyboard**
- [x] **8. Browser tests and CI**
- [x] **9. Documentation**

The position maths and the thread side rule were written and tested before the components that use them.

## What changed along the way

| Planned                                         | What happened                                                                 | Why                                                                       |
| ----------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| The token endpoint only hands out tokens        | It also creates the board                                                     | The first request for a new board's threads failed                        |
| A token works for all of the app's boards       | A token works for one board                                                   | It only needs access to the board you opened                              |
| Load the threads with one Liveblocks hook       | Keep loading until there are no more                                          | Liveblocks sends 50 at a time, so busy boards missed comments             |
| Open the composer right after a click           | Wait until the app is connected                                               | Text typed before that was lost                                           |
| Load all code together                          | Show the image first, load the comment UI after it, and test the loading time | The comment UI is the largest part of the code                            |
| One random demo user per browser                | A menu to switch user                                                         | It is easier to try the app as different people                           |
| Run browser tests whenever the key is available | Run them only on `main`, for commits marked `[build]`                         | The key stays limited to `main`, and small changes don't start a full run |
| Not in the plan                                 | A content security policy                                                     | It limits which servers the page can contact                              |

## How each step was checked

- Lint, types and unit tests.
- **Positions:** a pin is within a pixel of where you clicked, after zooming, panning and resizing.
- **Clicks and drags:** a drag never starts a comment, and panning never closes a thread.
- **Failures:** saves that fail, a lost connection, a broken image and a refused token.
- **Two people:** changes by one show up for the other.

## If this became a real product

These are ideas, not started. The order is by how much they matter:

1. **Real login.** Replace the demo users in the token endpoint. Everything else about access depends on this.
2. **Rules for who can do what:** who can open a board, and who can move other people's pins.
3. **A rate limit** on the token endpoint, because every new board name creates a board.
4. **An image for each board,** with uploading.
5. **Restore replies too** when the network drops. Today only new comments get their text back.
6. **Pinch zoom** on touch screens.
7. **Browser tests in Safari and Firefox.** The automatic tests only use Chromium.
