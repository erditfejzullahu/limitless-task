"use client";

import type { CommentBody, ThreadData } from "@liveblocks/client";
import { useCreateThread, useSyncStatus } from "@liveblocks/react";
import { useEffect, useEffectEvent, useRef } from "react";
import type { Anchor } from "../lib/anchor";

type UnsavedComment = { anchor: Anchor; body: CommentBody };

type Options = {
  threads: ThreadData[] | undefined;
  onFailure: (comment: UnsavedComment) => void;
};

/**
 * Creates a thread and hands the text back if it could not be saved.
 *
 * Liveblocks shows a new thread right away and removes it again if saving
 * fails. It only reports failures the server answered; when the network drops,
 * the thread just disappears. So instead of waiting for an error, this watches
 * for a thread that vanished before everything was synchronized.
 */
export function useCreateComment({ threads, onFailure }: Options) {
  const createThread = useCreateThread();
  const syncStatus = useSyncStatus();
  const unsaved = useRef(new Map<string, UnsavedComment>());
  const reportFailure = useEffectEvent(onFailure);

  useEffect(() => {
    if (!threads) return;

    for (const [threadId, comment] of unsaved.current) {
      const isShown = threads.some((thread) => thread.id === threadId);
      if (!isShown) {
        unsaved.current.delete(threadId);
        reportFailure(comment);
      } else if (syncStatus === "synchronized") {
        unsaved.current.delete(threadId);
      }
    }
  }, [threads, syncStatus]);

  return (comment: UnsavedComment) => {
    const thread = createThread({
      body: comment.body,
      metadata: comment.anchor,
    });
    unsaved.current.set(thread.id, comment);
  };
}
