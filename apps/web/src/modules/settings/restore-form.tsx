"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { errorMessage } from "@plms/shared/api-error";
import { formatDate, today } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import messages from "@plms/shared/messages";
import { Dialog, FormError } from "@/shared/components/dialog";
import {
  card,
  primaryButton,
  secondaryButton,
} from "@/shared/components/styles";
import { DATA_CHANGED } from "@/shared/use-mutation";
import { readBackup, type Backup } from "./read-backup";

const t = messages.settings.restore;
/** The same limit as the API. */
const MAX_FILE_SIZE = 20 * 1024 * 1024;

/** The API restores only into an account without any data. */
export function RestoreForm({ isEmpty }: { isEmpty: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<{ file: File; backup: Backup }>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);

  async function choose(file: File) {
    setError(null);
    if (file.size > MAX_FILE_SIZE) return setError(t.tooLarge);
    const backup = readBackup(await file.text().catch(() => ""));
    if (!backup) return setError(t.unreadable);
    if (backup.contents.length === 0) return setError(t.empty);
    setChosen({ file, backup });
  }

  function close() {
    setChosen(undefined);
    setError(null);
  }

  async function restore(file: File) {
    setPending(true);
    setError(null);
    try {
      // Not useMutation, because the body is a file and can take longer.
      const response = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
        signal: AbortSignal.timeout(60_000),
      });
      if (response.ok) {
        setRestored(true);
        setChosen(undefined);
        window.dispatchEvent(new Event(DATA_CHANGED));
      } else {
        setError(
          response.status === 400
            ? t.invalid
            : errorMessage(response.status, t),
        );
      }
    } catch {
      setError(messages.errors.network);
    } finally {
      setPending(false);
      // Also after an error: the answer can get lost after the restore.
      router.refresh();
    }
  }

  return (
    <div className={`${card} p-4`}>
      {!restored && !isEmpty && <p>{t.notEmpty}</p>}
      {!restored && isEmpty && (
        <>
          <p className="mb-3 text-sm text-subtle">{t.hint}</p>
          <button
            type="button"
            className={secondaryButton}
            disabled={pending}
            onClick={() => input.current?.click()}
          >
            {pending ? t.pending : t.choose}
          </button>
          <input
            ref={input}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(event) => {
              const [file] = event.target.files ?? [];
              // Otherwise choosing the same file again would do nothing.
              event.target.value = "";
              if (file) void choose(file);
            }}
          />
          {!chosen && <FormError message={error} />}
        </>
      )}
      <div role="status">
        {restored && (
          <>
            <p className="mb-3 font-medium">{t.done}</p>
            <Link href="/" className={primaryButton}>
              {t.openDashboard}
            </Link>
          </>
        )}
      </div>

      {chosen && (
        <Dialog title={t.title} onClose={close}>
          <p className="text-sm text-subtle">
            {t.exportedOn} {formatDate(today(chosen.backup.exportedAt))}
          </p>
          <p className="mt-4">{t.contents}</p>
          <dl className="mt-2 divide-y divide-border">
            {chosen.backup.contents.map(({ label, count }) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt>{label}</dt>
                <dd className="font-medium">{toPersianDigits(count)}</dd>
              </div>
            ))}
          </dl>
          <FormError message={error} />
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className={primaryButton}
              disabled={pending}
              onClick={() => restore(chosen.file)}
            >
              {pending ? t.pending : t.submit}
            </button>
            <button type="button" className={secondaryButton} onClick={close}>
              {/* A restore that has started cannot be canceled. */}
              {pending ? messages.common.close : messages.common.cancel}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
