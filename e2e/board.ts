import { Liveblocks } from "@liveblocks/node";
import {
  type BrowserContext,
  expect,
  type Locator,
  type Page,
  test as base,
} from "@playwright/test";
import { randomUUID } from "node:crypto";

type Position = { x: number; y: number };

/** What a user can see and do on a board. Positions are 0–1 on the image. */
export class Board {
  readonly image: Locator;
  readonly pins: Locator;
  readonly thread: Locator;
  readonly composer: Locator;
  /** The composer's text field, while it accepts input. */
  readonly editor: Locator;
  readonly send: Locator;

  constructor(
    readonly page: Page,
    readonly room: string,
  ) {
    this.image = page.getByTestId("canvas-image");
    this.pins = page.getByRole("button", { name: /^Comment by/ });
    this.thread = page.locator(".lb-floating-thread");
    this.composer = page.locator(".lb-floating-composer");
    this.editor = this.composer.getByRole("textbox");
    this.send = this.composer.locator("button[type=submit]");
  }

  /** Stores comments directly, spread over the image. */
  async seed(count: number) {
    const roomId = `image-comments:${this.room}`;
    await liveblocks().getOrCreateRoom(roomId, { defaultAccesses: [] });
    const createThread = (index: number) =>
      liveblocks().createThread({
        roomId,
        data: {
          metadata: {
            x: 0.05 + (index % 10) * 0.09,
            y: 0.05 + Math.floor(index / 10) * 0.12,
          },
          comment: {
            userId: "user-1",
            body: {
              version: 1,
              content: [{ type: "paragraph", children: [{ text: "Seeded" }] }],
            },
          },
        },
      });
    // In small groups, to stay within Liveblocks' rate limits.
    for (let start = 0; start < count; start += 10) {
      const group = Array.from({ length: Math.min(10, count - start) });
      await Promise.all(group.map((_, i) => createThread(start + i)));
    }
  }

  async open() {
    await this.page.goto(`/?room=${this.room}`);
    await expect(this.addButton).toBeEnabled();
  }

  get addButton() {
    return this.page.getByRole("button", { name: "Add comment" });
  }

  async box(locator: Locator) {
    const box = await locator.boundingBox();
    if (!box) throw new Error("Element is not visible");
    return box;
  }

  /** Screen coordinates of a position on the image. */
  async pointAt({ x, y }: Position) {
    const box = await this.box(this.image);
    return {
      x: Math.round(box.x + x * box.width),
      y: Math.round(box.y + y * box.height),
    };
  }

  async clickImage(position: Position) {
    const point = await this.pointAt(position);
    await this.page.mouse.click(point.x, point.y);
  }

  /**
   * Changes show up before they are saved. Runs `action` and waits until
   * Liveblocks has stored the result, so it's safe to reload afterwards.
   */
  async save(action: () => Promise<void>) {
    const response = this.page.waitForResponse(
      (response) =>
        response.url().includes("api.liveblocks.io/v2/c/rooms/") &&
        response.request().method() === "POST" &&
        response.ok(),
    );
    await action();
    await response;
  }

  async addComment(position: Position, text: string) {
    const count = await this.pins.count();
    await this.clickImage(position);
    await expect(this.editor).toBeFocused();
    await this.page.keyboard.type(text);
    await this.save(() => this.page.keyboard.press("Enter"));
    await expect(this.pins).toHaveCount(count + 1);
    await expect(this.editor).toBeHidden();
  }

  /** A message shown to the user. Next.js has a hidden alert of its own. */
  alert(text: string) {
    return this.page.getByRole("alert").filter({ hasText: text });
  }

  /** Where a pin points, as a position on the image. */
  async anchorOf(pin: Locator): Promise<Position> {
    const [pinBox, image] = [await this.box(pin), await this.box(this.image)];
    return {
      x: (pinBox.x - image.x) / image.width,
      y: (pinBox.y - image.y) / image.height,
    };
  }

  /** Checks that a pin's tip is within a pixel of a position on the image. */
  async expectPinAt(pin: Locator, position: Position) {
    await expect(async () => {
      const [pinBox, image] = [await this.box(pin), await this.box(this.image)];
      const offX = pinBox.x - (image.x + position.x * image.width);
      const offY = pinBox.y - (image.y + position.y * image.height);
      expect(Math.abs(offX)).toBeLessThanOrEqual(1);
      expect(Math.abs(offY)).toBeLessThanOrEqual(1);
    }).toPass({ timeout: 5_000 });
  }

  async drag(from: Position, by: { x: number; y: number }) {
    const { mouse } = this.page;
    await mouse.move(from.x, from.y);
    await mouse.down();
    await mouse.move(from.x + by.x, from.y + by.y, { steps: 8 });
    await mouse.up();
  }

  /** Drags with a finger. Playwright itself can only tap. */
  async touchDrag(from: Position, by: { x: number; y: number }) {
    const devtools = await this.page.context().newCDPSession(this.page);
    const send = (type: "touchStart" | "touchMove" | "touchEnd", step = 0) =>
      devtools.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          type === "touchEnd"
            ? []
            : [{ x: from.x + by.x * step, y: from.y + by.y * step }],
      });
    await send("touchStart");
    for (let i = 1; i <= 8; i++) await send("touchMove", i / 8);
    // A drop lands where the dragged item was last drawn, so let it be drawn.
    await this.page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve)),
    );
    await send("touchEnd");
  }

  async zoom(direction: "in" | "out", times: number) {
    const button = this.page.getByRole("button", { name: `Zoom ${direction}` });
    for (let i = 0; i < times; i++) await button.click();
  }

  /**
   * Reloads until `check` passes. Liveblocks may serve a list of threads that
   * is some ten seconds old, so the first reload can still show the old state.
   */
  async reloadUntil(check: () => Promise<void>) {
    await expect(async () => {
      await this.page.reload();
      await expect(this.pins.first()).toBeVisible({ timeout: 2_500 });
      await check();
    }).toPass({ timeout: 30_000 });
  }
}

function liveblocks() {
  const secret = process.env.LIVEBLOCKS_SECRET_KEY;
  if (!secret) {
    throw new Error("Set LIVEBLOCKS_SECRET_KEY in .env.local to run these");
  }
  return new Liveblocks({ secret });
}

async function signInAs(context: BrowserContext, userId: string, url: string) {
  await context.addCookies([
    { name: "image-comments-user", value: userId, url },
  ]);
}

type Fixtures = {
  board: Board;
  /** The same board in a separate browser session, as someone else. */
  colleague: Board;
};

export const test = base.extend<Fixtures>({
  board: async ({ page, context, baseURL }, provide) => {
    const client = liveblocks();
    const room = `e2e-${randomUUID()}`;
    // Anything the security policy blocks is a feature that silently broke.
    const blocked: string[] = [];
    page.on("console", (message) => {
      const text = message.text();
      if (text.includes("Content Security Policy")) blocked.push(text);
    });

    await signInAs(context, "user-0", baseURL as string);
    await provide(new Board(page, room));

    await page.close();
    await client.deleteRoom(`image-comments:${room}`).catch(() => {}); // Some tests never get as far as creating it.
    expect(blocked).toEqual([]);
  },

  colleague: async ({ board, browser, baseURL }, provide) => {
    const context = await browser.newContext({ baseURL });
    await signInAs(context, "user-1", baseURL as string);
    await provide(new Board(await context.newPage(), board.room));
    await context.close();
  },
});

export { expect };
