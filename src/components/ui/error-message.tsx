"use client";

import { useEffect } from "react";
import { Button } from "./button";

export type ErrorMessageProps = { error: unknown };

/** Shared by the route's error page and the one that replaces the layout. */
export function ErrorMessage({ error }: ErrorMessageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-semibold">Something went wrong</h1>
      <p className="text-sm text-gray-600">
        Your saved comments are safe. Try opening the board again.
      </p>
      {/* Not Next's `retry`: React remembers code that failed to download, so
          only a real reload fetches it again. */}
      <Button onClick={() => window.location.reload()}>Reload</Button>
    </main>
  );
}
