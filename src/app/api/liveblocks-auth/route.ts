import { Liveblocks } from "@liveblocks/node";
import { cookies } from "next/headers";
import { getLiveblocksSecretKey } from "@/lib/env";
import { ALL_ROOMS } from "@/lib/rooms";
import { findUser, USERS, type User } from "@/lib/users";

const USER_COOKIE = "image-comments-user";
const ONE_YEAR = 60 * 60 * 24 * 365;

function pickRandomUser() {
  return USERS[Math.floor(Math.random() * USERS.length)] as User;
}

/**
 * Exchanges the server's secret key for a short-lived token for one user.
 *
 * The user is remembered in a cookie. Liveblocks calls this again whenever a
 * token expires, and people can only edit comments made under their own ID,
 * so the ID has to stay the same between calls.
 */
export async function POST() {
  const secret = getLiveblocksSecretKey();
  if (!secret) {
    return Response.json(
      { error: "LIVEBLOCKS_SECRET_KEY is not set" },
      { status: 500 },
    );
  }

  const cookieStore = await cookies();
  const user =
    findUser(cookieStore.get(USER_COOKIE)?.value) ?? pickRandomUser();

  const session = new Liveblocks({ secret }).prepareSession(user.id, {
    userInfo: { name: user.name },
  });
  session.allow(ALL_ROOMS, session.FULL_ACCESS);
  const { status, body, error } = await session.authorize();

  if (error) {
    console.error("Liveblocks sign-in failed", error);
  }

  cookieStore.set(USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ONE_YEAR,
  });

  return new Response(body, { status });
}
