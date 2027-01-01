import type { AgendaItem } from "@plms/shared/agenda/agenda";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import type { Account } from "@plms/shared/finance/types";
import { AgendaRow } from "@/modules/agenda/components/agenda-row";
import { card } from "@/shared/components/styles";
import type { EventDialog } from "./event-dialogs";
import { EventRow } from "./event-row";

interface DayItemsProps {
  items: AgendaItem[];
  accounts: Account[];
  today: IsoDate;
  onOpen: (dialog: EventDialog) => void;
}

/** What is on one day. Events can be changed here, the others on their page. */
export function DayItems({ items, accounts, today, onOpen }: DayItemsProps) {
  return (
    <ul className={`${card} divide-y divide-border`}>
      {items.map((item) =>
        item.kind === "event" ? (
          <EventRow
            key={item.key}
            event={item.event}
            occurrence={item.occurrence}
            onEdit={() => onOpen({ kind: "edit", event: item.event })}
            onDelete={() => onOpen({ kind: "delete", event: item.event })}
          />
        ) : (
          <AgendaRow
            key={item.key}
            item={item}
            accounts={accounts}
            today={today}
          />
        ),
      )}
    </ul>
  );
}
