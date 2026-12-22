"use client";

import { useEffect, useReducer, useRef } from "react";
import {
  type Camera,
  clamp,
  fitCamera,
  keepInView,
  panBy,
  type Point,
  type Size,
  ZOOM_STEP,
  zoomAt,
} from "../lib/camera";

type State = {
  camera: Camera;
  /** Unknown until the browser has laid out the page. */
  viewport: Size | null;
  /** Once the user has moved the image, resizing must not re-centre it. */
  isAdjusted: boolean;
};

type Action =
  | { type: "resize"; viewport: Size }
  | { type: "pan"; delta: Point }
  | { type: "zoom"; factor: number; focus?: Point }
  | { type: "reset" };

export const initialCameraState: State = {
  camera: { x: 0, y: 0, scale: 1 },
  viewport: null,
  isAdjusted: false,
};

export function cameraReducer(
  state: State,
  action: Action,
  image: Size,
): State {
  if (action.type === "resize") {
    const { viewport } = action;
    return {
      ...state,
      viewport,
      camera: state.isAdjusted
        ? keepInView(state.camera, image, viewport)
        : fitCamera(image, viewport),
    };
  }

  const { camera, viewport } = state;
  if (!viewport) return state;

  switch (action.type) {
    case "pan":
      return {
        viewport,
        isAdjusted: true,
        camera: keepInView(panBy(camera, action.delta), image, viewport),
      };
    case "zoom": {
      const center = { x: viewport.width / 2, y: viewport.height / 2 };
      const zoomed = zoomAt(camera, action.factor, action.focus ?? center);
      return {
        viewport,
        isAdjusted: true,
        camera: keepInView(zoomed, image, viewport),
      };
    }
    case "reset":
      return {
        viewport,
        isAdjusted: false,
        camera: fitCamera(image, viewport),
      };
  }
}

const PIXELS_PER_LINE = 16;
const WHEEL_ZOOM_SPEED = 0.01;
/** Mouse wheels report big jumps; trackpads report many small ones. */
const MAX_WHEEL_DELTA = 25;

export function useCamera(image: Size) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(
    (current: State, action: Action) => cameraReducer(current, action, image),
    initialCameraState,
  );

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const observer = new ResizeObserver(() => {
      dispatch({
        type: "resize",
        viewport: { width: element.clientWidth, height: element.clientHeight },
      });
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    // React's onWheel is passive, so it can't stop the browser's own zoom.
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE ? PIXELS_PER_LINE : 1;
      const deltaX = event.deltaX * unit;
      const deltaY = event.deltaY * unit;

      // Trackpad pinches arrive as wheel events with ctrlKey set.
      if (event.ctrlKey || event.metaKey) {
        const rect = element.getBoundingClientRect();
        const delta = clamp(deltaY, -MAX_WHEEL_DELTA, MAX_WHEEL_DELTA);
        dispatch({
          type: "zoom",
          factor: Math.exp(-delta * WHEEL_ZOOM_SPEED),
          focus: { x: event.clientX - rect.left, y: event.clientY - rect.top },
        });
      } else {
        dispatch({ type: "pan", delta: { x: -deltaX, y: -deltaY } });
      }
    };

    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, []);

  return {
    viewportRef,
    camera: state.camera,
    viewport: state.viewport,
    pan: (delta: Point) => dispatch({ type: "pan", delta }),
    zoomIn: () => dispatch({ type: "zoom", factor: ZOOM_STEP }),
    zoomOut: () => dispatch({ type: "zoom", factor: 1 / ZOOM_STEP }),
    reset: () => dispatch({ type: "reset" }),
  };
}
