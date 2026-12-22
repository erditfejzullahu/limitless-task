"use client";

import { useDraggable } from "@dnd-kit/core";
import type { ThreadData } from "@liveblocks/client";
import { CommentPin, FloatingThread } from "@liveblocks/react-ui";
import { memo } from "react";
import { useImageFrame } from "@/features/image-canvas";
import { findUser } from "@/lib/users";
import { type Anchor, moveAnchor } from "../lib/anchor";
import { getThreadSide, PIN_SIZE } from "../lib/thread-side";
import { Anchored } from "./anchored";

type ThreadPinProps = {
  thread: ThreadData;
  anchor: Anchor;
  isOpen: boolean;
  onOpenChange: (threadId: string, isOpen: boolean) => void;
};

export const ThreadPin = memo(function ThreadPin({
  thread,
  anchor,
  isOpen,
  onOpenChange,
}: ThreadPinProps) {
  const frame = useImageFrame();
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: thread.id,
    data: { anchor },
  });

  const shown = transform ? moveAnchor(anchor, transform, frame) : anchor;
  const authorId = thread.comments[0]?.userId;
  const author = findUser(authorId)?.name ?? "unknown";

  return (
    <Anchored anchor={shown} isOnTop={isOpen || isDragging}>
      <FloatingThread
        thread={thread}
        open={isOpen}
        onOpenChange={(open) => onOpenChange(thread.id, open)}
        side={getThreadSide({
          x: shown.x,
          imageWidth: frame.width,
          viewportWidth: frame.viewportWidth,
        })}
        showAttachments={false}
      >
        <CommentPin
          ref={setNodeRef}
          {...listeners}
          corner="top-left"
          size={PIN_SIZE}
          userId={authorId}
          aria-label={`Comment by ${author}`}
          className={`touch-none ${thread.resolved ? "opacity-50" : ""}`}
        />
      </FloatingThread>
    </Anchored>
  );
});
