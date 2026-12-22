import { isRoomId, roomPath } from "@/lib/rooms";
import { rememberUser } from "@/lib/user-cookie";
import { findUser } from "@/lib/users";

/** Switches to another demo user, then goes back to the board. */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const user = findUser(form?.get("userId")?.toString());
  const roomId = form?.get("roomId");
  if (!user || !isRoomId(roomId)) {
    return Response.json({ error: "Unknown user or room" }, { status: 400 });
  }

  await rememberUser(user, request);
  // 303 makes the browser load the board with GET.
  return new Response(null, {
    status: 303,
    headers: { Location: roomPath(roomId) },
  });
}
