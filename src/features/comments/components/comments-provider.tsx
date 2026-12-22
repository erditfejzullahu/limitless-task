"use client";

import { LiveblocksProvider, RoomProvider } from "@liveblocks/react";
import type { ReactNode } from "react";
import { findUser, searchUsers } from "@/lib/users";

type CommentsProviderProps = { roomId: string; children: ReactNode };

export function CommentsProvider({ roomId, children }: CommentsProviderProps) {
  return (
    <LiveblocksProvider
      authEndpoint="/api/liveblocks-auth"
      resolveUsers={({ userIds }) =>
        userIds.map((id) => {
          const user = findUser(id);
          return user && { name: user.name };
        })
      }
      resolveMentionSuggestions={({ text }) =>
        searchUsers(text).map((user) => user.id)
      }
      preventUnsavedChanges
      // The other corners hold the canvas controls.
      badgeLocation="top-right"
    >
      <RoomProvider id={roomId}>{children}</RoomProvider>
    </LiveblocksProvider>
  );
}
