import type { CommentBody, ThreadData } from "@liveblocks/client";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateComment } from "./use-create-comment";

const liveblocks = vi.hoisted(() => ({
  createThread: vi.fn(),
  syncStatus: "synchronized",
}));

vi.mock("@liveblocks/react", () => ({
  useCreateThread: () => liveblocks.createThread,
  useSyncStatus: () => liveblocks.syncStatus,
}));

const comment = {
  anchor: { x: 0.2, y: 0.4 },
  body: { version: 1, content: [] } satisfies CommentBody,
};
const saved = [{ id: "th_new" }] as ThreadData[];

/** Submits a comment and shows it optimistically, like Liveblocks does. */
function submitComment() {
  const onFailure = vi.fn();
  const { result, rerender } = renderHook(
    (threads: ThreadData[] | undefined) =>
      useCreateComment({ threads, onFailure }),
    { initialProps: [] as ThreadData[] | undefined },
  );
  const update = (syncStatus: string, threads: ThreadData[] | undefined) => {
    liveblocks.syncStatus = syncStatus;
    rerender(threads);
  };

  result.current(comment);
  update("synchronizing", saved);
  return { onFailure, update };
}

describe("useCreateComment", () => {
  beforeEach(() => {
    liveblocks.syncStatus = "synchronized";
    liveblocks.createThread.mockReset().mockReturnValue({ id: "th_new" });
  });

  it("pins the new thread to its anchor", () => {
    submitComment();
    expect(liveblocks.createThread).toHaveBeenCalledWith({
      body: comment.body,
      metadata: comment.anchor,
    });
  });

  it("stays quiet when the comment is saved", () => {
    const { onFailure, update } = submitComment();
    update("synchronized", saved);
    expect(onFailure).not.toHaveBeenCalled();
  });

  it("hands the text back once when the thread disappears unsaved", () => {
    const { onFailure, update } = submitComment();
    update("synchronized", []);
    update("synchronized", []);
    expect(onFailure).toHaveBeenCalledExactlyOnceWith(comment);
  });

  it("doesn't mistake a later deletion for a failure", () => {
    const { onFailure, update } = submitComment();
    update("synchronized", saved);
    update("synchronized", []);
    expect(onFailure).not.toHaveBeenCalled();
  });

  it("waits while threads are unavailable", () => {
    const { onFailure, update } = submitComment();
    update("synchronizing", undefined);
    expect(onFailure).not.toHaveBeenCalled();
  });
});
