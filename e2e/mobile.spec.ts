import { expect, test } from "./board";

test("commenting works on a phone", async ({ board, page }) => {
  await board.open();
  const screen = page.viewportSize() as { width: number; height: number };
  const image = await board.box(board.image);
  expect(image.x).toBeGreaterThanOrEqual(0);
  expect(image.width).toBeLessThanOrEqual(screen.width);

  const point = await board.pointAt({ x: 0.85, y: 0.4 });
  await page.touchscreen.tap(point.x, point.y);
  await expect(board.editor).toBeFocused();
  const composer = await board.box(board.composer);
  expect(composer.x).toBeGreaterThanOrEqual(0);
  expect(composer.x + composer.width).toBeLessThanOrEqual(screen.width);

  await page.keyboard.type("From my phone");
  await board.send.tap();
  await expect(board.pins).toHaveCount(1);
  await board.expectPinAt(board.pins.first(), { x: 0.85, y: 0.4 });

  await board.pins.first().tap();
  await expect(board.thread).toContainText("From my phone");
  const thread = await board.box(board.thread);
  expect(thread.x).toBeGreaterThanOrEqual(0);
  expect(thread.x + thread.width).toBeLessThanOrEqual(screen.width);
});
