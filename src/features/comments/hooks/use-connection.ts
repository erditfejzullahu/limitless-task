"use client";

import {
  useErrorListener,
  useLostConnectionListener,
  useStatus,
} from "@liveblocks/react";
import { useState } from "react";

/**
 * - `ok`: connected, or still connecting for the first time
 * - `lost`: dropped, and Liveblocks is trying to reconnect
 * - `failed`: Liveblocks gave up, so only a reload can help
 */
export type Connection = "ok" | "lost" | "failed";

export function useConnection() {
  const status = useStatus();
  const [connection, setConnection] = useState<Connection>("ok");

  // Only fires once a disconnect lasts a few seconds, so short drops
  // don't make the banner flash.
  useLostConnectionListener((event) => {
    if (event === "lost") setConnection("lost");
    if (event === "restored") setConnection("ok");
    if (event === "failed") setConnection("failed");
  });

  useErrorListener((error) => {
    if (error.context.type === "ROOM_CONNECTION_ERROR") {
      setConnection("failed");
    }
  });

  return {
    connection,
    /** True from the very first moment of a drop, before the banner shows. */
    isOffline: status === "reconnecting" || status === "disconnected",
  };
}
