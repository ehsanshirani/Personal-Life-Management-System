"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import messages from "@plms/shared/messages";
import { TIME_ZONE } from "@plms/shared/calendar/jalali";
import { toPersianDigits } from "@plms/shared/digits";
import { DATA_CHANGED } from "@/shared/use-mutation";
import type { ReminderList } from "@plms/shared/reminders/types";

const INTERVAL = 60_000;
const REMINDERS_URL = `/api/reminders?${new URLSearchParams({ timeZone: TIME_ZONE })}`;

/** The number of due reminders. Stays current while the page is open. */
export function ReminderBadge() {
  const router = useRouter();
  const [count, setCount] = useState(0);
  const known = useRef<string>(undefined);

  useEffect(() => {
    let active = true;

    async function check() {
      if (document.hidden) return;
      try {
        const response = await fetch(REMINDERS_URL, {
          signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok || !active) return;
        const { due } = (await response.json()) as ReminderList;
        if (!active) return;
        setCount(due.length);

        // A reminder has come: show it on the page too, but never while the
        // user is filling in a form.
        const key = due.map((item) => item.id + item.remindAt).join();
        const isNew = known.current !== undefined && known.current !== key;
        if (isNew && !document.querySelector("dialog[open]")) router.refresh();
        known.current = key;
      } catch {
        // The last known number stays. The next check tries again.
      }
    }

    void check();
    const timer = setInterval(check, INTERVAL);
    document.addEventListener("visibilitychange", check);
    window.addEventListener(DATA_CHANGED, check);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener(DATA_CHANGED, check);
    };
  }, [router]);

  return (
    <span role="status">
      {count > 0 && (
        <span className="ms-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-danger px-1.5 text-xs leading-5 text-on-danger">
          {toPersianDigits(count)}
          <span className="sr-only"> {messages.reminders.dueCount}</span>
        </span>
      )}
    </span>
  );
}
