import { describe, expect, it } from "vitest";
import { getThreadSide, PANEL_WIDTH, PIN_SIZE } from "./thread-side";

const viewportWidth = 1280;

describe("getThreadSide", () => {
  it("opens right near the left edge and left near the right edge", () => {
    const imageWidth = 800;
    expect(getThreadSide({ x: 0.05, imageWidth, viewportWidth })).toBe("right");
    expect(getThreadSide({ x: 0.95, imageWidth, viewportWidth })).toBe("left");
  });

  it("flips exactly when the panel would cross the right edge", () => {
    const imageWidth = 1000;
    const needed = PIN_SIZE + PANEL_WIDTH + 6;
    const lastFit = 1 - needed / imageWidth;

    expect(getThreadSide({ x: lastFit, imageWidth, viewportWidth })).toBe(
      "right",
    );
    expect(
      getThreadSide({ x: lastFit + 0.01, imageWidth, viewportWidth }),
    ).toBe("left");
  });

  it("uses the roomier side when the panel fits on neither", () => {
    const imageWidth = 300;
    expect(getThreadSide({ x: 0.2, imageWidth, viewportWidth })).toBe("right");
    expect(getThreadSide({ x: 0.8, imageWidth, viewportWidth })).toBe("left");
  });

  it("can open right again once zooming in makes room", () => {
    const x = 0.65;
    expect(getThreadSide({ x, imageWidth: 600, viewportWidth })).toBe("left");
    expect(getThreadSide({ x, imageWidth: 2400, viewportWidth })).toBe("right");
  });

  it("opens underneath on phones", () => {
    expect(getThreadSide({ x: 0.9, imageWidth: 320, viewportWidth: 390 })).toBe(
      "bottom",
    );
  });
});
