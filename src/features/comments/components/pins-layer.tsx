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
import { type Anchor, moveAnchor, parseAnchor } from "../lib/anchor";
import { ThreadPin } from "./thread-pin";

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
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: DRAG_THRESHOLD }),
  );

  const handleDragEnd = ({ active, delta }: DragEndEvent) => {
    const anchor = active.data.current?.anchor as Anchor | undefined;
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
      {threads.map((thread) => {
        const anchor = parseAnchor(thread.metadata);
        // Without a usable position there is no sensible place to draw it.
        if (!anchor) return null;
        return (
          <ThreadPin
            key={thread.id}
            thread={thread}
            anchor={anchor}
            isOpen={thread.id === openThreadId}
            onOpenChange={onOpenChange}
          />
        );
      })}
    </DndContext>
  );
}
