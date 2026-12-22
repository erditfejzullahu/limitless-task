import { describe, expect, it } from "vitest";
import {
  type Camera,
  fitCamera,
  keepInView,
  MAX_SCALE,
  MIN_SCALE,
  panBy,
  toImagePosition,
  visibleCenter,
  zoomAt,
} from "./camera";

const image = { width: 800, height: 1000 };
const viewport = { width: 1280, height: 720 };

/** The rectangle the browser would report for the image. */
function rectOf(camera: Camera) {
  return {
    left: camera.x,
    top: camera.y,
    width: image.width * camera.scale,
    height: image.height * camera.scale,
  };
}

describe("fitCamera", () => {
  it.each([
    ["wide", { width: 1600, height: 600 }],
    ["tall", { width: 390, height: 844 }],
    ["square", { width: 900, height: 900 }],
  ])("shows the whole image, centred, in a %s viewport", (_name, size) => {
    const camera = fitCamera(image, size);
    const rect = rectOf(camera);

    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.top).toBeGreaterThanOrEqual(0);
    expect(rect.left * 2 + rect.width).toBeCloseTo(size.width);
    expect(rect.top * 2 + rect.height).toBeCloseTo(size.height);
  });

  it("does not enlarge an image that already fits", () => {
    expect(fitCamera(image, { width: 4000, height: 4000 }).scale).toBe(1);
  });
});

describe("zoomAt", () => {
  const camera = { x: 120, y: -40, scale: 0.8 };
  const focus = { x: 500, y: 300 };

  it.each([0.5, 0.9, 1.25, 3])(
    "keeps the point under the cursor in place at factor %s",
    (factor) => {
      const before = toImagePosition(focus, rectOf(camera));
      const after = toImagePosition(
        focus,
        rectOf(zoomAt(camera, factor, focus)),
      );

      expect(after.x).toBeCloseTo(before.x);
      expect(after.y).toBeCloseTo(before.y);
    },
  );

  it("stops at the limits without moving the image", () => {
    const max = { ...camera, scale: MAX_SCALE };
    const min = { ...camera, scale: MIN_SCALE };

    expect(zoomAt(max, 2, focus)).toEqual(max);
    expect(zoomAt(min, 0.5, focus)).toEqual(min);
  });
});

describe("keepInView", () => {
  it("leaves a visible image alone", () => {
    const camera = { x: 100, y: 50, scale: 0.6 };
    expect(keepInView(camera, image, viewport)).toEqual(camera);
  });

  it.each([
    { x: 99_999, y: 99_999 },
    { x: -99_999, y: -99_999 },
  ])("keeps part of the image on screen after panning by %o", (delta) => {
    const camera = panBy({ x: 0, y: 0, scale: 1 }, delta);
    const rect = rectOf(keepInView(camera, image, viewport));

    expect(rect.left).toBeLessThan(viewport.width);
    expect(rect.top).toBeLessThan(viewport.height);
    expect(rect.left + rect.width).toBeGreaterThan(0);
    expect(rect.top + rect.height).toBeGreaterThan(0);
  });
});

describe("toImagePosition", () => {
  it("gives the same position for the same spot at any pan and zoom", () => {
    const spot = { x: 0.37, y: 0.82 };

    for (const scale of [0.25, 0.5, 1, 1.7, 4]) {
      for (const x of [-900, -12.5, 0, 340]) {
        const rect = rectOf({ x, y: x / 2, scale });
        const onScreen = {
          x: rect.left + spot.x * rect.width,
          y: rect.top + spot.y * rect.height,
        };
        const position = toImagePosition(onScreen, rect);

        expect(position.x).toBeCloseTo(spot.x, 10);
        expect(position.y).toBeCloseTo(spot.y, 10);
      }
    }
  });

  it("limits positions to the image", () => {
    const rect = { left: 0, top: 0, width: 100, height: 100 };
    expect(toImagePosition({ x: -5, y: 140 }, rect)).toEqual({ x: 0, y: 1 });
  });
});

describe("visibleCenter", () => {
  const viewportRect = { left: 0, top: 0, ...viewport };

  it("is the middle of the image when all of it is visible", () => {
    const rect = { left: 100, top: 100, width: 400, height: 500 };
    expect(visibleCenter(rect, viewportRect)).toEqual({ x: 0.5, y: 0.5 });
  });

  it("uses only the visible part when the image is cut off", () => {
    const rect = { left: -500, top: 0, width: 1000, height: 720 };
    expect(visibleCenter(rect, viewportRect)).toEqual({ x: 0.75, y: 0.5 });
  });
});
