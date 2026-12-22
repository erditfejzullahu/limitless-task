import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { USERS } from "@/lib/users";
import { UserSwitcher } from "./user-switcher";

const { useSelf } = vi.hoisted(() => ({ useSelf: vi.fn() }));
vi.mock("@liveblocks/react", () => ({
  useSelf,
  useRoom: () => ({ id: "image-comments:my-board" }),
}));

describe("UserSwitcher", () => {
  beforeEach(() => {
    useSelf.mockReturnValue({ id: "user-2", name: "Olivia Brown" });
  });

  it("shows nothing until you are signed in", () => {
    useSelf.mockReturnValue(null);
    const { container } = render(<UserSwitcher />);
    expect(container).toBeEmptyDOMElement();
  });

  it("says who you are", () => {
    render(<UserSwitcher />);
    expect(
      screen.getByRole("button", { name: "You are Olivia Brown" }),
    ).toBeVisible();
  });

  it("offers every demo user and marks the current one", () => {
    render(<UserSwitcher />);
    for (const { id, name } of USERS) {
      const option = screen.getByRole("button", { name, hidden: true });
      expect(option).toHaveValue(id);
      if (id === "user-2") expect(option).toHaveAttribute("aria-current");
      else expect(option).not.toHaveAttribute("aria-current");
    }
  });
});
