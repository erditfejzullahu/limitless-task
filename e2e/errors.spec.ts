import { expect, test } from "./board";

const SAVE_THREAD = /api\.liveblocks\.io\/v2\/c\/rooms\/[^/]+\/threads$/;

for (const [name, fail] of [
  ["the network drops", "abort"],
  ["the server refuses", "refuse"],
] as const) {
  test(`a new comment isn't lost when ${name}`, async ({ board, page }) => {
    await board.open();
    await page.route(SAVE_THREAD, (route) =>
      fail === "abort"
        ? route.abort("connectionfailed")
        : route.fulfill({ status: 422, json: { message: "No" } }),
    );

    await board.clickImage({ x: 0.3, y: 0.5 });
    await expect(board.editor).toBeFocused();
    await page.keyboard.type("Don't lose me");
    await page.keyboard.press("Enter");

    await expect(board.alert("couldn't be saved")).toBeVisible();
    await expect(board.editor).toContainText("Don't lose me");
    await expect(board.pins).toHaveCount(0);

    await page.unroute(SAVE_THREAD);
    await board.send.click();
    await expect(board.pins).toHaveCount(1);
    await board.expectPinAt(board.pins.first(), { x: 0.3, y: 0.5 });
  });
}

test("a move that can't be saved is undone with a message", async ({
  board,
  page,
}) => {
  await board.open();
  await board.addComment({ x: 0.3, y: 0.3 }, "Stay put");
  const pin = board.pins.first();
  const anchor = await board.anchorOf(pin);
  await page.route(/\/metadata$/, (route) => route.abort("connectionfailed"));

  const { x, y } = await board.box(pin);
  await board.drag({ x: x + 20, y: y + 20 }, { x: 150, y: 100 });
  await expect(board.alert("couldn't be saved")).toBeVisible();
  await board.expectPinAt(pin, anchor);
});

test("changes the server refuses are undone, each with its own message", async ({
  board,
  page,
}) => {
  await board.open();
  await board.addComment({ x: 0.3, y: 0.3 }, "Keep me");
  const pin = board.pins.first();
  const anchor = await board.anchorOf(pin);
  // Everything that changes an existing thread, but not reading them.
  await page.route(/\/v2\/c\/rooms\/[^/]+\/threads\/./, (route) =>
    route.request().method() === "GET"
      ? route.fallback()
      : route.fulfill({ status: 422, json: { message: "No" } }),
  );

  const dismiss = async (text: string) => {
    const message = board.alert(text);
    await message.getByRole("button", { name: "Dismiss" }).click();
    await expect(message).toBeHidden();
  };

  await test.step("moving a pin", async () => {
    const { x, y } = await board.box(pin);
    await board.drag({ x: x + 20, y: y + 20 }, { x: 120, y: 100 });
    await dismiss("The pin couldn't be moved");
    await board.expectPinAt(pin, anchor);
  });

  await pin.click();
  await expect(board.thread).toContainText("Keep me");

  await test.step("replying", async () => {
    await board.thread.getByRole("textbox").click();
    await page.keyboard.type("A reply");
    await page.keyboard.press("Enter");
    await dismiss("Your reply couldn't be saved");
    await expect(board.thread.getByText("A reply")).toBeHidden();
    // Still open, so the reply can be typed again straight away.
    await board.thread.getByRole("textbox").click();
    await expect(board.thread).toContainText("Keep me");
  });

  await test.step("resolving", async () => {
    await board.thread.getByRole("button", { name: "Resolve thread" }).click();
    await dismiss("The thread couldn't be resolved");
    await expect(pin).toHaveCSS("opacity", "1");
  });

  await test.step("deleting", async () => {
    await board.thread.getByText("Keep me").hover();
    await board.thread.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Delete comment" }).click();
    await dismiss("The comment couldn't be deleted");
    await expect(board.pins).toHaveCount(1);
  });
});

test("going offline pauses sending and keeps the text", async ({
  board,
  page,
  context,
}) => {
  await board.open();
  await board.clickImage({ x: 0.3, y: 0.5 });
  await expect(board.editor).toBeFocused();
  await page.keyboard.type("Written on a train");

  await context.setOffline(true);
  await expect(board.send).toBeDisabled();
  await expect(board.alert("You're offline")).toBeVisible({
    timeout: 15_000,
  });
  await expect(board.composer).toContainText("Written on a train");

  await context.setOffline(false);
  await expect(board.send).toBeEnabled({ timeout: 20_000 });
  await expect(board.alert("You're offline")).toBeHidden();
  await board.send.click();
  await expect(board.pins).toHaveCount(1);
});

test("a broken image can be retried", async ({ board, page }) => {
  await page.route("**/portfolio.svg", (route) => route.abort());
  await page.goto(`/?room=${board.room}`);
  await expect(page.getByText("The image couldn't be loaded")).toBeVisible();
  await expect(board.addButton).toBeDisabled();
  await board.clickImage({ x: 0.1, y: 0.1 });

  await page.unroute("**/portfolio.svg");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(board.addButton).toBeEnabled();
  await expect(board.composer).toBeHidden();
  await board.addComment({ x: 0.4, y: 0.4 }, "Back again");
});

test("a refused sign-in is explained", async ({ board, page }) => {
  await page.route("**/api/liveblocks-auth", (route) =>
    route.fulfill({ status: 403, json: { error: "No" } }),
  );
  await page.goto(`/?room=${board.room}`);
  await expect(board.alert("Couldn't connect")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reload" })).toBeVisible();
});

test("the image still works when the comments can't be loaded", async ({
  board,
  page,
}) => {
  await page.route(/\/v2\/c\/rooms\/[^/]+\/threads\?/, (route) =>
    route.fulfill({ status: 403, json: { message: "No" } }),
  );
  await page.goto(`/?room=${board.room}`);
  await expect(board.alert("The comments couldn't be loaded")).toBeVisible();
  const before = await board.box(board.image);
  await board.zoom("in", 1);
  expect((await board.box(board.image)).width).toBeGreaterThan(before.width);
});

test("a reload recovers when the app's code didn't download", async ({
  board,
  page,
}) => {
  const url = `/?room=${board.room}`;
  const html = await (await page.request.get(url)).text();
  // Files the page doesn't mention are the ones loaded later, on demand.
  await page.route("**/_next/static/chunks/*.js", (route) => {
    const file = route.request().url().split("/").at(-1) as string;
    return html.includes(file) ? route.continue() : route.abort();
  });
  await page.goto(url);
  await expect(page.getByText("Something went wrong")).toBeVisible();

  await page.unroute("**/_next/static/chunks/*.js");
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(board.addButton).toBeEnabled();
  await board.addComment({ x: 0.3, y: 0.3 }, "Back again");
});

test("an invalid board name shows a helpful page", async ({ page }) => {
  await page.goto("/?room=Not%20Valid");
  await expect(page.getByText("This page doesn't exist")).toBeVisible();
});
