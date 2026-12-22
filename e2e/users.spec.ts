import { expect, test } from "./board";

test("you can switch to another demo user", async ({ board, page }) => {
  await board.open();
  await page.getByRole("button", { name: "You are Emma Johnson" }).click();
  await page.getByRole("button", { name: "Grace Wilson" }).click();

  await expect(
    page.getByRole("button", { name: "You are Grace Wilson" }),
  ).toBeVisible();
  await expect(page).toHaveURL(`/?room=${board.room}`);
  await board.addComment({ x: 0.3, y: 0.4 }, "Hello from Grace");
  await expect(board.pins.first()).toHaveAccessibleName(
    "Comment by Grace Wilson",
  );
});

test("switching user asks before throwing away unsent text", async ({
  board,
  page,
}) => {
  await board.open();
  await board.clickImage({ x: 0.3, y: 0.4 });
  await expect(board.editor).toBeFocused();
  await page.keyboard.type("Half a thought");

  const asked = page.waitForEvent("dialog");
  await page.getByRole("button", { name: "You are Emma Johnson" }).click();
  // The click only finishes once the question is answered.
  const click = page.getByRole("button", { name: "Grace Wilson" }).click();
  const dialog = await asked;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await click;

  await expect(board.editor).toContainText("Half a thought");
  const cookies = await page.context().cookies();
  expect(
    cookies.find(({ name }) => name === "image-comments-user")?.value,
  ).toBe("user-0");
});
