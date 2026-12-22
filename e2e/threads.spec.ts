import { expect, test } from "./board";

test("threads open inwards near the image's edges", async ({ board }) => {
  await board.open();
  await board.addComment({ x: 0.04, y: 0.2 }, "Left edge");
  await board.addComment({ x: 0.92, y: 0.6 }, "Right edge");
  const image = await board.box(board.image);

  for (const [text, side] of [
    ["Left edge", "right"],
    ["Right edge", "left"],
  ] as const) {
    await test.step(`${text} opens to the ${side}`, async () => {
      const pin = board.pins.nth(text === "Left edge" ? 0 : 1);
      await pin.click();
      await expect(board.thread).toContainText(text);
      await expect(board.thread).toHaveAttribute("data-side", side);

      const thread = await board.box(board.thread);
      expect(thread.x).toBeGreaterThanOrEqual(image.x);
      expect(thread.x + thread.width).toBeLessThanOrEqual(
        image.x + image.width,
      );
      await board.page.keyboard.press("Escape");
      await expect(board.thread).toBeHidden();
    });
  }
});

test("panning and zooming keep a thread open; clicking away closes it", async ({
  board,
}) => {
  await board.open();
  await board.addComment({ x: 0.2, y: 0.3 }, "Follow me");
  const pin = board.pins.first();
  await pin.click();
  await expect(board.thread).toBeVisible();

  await board.drag(await board.pointAt({ x: 0.5, y: 0.9 }), { x: 60, y: 40 });
  await board.zoom("in", 1);
  await expect(board.thread).toBeVisible();
  await expect(async () => {
    const [thread, tip] = [await board.box(board.thread), await board.box(pin)];
    expect(Math.abs(thread.y - tip.y)).toBeLessThanOrEqual(2);
    expect(thread.x - (tip.x + tip.width)).toBeLessThanOrEqual(8);
  }).toPass({ timeout: 5_000 });

  await board.clickImage({ x: 0.5, y: 0.8 });
  await expect(board.thread).toBeHidden();
  await expect(board.editor).toBeHidden();

  await board.clickImage({ x: 0.5, y: 0.8 });
  await expect(board.editor).toBeFocused();
});

test("dragging never starts a comment", async ({ board }) => {
  await board.open();
  const before = await board.box(board.image);
  await board.drag(await board.pointAt({ x: 0.5, y: 0.5 }), { x: 80, y: 50 });

  const after = await board.box(board.image);
  expect(after.x - before.x).toBeCloseTo(80, 0);
  expect(after.y - before.y).toBeCloseTo(50, 0);
  await expect(board.editor).toBeHidden();
});

test("a dragged pin stays where it was dropped", async ({ board }) => {
  await board.open();
  await board.addComment({ x: 0.3, y: 0.3 }, "Move me");
  const pin = board.pins.first();

  const { x, y } = await board.box(pin);
  await board.save(() =>
    board.drag({ x: x + 20, y: y + 20 }, { x: 120, y: 160 }),
  );
  await expect(board.thread).toBeHidden();
  const dropped = await board.anchorOf(pin);
  expect(dropped.x).toBeGreaterThan(0.4);

  await board.reloadUntil(async () => {
    const anchor = await board.anchorOf(pin);
    expect(anchor.x).toBeCloseTo(dropped.x, 2);
    expect(anchor.y).toBeCloseTo(dropped.y, 2);
  });
});

test("empty comments can't be sent, and unsent text isn't lost", async ({
  board,
  page,
}) => {
  await board.open();
  await board.clickImage({ x: 0.3, y: 0.4 });
  await expect(board.editor).toBeFocused();
  await expect(board.send).toBeDisabled();
  await page.keyboard.type("   ");
  await expect(board.send).toBeDisabled();
  await page.keyboard.press("Enter");
  await expect(board.pins).toHaveCount(0);

  await page.keyboard.type("Half a thought");
  await expect(board.send).toBeEnabled();
  await board.clickImage({ x: 0.2, y: 0.9 });
  await expect(board.editor).toContainText("Half a thought");

  await page.keyboard.press("Escape");
  await expect(board.editor).toBeHidden();
});

