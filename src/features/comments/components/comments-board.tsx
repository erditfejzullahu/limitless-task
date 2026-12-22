"use client";

import { useThreads } from "@liveblocks/react";
import { useState } from "react";
import { Toast } from "@/components/ui/toast";
import { type CanvasImage, ImageCanvas } from "@/features/image-canvas";
import { useConnection } from "../hooks/use-connection";
import { useCreateComment } from "../hooks/use-create-comment";
import { useInteraction } from "../hooks/use-interaction";
import { useSaveErrors } from "../hooks/use-save-errors";
import { AddCommentButton } from "./add-comment-button";
import { CommentsProvider } from "./comments-provider";
import { NewComment } from "./new-comment";
import { PinsLayer } from "./pins-layer";
import { StatusBanner } from "./status-banner";

type CommentsBoardProps = { roomId: string; image: CanvasImage };

export function CommentsBoard({ roomId, image }: CommentsBoardProps) {
  return (
    <CommentsProvider roomId={roomId}>
      <Board image={image} />
    </CommentsProvider>
  );
}

function Board({ image }: { image: CanvasImage }) {
  const { threads, isLoading, error } = useThreads({ scrollOnLoad: false });
  const { connection, isOffline } = useConnection();
  const {
    interaction,
    composerRef,
    clickCanvas,
    compose,
    close,
    setThreadOpen,
    setComposerOpen,
  } = useInteraction();

  const [toast, setToast] = useState<{ id: number; message: string }>();
  const showToast = (message: string) =>
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message }));

  useSaveErrors(showToast);
  const createComment = useCreateComment({
    threads,
    onFailure: ({ anchor, body }) => {
      compose(anchor, body);
      showToast("Your comment couldn't be saved. Please send it again.");
    },
  });

  return (
    <div className="relative size-full">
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
            isDisabled={isOffline}
            composerRef={composerRef}
            onOpenChange={setComposerOpen}
            onSubmit={(body) => {
              createComment({ anchor: interaction.anchor, body });
              close();
            }}
          />
        )}
      </ImageCanvas>

      <div className="pointer-events-none absolute inset-x-4 top-16 z-20 flex flex-col items-center gap-2 *:pointer-events-auto sm:top-4">
        <StatusBanner
          connection={connection}
          isLoading={isLoading}
          hasLoadError={error !== undefined}
        />
        {toast && (
          <Toast
            key={toast.id}
            message={toast.message}
            onDismiss={() => setToast(undefined)}
          />
        )}
      </div>
    </div>
  );
}
