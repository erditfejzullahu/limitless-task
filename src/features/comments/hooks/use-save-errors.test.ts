import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSaveErrors } from "./use-save-errors";

type Listener = (error: { context: { type: string } }) => void;

const liveblocks = vi.hoisted(() => ({
  emitError: (() => {}) as Listener,
}));

vi.mock("@liveblocks/react", () => ({
  useErrorListener: (listener: Listener) => {
    liveblocks.emitError = listener;
  },
}));

/** jsdom has no PromiseRejectionEvent. */
function rejectUnhandled(reason: unknown) {
  window.dispatchEvent(
    Object.assign(new Event("unhandledrejection"), { reason }),
  );
}

function listen() {
  const onError = vi.fn();
  return { onError, ...renderHook(() => useSaveErrors(onError)) };
}

describe("useSaveErrors", () => {
  it("explains a change the server refused", () => {
    const { onError } = listen();
    liveblocks.emitError({ context: { type: "EDIT_THREAD_METADATA_ERROR" } });
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      "The pin couldn't be moved. Please try again.",
    );
  });

  it("stays quiet about errors that are shown elsewhere", () => {
    const { onError } = listen();
    liveblocks.emitError({ context: { type: "CREATE_THREAD_ERROR" } });
    expect(onError).not.toHaveBeenCalled();
  });

  it("explains a change lost to the network", () => {
    const { onError } = listen();
    rejectUnhandled(new TypeError("Failed to fetch"));
    expect(onError).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("Check your connection"),
    );
  });

  it("doesn't blame the network for other errors", () => {
    const { onError } = listen();
    rejectUnhandled(new Error("A bug"));
    expect(onError).not.toHaveBeenCalled();
  });

  it("stops listening once it's gone", () => {
    const { onError, unmount } = listen();
    unmount();
    rejectUnhandled(new TypeError("Failed to fetch"));
    expect(onError).not.toHaveBeenCalled();
  });
});
