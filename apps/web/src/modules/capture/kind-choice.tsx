"use client";

import { useId } from "react";
import { CAPTURE_KIND_LABELS } from "@plms/shared/capture/describe";
import { CAPTURE_KINDS, type CaptureKind } from "@plms/shared/capture/types";
import messages from "@plms/shared/messages";

interface KindChoiceProps {
  value: CaptureKind;
  onChange: (kind: CaptureKind) => void;
}

export function KindChoice({ value, onChange }: KindChoiceProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">
        {messages.capture.kindLabel}
      </legend>
      <div className="flex flex-wrap gap-2">
        {CAPTURE_KINDS.map((kind) => (
          <label
            key={kind}
            className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border px-3 text-sm font-medium has-checked:border-primary has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === kind}
              onChange={() => onChange(kind)}
            />
            {CAPTURE_KIND_LABELS[kind]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
