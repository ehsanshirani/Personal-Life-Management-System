import { describe, expect, it } from "vitest";
import { areTagsValid, formatTags, parseTags } from "./tags";

describe("parseTags", () => {
  it("splits on both commas, trims, and drops empty and repeated tags", () => {
    expect(
      parseTags(" work, home office\u060c\u06a9\u0627\u0631,, work "),
    ).toEqual(["work", "home office", "\u06a9\u0627\u0631"]);
    expect(parseTags(" , \u060c")).toEqual([]);
  });

  it("reads back what formatTags writes", () => {
    const tags = ["work", "\u06a9\u0627\u0631"];
    expect(parseTags(formatTags(tags))).toEqual(tags);
  });
});

describe("areTagsValid", () => {
  it("allows 20 tags of 50 characters", () => {
    const tags = Array.from({ length: 20 }, (_, index) =>
      String(index).padStart(50, "x"),
    );
    expect(areTagsValid(tags)).toBe(true);
    expect(areTagsValid([...tags, "one more"])).toBe(false);
    expect(areTagsValid(["x".repeat(51)])).toBe(false);
  });
});
