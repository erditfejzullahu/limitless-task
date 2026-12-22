import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAllThreads } from "./use-all-threads";

const liveblocks = vi.hoisted(() => ({ result: {} as object }));

vi.mock("@liveblocks/react", () => ({ useThreads: () => liveblocks.result }));

function renderWith(page: object) {
  const fetchMore = vi.fn();
  liveblocks.result = {
    threads: [],
    isLoading: false,
    hasFetchedAll: false,
    isFetchingMore: false,
    fetchMore,
    ...page,
  };
  const { result, rerender } = renderHook(() => useAllThreads());
  return { fetchMore, result, rerender };
}

describe("useAllThreads", () => {
  it("asks for the next page until there are no more", () => {
    const { fetchMore, rerender } = renderWith({});
    expect(fetchMore).toHaveBeenCalledTimes(1);

    liveblocks.result = { ...liveblocks.result, isFetchingMore: true };
    rerender();
    expect(fetchMore).toHaveBeenCalledTimes(1);

    liveblocks.result = { ...liveblocks.result, isFetchingMore: false };
    rerender();
    expect(fetchMore).toHaveBeenCalledTimes(2);

    liveblocks.result = { ...liveblocks.result, hasFetchedAll: true };
    rerender();
    expect(fetchMore).toHaveBeenCalledTimes(2);
  });

  it("waits for the first page", () => {
    const { fetchMore } = renderWith({
      isLoading: true,
      hasFetchedAll: undefined,
    });
    expect(fetchMore).not.toHaveBeenCalled();
  });

  it("reports a page that failed instead of asking forever", () => {
    const fetchMoreError = new Error("No");
    const { fetchMore, result } = renderWith({ fetchMoreError });
    expect(fetchMore).not.toHaveBeenCalled();
    expect(result.current.error).toBe(fetchMoreError);
  });
});
