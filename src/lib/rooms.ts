const ROOM_PREFIX = "image-comments:";
const DEFAULT_ROOM = "portfolio";
const ROOM_NAME = /^[a-z0-9-]{1,64}$/;

/**
 * Turns the `?room=` value into a Liveblocks room ID.
 * Returns `null` if the name isn't valid.
 */
export function parseRoomId(param: string | string[] | undefined) {
  const name = param ?? DEFAULT_ROOM;
  if (typeof name !== "string" || !ROOM_NAME.test(name)) return null;
  return ROOM_PREFIX + name;
}

/** The address of a room's board. */
export function roomPath(roomId: string) {
  return `/?room=${roomId.slice(ROOM_PREFIX.length)}`;
}

/** Whether a value sent by the browser is the ID of one of this app's rooms. */
export function isRoomId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith(ROOM_PREFIX) &&
    ROOM_NAME.test(value.slice(ROOM_PREFIX.length))
  );
}
