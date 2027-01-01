"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useOptimistic } from "react";
import { AGENDA_KINDS, type AgendaKind } from "@plms/shared/agenda/agenda";
import messages from "@plms/shared/messages";
import { CheckboxField } from "@/shared/components/form";
import { setKinds, withQuery } from "../href";
import { setHiddenAmounts, useHiddenAmounts } from "../use-hidden-amounts";
import { KindMark } from "./kind-mark";

const t = messages.agenda;

interface AgendaControlsProps {
  kinds: AgendaKind[];
  /** The page shows amounts, so they can be hidden. */
  hasAmounts: boolean;
}

/** Chooses the visible kinds in the URL, and hides amounts in this browser. */
export function AgendaControls({ kinds, hasAmounts }: AgendaControlsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [shown, setShown] = useOptimistic(kinds);
  const hidden = useHiddenAmounts();

  function toggle(kind: AgendaKind, checked: boolean) {
    const next = AGENDA_KINDS.filter((item) =>
      item === kind ? checked : shown.includes(item),
    );
    const params = new URLSearchParams(searchParams);
    setKinds(params, next);
    startTransition(() => {
      setShown(next);
      router.replace(withQuery(pathname, params), { scroll: false });
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-6">
      <fieldset>
        <legend className="sr-only">{t.kindsLabel}</legend>
        <div className="flex flex-wrap gap-x-5">
          {AGENDA_KINDS.map((kind) => (
            <div key={kind} className="flex items-center gap-1.5">
              <CheckboxField
                label={t.kinds[kind]}
                checked={shown.includes(kind)}
                onChange={(checked) => toggle(kind, checked)}
              />
              <KindMark kind={kind} />
            </div>
          ))}
        </div>
      </fieldset>
      {hasAmounts && (
        <CheckboxField
          label={t.hideAmounts}
          checked={hidden === true}
          onChange={setHiddenAmounts}
        />
      )}
    </div>
  );
}
