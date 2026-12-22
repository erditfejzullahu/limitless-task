"use client";

import { useDraggable } from "@dnd-kit/core";
import type { ThreadData } from "@liveblocks/client";
import { CommentPin, FloatingThread } from "@liveblocks/react-ui";
import { memo } from "react";
import { useImageFrame } from "@/features/image-canvas";
import { findUser } from "@/lib/users";
import { moveAnchor, parseAnchor } from "../lib/anchor";
import { getThreadSide, PIN_SIZE } from "../lib/thread-side";
import { Anchored } from "./anchored";

type ThreadPinProps = {
  thread: ThreadData;
  isOpen: boolean;
  onOpenChange: (threadId: string, isOpen: boolean) => void;
};

/** Memoized: opening one thread must not re-render every other pin. */
export const ThreadPin = memo(function ThreadPin({
  thread,
  isOpen,
  onOpenChange,
}: ThreadPinProps) {
  const frame = useImageFrame();
  const anchor = parseAnchor(thread.metadata);
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: thread.id,
    data: { anchor },
  });

  // Without a usable position there is no sensible place to draw it.
  if (!anchor) return null;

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
        // Subscribing is about notifications, which this app doesn't have.
        showSubscription={false}
      >
        <CommentPin
          ref={setNodeRef}
          {...listeners}
          corner="top-left"
          size={PIN_SIZE}
          userId={authorId}
          aria-label={`Comment by ${author}`}
          // Important, because Liveblocks' own styles win over Tailwind's.
          className={`touch-none! ${thread.resolved ? "opacity-50!" : ""}`}
        />
      </FloatingThread>
    </Anchored>
  );
});
