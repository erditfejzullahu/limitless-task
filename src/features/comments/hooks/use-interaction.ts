"use client";

import type { CommentBody, ThreadData } from "@liveblocks/client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Anchor } from "../lib/anchor";

export type Interaction =
  | { type: "idle" }
  | { type: "composing"; anchor: Anchor; draft?: CommentBody }
  | { type: "viewing"; threadId: string };

const IDLE: Interaction = { type: "idle" };

/**
 * What the user last touched. `keepOpen` is anything that must not close a
 * popover by itself: the canvas, and messages such as a failed save.
 */
function useLastInput() {
  const lastInput = useRef<"keepOpen" | "escape" | "other">("other");

  useEffect(() => {
    const onPointerDown = ({ target }: PointerEvent) => {
      const element = target instanceof Element ? target : null;
      const isOnCanvas =
        element?.closest("[data-canvas]") && !element.closest("[data-pin]");
      const isOnMessage = element?.closest("[data-messages]");
      lastInput.current = isOnCanvas || isOnMessage ? "keepOpen" : "other";
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      lastInput.current = key === "Escape" ? "escape" : "other";
    };

    // Capture, so this runs before any popover reacts to the same event.
    window.addEventListener("pointerdown", onPointerDown, { capture: true });
    window.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, {
        capture: true,
      });
      window.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, []);

  return lastInput;
}

/**
 * Tracks the one thing that can be open at a time: a thread or a new comment.
 *
 * Liveblocks' popovers ask to close on every press outside them, including the
 * press that starts a pan or hits a zoom button. Those requests are ignored
 * here. A real click on the canvas closes things instead, which arrives
 * through `clickCanvas` and never fires after a drag. Presses on messages are
 * ignored too, so dismissing an error doesn't close the thread it is about.
 */
export function useInteraction(threads: ThreadData[] | undefined) {
  const [interaction, setInteraction] = useState<Interaction>(IDLE);

  // The open thread can disappear, deleted here or by someone else. Without
  // this, the next click would "close" it instead of starting a comment.
  if (
    interaction.type === "viewing" &&
    threads?.every((thread) => thread.id !== interaction.threadId)
  ) {
    setInteraction(IDLE);
  }

  const composerRef = useRef<HTMLFormElement>(null);
  const lastInput = useLastInput();

  const hasUnsentText = useCallback(() => {
    const composer = composerRef.current;
    // Liveblocks doesn't clear this ref when the composer closes.
    if (!composer?.isConnected) return false;
    // The editor only renders its placeholder while it is empty.
    return composer.querySelector("[data-placeholder]") === null;
  }, []);

  const close = useCallback(() => setInteraction(IDLE), []);

  const compose = useCallback(
    (anchor: Anchor, draft?: CommentBody) => {
      if (!hasUnsentText()) {
        setInteraction({ type: "composing", anchor, draft });
      }
    },
    [hasUnsentText],
  );

  const clickCanvas = useCallback(
    (anchor: Anchor | null) => {
      if (hasUnsentText()) return;
      setInteraction((current) =>
        current.type === "idle" && anchor
          ? { type: "composing", anchor }
          : IDLE,
      );
    },
    [hasUnsentText],
  );

  const setThreadOpen = useCallback(
    (threadId: string, isOpen: boolean) => {
      if (isOpen) {
        if (!hasUnsentText()) setInteraction({ type: "viewing", threadId });
      } else if (lastInput.current !== "keepOpen") {
        setInteraction((current) =>
          current.type === "viewing" && current.threadId === threadId
            ? IDLE
            : current,
        );
      }
    },
    [hasUnsentText, lastInput],
  );

  const setComposerOpen = useCallback(
    (isOpen: boolean) => {
      if (isOpen || lastInput.current === "keepOpen") return;
      // Escape is a clear "discard this"; losing focus is not.
      if (lastInput.current === "escape" || !hasUnsentText()) close();
    },
    [close, hasUnsentText, lastInput],
  );

  return {
    interaction,
    composerRef,
    clickCanvas,
    compose,
    close,
    setThreadOpen,
    setComposerOpen,
  };
}
