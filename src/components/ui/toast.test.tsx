import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toast } from "./toast";

describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("announces its message and can be dismissed", () => {
    const onDismiss = vi.fn();
    render(<Toast message="Not saved" onDismiss={onDismiss} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Not saved");

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("goes away by itself, even if the board re-renders meanwhile", () => {
    const [first, latest] = [vi.fn(), vi.fn()];
    const { rerender } = render(<Toast message="No" onDismiss={first} />);

    act(() => vi.advanceTimersByTime(7_000));
    rerender(<Toast message="No" onDismiss={latest} />);
    expect(latest).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1_000));
    expect(latest).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
  });

  it("doesn't fire after it has been removed", () => {
    const onDismiss = vi.fn();
    render(<Toast message="No" onDismiss={onDismiss} />).unmount();
    act(() => vi.advanceTimersByTime(10_000));
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
