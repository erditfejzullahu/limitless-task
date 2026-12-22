import type { ThreadData } from "@liveblocks/client";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PinsLayer } from "./pins-layer";

type FloatingThreadProps = {
  thread: ThreadData;
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
  side: string;
  children: ReactNode;
};

const { renderedThread } = vi.hoisted(() => ({ renderedThread: vi.fn() }));

vi.mock("@liveblocks/react", () => ({ useEditThreadMetadata: () => vi.fn() }));
vi.mock("@liveblocks/react-ui", () => ({
  FloatingThread: (props: FloatingThreadProps) => {
    renderedThread(props.thread.id);
    return (
      <div
        data-testid={props.thread.id}
        data-open={props.open}
        data-side={props.side}
        onClick={() => props.onOpenChange(!props.open)}
      >
        {props.children}
      </div>
    );
  },
  CommentPin: (props: ComponentProps<"button">) => (
    <button aria-label={props["aria-label"]} className={props.className} />
  ),
}));
vi.mock("@/features/image-canvas", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useImageFrame: () => frame,
}));

const frame = { width: 1000, height: 1000, viewportWidth: 1200 };

function thread(id: string, overrides: object = {}) {
  return {
    id,
    metadata: { x: 0.25, y: 0.5 },
    comments: [{ userId: "user-4" }],
    resolved: false,
    ...overrides,
  } as unknown as ThreadData;
}

describe("PinsLayer", () => {
  beforeEach(() => {
    renderedThread.mockClear();
  });

  it("places a pin on its spot, named after its author", () => {
    render(
      <PinsLayer
        threads={[thread("th_1")]}
        openThreadId={null}
        onOpenChange={vi.fn()}
      />,
    );
    const pin = screen.getByRole("button", { name: "Comment by Grace Wilson" });
    expect(pin.closest("[data-pin]")).toHaveStyle({ left: "25%", top: "50%" });
  });

  it("skips a thread without a usable position and keeps the others", () => {
    render(
      <PinsLayer
        threads={[thread("th_bad", { metadata: {} }), thread("th_ok")]}
        openThreadId={null}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.queryByTestId("th_bad")).not.toBeInTheDocument();
    expect(screen.getByTestId("th_ok")).toBeVisible();
  });

  it("still shows comments by someone it doesn't know", () => {
    render(
      <PinsLayer
        threads={[thread("th_1", { comments: [{ userId: "gone" }] })]}
        openThreadId={null}
        onOpenChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName(
      "Comment by unknown",
    );
  });

  it("dims only resolved threads", () => {
    render(
      <PinsLayer
        threads={[thread("th_1"), thread("th_2", { resolved: true })]}
        openThreadId={null}
        onOpenChange={vi.fn()}
      />,
    );
    const [open, resolved] = screen.getAllByRole("button");
    expect(open).not.toHaveClass("opacity-50!");
    expect(resolved).toHaveClass("opacity-50!");
  });

  it("says which thread asked to open or close", () => {
    const onOpenChange = vi.fn();
    render(
      <PinsLayer
        threads={[thread("th_1"), thread("th_2")]}
        openThreadId="th_2"
        onOpenChange={onOpenChange}
      />,
    );
    fireEvent.click(screen.getByTestId("th_1"));
    expect(onOpenChange).toHaveBeenLastCalledWith("th_1", true);
    fireEvent.click(screen.getByTestId("th_2"));
    expect(onOpenChange).toHaveBeenLastCalledWith("th_2", false);
  });

  it("only re-renders the thread that opens", () => {
    const threads = [thread("th_1"), thread("th_2"), thread("th_3")];
    const onOpenChange = vi.fn();
    const layer = (openThreadId: string | null) => (
      <PinsLayer
        threads={threads}
        openThreadId={openThreadId}
        onOpenChange={onOpenChange}
      />
    );
    const { rerender } = render(layer(null));
    renderedThread.mockClear();

    rerender(layer("th_2"));
    expect(screen.getByTestId("th_2")).toHaveAttribute("data-open", "true");
    expect(new Set(renderedThread.mock.calls.flat())).toEqual(
      new Set(["th_2"]),
    );
  });
});
