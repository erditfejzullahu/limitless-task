# Walkthrough

This follows the app from opening the page to a saved comment, in the order things happen. Then it shows the order it was built in. For setup, tests and known limits, see the [README](README.md).

**The short version:** the page shows an image. The browser asks our server for a Liveblocks token, and the server decides which demo user you are and remembers it in a cookie. From then on the browser talks to Liveblocks directly. Each comment thread is stored there with its position on the image, as two numbers between 0 and 1.

## What is stored where

| What                                     | Where                                 | How long                             |
| ---------------------------------------- | ------------------------------------- | ------------------------------------ |
| Comments, replies and pin positions      | Liveblocks                            | Until deleted                        |
| Which demo user you are                  | The `image-comments-user` cookie      | A year, renewed with every token     |
| The list of demo users                   | [`users.ts`](src/lib/users.ts)        | Part of the code                     |
| The Liveblocks secret key                | `LIVEBLOCKS_SECRET_KEY` on the server | Never sent to the browser            |
| The Liveblocks token                     | The browser's memory                  | An hour, then a new one is requested |
| Pan, zoom, open thread, text being typed | React state and Liveblocks' editor    | Until you reload                     |

There is no database of our own, and no login.

## What happens, step by step

### 1. The page opens

[`page.tsx`](src/app/page.tsx) runs on the server and does three things:

1. It reads the board name from `?room=`. Without one, the board is `portfolio`. A name can only have lowercase letters, numbers and dashes, up to 64 characters. Anything else shows the "page doesn't exist" message.
2. It adds a prefix, so `portfolio` becomes the Liveblocks room `image-comments:portfolio`. The rules are in [`rooms.ts`](src/lib/rooms.ts).
3. It checks that there is a secret key. If not, it shows setup instructions instead of the board.

The image is sized and centred with CSS, so it is in place before the app's JavaScript has loaded. Liveblocks' comment UI is the largest part of the code and is loaded separately.

### 2. The browser gets a token

Liveblocks needs to know who is connecting, but the secret key must stay on the server. So the browser asks our server for a temporary token. The Liveblocks client does this by itself, because [`comments-provider.tsx`](src/features/comments/components/comments-provider.tsx) sets `authEndpoint`.

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Our server
    participant L as Liveblocks
    B->>S: POST /api/liveblocks-auth (room name, cookie if there is one)
    S->>S: Check the room name, find or pick the user
    S->>L: Create the room if it doesn't exist
    S->>L: Ask for a token (secret key, user, this room)
    L-->>S: Token
    S-->>B: Token, and the cookie
    B->>L: Connect and load the threads with the token
