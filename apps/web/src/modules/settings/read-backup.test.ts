import { describe, expect, it } from "vitest";
import messages from "@plms/shared/messages";
import { readBackup } from "./read-backup";

const file = {
  version: 1,
  exportedAt: "2026-12-29T10:00:00.000Z",
  accounts: [{}, {}],
  tasks: [],
  notes: [{}],
};
const read = (change: object = {}) =>
  readBackup(JSON.stringify({ ...file, ...change }));

describe("readBackup", () => {
  it("counts the kinds that the file has", () => {
    expect(read()).toEqual({
      exportedAt: new Date("2026-12-29T10:00:00.000Z"),
      contents: [
        { label: messages.nav.accounts, count: 2 },
        { label: messages.nav.notes, count: 1 },
      ],
    });
  });

  it("reads a file without any data", () => {
    expect(read({ accounts: [], notes: undefined })?.contents).toEqual([]);
  });

  it.each([
    { version: 2 },
    { version: undefined },
    { exportedAt: undefined },
    { exportedAt: "yesterday" },
    { exportedAt: "9999-12-31T00:00:00.000Z" },
  ])("refuses %j", (change) => {
    expect(read(change)).toBeNull();
  });

  it.each(["", "date,type,amount", "null", "1", "[]"])(
    "refuses the text %j",
    (text) => {
      expect(readBackup(text)).toBeNull();
    },
  );
});
