export type Size = { width: number; height: number };
export type Point = { x: number; y: number };
export type Rect = { left: number; top: number; width: number; height: number };

/** Where the image's top-left corner sits in the viewport, and its zoom. */
export type Camera = Point & { scale: number };

export const MIN_SCALE = 0.25;
export const MAX_SCALE = 4;
export const ZOOM_STEP = 1.25;

const FIT_PADDING = 32;
/** How much of the image must stay on screen, so it can't be lost by panning. */
const MIN_VISIBLE = 80;

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

/** Centres the whole image in the viewport, never enlarging it past 100%. */
export function fitCamera(image: Size, viewport: Size): Camera {
  const scale = clamp(
    Math.min(
      (viewport.width - FIT_PADDING * 2) / image.width,
      (viewport.height - FIT_PADDING * 2) / image.height,
      1,
    ),
    MIN_SCALE,
    MAX_SCALE,
  );

  return {
    scale,
    x: (viewport.width - image.width * scale) / 2,
    y: (viewport.height - image.height * scale) / 2,
  };
}

/**
 * The result of `fitCamera`, written as CSS. It puts the image in the right
 * place straight away, before JavaScript has loaded and measured the viewport.
 * `cqw` and `cqh` are 1% of the viewport's width and height.
 */
export function fitStyle({ width, height }: Size) {
  const padding = `${FIT_PADDING * 2}px`;
  const fitWidth = `100cqw - ${padding}`;
  const fitHeight = `(100cqh - ${padding}) * ${width / height}`;

  return {
    width: `max(${width * MIN_SCALE}px, min(${fitWidth}, ${fitHeight}, ${width}px))`,
    aspectRatio: `${width} / ${height}`,
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
  };
}

/** Zooms while keeping whatever is under `focus` in the same place. */
export function zoomAt(camera: Camera, factor: number, focus: Point): Camera {
  const scale = clamp(camera.scale * factor, MIN_SCALE, MAX_SCALE);
  const ratio = scale / camera.scale;

  return {
    scale,
    x: focus.x - (focus.x - camera.x) * ratio,
    y: focus.y - (focus.y - camera.y) * ratio,
  };
}

export function panBy(camera: Camera, delta: Point): Camera {
  return { ...camera, x: camera.x + delta.x, y: camera.y + delta.y };
}

/** Pulls the camera back if it moved the image (almost) out of the viewport. */
export function keepInView(
  camera: Camera,
  image: Size,
  viewport: Size,
): Camera {
  const width = image.width * camera.scale;
  const height = image.height * camera.scale;
  const visibleX = Math.min(MIN_VISIBLE, width);
  const visibleY = Math.min(MIN_VISIBLE, height);

  return {
    ...camera,
    x: clamp(camera.x, visibleX - width, viewport.width - visibleX),
    y: clamp(camera.y, visibleY - height, viewport.height - visibleY),
  };
}

/**
 * Converts a point on screen to a position on the image, where 0 is the
 * left/top edge and 1 is the right/bottom edge. Independent of pan and zoom.
 */
export function toImagePosition(point: Point, imageRect: Rect): Point {
  return {
    x: clamp((point.x - imageRect.left) / imageRect.width, 0, 1),
    y: clamp((point.y - imageRect.top) / imageRect.height, 0, 1),
  };
}

/** The image position at the centre of the part that is currently visible. */
export function visibleCenter(imageRect: Rect, viewportRect: Rect): Point {
  const left = Math.max(imageRect.left, viewportRect.left);
  const top = Math.max(imageRect.top, viewportRect.top);
  const right = Math.min(
    imageRect.left + imageRect.width,
    viewportRect.left + viewportRect.width,
  );
  const bottom = Math.min(
    imageRect.top + imageRect.height,
    viewportRect.top + viewportRect.height,
  );

  return toImagePosition(
    { x: (left + right) / 2, y: (top + bottom) / 2 },
    imageRect,
  );
}
