import { describe, expect, it } from "vitest";
import { isRoomId, parseRoomId } from "./rooms";

describe("parseRoomId", () => {
  it("uses the default board when no room is given", () => {
    expect(parseRoomId(undefined)).toBe("image-comments:portfolio");
  });

  it("accepts simple names", () => {
    expect(parseRoomId("my-board-2")).toBe("image-comments:my-board-2");
  });

  it.each(["", "Has Spaces", "a:b", "*", "../x", "a".repeat(65)])(
    "rejects %j",
    (name) => expect(parseRoomId(name)).toBeNull(),
  );

  it("rejects repeated parameters", () => {
    expect(parseRoomId(["a", "b"])).toBeNull();
  });
});

describe("isRoomId", () => {
  it("accepts what parseRoomId produces", () => {
    expect(isRoomId(parseRoomId("my-board"))).toBe(true);
  });

  it.each([undefined, 42, "my-board", "image-comments:*", "other:my-board"])(
    "rejects %j",
    (value) => expect(isRoomId(value)).toBe(false),
  );
});
