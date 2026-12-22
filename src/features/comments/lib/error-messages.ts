import type { LiveblocksError } from "@liveblocks/client";

type ErrorType = LiveblocksError["context"]["type"];

const MESSAGES: Partial<Record<ErrorType, string>> = {
  EDIT_THREAD_METADATA_ERROR: "The pin couldn't be moved. Please try again.",
  CREATE_COMMENT_ERROR: "Your reply couldn't be saved. Please try again.",
  EDIT_COMMENT_ERROR: "Your edit couldn't be saved. Please try again.",
  DELETE_COMMENT_ERROR: "The comment couldn't be deleted. Please try again.",
  DELETE_THREAD_ERROR: "The thread couldn't be deleted. Please try again.",
  MARK_THREAD_AS_RESOLVED_ERROR: "The thread couldn't be resolved.",
  MARK_THREAD_AS_UNRESOLVED_ERROR: "The thread couldn't be reopened.",
  ADD_REACTION_ERROR: "Your reaction couldn't be saved.",
  REMOVE_REACTION_ERROR: "Your reaction couldn't be removed.",
};

/**
 * Returns `null` for errors that are shown in another way: failed new comments
 * reopen the composer, and connection problems have their own banner.
 */
export function getErrorMessage(type: ErrorType) {
  return MESSAGES[type] ?? null;
}
