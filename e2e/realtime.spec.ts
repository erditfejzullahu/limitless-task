import { expect, test } from "./board";

test("two people see each other's changes live", async ({
  board,
  colleague,
}) => {
  await Promise.all([board.open(), colleague.open()]);

  await board.addComment({ x: 0.25, y: 0.35 }, "What about this slice?");
  await expect(colleague.pins).toHaveCount(1);
  await colleague.expectPinAt(colleague.pins.first(), { x: 0.25, y: 0.35 });

  await colleague.pins.first().click();
  await colleague.thread.getByRole("textbox").click();
  await colleague.page.keyboard.type("Looks good to me");
  await colleague.page.keyboard.press("Enter");

  await board.pins.first().click();
  await expect(board.thread).toContainText("Looks good to me");
});
