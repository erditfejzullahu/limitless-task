// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const cookieStore = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));

function switchUser(
  fields: Record<string, string>,
  origin = "http://localhost",
) {
  return POST(
    new Request(`${origin}/api/demo-user`, {
      method: "POST",
      body: new URLSearchParams(fields),
    }),
  );
}

describe("POST /api/demo-user", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("remembers the chosen user and returns to the same board", async () => {
    const response = await switchUser({
      userId: "user-3",
      roomId: "image-comments:my-board",
    });

    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/?room=my-board");
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.any(String),
      "user-3",
      expect.objectContaining({ httpOnly: true, sameSite: "lax" }),
    );
  });

  it.each([
    ["https://example.com", true],
    ["http://localhost", false],
  ])("on %s, sends the cookie over HTTPS only: %s", async (origin, secure) => {
    await switchUser(
      { userId: "user-3", roomId: "image-comments:my-board" },
      origin,
    );
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.any(String),
      "user-3",
      expect.objectContaining({ secure }),
    );
  });

  it.each<Record<string, string>>([
    {},
    { userId: "admin", roomId: "image-comments:my-board" },
    { userId: "user-3", roomId: "https://example.com" },
  ])("refuses %j", async (fields) => {
    expect((await switchUser(fields)).status).toBe(400);
    expect(cookieStore.set).not.toHaveBeenCalled();
  });
});
