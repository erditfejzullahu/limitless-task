"use client";

import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { ThreadData } from "@liveblocks/client";
import { useEditThreadMetadata } from "@liveblocks/react";
import { DRAG_THRESHOLD, useImageFrame } from "@/features/image-canvas";
import { type Anchor, moveAnchor } from "../lib/anchor";
import { ThreadPin } from "./thread-pin";

/** Not created during render: new options would re-render every pin. */
const SENSOR_OPTIONS = { activationConstraint: DRAG_THRESHOLD };

type PinsLayerProps = {
  threads: ThreadData[];
  openThreadId: string | null;
  onOpenChange: (threadId: string, isOpen: boolean) => void;
};

export function PinsLayer({
  threads,
  openThreadId,
  onOpenChange,
}: PinsLayerProps) {
  const frame = useImageFrame();
  const editThreadMetadata = useEditThreadMetadata();
  const sensors = useSensors(useSensor(PointerSensor, SENSOR_OPTIONS));

  const handleDragEnd = ({ active, delta }: DragEndEvent) => {
    const anchor = active.data.current?.anchor as Anchor | null | undefined;
    if (!anchor) return;
    editThreadMetadata({
      threadId: String(active.id),
      metadata: moveAnchor(anchor, delta, frame),
    });
  };

  return (
    <DndContext
      id="comment-pins"
      sensors={sensors}
      autoScroll={false}
      onDragEnd={handleDragEnd}
    >
      {threads.map((thread) => (
        <ThreadPin
          key={thread.id}
          thread={thread}
          isOpen={thread.id === openThreadId}
          onOpenChange={onOpenChange}
        />
      ))}
    </DndContext>
  );
}
