import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("@/features/comments", () => ({
  CommentsBoard: ({ roomId }: { roomId: string }) => <p>Board {roomId}</p>,
}));

async function open(search: Record<string, string> = {}) {
  render(
    await Page({
      params: Promise.resolve({}),
      searchParams: Promise.resolve(search),
    }),
  );
}

describe("Page", () => {
  beforeEach(() => {
    vi.stubEnv("LIVEBLOCKS_SECRET_KEY", "sk_test");
  });

  it("opens the board from the address, or the default one", async () => {
    await open({ room: "my-board" });
    expect(screen.getByText("Board image-comments:my-board")).toBeVisible();
    await open();
    expect(screen.getByText("Board image-comments:portfolio")).toBeVisible();
  });

  it.each(["", "pk_public_key_by_mistake"])(
    "explains the setup instead when the secret key is %j",
    async (key) => {
      vi.stubEnv("LIVEBLOCKS_SECRET_KEY", key);
      await open();
      expect(screen.getByRole("heading")).toHaveTextContent("add your key");
      expect(screen.queryByText(/^Board/)).not.toBeInTheDocument();
    },
  );

  it("doesn't open a board with an invalid name", async () => {
    await expect(open({ room: "Not Valid" })).rejects.toThrow("404");
  });
});
