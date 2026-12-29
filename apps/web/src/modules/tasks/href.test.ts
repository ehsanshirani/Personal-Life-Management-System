import { describe, expect, it } from "vitest";
import { parseTag, tasksHref } from "./href";

describe("tasksHref", () => {
  it("has only what differs from the first page of every task", () => {
    expect(tasksHref("today")).toBe("/tasks?view=today");
    expect(tasksHref("open", { tag: "a & b", page: 2 })).toBe(
      "/tasks?view=open&tag=a+%26+b&page=2",
    );
  });
});

describe("parseTag", () => {
  it("ignores what is not one short tag", () => {
    expect(parseTag(" home ")).toBe("home");
    expect(parseTag(undefined)).toBe("");
    expect(parseTag(["a", "b"])).toBe("");
    expect(parseTag("x".repeat(51))).toBe("");
  });
});
