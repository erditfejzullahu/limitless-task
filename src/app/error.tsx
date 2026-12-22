"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

type ErrorPageProps = { error: unknown; retry: () => void };

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-semibold">Something went wrong</h1>
      <p className="text-sm text-gray-600">
        Your saved comments are safe. Try opening the board again.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
