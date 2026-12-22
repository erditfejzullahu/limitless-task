import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Connection } from "../hooks/use-connection";

type StatusBannerProps = {
  connection: Connection;
  isLoading: boolean;
  hasLoadError: boolean;
};

/** Shows the most important thing the user should know about the connection. */
export function StatusBanner({
  connection,
  isLoading,
  hasLoadError,
}: StatusBannerProps) {
  if (connection === "failed" || hasLoadError) {
    return (
      <Banner role="alert">
        {connection === "failed"
          ? "Couldn't connect to the comments."
          : "The comments couldn't be loaded."}
        <Button onClick={() => window.location.reload()}>Reload</Button>
      </Banner>
    );
  }
  if (connection === "lost") {
    return (
      <Banner role="alert">
        You&apos;re offline. Reconnecting… New comments are paused.
      </Banner>
    );
  }
  if (isLoading) return <Banner role="status">Loading comments…</Banner>;
  return null;
}

function Banner({
  role,
  children,
}: {
  role: "alert" | "status";
  children: ReactNode;
}) {
  return (
    <div
      role={role}
      className="flex items-center gap-3 rounded-xl bg-white px-4 py-2 text-sm shadow-lg"
    >
      {children}
    </div>
  );
}
