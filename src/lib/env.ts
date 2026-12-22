import "server-only";

/** Returns `null` when the key is missing, so callers can explain the setup. */
export function getLiveblocksSecretKey() {
  const key = process.env.LIVEBLOCKS_SECRET_KEY?.trim();
  return key?.startsWith("sk_") ? key : null;
}