```

On the server, [`liveblocks-auth/route.ts`](src/app/api/liveblocks-auth/route.ts) goes through these steps:

1. **Check the key and the room name.** The room name comes from the browser, so it is checked again here.
2. **Find the user.** It reads the cookie and looks the ID up in the list of demo users. With no cookie, or an unknown ID, it picks one of the eight at random.
3. **Create the room if needed.** The room is private, so only a token from this endpoint opens it.
4. **Ask for a token** for this user and this one room.
5. **Set the cookie and return the token.**

If Liveblocks rejects the key, the endpoint answers `403`, which makes the client stop and the page show a reload button. If Liveblocks can't be reached, it answers `503`, and the client tries again.

### 3. The cookie remembers who you are

[`user-cookie.ts`](src/lib/user-cookie.ts) reads and writes it. It looks like this:

```
image-comments-user=user-3; Path=/; Max-Age=31536000; HttpOnly; SameSite=lax
```

- It only holds the ID of a demo user, not a name or a secret.
- `HttpOnly` means JavaScript on the page can't read it. The page learns who you are from Liveblocks instead.
- `Secure` is added when the site runs on HTTPS.

**Why it's needed:** Liveblocks only offers "edit" and "delete" on comments with your own user ID. With a new random user on every visit, you couldn't edit your own comments after a reload.

**What it isn't:** protection. The cookie isn't signed, and anyone can become any demo user from the menu anyway. A real app would check a login session at step 2.2 and leave the rest as it is.

### 4. IDs become names

Liveblocks stores only the user's ID with a comment, such as `user-3`. The names come from [`users.ts`](src/lib/users.ts), a fixed list of eight people (`user-0` to `user-7`):

- **Showing an author:** Liveblocks calls `resolveUsers` with the IDs it needs, and `findUser` returns the names.
- **Mentioning someone:** when you type `@em`, Liveblocks calls `resolveMentionSuggestions`. `searchUsers` returns everyone whose name contains that text, ignoring capitals.
- **Your own name** in the top left corner comes from the token, through Liveblocks' `useSelf`.

The list is part of the browser code, so the first two need no request. In a real app they would ask a user database.

### 5. Switching to another user

[`user-switcher.tsx`](src/features/comments/components/user-switcher.tsx) is a plain HTML form:

1. Choosing a name sends the user ID and room to [`/api/demo-user`](src/app/api/demo-user/route.ts).
2. The server checks both, sets the cookie and redirects back to the same board.
3. The page loads again and asks for a token (step 2). The cookie now names the new user.

The full reload is on purpose. The browser warns you first if you have unsent text, and if you stay, nothing has changed yet.

### 6. The threads load and become pins

1. [`use-all-threads.ts`](src/features/comments/hooks/use-all-threads.ts) loads the board's threads. Liveblocks sends 50 at a time, so it keeps asking until it has them all.
2. Each thread has an `x` and a `y`. [`anchor.ts`](src/features/comments/lib/anchor.ts) checks them: a thread without a usable position is skipped, and one outside the image is moved to its edge.
3. [`thread-pin.tsx`](src/features/comments/components/thread-pin.tsx) draws a pin at `left: x%; top: y%`, in a box that always has the same size and position as the image.

Pins appear once the image has loaded. Until then there is nothing to pin them to.

### 7. Panning and zooming

[`use-camera.ts`](src/features/image-canvas/hooks/use-camera.ts) keeps three numbers: where the image's top left corner is (`x`, `y`) and its zoom (`scale`). The maths is in [`camera.ts`](src/features/image-canvas/lib/camera.ts).

- **Pan:** dragging or scrolling changes `x` and `y`. At least 80 pixels of the image stay on screen, so you can't lose it.
- **Zoom:** goes from 25% to 400%. With Ctrl/⌘ and scroll, the point under the cursor stays where it is. The buttons zoom around the middle of the screen.

The pins need no code of their own here. Their box moves and grows with the image, and their positions are percentages of it.

### 8. Adding a comment

1. **You click the image.** Moving less than 4 pixels counts as a click, more is a drag.
2. **The click becomes a position.** `toImagePosition` turns pixels into fractions. On an image shown 400 pixels wide, a click 100 pixels from its left edge gives `x = 0.25`. That is the same spot at any zoom and on any screen.
3. **The composer opens there.** [`use-interaction.ts`](src/features/comments/hooks/use-interaction.ts) allows one open thing at a time: a new comment or a thread. If something is already open, the click closes it instead. If you have unsent text, the click does nothing.
4. **You send it.** [`use-create-comment.ts`](src/features/comments/hooks/use-create-comment.ts) creates a thread with your text and the position. The pin shows right away, before it is saved.
5. **Liveblocks saves it** and updates everyone else on the board.

**If saving fails,** Liveblocks removes the pin again, and doesn't always report an error. So the hook keeps a copy of every unsaved comment. If its thread disappears before it was saved, the composer opens again in the same spot with your text.

### 9. Opening a thread

Clicking a pin opens Liveblocks' own thread panel, with replies, reactions, editing and resolving. [`thread-side.ts`](src/features/comments/lib/thread-side.ts) picks the side:

1. On screens narrower than 640 pixels, it opens below the pin.
2. If the panel fits between the pin and the image's right edge, it opens to the right.
3. Otherwise it opens on the side with more room.

This uses the image's current size on screen, so the answer can change as you zoom.

### 10. Moving a pin

1. While you drag, only your own screen changes.
2. When you let go, [`pins-layer.tsx`](src/features/comments/components/pins-layer.tsx) turns the distance in pixels into a fraction of the image and saves the new position with the thread.
3. Everyone else sees the pin move. If saving fails, it goes back and a message explains why.

Anyone on a board can move any pin.

### 11. When the connection drops

[`use-connection.ts`](src/features/comments/hooks/use-connection.ts) follows the connection. Sending a new comment is paused as soon as it drops, but the banner only shows if that lasts a few seconds. When Liveblocks has reconnected, the banner goes away. If it gives up, the banner offers a reload. The README lists [every error and what happens](README.md#when-things-go-wrong).

## How it was built

The commits follow this order, so `git show <commit>` shows each step on its own. Most steps came with their tests.

| Step                    | What was done                                                                   | Main commits                    |
| ----------------------- | ------------------------------------------------------------------------------- | ------------------------------- |
| 1. Setup                | Next.js, Tailwind, ESLint and Vitest                                            | `1ffb048`                       |
| 2. The image            | Camera maths first, then panning and zooming. No comments yet                   | `98d3005`, `7a44b34`            |
| 3. Users and tokens     | The token endpoint and the cookie, then private rooms and one-room tokens       | `9f9688d`, `916b535`            |
| 4. Comments             | Position and left/right rules first, then clicking, opening and dragging        | `aff0fed`, `2af7436`, `c28a7ed` |
| 5. Failures and phones  | Lost connections, failed saves and small screens                                | `ff7d47d`, `6bb853e`            |
| 6. Browser tests and CI | The main flows and failures, against real Liveblocks                            | `0a04ad3`, `c8c9964`            |
| 7. Problems found later | Boards with over 50 threads, slow re-renders, resolved pins and finger dragging | `39295c1`, `77ca654`, `d835142` |
| 8. Loading and security | Image before comment UI, loading and error pages, content security policy       | `b469ee9`, `318cb02`, `40ba60f` |
| 9. User switcher        | The menu in the top left corner                                                 | `7335e49`                       |

## Check it yourself

1. **The cookie:** open the browser's developer tools and find `image-comments-user` under the site's cookies. Delete it and reload, and you get a random user again.
2. **The token request:** reload with the Network tab open and look for `liveblocks-auth`.
3. **Live updates:** open the same board in a private window. Comment in one window and watch the other.
4. **Positions:** comment on a detail, then zoom, pan and resize the window. The pin stays on it.
5. **Thread sides:** open one pin near the left edge and one near the right.
6. **Going offline:** write a comment without sending it and switch the Network tab to "Offline". Sending is paused and your text stays. Go back online, and you can send it.

## Where to start in the code

1. [`liveblocks-auth/route.ts`](src/app/api/liveblocks-auth/route.ts): nearly all of the server code.
2. [`comments-board.tsx`](src/features/comments/components/comments-board.tsx): connects all the parts.
3. [`use-interaction.ts`](src/features/comments/hooks/use-interaction.ts): what opens and closes, and when.
4. [`camera.ts`](src/features/image-canvas/lib/camera.ts) and [`anchor.ts`](src/features/comments/lib/anchor.ts): the position maths, with tests beside them.
