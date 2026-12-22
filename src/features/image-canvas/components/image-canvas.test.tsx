import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useImageFrame } from "../hooks/use-image-frame";
import { ImageCanvas } from "./image-canvas";

const image = { src: "/a.svg", alt: "A chart", width: 800, height: 1000 };
/** Fits the image at exactly 100%, with room to spare on every side. */
const viewport = { width: 1200, height: 1400 };

/** jsdom has no layout, so the sizes a browser would measure are filled in. */
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly onResize: () => void) {}
      observe() {
        this.onResize();
      }
      disconnect() {}
    },
  );
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(
    viewport.width,
  );
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(
    viewport.height,
  );
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const isImage = this.matches("[data-testid=canvas-image]");
      return isImage
        ? new DOMRect(200, 200, image.width, image.height)
        : new DOMRect(0, 0, viewport.width, viewport.height);
    },
  );
  return () => vi.unstubAllGlobals();
});

function renderCanvas() {
  const onCanvasClick = vi.fn();
  render(
    <ImageCanvas image={image} onCanvasClick={onCanvasClick}>
      <p>A pin</p>
    </ImageCanvas>,
  );
  return { onCanvasClick };
}

async function renderLoaded() {
  const canvas = renderCanvas();
  fireEvent.load(screen.getByRole("img"));
  await screen.findByText("A pin");
  return canvas;
}

const zoomLevel = () => screen.getByRole("status", { name: "Zoom level" });
const position = () => screen.getByTestId("canvas-image").style.transform;

describe("ImageCanvas", () => {
  it("shows what is drawn on top once the image has loaded", async () => {
    renderCanvas();
    expect(screen.queryByText("A pin")).not.toBeInTheDocument();
    fireEvent.load(screen.getByRole("img"));
    expect(await screen.findByText("A pin")).toBeVisible();
  });

  it("offers another try when the image fails, and recovers", async () => {
    renderCanvas();
    fireEvent.error(screen.getByRole("img"));
    expect(screen.getByRole("alert")).toHaveTextContent("couldn't be loaded");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.load(screen.getByRole("img"));
    expect(await screen.findByText("A pin")).toBeVisible();
  });

  it("reports clicks as positions on the image", async () => {
    const { onCanvasClick } = await renderLoaded();
    fireEvent.click(screen.getByRole("img"), { clientX: 400, clientY: 700 });
    expect(onCanvasClick).toHaveBeenLastCalledWith({ x: 0.25, y: 0.5 });
  });

  it("reports clicks beside the image as null", async () => {
    const { onCanvasClick } = await renderLoaded();
    fireEvent.click(screen.getByTestId("canvas-surface"));
    expect(onCanvasClick).toHaveBeenLastCalledWith(null);
  });

  it("has no positions to report while the image is loading", () => {
    const { onCanvasClick } = renderCanvas();
    fireEvent.click(screen.getByRole("img"), { clientX: 400, clientY: 700 });
    expect(onCanvasClick).toHaveBeenLastCalledWith(null);
  });

  it("zooms with the buttons and stops at the limits", async () => {
    await renderLoaded();
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    expect(zoomLevel()).toHaveTextContent("100%");

    for (let i = 0; i < 30; i++) fireEvent.click(zoomIn);
    expect(zoomIn).toBeDisabled();
    for (let i = 0; i < 60; i++) fireEvent.click(zoomOut);
    expect(zoomOut).toBeDisabled();
    expect(zoomIn).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /^Fit image/ }));
    expect(zoomLevel()).toHaveTextContent("100%");
  });

  it("pans with the wheel, and keeps the page from scrolling", async () => {
    await renderLoaded();
    expect(position()).toBe("translate(200px, 200px)");
    const wasAllowed = fireEvent.wheel(screen.getByRole("img"), {
      deltaX: 30,
      deltaY: 50,
    });
    expect(wasAllowed).toBe(false);
    expect(position()).toBe("translate(170px, 150px)");
  });

  // Firefox reports mouse wheels in lines. The browser tests only use Chromium.
  it("understands wheels that scroll by lines", async () => {
    await renderLoaded();
    fireEvent.wheel(screen.getByRole("img"), {
      deltaY: 3,
      deltaMode: WheelEvent.DOM_DELTA_LINE,
    });
    expect(position()).toBe("translate(200px, 152px)");
  });

  it.each(["ctrlKey", "metaKey"])(
    "zooms towards the cursor with %s and the wheel",
    async (key) => {
      await renderLoaded();
      // At the image's top left corner, which therefore has to stay in place.
      fireEvent.wheel(screen.getByRole("img"), {
        deltaY: -20,
        clientX: 200,
        clientY: 200,
        [key]: true,
      });
      expect(zoomLevel()).toHaveTextContent("122%");
      expect(position()).toBe("translate(200px, 200px)");
    },
  );

  it("limits how far one notch of a mouse wheel zooms", async () => {
    await renderLoaded();
    fireEvent.wheel(screen.getByRole("img"), { deltaY: -500, ctrlKey: true });
    expect(zoomLevel()).toHaveTextContent("128%");
  });
});

describe("useImageFrame", () => {
  it("explains itself when used outside the canvas", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    function Lost() {
      useImageFrame();
      return null;
    }
    expect(() => render(<Lost />)).toThrow("inside <ImageCanvas>");
  });
});
