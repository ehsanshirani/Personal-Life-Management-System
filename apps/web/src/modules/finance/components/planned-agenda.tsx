"use client";

import { useState } from "react";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { OpenPlanned } from "@plms/shared/finance/planned";
import type { Account } from "@plms/shared/finance/types";
import messages from "@plms/shared/messages";
import { card, secondaryButton } from "@/shared/components/styles";
import { PlannedItem } from "./planned-item";
import { RecordForm } from "./record-form";

interface PlannedAgendaProps {
  planned: OpenPlanned[];
  accounts: Account[];
  today: IsoDate;
}

export function PlannedAgenda({
  planned,
  accounts,
  today,
}: PlannedAgendaProps) {
  const [recording, setRecording] = useState<OpenPlanned>();

  return (
    <>
      <ul className={`${card} divide-y divide-border`}>
        {planned.map((item) => (
          <PlannedItem
            key={item.id}
            planned={item}
            accounts={accounts}
            today={today}
          >
            <button
              type="button"
              className={secondaryButton}
              aria-label={`${messages.planned.record}: ${item.title}`}
              onClick={() => setRecording(item)}
            >
              {messages.planned.record}
            </button>
          </PlannedItem>
        ))}
      </ul>
      {recording && (
        <RecordForm
          planned={recording}
          accounts={accounts}
          today={today}
          onClose={() => setRecording(undefined)}
        />
      )}
    </>
  );
}
