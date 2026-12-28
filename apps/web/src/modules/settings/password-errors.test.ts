import { describe, expect, it } from "vitest";
import messages from "@plms/shared/messages";
import { passwordErrors } from "./password-errors";

const { required } = messages.errors;
const { tooShort, different } = messages.settings.password;
const valid = {
  current: "old",
  next: "1234567890",
  repeated: "1234567890",
};

describe("passwordErrors", () => {
  it("accepts a new password of ten characters", () => {
    expect(passwordErrors(valid)).toEqual({});
  });

  it("asks for every field", () => {
    expect(passwordErrors({ current: "", next: "", repeated: "" })).toEqual({
      current: required,
      next: required,
      repeated: required,
    });
  });

  it("refuses a short password and another repetition", () => {
    expect(
      passwordErrors({ ...valid, next: "123456789", repeated: "123456780" }),
    ).toEqual({ next: tooShort, repeated: different });
  });
});
