import { describe, expect, it } from "vitest";
import { moveAnchor, parseAnchor } from "./anchor";

describe("parseAnchor", () => {
  it("reads a valid position", () => {
    expect(parseAnchor({ x: 0.2, y: 0.9 })).toEqual({ x: 0.2, y: 0.9 });
  });

  it("pulls out-of-range positions back onto the image", () => {
    expect(parseAnchor({ x: -3, y: 420 })).toEqual({ x: 0, y: 1 });
  });

  it.each([
    {},
    { x: 0.5 },
    { x: Number.NaN, y: 0.5 },
    { x: Infinity, y: 0.5 },
    { x: "0.5", y: 0.5 },
  ])("rejects %o", (metadata) => expect(parseAnchor(metadata)).toBeNull());
});

describe("moveAnchor", () => {
  const anchor = { x: 0.5, y: 0.5 };

  it("moves further on the image when zoomed out", () => {
    const delta = { x: 100, y: 50 };
    const zoomedOut = { width: 400, height: 500 };
    const zoomedIn = { width: 1600, height: 2000 };

    expect(moveAnchor(anchor, delta, zoomedOut)).toEqual({ x: 0.75, y: 0.6 });
    expect(moveAnchor(anchor, delta, zoomedIn)).toEqual({
      x: 0.5625,
      y: 0.525,
    });
  });

  it("stops at the edges of the image", () => {
    const image = { width: 400, height: 500 };
    expect(moveAnchor(anchor, { x: 9999, y: -9999 }, image)).toEqual({
      x: 1,
      y: 0,
    });
  });
});
