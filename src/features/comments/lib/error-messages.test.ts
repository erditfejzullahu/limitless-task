import { describe, expect, it } from "vitest";
import { getErrorMessage } from "./error-messages";

describe("getErrorMessage", () => {
  it.each([
    ["EDIT_THREAD_METADATA_ERROR", "pin couldn't be moved"],
    ["CREATE_COMMENT_ERROR", "reply couldn't be saved"],
    ["EDIT_COMMENT_ERROR", "edit couldn't be saved"],
    ["DELETE_COMMENT_ERROR", "comment couldn't be deleted"],
    ["DELETE_THREAD_ERROR", "thread couldn't be deleted"],
    ["MARK_THREAD_AS_RESOLVED_ERROR", "thread couldn't be resolved"],
    ["MARK_THREAD_AS_UNRESOLVED_ERROR", "thread couldn't be reopened"],
    ["ADD_REACTION_ERROR", "reaction couldn't be saved"],
    ["REMOVE_REACTION_ERROR", "reaction couldn't be removed"],
  ] as const)("says what went wrong for %s", (type, message) => {
    expect(getErrorMessage(type)).toContain(message);
  });

  it.each(["CREATE_THREAD_ERROR", "ROOM_CONNECTION_ERROR"] as const)(
    "leaves %s to the part of the app that shows it",
    (type) => {
      expect(getErrorMessage(type)).toBeNull();
    },
  );
});
