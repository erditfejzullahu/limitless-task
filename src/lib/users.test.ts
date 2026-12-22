import { describe, expect, it } from "vitest";
import { findUser, searchUsers, USERS } from "./users";

const names = (text: string) => searchUsers(text).map((user) => user.name);

describe("searchUsers", () => {
  it("offers everyone before anything is typed", () => {
    expect(searchUsers("")).toEqual(USERS);
  });

  it("matches any part of a name, ignoring case and spaces around it", () => {
    expect(names(" GRACE ")).toEqual(["Grace Wilson"]);
    expect(names("son")).toEqual([
      "Emma Johnson",
      "Grace Wilson",
      "Jack Anderson",
    ]);
  });

  it("finds nobody for an unknown name", () => {
    expect(names("zzz")).toEqual([]);
  });
});

describe("findUser", () => {
  it("only finds demo users", () => {
    expect(findUser("user-4")?.name).toBe("Grace Wilson");
    expect(findUser("admin")).toBeUndefined();
    expect(findUser(undefined)).toBeUndefined();
  });
});
