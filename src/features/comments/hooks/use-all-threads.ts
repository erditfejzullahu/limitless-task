"use client";

import { useThreads } from "@liveblocks/react";
import { useEffect } from "react";

/**
 * Every thread on the board. Liveblocks loads threads 50 at a time, so without
 * asking for the next page, a busy board would silently miss some pins.
 */
export function useAllThreads() {
  const {
    threads,
    isLoading,
    error,
    hasFetchedAll,
    isFetchingMore,
    fetchMore,
    fetchMoreError,
  } = useThreads({ scrollOnLoad: false });

  const hasNextPage =
    hasFetchedAll === false && !isFetchingMore && !fetchMoreError;

  useEffect(() => {
    if (hasNextPage) fetchMore?.();
  }, [hasNextPage, fetchMore]);

  return { threads, isLoading, error: error ?? fetchMoreError };
}
