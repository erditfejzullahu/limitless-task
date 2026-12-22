"use client";

import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useImageFrame } from "@/features/image-canvas";
import type { Anchor } from "../lib/anchor";

type AddCommentButtonProps = { onAdd: (anchor: Anchor) => void };

/** Starts a comment in the middle of what's visible; works from a keyboard. */
export function AddCommentButton({ onAdd }: AddCommentButtonProps) {
  const { isReady, getVisibleCenter } = useImageFrame();

  return (
    <Button
      variant="floating"
      aria-label="Add comment"
      disabled={!isReady}
      onClick={() => onAdd(getVisibleCenter())}
    >
      <MessageSquarePlus className="size-5" />
    </Button>
  );
}
