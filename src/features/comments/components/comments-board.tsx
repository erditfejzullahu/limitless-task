"use client";

import { useThreads } from "@liveblocks/react";
import { type CanvasImage, ImageCanvas } from "@/features/image-canvas";
import { useCreateComment } from "../hooks/use-create-comment";
import { useInteraction } from "../hooks/use-interaction";
import { AddCommentButton } from "./add-comment-button";
import { CommentsProvider } from "./comments-provider";
import { NewComment } from "./new-comment";
import { PinsLayer } from "./pins-layer";

type CommentsBoardProps = { roomId: string; image: CanvasImage };

export function CommentsBoard({ roomId, image }: CommentsBoardProps) {
  return (
    <CommentsProvider roomId={roomId}>
      <Board image={image} />
    </CommentsProvider>
  );
}

function Board({ image }: { image: CanvasImage }) {
  const { threads } = useThreads({ scrollOnLoad: false });
  const {
    interaction,
    composerRef,
    clickCanvas,
    compose,
    close,
    setThreadOpen,
    setComposerOpen,
  } = useInteraction();
  const createComment = useCreateComment({
    threads,
    onFailure: ({ anchor, body }) => compose(anchor, body),
  });

  return (
    <ImageCanvas
      image={image}
      onCanvasClick={clickCanvas}
      actions={<AddCommentButton onAdd={compose} />}
    >
      <PinsLayer
        threads={threads ?? []}
        openThreadId={
          interaction.type === "viewing" ? interaction.threadId : null
        }
        onOpenChange={setThreadOpen}
      />
      {interaction.type === "composing" && (
        <NewComment
          anchor={interaction.anchor}
          draft={interaction.draft}
          isDisabled={false}
          composerRef={composerRef}
          onOpenChange={setComposerOpen}
          onSubmit={(body) => {
            createComment({ anchor: interaction.anchor, body });
            close();
          }}
        />
      )}
    </ImageCanvas>
  );
}
