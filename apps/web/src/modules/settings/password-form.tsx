"use client";

import { useEffect, useRef, useState } from "react";
import { errorMessage } from "@plms/shared/api-error";
import messages from "@plms/shared/messages";
import { Form, TextField } from "@/shared/components/form";
import { passwordErrors, type PasswordInput } from "./password-errors";

const t = messages.settings.password;
const EMPTY: PasswordInput = { current: "", next: "", repeated: "" };

export function PasswordForm() {
  const ref = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState(EMPTY);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [isWrong, setIsWrong] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  // The answer comes after the form has looked for invalid fields.
  useEffect(() => {
    if (!isWrong) return;
    ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [isWrong]);

  const errors = submitted ? passwordErrors(input) : {};
  const set = (change: Partial<PasswordInput>) => {
    setInput({ ...input, ...change });
    setChanged(false);
  };

  async function submit() {
    setSubmitted(true);
    setIsWrong(false);
    setError(null);
    setChanged(false);
    if (Object.keys(passwordErrors(input)).length > 0) return;

    setPending(true);
    try {
      // Not useMutation, because a 403 belongs to one field here.
      const response = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: input.current,
          newPassword: input.next,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (response.ok) {
        setInput(EMPTY);
        setSubmitted(false);
        setChanged(true);
      } else if (response.status === 403) {
        setIsWrong(true);
      } else {
        setError(errorMessage(response.status));
      }
    } catch {
      setError(messages.errors.network);
    } finally {
      setPending(false);
    }
  }

  return (
    <div ref={ref}>
      <Form
        onSubmit={submit}
        pending={pending}
        error={error}
        submitLabel={t.submit}
      >
        <TextField
          label={t.current}
          type="password"
          autoComplete="current-password"
          value={input.current}
          onChange={(current) => {
            set({ current });
            setIsWrong(false);
          }}
          error={errors.current ?? (isWrong ? t.wrong : undefined)}
          maxLength={200}
        />
        <TextField
          label={t.new}
          type="password"
          autoComplete="new-password"
          value={input.next}
          onChange={(next) => set({ next })}
          error={errors.next}
          hint={t.newHint}
          maxLength={200}
        />
        <TextField
          label={t.repeat}
          type="password"
          autoComplete="new-password"
          value={input.repeated}
          onChange={(repeated) => set({ repeated })}
          error={errors.repeated}
          maxLength={200}
        />
      </Form>
      <div role="status" className="text-sm font-medium">
        {changed && <p className="mt-4">{t.changed}</p>}
      </div>
    </div>
  );
}
