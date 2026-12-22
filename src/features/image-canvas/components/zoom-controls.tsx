import { Maximize, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_SCALE, MIN_SCALE } from "../lib/camera";

type ZoomControlsProps = {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
};

export function ZoomControls({
  scale,
  onZoomIn,
  onZoomOut,
  onReset,
}: ZoomControlsProps) {
  return (
    <div
      role="group"
      aria-label="Zoom"
      className="flex items-center rounded-xl bg-white p-1.5 shadow-lg"
    >
      <Button
        variant="icon"
        aria-label="Zoom out"
        onClick={onZoomOut}
        disabled={scale <= MIN_SCALE}
      >
        <Minus className="size-4" />
      </Button>
      <output
        aria-label="Zoom level"
        className="w-12 text-center text-sm tabular-nums"
      >
        {Math.round(scale * 100)}%
      </output>
      <Button
        variant="icon"
        aria-label="Zoom in"
        onClick={onZoomIn}
        disabled={scale >= MAX_SCALE}
      >
        <Plus className="size-4" />
      </Button>
      <Button variant="icon" aria-label="Fit image to screen" onClick={onReset}>
        <Maximize className="size-4" />
      </Button>
    </div>
  );
}
