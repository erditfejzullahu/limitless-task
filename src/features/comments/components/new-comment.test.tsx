import type { CommentBody } from "@liveblocks/client";
import { fireEvent, render, screen } from "@testing-library/react";
import type { FormEvent, ReactNode } from "react";
import { createRef } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewComment } from "./new-comment";

type FloatingComposerProps = {
  open: boolean;
  disabled: boolean;
  defaultValue?: CommentBody;
  onComposerSubmit: (comment: { body: CommentBody }, event: FormEvent) => void;
  children: ReactNode;
};

const { useSelf, body } = vi.hoisted(() => ({
  useSelf: vi.fn(),
  body: { version: 1, content: [] } as CommentBody,
}));

vi.mock("@liveblocks/react", () => ({ useSelf }));
vi.mock("@liveblocks/react-ui", () => ({
  CommentPin: () => <span>Pin</span>,
  FloatingComposer: (props: FloatingComposerProps) => (
    <>
      {props.children}
      {props.open && (
        <form
          aria-label="Composer"
          data-draft={JSON.stringify(props.defaultValue)}
          onSubmit={(event) => props.onComposerSubmit({ body }, event)}
        >
          <button disabled={props.disabled}>Send</button>
        </form>
      )}
    </>
  ),
}));
vi.mock("@/features/image-canvas", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useImageFrame: () => ({ width: 1000, height: 1000, viewportWidth: 1200 }),
}));

function renderNewComment(
  props: { draft?: CommentBody; isDisabled?: boolean } = {},
) {
  const onSubmit = vi.fn();
  render(
    <NewComment
      anchor={{ x: 0.5, y: 0.5 }}
      isDisabled={false}
      composerRef={createRef()}
      onOpenChange={vi.fn()}
      onSubmit={onSubmit}
      {...props}
    />,
  );
  return { onSubmit };
}

describe("NewComment", () => {
  beforeEach(() => {
    useSelf.mockReturnValue("user-0");
  });

  it("shows only the pin until sign-in completes, so no text is lost", () => {
    useSelf.mockReturnValue(null);
    renderNewComment();
    expect(screen.getByText("Pin")).toBeVisible();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
  });

  it("hands over the text and stops Liveblocks from saving it too", () => {
    const { onSubmit } = renderNewComment();
    const wasAllowed = fireEvent.submit(screen.getByRole("form"));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(body);
    expect(wasAllowed).toBe(false);
  });

  it("starts with the text of an attempt that failed", () => {
    renderNewComment({ draft: body });
    expect(screen.getByRole("form")).toHaveAttribute(
      "data-draft",
      JSON.stringify(body),
    );
  });

  it("can't send while offline", () => {
    renderNewComment({ isDisabled: true });
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
});
