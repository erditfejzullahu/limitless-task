import type { ReactNode } from "react";
import type { Anchor } from "../lib/anchor";

type AnchoredProps = {
  anchor: Anchor;
  isOnTop?: boolean;
  children: ReactNode;
};

/**
 * Places its children on the image. The parent box always has the exact size
 * of the image, so percentages stay correct at every zoom level on their own.
 */
export function Anchored({ anchor, isOnTop, children }: AnchoredProps) {
  return (
    <div
      data-pin
      className={`absolute ${isOnTop ? "z-10" : ""}`}
      style={{ left: `${anchor.x * 100}%`, top: `${anchor.y * 100}%` }}
    >
      {children}
    </div>
  );
}
