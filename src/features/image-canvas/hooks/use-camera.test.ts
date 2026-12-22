import { describe, expect, it } from "vitest";
import { MAX_SCALE } from "../lib/camera";
import { cameraReducer, initialCameraState } from "./use-camera";

const image = { width: 800, height: 1000 };
const small = { width: 800, height: 600 };
const large = { width: 1600, height: 1200 };

type Action = Parameters<typeof cameraReducer>[1];

function run(...actions: Action[]) {
  return actions.reduce(
    (state, action) => cameraReducer(state, action, image),
    initialCameraState,
  );
}

describe("cameraReducer", () => {
  it("ignores input until the viewport has been measured", () => {
    expect(run({ type: "pan", delta: { x: 10, y: 10 } })).toBe(
      initialCameraState,
    );
  });

  it("re-fits the image on resize while the user hasn't moved it", () => {
    const resized = run(
      { type: "resize", viewport: small },
      { type: "resize", viewport: large },
    );
    expect(resized).toEqual(run({ type: "resize", viewport: large }));
  });

  it("keeps the user's zoom and position on resize", () => {
    const before = run(
      { type: "resize", viewport: small },
      { type: "zoom", factor: 1.5 },
    );
    const after = cameraReducer(
      before,
      { type: "resize", viewport: large },
      image,
    );
    expect(after.camera).toEqual(before.camera);
  });

  it("zooms around the viewport centre by default", () => {
    const center = { x: small.width / 2, y: small.height / 2 };
    const zoom = { type: "zoom", factor: 1.5 } as const;

    expect(run({ type: "resize", viewport: small }, zoom)).toEqual(
      run({ type: "resize", viewport: small }, { ...zoom, focus: center }),
    );
  });

  it("never zooms past the maximum", () => {
    const zooms = Array.from({ length: 30 }, () => ({
      type: "zoom" as const,
      factor: 1.5,
    }));
    const state = run({ type: "resize", viewport: small }, ...zooms);
    expect(state.camera.scale).toBe(MAX_SCALE);
  });

  it("returns to the fitted view on reset", () => {
    const fitted = run({ type: "resize", viewport: small });
    const moved = run(
      { type: "resize", viewport: small },
      { type: "pan", delta: { x: 90, y: -40 } },
      { type: "zoom", factor: 2 },
      { type: "reset" },
    );
    expect(moved).toEqual(fitted);
  });
});
