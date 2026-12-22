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

test("the image and the pins can be dragged with a finger", async ({
  board,
}) => {
  await board.seed(1);
  await board.open();
  const pin = board.pins.first();
  await expect(pin).toBeVisible();
  const start = await board.anchorOf(pin);

  await test.step("the image, with its pin", async () => {
    const before = await board.box(board.image);
    await board.touchDrag(await board.pointAt({ x: 0.7, y: 0.7 }), {
      x: -40,
      y: 60,
    });
    const after = await board.box(board.image);
    expect(after.x - before.x).toBeCloseTo(-40, 0);
    expect(after.y - before.y).toBeCloseTo(60, 0);
    await board.expectPinAt(pin, start);
  });

  await test.step("a pin", async () => {
    const { x, y } = await board.box(pin);
    await board.touchDrag({ x: x + 20, y: y + 20 }, { x: 90, y: 120 });
    const image = await board.box(board.image);
    await board.expectPinAt(pin, {
      x: start.x + 90 / image.width,
      y: start.y + 120 / image.height,
    });
    await expect(board.thread).toBeHidden();
  });
});
