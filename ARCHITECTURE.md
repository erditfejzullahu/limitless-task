# Architecture

This explains how the code is organised and why. [WALKTHROUGH.md](WALKTHROUGH.md) follows one visit step by step, and the [README](README.md) covers setup.

## Overview

```mermaid
flowchart LR
    subgraph Browser
        Board[Comments feature] --> Canvas[Image canvas feature]
        Board --> Client[Liveblocks client]
    end
    subgraph Server[Our server]
        Page[Page]
        Auth[Token endpoint]
        Switch[Demo user endpoint]
    end
    Page -->|HTML| Board
    Client -->|asks for a token| Auth
    Board -->|switches user| Switch
    Auth -->|secret key| LB[(Liveblocks)]
    Client <-->|threads, live updates| LB
```

Our server only serves the page, hands out tokens and remembers the demo user. Comments never pass through it: the browser reads and writes them in Liveblocks directly.

## Parts and their limits

| Part                                                  | Job                                                     | Must not                                                                          |
| ----------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| [`app/`](src/app)                                     | Routes, error pages, the two endpoints                  | Hold comment or canvas logic                                                      |
| [`features/image-canvas/`](src/features/image-canvas) | Pan, zoom, image loading, turning clicks into positions | Know that comments exist                                                          |
| [`features/comments/`](src/features/comments)         | Pins, threads, new comments, connection and errors      | Reach into the canvas beyond its [`index.ts`](src/features/image-canvas/index.ts) |
| [`components/ui/`](src/components/ui)                 | Shared buttons and messages                             | Know about either feature                                                         |
| [`lib/`](src/lib)                                     | Secret key, board names, demo users, the cookie         | Import from features                                                              |

The canvas offers two things to whatever is drawn on it: a box that always matches the image, and `useImageFrame()`, which gives the image's size on screen. The comments feature needs nothing else.

Inside a feature, `lib/` has plain functions without React, `hooks/` has state and side effects, and `components/` has what you see. Most rules can therefore be tested without a browser.

These limits are a convention. No lint rule enforces them.

## Who owns which state

| State                       | Owner                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Threads and their positions | Liveblocks. The app keeps no second copy of the list                                                          |
| Pan and zoom                | A reducer in [`use-camera.ts`](src/features/image-canvas/hooks/use-camera.ts)                                 |
| What is open                | [`use-interaction.ts`](src/features/comments/hooks/use-interaction.ts): nothing, a new comment, or one thread |
| Comments not saved yet      | [`use-create-comment.ts`](src/features/comments/hooks/use-create-comment.ts), only until they are saved       |
| Who you are                 | A cookie, set by the server                                                                                   |

There is no state library. Each piece of state has one owner and few readers, so React's own tools are enough.

## Decisions

### Positions are fractions of the image

A position in pixels is only right for one zoom level and window size. `x: 0.5` is the middle at any size. Pins use it directly as a CSS percentage, in a box that is as big as the image, so the browser keeps them in place while you pan and zoom.

The box changes its real size when you zoom, instead of being scaled with a CSS transform. That is why the pins and the text in threads don't grow with the image.

### Pins are beside the pan surface, not inside it

React passes events from a popover to its React parents, wherever it is on screen. With pins inside the surface, dragging to select text in a thread would pan the image, and clicking there could start a new comment. As two sibling boxes with the same position and size, they can't affect each other.

For the same reason, panning and pin dragging each have their own dnd-kit context.

### The app decides what closes, not the popovers

Liveblocks closes a popover on any press outside it. The start of a pan or a click on a zoom button would then close your thread. `use-interaction.ts` ignores presses on the canvas and waits for a real click, which never follows a drag. It also ignores presses on messages, so dismissing an error keeps the thread open. Text you haven't sent is only thrown away with Escape.

### A token endpoint instead of a public key

Liveblocks also offers a public key, which would need no server code. The endpoint was chosen because it can:

- keep a stable user ID, so you can edit your own comments after a reload
- limit each token to one board
- keep boards private, so a token is needed to open them
- take a real login later without changing the rest of the app

The endpoint also creates the board. Without that, the browser's first request for a new board's threads fails, and commenting stays disabled.

### Failed comments are found by watching, not by an error

Liveblocks shows a new thread before it is saved and removes it if saving fails. When the network drops, it doesn't report that as an error. The app therefore remembers each new comment until it is saved. If the thread disappears first, the composer opens again with the text.

### The image first, the comment UI after it

Liveblocks' UI includes a rich text editor and is the largest part of the code. It loads separately, so the image can be seen and moved without waiting for it. The image's starting position is also written as CSS, so it doesn't jump when the app's code takes over. A browser test checks the loading time and the amount of code.

### No cached comments

The page shell is prerendered, but comments are live data, so the server neither fetches nor caches them.

## Security

- **Secret key:** read in one file, [`env.ts`](src/lib/env.ts), which can't be imported into browser code.
- **Input from the browser:** the board name and user ID are checked on the server before they are used.
- **Content security policy:** [`next.config.ts`](next.config.ts) lists the servers the page may contact.
- **No real identity:** anyone can become any demo user, and anyone with a board's link can comment and move pins. This is a demo decision, not something to put into production.

## Tests

| Level              | What it covers                                                     | Where           |
| ------------------ | ------------------------------------------------------------------ | --------------- |
| Unit and component | Position maths, thread side, what opens and closes, both endpoints | Beside the code |
| Browser            | Real clicks and drags, two users at once, failed saves, loading    | [`e2e/`](e2e)   |

Browser tests run a production build against real Liveblocks. They are slower, but most bugs found while building this only appeared there, because they came from how Liveblocks and the browser really behave.

## Where to change things

| To do this                        | Start here                                                                                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Add a real login                  | The user lookup in [`liveblocks-auth/route.ts`](src/app/api/liveblocks-auth/route.ts), then the names in [`comments-provider.tsx`](src/features/comments/components/comments-provider.tsx) |
| Use another image for each board  | `IMAGE` in [`page.tsx`](src/app/page.tsx). The canvas takes any image with a known size                                                                                                    |
| Change which side threads open on | [`thread-side.ts`](src/features/comments/lib/thread-side.ts)                                                                                                                               |
| Change zoom limits                | [`camera.ts`](src/features/image-canvas/lib/camera.ts)                                                                                                                                     |
| Store more with each thread       | `ThreadMetadata` in [`liveblocks.config.ts`](liveblocks.config.ts)                                                                                                                         |
| Show a new error message          | [`error-messages.ts`](src/features/comments/lib/error-messages.ts)                                                                                                                         |
