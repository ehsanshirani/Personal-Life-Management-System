"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  today as currentDate,
  type IsoDate,
} from "@plms/shared/calendar/jalali";
import { describeCapture } from "@plms/shared/capture/describe";
import { parseCapture } from "@plms/shared/capture/parse";
import { hasOtherCurrency } from "@plms/shared/capture/prefill";
import type {
  Capture,
  CaptureContext,
  CaptureKind,
} from "@plms/shared/capture/types";
import { ownAccounts } from "@plms/shared/finance/accounts";
import type { Account, Category } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { TextField } from "@/shared/components/form";
import { primaryButton } from "@/shared/components/styles";
import { CaptureForm } from "./capture-form";
import { KindChoice } from "./kind-choice";

const t = messages.capture;

/** The same as the title of a task, an event, and a note. */
const MAX_LENGTH = 200;
/** A pause in typing, so that a screen reader does not speak at each letter. */
const PAUSE = 700;

/** Enter held down opens the form, and must not go on to save it unseen. */
function ignoreHeldEnter(event: KeyboardEvent) {
  const isInput = event.target instanceof HTMLInputElement;
  if (event.repeat && event.key === "Enter" && isInput) event.preventDefault();
}

interface QuickCaptureProps {
  accounts: Account[];
  categories: Category[];
  today: IsoDate;
}

/** Fills in a form from one sentence. Only the form stores something. */
export function QuickCapture({
  accounts,
  categories,
  today: loadedOn,
}: QuickCaptureProps) {
  // Read again while typing, because the page can stay open past midnight.
  const [today, setToday] = useState(loadedOn);
  const [text, setText] = useState("");
  /** The sentence at the last pause. */
  const [settled, setSettled] = useState("");
  /** Until the user chooses, the kind is a guess. */
  const [chosen, setChosen] = useState<CaptureKind>();
  const [form, setForm] = useState<Capture>();
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), PAUSE);
    return () => clearTimeout(timer);
  }, [text]);

  const context: CaptureContext = {
    today,
    accounts: ownAccounts(accounts),
    categories,
  };
  const isEmpty = !text.trim();
  const capture = parseCapture(text, context, chosen);
  const isTransaction = capture.kind === "expense" || capture.kind === "income";
  const needsAccount =
    !isEmpty && isTransaction && context.accounts.length === 0;

  function change(next: string) {
    setText(next);
    setToday(currentDate());
    setSubmitted(false);
    setSaved(false);
    if (!next.trim()) setChosen(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isEmpty) {
      setSubmitted(true);
      event.currentTarget.querySelector("input")?.focus();
    } else if (!needsAccount) {
      setForm(capture);
    }
  }

  return (
    <div onKeyDown={ignoreHeldEnter}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-3">
        <TextField
          label={t.label}
          hint={t.hint}
          error={submitted && isEmpty ? messages.errors.required : undefined}
          value={text}
          onChange={change}
          maxLength={MAX_LENGTH}
        />
        <p role="status" className="min-h-5 text-sm">
          {saved
            ? t.saved
            : !isEmpty &&
              settled.trim() &&
              `${t.understood} ${describeCapture(parseCapture(settled, context, chosen), context).join(" \u00b7 ")}`}
        </p>
        {!isEmpty && <KindChoice value={capture.kind} onChange={setChosen} />}
        {needsAccount && (
          <p className="text-sm">
            {messages.transactions.needAccount}{" "}
            <Link
              href="/finance/accounts"
              className="inline-flex min-h-11 items-center font-medium underline"
            >
              {messages.transactions.createAccount}
            </Link>
          </p>
        )}
        {isTransaction &&
          !needsAccount &&
          hasOtherCurrency(capture, accounts) && (
            <p className="text-sm">{t.currencyMismatch}</p>
          )}
        <button
          type="submit"
          className={`${primaryButton} w-fit`}
          disabled={needsAccount}
        >
          {t.submit}
        </button>
      </form>
      {form && (
        <CaptureForm
          capture={form}
          accounts={accounts}
          categories={categories}
          today={today}
          onSaved={() => {
            change("");
            setSaved(true);
          }}
          onClose={() => setForm(undefined)}
        />
      )}
    </div>
  );
}
