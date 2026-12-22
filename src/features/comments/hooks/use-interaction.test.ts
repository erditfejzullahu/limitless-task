import type { ThreadData } from "@liveblocks/client";
import { act, fireEvent, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useInteraction } from "./use-interaction";

const anchor = { x: 0.5, y: 0.5 };
const pressCanvas = () => fireEvent.pointerDown(screen.getByTestId("canvas"));
const pressPin = () => fireEvent.pointerDown(screen.getByText("pin"));
const pressDismiss = () => fireEvent.pointerDown(screen.getByText("Dismiss"));
const pressKey = (key: string) => fireEvent.keyDown(window, { key });

const threads = (...ids: string[]) => ids.map((id) => ({ id }) as ThreadData);

/** Renders the hook next to the page structure it looks at. */
function setup() {
  document.body.innerHTML = `
    <div data-canvas data-testid="canvas"><button data-pin>pin</button></div>
    <div data-messages><button>Dismiss</button></div>
    <form data-testid="composer"><span data-placeholder></span></form>`;
  const { result, rerender: showThreads } = renderHook(
    (shown: ThreadData[]) => useInteraction(shown),
    { initialProps: threads("a", "b") },
  );
  return {
    showThreads,
    get api() {
      return result.current;
    },
    /** Attaches the composer, as Liveblocks does when it opens. */
    openComposer(text?: string) {
      const form = screen.getByTestId<HTMLFormElement>("composer");
      if (text) form.textContent = text;
      act(() => result.current.compose(anchor));
      result.current.composerRef.current = form;
      return form;
    },
  };
}

describe("useInteraction", () => {
  let page: ReturnType<typeof setup>;
  beforeEach(() => {
    page = setup();
  });

  describe("with nothing open", () => {
    it("starts a comment where the image is clicked", () => {
      act(() => page.api.clickCanvas(anchor));
      expect(page.api.interaction).toEqual({ type: "composing", anchor });
    });

    it("ignores clicks beside the image", () => {
      act(() => page.api.clickCanvas(null));
      expect(page.api.interaction.type).toBe("idle");
    });
  });

  describe("with a thread open", () => {
    beforeEach(() => {
      act(() => page.api.setThreadOpen("a", true));
    });

    it("stays open when the canvas is pressed, as at the start of a pan", () => {
      pressCanvas();
      act(() => page.api.setThreadOpen("a", false));
      expect(page.api.interaction).toEqual({ type: "viewing", threadId: "a" });
    });

    it("stays open when an error message is dismissed", () => {
      pressDismiss();
      act(() => page.api.setThreadOpen("a", false));
      expect(page.api.interaction).toEqual({ type: "viewing", threadId: "a" });

      pressKey("Escape");
      act(() => page.api.setThreadOpen("a", false));
      expect(page.api.interaction.type).toBe("idle");
    });

    it("closes on a canvas click without starting a comment", () => {
      pressCanvas();
      act(() => page.api.clickCanvas(anchor));
      expect(page.api.interaction.type).toBe("idle");
    });

    it("closes when its pin is pressed or Escape is hit", () => {
      pressPin();
      act(() => page.api.setThreadOpen("a", false));
      expect(page.api.interaction.type).toBe("idle");

      act(() => page.api.setThreadOpen("a", true));
      pressKey("Escape");
      act(() => page.api.setThreadOpen("a", false));
      expect(page.api.interaction.type).toBe("idle");
    });

    it("isn't closed by a late request from another thread", () => {
      pressPin();
      act(() => page.api.setThreadOpen("b", true));
      act(() => page.api.setThreadOpen("a", false));
      expect(page.api.interaction).toEqual({ type: "viewing", threadId: "b" });
    });
  });

  it("starts a comment on the first click after the open thread was deleted", () => {
    act(() => page.api.setThreadOpen("a", true));
    page.showThreads(threads("b"));
    expect(page.api.interaction.type).toBe("idle");

    act(() => page.api.clickCanvas(anchor));
    expect(page.api.interaction).toEqual({ type: "composing", anchor });
  });

  it("closes an empty composer on a canvas click", () => {
    page.openComposer();
    act(() => page.api.clickCanvas(anchor));
    expect(page.api.interaction.type).toBe("idle");
  });

  it("keeps an empty composer when an error message is dismissed", () => {
    page.openComposer();
    pressDismiss();
    act(() => page.api.setComposerOpen(false));
    expect(page.api.interaction.type).toBe("composing");
  });

  it("only discards unsent text on Escape", () => {
    page.openComposer("Half a thought");

    act(() => page.api.clickCanvas({ x: 0.1, y: 0.1 }));
    act(() => page.api.setThreadOpen("a", true));
    act(() => page.api.setComposerOpen(false));
    expect(page.api.interaction).toMatchObject({ type: "composing", anchor });

    pressKey("Escape");
    act(() => page.api.setComposerOpen(false));
    expect(page.api.interaction.type).toBe("idle");
  });

  it("isn't blocked by text in a composer that is already gone", () => {
    page.openComposer("Sent a moment ago").remove();
    act(() => page.api.setThreadOpen("a", true));
    expect(page.api.interaction).toEqual({ type: "viewing", threadId: "a" });
  });
});
