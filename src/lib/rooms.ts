const ROOM_PREFIX = "image-comments:";
const DEFAULT_ROOM = "portfolio";
const ROOM_NAME = /^[a-z0-9-]{1,64}$/;

/** Every room of this app, for granting access. */
export const ALL_ROOMS = `${ROOM_PREFIX}*`;

/**
 * Turns the `?room=` value into a Liveblocks room ID.
 * Returns `null` if the name isn't valid.
 */
export function parseRoomId(param: string | string[] | undefined) {
  const name = param ?? DEFAULT_ROOM;
  if (typeof name !== "string" || !ROOM_NAME.test(name)) return null;
  return ROOM_PREFIX + name;
}
