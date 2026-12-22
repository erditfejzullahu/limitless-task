// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { USERS } from "@/lib/users";
import { POST } from "./route";

const { cookieStore, liveblocks, session, LiveblocksError } = vi.hoisted(() => {
  class LiveblocksError extends Error {
    constructor(readonly status: number) {
      super(`status ${status}`);
    }
  }
  return {
    LiveblocksError,
    cookieStore: { get: vi.fn(), set: vi.fn() },
    liveblocks: { getOrCreateRoom: vi.fn(), prepareSession: vi.fn() },
    session: {
      FULL_ACCESS: ["*:write"],
      allow: vi.fn(),
      authorize: vi.fn(),
    },
  };
});

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@liveblocks/node", () => ({
  LiveblocksError,
  Liveblocks: class {
    getOrCreateRoom = liveblocks.getOrCreateRoom;
    prepareSession = liveblocks.prepareSession;
  },
}));

const ROOM = "image-comments:my-board";

function signIn(body: unknown = { room: ROOM }) {
  return POST(
    new Request("http://localhost/api/liveblocks-auth", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/liveblocks-auth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("LIVEBLOCKS_SECRET_KEY", "sk_test");
    cookieStore.get.mockReturnValue(undefined);
    liveblocks.getOrCreateRoom.mockResolvedValue({});
    liveblocks.prepareSession.mockReturnValue(session);
    session.authorize.mockResolvedValue({ status: 200, body: '{"token":"t"}' });
  });

  it.each(["", "pk_public_key_by_mistake"])(
    "explains the problem when the secret key is %j",
    async (key) => {
      vi.stubEnv("LIVEBLOCKS_SECRET_KEY", key);
      const response = await signIn();

      expect(response.status).toBe(500);
      expect(await response.json()).toHaveProperty("error");
    },
  );

  it.each([
    {},
    { room: "someone-elses-room" },
    { room: "image-comments:*" },
    "x",
  ])("refuses %j", async (body) => {
    expect((await signIn(body)).status).toBe(400);
    expect(liveblocks.getOrCreateRoom).not.toHaveBeenCalled();
  });

  it("gives new visitors a user and remembers it", async () => {
    const response = await signIn();
    const userId = liveblocks.prepareSession.mock.calls[0]?.[0];

    expect(await response.json()).toEqual({ token: "t" });
    expect(USERS.map((user) => user.id)).toContain(userId);
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.any(String),
      userId,
      expect.objectContaining({ httpOnly: true, sameSite: "lax" }),
    );
  });

  it("keeps returning visitors signed in as the same user", async () => {
    cookieStore.get.mockReturnValue({ value: "user-3" });
    await signIn();
    expect(liveblocks.prepareSession).toHaveBeenCalledWith("user-3", {
      userInfo: { name: USERS[3]?.name },
    });
  });

  it("replaces an unknown user", async () => {
    cookieStore.get.mockReturnValue({ value: "admin" });
    await signIn();
    expect(liveblocks.prepareSession.mock.calls[0]?.[0]).not.toBe("admin");
  });

  it("creates a private room before giving access to only that room", async () => {
    await signIn();
    expect(liveblocks.getOrCreateRoom).toHaveBeenCalledWith(ROOM, {
      defaultAccesses: [],
    });
    expect(session.allow).toHaveBeenCalledExactlyOnceWith(ROOM, ["*:write"]);
  });

  it.each([
    [
      "stops the client when the key is rejected",
      new LiveblocksError(401),
      403,
    ],
    ["lets the client retry an outage", new LiveblocksError(500), 503],
    ["lets the client retry a network error", new TypeError("fetch"), 503],
  ])("%s", async (_name, error, status) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    liveblocks.getOrCreateRoom.mockRejectedValue(error);
    expect((await signIn()).status).toBe(status);
  });
});
