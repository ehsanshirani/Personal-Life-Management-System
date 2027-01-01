import type { Capture } from "@plms/shared/capture/types";
import { beforeEach, expect, it, vi } from "vitest";
import { findHandoff, forgetHandoff, handOff } from "./handoff";

vi.mock("expo-crypto", () => ({ randomUUID: () => crypto.randomUUID() }));

const capture: Capture = {
  kind: "task",
  title: "Report",
  date: null,
  time: null,
  amount: null,
  accountId: null,
  categoryId: null,
};

beforeEach(forgetHandoff);

it("gives the form what the dashboard has understood, as often as it asks", () => {
  const id = handOff(capture, () => {});
  expect(findHandoff(id)?.capture).toBe(capture);
  expect(findHandoff(id)?.capture).toBe(capture);
});

it("leaves a form empty that was not opened from a sentence", () => {
  handOff(capture, () => {});
  expect(findHandoff(undefined)).toBeUndefined();
  expect(findHandoff("another")).toBeUndefined();
});

it("keeps only the latest sentence", () => {
  const first = handOff(capture, () => {});
  const second = handOff({ ...capture, title: "Call" }, () => {});
  expect(findHandoff(first)).toBeUndefined();
  expect(findHandoff(second)?.capture.title).toBe("Call");
});

it("tells the dashboard about the save and then forgets the sentence", () => {
  const onSaved = vi.fn();
  const id = handOff(capture, onSaved);
  findHandoff(id)?.onSaved();
  expect(onSaved).toHaveBeenCalledOnce();
  expect(findHandoff(id)).toBeUndefined();
});
