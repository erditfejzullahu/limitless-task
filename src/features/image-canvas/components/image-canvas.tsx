"use client";

import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import Image from "next/image";
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { useCamera } from "../hooks/use-camera";
import { ImageFrameContext } from "../hooks/use-image-frame";
import {
  type Camera,
  keepInView,
  panBy,
  type Point,
  type Size,
  toImagePosition,
  visibleCenter,
} from "../lib/camera";
import { ZoomControls } from "./zoom-controls";

export type CanvasImage = Size & { src: string; alt: string };

type ImageCanvasProps = {
  image: CanvasImage;
  /** Called with a 0–1 image position, or `null` for a click beside the image. */
  onCanvasClick: (position: Point | null) => void;
  /** Drawn on top of the image, in a box that always matches the image. */
  children?: ReactNode;
  /** Extra buttons for the corner of the canvas. */
  actions?: ReactNode;
};

/** Moving less than this counts as a click, not a drag. */
export const DRAG_THRESHOLD = { distance: 4 };

export function ImageCanvas({
  image,
  onCanvasClick,
  children,
  actions,
}: ImageCanvasProps) {
  const { viewportRef, camera, viewport, pan, zoomIn, zoomOut, reset } =
    useCamera(image);
  const imageRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: DRAG_THRESHOLD }),
  );

  const getVisibleCenter = useCallback(() => {
    if (!imageRef.current || !viewportRef.current) return { x: 0.5, y: 0.5 };
    return visibleCenter(
      imageRef.current.getBoundingClientRect(),
      viewportRef.current.getBoundingClientRect(),
    );
  }, [viewportRef]);

  const width = image.width * camera.scale;
  const height = image.height * camera.scale;
  const viewportWidth = viewport?.width ?? 0;
  const isReady = status === "ready" && viewport !== null;
  const frame = useMemo(
    () => ({ width, height, viewportWidth, isReady, getVisibleCenter }),
    [width, height, viewportWidth, isReady, getVisibleCenter],
  );

  return (
    <ImageFrameContext value={frame}>
      <div
        ref={viewportRef}
        data-canvas
        className="relative size-full overflow-hidden"
      >
        <DndContext
          id="canvas-pan"
          sensors={sensors}
          autoScroll={false}
          onDragEnd={({ delta }: DragEndEvent) => pan(delta)}
        >
          <Stage
            image={image}
            imageRef={imageRef}
            camera={camera}
            viewport={viewport}
            isReady={isReady}
            onCanvasClick={onCanvasClick}
            picture={
              status === "error" ? null : (
                <Image
                  key={attempt}
                  src={image.src}
                  alt={image.alt}
                  width={image.width}
                  height={image.height}
                  preload
                  draggable={false}
                  onLoad={() => setStatus("ready")}
                  onError={() => setStatus("error")}
                  className="size-full max-w-none"
                />
              )
            }
          >
            {isReady && children}
          </Stage>
        </DndContext>

        {status === "error" && (
          <div
            role="alert"
            className="absolute top-1/2 left-1/2 flex w-72 -translate-1/2 flex-col items-center gap-3 rounded-xl bg-white p-6 text-center shadow-lg"
          >
            <p className="text-sm">
              The image couldn&apos;t be loaded. Check your connection and try
              again.
            </p>
            <Button
              onClick={() => {
                setStatus("loading");
                setAttempt((count) => count + 1);
              }}
            >
              Try again
            </Button>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between *:pointer-events-auto">
          <ZoomControls
            scale={camera.scale}
            onZoomIn={zoomIn}
            onZoomOut={zoomOut}
            onReset={reset}
          />
          {actions}
        </div>
      </div>
    </ImageFrameContext>
  );
}

type StageProps = {
  image: Size;
  imageRef: RefObject<HTMLDivElement | null>;
  camera: Camera;
  viewport: Size | null;
  isReady: boolean;
  onCanvasClick: (position: Point | null) => void;
  picture: ReactNode;
  children: ReactNode;
};

/**
 * Two boxes with the same position and size: one holds the picture, the other
 * whatever is drawn on top. They are siblings on purpose. React events bubble
 * from popovers to their React parents, so anything nested inside the pan
 * surface would also pan the image and trigger canvas clicks.
 */
function Stage({
  image,
  imageRef,
  camera,
  viewport,
  isReady,
  onCanvasClick,
  picture,
  children,
}: StageProps) {
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: "canvas",
  });

  const shown =
    transform && viewport
      ? keepInView(panBy(camera, transform), image, viewport)
      : camera;
  const box: CSSProperties = {
    width: image.width * shown.scale,
    height: image.height * shown.scale,
    transform: `translate(${shown.x}px, ${shown.y}px)`,
    // Avoids a jump from the top-left corner before the first measurement.
    visibility: viewport ? undefined : "hidden",
  };

  const handleClick = (event: MouseEvent) => {
    const element = imageRef.current;
    const isOnImage = isReady && element?.contains(event.target as Node);
    onCanvasClick(
      element && isOnImage
        ? toImagePosition(
            { x: event.clientX, y: event.clientY },
            element.getBoundingClientRect(),
          )
        : null,
    );
  };

  return (
    <>
      <div
        ref={setNodeRef}
        {...listeners}
        onClick={handleClick}
        data-testid="canvas-surface"
        className={`absolute inset-0 touch-none select-none ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <div
          ref={imageRef}
          data-testid="canvas-image"
          style={box}
          className={`absolute top-0 left-0 bg-gray-300 shadow-xl ${isReady && !isDragging ? "cursor-crosshair" : ""}`}
        >
          {picture}
        </div>
      </div>
      <div
        style={box}
        className="pointer-events-none absolute top-0 left-0 *:pointer-events-auto"
      >
        {children}
      </div>
    </>
  );
}
