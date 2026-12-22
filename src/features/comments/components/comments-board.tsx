"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Toast } from "@/components/ui/toast";
import { type CanvasImage, ImageCanvas } from "@/features/image-canvas";
import { useAllThreads } from "../hooks/use-all-threads";
import { useConnection } from "../hooks/use-connection";
import { useCreateComment } from "../hooks/use-create-comment";
import { useInteraction } from "../hooks/use-interaction";
import { useSaveErrors } from "../hooks/use-save-errors";
import { AddCommentButton } from "./add-comment-button";
import { CommentsProvider } from "./comments-provider";
import { StatusBanner } from "./status-banner";
import { UserSwitcher } from "./user-switcher";

// Liveblocks' comment UI, with its rich text editor, is the largest part of the
// app's code. Loading it separately lets the image show and pan without it.
// `ssr: false` also keeps the wait local: without it, the whole page would fall
// back to `loading.tsx`.
const PinsLayer = dynamic(
  () => import("./pins-layer").then((module) => module.PinsLayer),
  { ssr: false },
);
const NewComment = dynamic(
  () => import("./new-comment").then((module) => module.NewComment),
  { ssr: false },
);

type CommentsBoardProps = { roomId: string; image: CanvasImage };

export function CommentsBoard({ roomId, image }: CommentsBoardProps) {
  return (
    <CommentsProvider roomId={roomId}>
      <Board image={image} />
    </CommentsProvider>
  );
}

function Board({ image }: { image: CanvasImage }) {
  const { threads, isLoading, error } = useAllThreads();
  const { connection, isOffline } = useConnection();
  const {
    interaction,
    composerRef,
    clickCanvas,
    compose,
    close,
    setThreadOpen,
    setComposerOpen,
  } = useInteraction(threads);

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

      <div className="absolute top-4 left-4 z-10">
        <UserSwitcher />
      </div>

      <div
        data-messages
        className="pointer-events-none absolute inset-x-4 top-16 z-20 flex flex-col items-center gap-2 *:pointer-events-auto lg:top-4"
      >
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
