export const PIN_SIZE = 40;
/** Width of Liveblocks' floating threads and composers. */
export const PANEL_WIDTH = 350;
/** Space Liveblocks leaves between the pin and the panel. */
const PANEL_GAP = 6;
/** Below this there is no room beside a pin, so panels open underneath. */
const NARROW_VIEWPORT = 640;

type ThreadSideInput = {
  /** Horizontal position on the image, 0–1. */
  x: number;
  /** Width of the image on screen, at the current zoom. */
  imageWidth: number;
  viewportWidth: number;
};

/**
 * Decides which side of its pin a thread opens on. Threads open to the right
 * unless that would cross the image's right edge; then they open inwards.
 */
export function getThreadSide({
  x,
  imageWidth,
  viewportWidth,
}: ThreadSideInput) {
  if (viewportWidth < NARROW_VIEWPORT) return "bottom";

  // The pin hangs to the right of its anchor, so it uses up space there.
  const roomOnRight = (1 - x) * imageWidth - PIN_SIZE;
  const roomOnLeft = x * imageWidth;

  if (roomOnRight >= PANEL_WIDTH + PANEL_GAP) return "right";
  return roomOnLeft > roomOnRight ? "left" : "right";
}
