"use client";

import { useId, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import messages from "@plms/shared/messages";
import { FormError } from "./dialog";
import { control, primaryButton, secondaryButton } from "./styles";

interface FormProps {
  onSubmit: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  pendingLabel?: string;
  pending: boolean;
  error: string | null;
  children: ReactNode;
}

export function Form({
  onSubmit,
  onCancel,
  submitLabel = messages.common.save,
  pendingLabel = messages.common.saving,
  pending,
  error,
  children,
}: FormProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    onSubmit();
    // Wait for the errors to render, then move to the first invalid field.
    requestAnimationFrame(() =>
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4">{children}</div>
      <FormError message={error} />
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="submit" className={primaryButton} disabled={pending}>
          {pending ? pendingLabel : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className={secondaryButton} onClick={onCancel}>
            {messages.common.cancel}
          </button>
        )}
      </div>
    </form>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
}

function useField({ error, hint }: Pick<FieldProps, "error" | "hint">) {
  const id = useId();
  return {
    id,
    noteId: `${id}-note`,
    aria: {
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error || hint ? `${id}-note` : undefined,
    },
  };
}

function FieldFrame({
  id,
  noteId,
  label,
  error,
  hint,
  children,
}: FieldProps & { id: string; noteId: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p
          id={noteId}
          className={`mt-1.5 text-sm ${error ? "text-danger" : "text-subtle"}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

interface TextFieldProps extends FieldProps {
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  numeric?: boolean;
  multiline?: boolean;
  rows?: number;
  /** The direction follows the text, for text that can be English. */
  autoDir?: boolean;
  maxLength?: number;
}

export function TextField({
  value,
  onChange,
  type = "text",
  autoComplete = "off",
  numeric,
  multiline,
  rows = 3,
  autoDir,
  maxLength,
  ...field
}: TextFieldProps) {
  const { id, noteId, aria } = useField(field);
  // An empty field with "auto" would be left-to-right.
  const dir = autoDir && value ? "auto" : undefined;
  const props = {
    id,
    ...aria,
    value,
    maxLength,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(event.target.value),
  };
  return (
    <FieldFrame id={id} noteId={noteId} {...field}>
      {multiline ? (
        <textarea
          {...props}
          rows={rows}
          dir={dir}
          className={`${control} py-2`}
        />
      ) : (
        <input
          {...props}
          type={type}
          inputMode={numeric ? "decimal" : undefined}
          dir={numeric || type !== "text" ? "ltr" : dir}
          autoComplete={autoComplete}
          className={control}
        />
      )}
    </FieldFrame>
  );
}

interface SelectFieldProps<T extends string> extends FieldProps {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  disabled?: boolean;
}

export function SelectField<T extends string>({
  value,
  onChange,
  options,
  disabled,
  ...field
}: SelectFieldProps<T>) {
  const { id, noteId, aria } = useField(field);
  return (
    <FieldFrame id={id} noteId={noteId} {...field}>
      <select
        id={id}
        {...aria}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as T)}
        className={`${control} disabled:opacity-60`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldFrame>
  );
}

interface TimeFieldProps extends FieldProps {
  /** HH:mm, or empty while the time is incomplete. */
  value: string;
  onChange: (value: string) => void;
}

export function TimeField({ value, onChange, ...field }: TimeFieldProps) {
  const { id, noteId, aria } = useField(field);
  return (
    <FieldFrame id={id} noteId={noteId} {...field}>
      <input
        id={id}
        {...aria}
        type="time"
        dir="ltr"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={control}
      />
    </FieldFrame>
  );
}

interface CheckboxFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function CheckboxField({
  label,
  checked,
  onChange,
}: CheckboxFieldProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 cursor-pointer accent-primary"
      />
      {label}
    </label>
  );
}
