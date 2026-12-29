import { describe, expect, it } from "vitest";
import { isChecklistValid, parseChecklist, tickItem } from "./checklist";

describe("tickItem", () => {
  it("sends the whole checklist with one item changed", () => {
    const checklist = [
      { text: "a", done: false },
      { text: "a", done: false },
    ];
    expect(tickItem({ id: "1", checklist }, 1, true)).toEqual({
      method: "PATCH",
      path: "/tasks/1",
      body: { checklist: [checklist[0], { text: "a", done: true }] },
    });
  });
});

describe("parseChecklist", () => {
  it("has one item for each line with text", () => {
    expect(parseChecklist(" milk \n\n bread\n ")).toEqual([
      { text: "milk", done: false },
      { text: "bread", done: false },
    ]);
    expect(parseChecklist(" \n")).toEqual([]);
  });
});

describe("isChecklistValid", () => {
  it("knows the limits of the API", () => {
    const item = { text: "x".repeat(200), done: false };
    expect(isChecklistValid([])).toBe(true);
    expect(isChecklistValid(Array(50).fill(item))).toBe(true);
    expect(isChecklistValid(Array(51).fill(item))).toBe(false);
    expect(isChecklistValid([{ ...item, text: "x".repeat(201) }])).toBe(false);
  });
});
