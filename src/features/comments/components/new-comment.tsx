"use client";

import type { CommentBody } from "@liveblocks/client";
import { useSelf } from "@liveblocks/react";
import { CommentPin, FloatingComposer } from "@liveblocks/react-ui";
import type { RefObject } from "react";
import { useImageFrame } from "@/features/image-canvas";
import type { Anchor } from "../lib/anchor";
import { getThreadSide, PIN_SIZE } from "../lib/thread-side";
import { Anchored } from "./anchored";

type NewCommentProps = {
  anchor: Anchor;
  /** Text to start with, when an earlier attempt could not be saved. */
  draft?: CommentBody;
  isDisabled: boolean;
  composerRef: RefObject<HTMLFormElement | null>;
  onOpenChange: (isOpen: boolean) => void;
  onSubmit: (body: CommentBody) => void;
};

export function NewComment({
  anchor,
  draft,
  isDisabled,
  composerRef,
  onOpenChange,
  onSubmit,
}: NewCommentProps) {
  const frame = useImageFrame();
  const userId = useSelf((self) => self.id);

  return (
    <Anchored anchor={anchor} isOnTop>
      <FloatingComposer
        ref={composerRef}
        // Before sign-in completes the editor is read-only and can't take focus,
        // so anything typed would be lost. Until then only the pin is shown.
        open={userId !== null}
        onOpenChange={onOpenChange}
        side={getThreadSide({
          x: anchor.x,
          imageWidth: frame.width,
          viewportWidth: frame.viewportWidth,
        })}
        defaultValue={draft}
        disabled={isDisabled}
        showAttachments={false}
        onComposerSubmit={({ body }, event) => {
          // We create the thread ourselves, to be able to recover the text.
          event.preventDefault();
          onSubmit(body);
        }}
      >
        <CommentPin
          corner="top-left"
          size={PIN_SIZE}
          userId={userId ?? undefined}
          aria-label="New comment"
        />
      </FloatingComposer>
    </Anchored>
  );
}
