"use client";

import { useErrorListener } from "@liveblocks/react";
import { useEffect, useEffectEvent } from "react";
import { getErrorMessage } from "../lib/error-messages";

/** Calls `onError` with a readable message when a change couldn't be saved. */
export function useSaveErrors(onError: (message: string) => void) {
  useErrorListener((error) => {
    const message = getErrorMessage(error.context.type);
    if (message) onError(message);
  });

  // Liveblocks undoes a change that failed because of the network, but throws
  // the error instead of passing it to the listener above. `fetch` signals
  // network problems with a TypeError.
  const handleRejection = useEffectEvent((event: PromiseRejectionEvent) => {
    if (event.reason instanceof TypeError) {
      onError("Your last change couldn't be saved. Check your connection.");
    }
  });

  useEffect(() => {
    const listener = (event: PromiseRejectionEvent) => handleRejection(event);
    window.addEventListener("unhandledrejection", listener);
    return () => window.removeEventListener("unhandledrejection", listener);
  }, []);
}