test("authors can edit their own comments, also after a reload", async ({
  board,
  colleague,
  page,
}) => {
  await board.open();
  await board.addComment({ x: 0.2, y: 0.4 }, "Frist draft");
  await board.reloadUntil(async () => {});

  await board.pins.first().click();
  await board.thread.getByText("Frist draft").hover();
  await board.thread.getByRole("button", { name: "More" }).click();
  // Liveblocks offers this by default, but there are no notifications here.
  await expect(page.getByRole("menuitem", { name: /subscribe/i })).toBeHidden();
  await page.getByRole("menuitem", { name: "Edit comment" }).click();
  await expect(board.thread.getByRole("textbox").first()).toBeFocused();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("First draft");
  await board.save(() => page.keyboard.press("Enter"));
  await expect(board.thread).toContainText("First draft");
  await expect(board.thread).toContainText("(edited)");

  await colleague.open();
  await colleague.pins.first().click();
  await colleague.thread.getByText("First draft").hover();
  // Other people's comments have actions, but no menu to edit or delete them.
  await expect(
    colleague.thread.getByRole("button", { name: "Add reaction" }).first(),
  ).toBeVisible();
  await expect(
    colleague.thread.getByRole("button", { name: "More" }),
  ).toHaveCount(0);
});

test("the add button works from the keyboard", async ({ board, page }) => {
  await board.open();
  await board.addButton.focus();
  await page.keyboard.press("Enter");
  await expect(board.editor).toBeFocused();
  await page.keyboard.type("No mouse needed");
  await page.keyboard.press("Enter");
  await expect(board.pins).toHaveCount(1);
  await board.expectPinAt(board.pins.first(), { x: 0.5, y: 0.5 });

  await board.pins.first().focus();
  await page.keyboard.press("Enter");
  await expect(board.thread).toContainText("No mouse needed");
});

test("a busy board shows every comment", async ({ board }) => {
  await board.seed(55); // Liveblocks sends 50 at a time.
  await board.open();
  await expect(board.pins).toHaveCount(55);
});

test("emoji can be picked and used as a reaction", async ({ board, page }) => {
  await board.open();
  await board.addComment({ x: 0.2, y: 0.3 }, "React to me");
  await board.pins.first().click();
  await board.thread.getByText("React to me").hover();
  await board.thread
    .getByRole("button", { name: "Add reaction" })
    .first()
    .click();
  await page.getByRole("gridcell").first().click();
  await expect(
    board.thread.getByRole("button", { name: /^1 reaction/ }),
  ).toBeVisible();
});

test("threads can be resolved and deleted", async ({ board, page }) => {
  await board.open();
  await board.addComment({ x: 0.2, y: 0.3 }, "All done");
  const pin = board.pins.first();
  await pin.click();

  await board.thread.getByRole("button", { name: "Resolve thread" }).click();
  await expect(pin).toHaveCSS("opacity", "0.5");

  await board.thread.getByText("All done").hover();
  await board.thread.getByRole("button", { name: "More" }).click();
  await page.getByRole("menuitem", { name: "Delete comment" }).click();
  await expect(board.pins).toHaveCount(0);

  await board.clickImage({ x: 0.4, y: 0.7 });
  await expect(board.editor).toBeFocused();
});

test("a resolved thread can be reopened", async ({ board }) => {
  await board.open();
  await board.addComment({ x: 0.2, y: 0.3 }, "Not done yet");
  const pin = board.pins.first();
  await pin.click();

  await board.save(() =>
    board.thread.getByRole("button", { name: "Resolve thread" }).click(),
  );
  await expect(pin).toHaveCSS("opacity", "0.5");
  await board.save(() =>
    board.thread.getByRole("button", { name: "Re-open thread" }).click(),
  );
  await expect(pin).toHaveCSS("opacity", "1");
});

test("someone can be mentioned by typing part of their name", async ({
  board,
  page,
}) => {
  await board.open();
  await board.clickImage({ x: 0.2, y: 0.3 });
  await expect(board.editor).toBeFocused();
  await page.keyboard.type("Ask @wils");
  await expect(page.getByRole("option")).toHaveCount(1);
  await expect(page.getByRole("option")).toContainText("Grace Wilson");
  await page.keyboard.press("Enter");
  await expect(board.editor).toContainText("@Grace Wilson");

  await board.save(() => page.keyboard.press("Enter"));
  await board.pins.first().click();
  await expect(board.thread).toContainText("Ask @Grace Wilson");
});
