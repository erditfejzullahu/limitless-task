import { expect, test } from "./board";

const CHUNKS = "**/_next/static/chunks/*.js";

test("the image is in place before the app's code has loaded", async ({
  board,
  page,
}) => {
  await page.route(CHUNKS, (route) => route.abort());
  await page.goto(`/?room=${board.room}`);
  await expect(page.getByRole("img", { name: /portfolio/ })).toBeVisible();
  const before = await board.box(board.image);

  await page.unroute(CHUNKS);
  await board.open();
  const after = await board.box(board.image);
  for (const side of ["x", "y", "width", "height"] as const) {
    expect(Math.abs(after[side] - before[side])).toBeLessThanOrEqual(1);
  }
});

test("loading stays within budget on a slow phone", async ({ board, page }) => {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await devtools.send("Network.enable");
  await devtools.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await page.setViewportSize({ width: 412, height: 823 });
  await board.open();

  const measured = await page.evaluate(async () => {
    const read = (type: string) =>
      new Promise<PerformanceEntry[]>((resolve) => {
        new PerformanceObserver((list) => resolve(list.getEntries())).observe({
          type,
          buffered: true,
        });
        setTimeout(() => resolve([]), 500); // There may be nothing to report.
      });
    const paints = await read("largest-contentful-paint");
    const shifts = await read("layout-shift");
    const resources = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];

    return {
      largestPaintMs: paints.at(-1)?.startTime ?? Infinity,
      layoutShift: shifts.reduce(
        (sum, shift) => sum + (shift as unknown as { value: number }).value,
        0,
      ),
      scriptKB:
        resources
          .filter(({ name }) => name.endsWith(".js"))
          .reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) /
        1024,
    };
  });
  test.info().annotations.push({
    type: "measured",
    description: JSON.stringify(measured),
  });

  // Google's limits for "good". The script budget covers what loads before the
  // image can be used, plus about a tenth; the comment UI comes after that.
  expect(measured.largestPaintMs).toBeLessThan(2500);
  expect(measured.layoutShift).toBeLessThan(0.1);
  expect(measured.scriptKB).toBeLessThan(260);
});
