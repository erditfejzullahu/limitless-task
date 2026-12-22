import { clamp, type Point, type Size } from "@/features/image-canvas";

/**
 * Where a comment is pinned, as fractions of the image: `{ x: 0.5, y: 0.5 }`
 * is always the middle, whatever the zoom, pan or screen size.
 */
export type Anchor = Point;

/** Reads the anchor from a thread, or `null` if it doesn't have a usable one. */
export function parseAnchor(metadata: {
  x?: unknown;
  y?: unknown;
}): Anchor | null {
  const { x, y } = metadata;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x: clamp(x as number, 0, 1), y: clamp(y as number, 0, 1) };
}

/** Moves an anchor by a distance on screen, staying inside the image. */
export function moveAnchor(anchor: Anchor, delta: Point, image: Size): Anchor {
  return {
    x: clamp(anchor.x + delta.x / image.width, 0, 1),
    y: clamp(anchor.y + delta.y / image.height, 0, 1),
  };
}
