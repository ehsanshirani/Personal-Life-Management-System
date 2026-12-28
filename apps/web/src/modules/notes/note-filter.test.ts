import { describe, expect, it } from "vitest";
import { notesHref, parseNoteFilter, type NoteFilter } from "./note-filter";

describe("note filter", () => {
  it("shows every note by default", () => {
    const filter = { search: "", tag: "", page: 1 };
    expect(parseNoteFilter({})).toEqual(filter);
    expect(notesHref(filter)).toBe("/notes");
  });

  it("ignores invalid values", () => {
    const params = {
      search: "x".repeat(201),
      tag: ["a", "b"],
      page: "0",
    };
    expect(parseNoteFilter(params)).toEqual({ search: "", tag: "", page: 1 });
  });

  it.each<NoteFilter>([
    { search: "50% & more", tag: "", page: 1 },
    { search: "", tag: "\u06a9\u0627\u0631 #1", page: 3 },
  ])("survives a round trip through the URL", (filter) => {
    const { searchParams } = new URL(notesHref(filter), "http://web");
    expect(parseNoteFilter(Object.fromEntries(searchParams))).toEqual(filter);
  });
});
