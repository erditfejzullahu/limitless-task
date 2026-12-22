"use client";

import { createContext, use } from "react";
import type { Point } from "../lib/camera";

type ImageFrame = {
  /** Size of the image on screen at the current zoom. */
  width: number;
  height: number;
  /** Width of the area the image is shown in. */
  viewportWidth: number;
  /** False while the image is loading or if it failed to load. */
  isReady: boolean;
  getVisibleCenter: () => Point;
};

export const ImageFrameContext = createContext<ImageFrame | null>(null);

/** Lets anything drawn on top of the image know how big the image is. */
export function useImageFrame() {
  const frame = use(ImageFrameContext);
  if (!frame) {
    throw new Error("useImageFrame must be used inside <ImageCanvas>");
  }
  return frame;
}
