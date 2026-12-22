import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useConnection } from "./use-connection";

type ErrorListener = (error: { context: { type: string } }) => void;
type LostListener = (event: "lost" | "restored" | "failed") => void;

const liveblocks = vi.hoisted(() => ({
  status: "connected",
  emitError: (() => {}) as ErrorListener,
  emitLost: (() => {}) as LostListener,
}));

vi.mock("@liveblocks/react", () => ({
  useStatus: () => liveblocks.status,
  useErrorListener: (listener: ErrorListener) => {
    liveblocks.emitError = listener;
  },
  useLostConnectionListener: (listener: LostListener) => {
    liveblocks.emitLost = listener;
  },
}));

describe("useConnection", () => {
  beforeEach(() => {
    liveblocks.status = "connected";
  });

  it.each([
    ["initial", false],
    ["connecting", false],
    ["connected", false],
    ["reconnecting", true],
    ["disconnected", true],
  ])("while %s, offline is %s", (status, isOffline) => {
    liveblocks.status = status;
    const { result } = renderHook(() => useConnection());
    expect(result.current).toEqual({ connection: "ok", isOffline });
  });

  it("follows a connection that drops and comes back", () => {
    const { result } = renderHook(() => useConnection());
    act(() => liveblocks.emitLost("lost"));
    expect(result.current.connection).toBe("lost");
    act(() => liveblocks.emitLost("restored"));
    expect(result.current.connection).toBe("ok");
  });

  it("reports when Liveblocks stops trying to reconnect", () => {
    const { result } = renderHook(() => useConnection());
    act(() => liveblocks.emitLost("lost"));
    act(() => liveblocks.emitLost("failed"));
    expect(result.current.connection).toBe("failed");
  });

  it("reports a refused connection, but not a failed save", () => {
    const { result } = renderHook(() => useConnection());
    act(() =>
      liveblocks.emitError({ context: { type: "CREATE_COMMENT_ERROR" } }),
    );
    expect(result.current.connection).toBe("ok");
    act(() =>
      liveblocks.emitError({ context: { type: "ROOM_CONNECTION_ERROR" } }),
    );
    expect(result.current.connection).toBe("failed");
  });
});
