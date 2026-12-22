import { expect, test } from "./board";

const spot = { x: 0.3, y: 0.6 };

test("a comment stays on its spot through zoom, pan and resize", async ({
  board,
  page,
}) => {
  await board.open();
  await board.addComment(spot, "Right here");
  const pin = board.pins.first();
  await board.expectPinAt(pin, spot);
  // Clicks land on whole pixels, so remember where this one really went.
  const anchor = await board.anchorOf(pin);
  const pinSize = (await board.box(pin)).width;

  await test.step("zooming in and out", async () => {
    await board.zoom("in", 3);
    await board.expectPinAt(pin, anchor);
    await board.zoom("out", 6);
    await board.expectPinAt(pin, anchor);
    expect((await board.box(pin)).width).toBe(pinSize);
  });

  await test.step("zooming towards the cursor", async () => {
    const cursor = await board.pointAt({ x: 0.7, y: 0.2 });
    await page.mouse.move(cursor.x, cursor.y);
    await page.keyboard.down("Control");
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -60);
    await page.keyboard.up("Control");
    await board.expectPinAt(pin, anchor);

    const underCursor = await board.pointAt({ x: 0.7, y: 0.2 });
    expect(Math.abs(underCursor.x - cursor.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(underCursor.y - cursor.y)).toBeLessThanOrEqual(2);
  });

  await test.step("panning", async () => {
    await board.drag(await board.pointAt({ x: 0.6, y: 0.4 }), {
      x: -140,
      y: 90,
    });
    await board.expectPinAt(pin, anchor);
    await page.mouse.wheel(60, 45);
    await board.expectPinAt(pin, anchor);
  });

  await test.step("resizing the window", async () => {
    await page.setViewportSize({ width: 900, height: 640 });
    await board.expectPinAt(pin, anchor);
  });

  await test.step("reloading", async () => {
    await board.reloadUntil(() => board.expectPinAt(pin, anchor));
  });
});

test("a comment made while zoomed in lands where it was clicked", async ({
  board,
}) => {
  await board.open();
  await board.zoom("in", 4);
  await board.addComment({ x: 0.45, y: 0.55 }, "Close up");
  await board.expectPinAt(board.pins.first(), { x: 0.45, y: 0.55 });

  await board.page.getByRole("button", { name: "Fit image" }).click();
  await board.expectPinAt(board.pins.first(), { x: 0.45, y: 0.55 });
});
