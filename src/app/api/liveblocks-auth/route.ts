import { Liveblocks, LiveblocksError } from "@liveblocks/node";
import { cookies } from "next/headers";
import { getLiveblocksSecretKey } from "@/lib/env";
import { isRoomId } from "@/lib/rooms";
import { findUser, USERS, type User } from "@/lib/users";

const USER_COOKIE = "image-comments-user";
const ONE_YEAR = 60 * 60 * 24 * 365;

function pickRandomUser() {
  return USERS[Math.floor(Math.random() * USERS.length)] as User;
}

function errorResponse(status: number, error: string) {
  return Response.json({ error }, { status });
}

/**
 * Exchanges the server's secret key for a short-lived token, for one user and
 * one room. The Liveblocks client calls this before anything else, and again
 * whenever the token expires.
 */
export async function POST(request: Request) {
  const secret = getLiveblocksSecretKey();
  if (!secret) return errorResponse(500, "LIVEBLOCKS_SECRET_KEY is not set");

  const body = await request.json().catch(() => null);
  const roomId: unknown = body?.room;
  if (!isRoomId(roomId)) return errorResponse(400, "Unknown room");

  // People can only edit comments made under their own ID, so the ID has to
  // stay the same across tokens and page loads.
  const cookieStore = await cookies();
  const user =
    findUser(cookieStore.get(USER_COOKIE)?.value) ?? pickRandomUser();

  const liveblocks = new Liveblocks({ secret });
  try {
    // The browser asks for a room's threads right away. If the room doesn't
    // exist yet that fails, and commenting stays disabled until a reload.
    await liveblocks.getOrCreateRoom(roomId, { defaultAccesses: [] });
  } catch (error) {
    console.error("Could not open the Liveblocks room", error);
    const isRefused =
      error instanceof LiveblocksError &&
      (error.status === 401 || error.status === 403);
    // The Liveblocks client gives up on 403 and retries on 503.
    return isRefused
      ? errorResponse(403, "Liveblocks rejected the secret key")
      : errorResponse(503, "Liveblocks is unavailable");
  }

  const session = liveblocks.prepareSession(user.id, {
    userInfo: { name: user.name },
  });
  session.allow(roomId, session.FULL_ACCESS);
  const token = await session.authorize();

  cookieStore.set(USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
    maxAge: ONE_YEAR,
  });

  return new Response(token.body, { status: token.status });
}
