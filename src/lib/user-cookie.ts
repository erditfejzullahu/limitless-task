import "server-only";
import { cookies } from "next/headers";
import { findUser, type User } from "./users";

const USER_COOKIE = "image-comments-user";
const ONE_YEAR = 60 * 60 * 24 * 365;

/** The demo user this browser is signed in as, if any. */
export async function readUser() {
  return findUser((await cookies()).get(USER_COOKIE)?.value);
}

export async function rememberUser(user: User, request: Request) {
  (await cookies()).set(USER_COOKIE, user.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
    maxAge: ONE_YEAR,
  });
}
