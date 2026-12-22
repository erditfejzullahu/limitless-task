import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBanner } from "./status-banner";

const allGood = {
  connection: "ok",
  isLoading: false,
  hasLoadError: false,
} as const;

describe("StatusBanner", () => {
  it("shows nothing when all is well", () => {
    const { container } = render(<StatusBanner {...allGood} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("announces loading without raising an alert", () => {
    render(<StatusBanner {...allGood} isLoading />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
  });

  it("explains a dropped connection, which fixes itself", () => {
    render(<StatusBanner {...allGood} connection="lost" />);
    expect(screen.getByRole("alert")).toHaveTextContent("offline");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each([
    { ...allGood, connection: "failed" as const },
    { ...allGood, hasLoadError: true },
  ])("offers a reload when nothing else helps: %o", (props) => {
    render(<StatusBanner {...props} />);
    expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
  });
});
