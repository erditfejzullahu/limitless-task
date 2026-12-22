"use client";

import { X } from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { Button } from "./button";

const VISIBLE_MS = 8000;

type ToastProps = { message: string; onDismiss: () => void };

/** Give it a new `key` for every message, so each gets its full time. */
export function Toast({ message, onDismiss }: ToastProps) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    const timer = setTimeout(() => dismiss(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      role="alert"
      className="flex items-center gap-2 rounded-xl bg-gray-900 py-1.5 pr-1.5 pl-4 text-sm text-white shadow-lg"
    >
      {message}
      <Button
        variant="icon"
        aria-label="Dismiss"
        className="hover:bg-gray-700"
        onClick={onDismiss}
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
