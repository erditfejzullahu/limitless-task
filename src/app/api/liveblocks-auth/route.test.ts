// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { USERS } from "@/lib/users";
import { POST } from "./route";

const { cookieStore, prepareSession, session } = vi.hoisted(() => {
  const session = {
    FULL_ACCESS: ["*:write"],
    allow: vi.fn(),
    authorize: vi.fn(),
  };
  return {
    session,
    prepareSession: vi.fn(),
    cookieStore: { get: vi.fn(), set: vi.fn() },
  };
});

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }));
vi.mock("@liveblocks/node", () => ({
  Liveblocks: class {
    prepareSession = prepareSession;
  },
}));

function signedInAs(userId: string | undefined) {
  cookieStore.get.mockReturnValue(userId && { value: userId });
}

describe("POST /api/liveblocks-auth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("LIVEBLOCKS_SECRET_KEY", "sk_test");
    prepareSession.mockReturnValue(session);
    session.authorize.mockResolvedValue({ status: 200, body: '{"token":"t"}' });
    signedInAs(undefined);
  });

  it.each(["", "pk_public_key_by_mistake"])(
    "explains the problem when the secret key is %j",
    async (key) => {
      vi.stubEnv("LIVEBLOCKS_SECRET_KEY", key);
      const response = await POST();

      expect(response.status).toBe(500);
      expect(await response.json()).toHaveProperty("error");
      expect(prepareSession).not.toHaveBeenCalled();
    },
  );

  it("gives new visitors a user and remembers it", async () => {
    const response = await POST();
    const userId = prepareSession.mock.calls[0]?.[0];

    expect(await response.json()).toEqual({ token: "t" });
    expect(USERS.map((user) => user.id)).toContain(userId);
    expect(cookieStore.set).toHaveBeenCalledWith(
      expect.any(String),
      userId,
      expect.objectContaining({ httpOnly: true, sameSite: "lax" }),
    );
  });

  it("keeps returning visitors signed in as the same user", async () => {
    signedInAs("user-3");
    await POST();
    expect(prepareSession).toHaveBeenCalledWith("user-3", {
      userInfo: { name: USERS[3]?.name },
    });
  });

  it("replaces an unknown user", async () => {
    signedInAs("admin");
    await POST();
    expect(prepareSession.mock.calls[0]?.[0]).not.toBe("admin");
  });

  it("only gives access to this app's rooms", async () => {
    await POST();
    expect(session.allow).toHaveBeenCalledExactlyOnceWith("image-comments:*", [
      "*:write",
    ]);
  });

  it("passes on a refusal from Liveblocks", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    session.authorize.mockResolvedValue({
      status: 403,
      body: "{}",
      error: new Error("Forbidden"),
    });
    expect((await POST()).status).toBe(403);
  });
});
