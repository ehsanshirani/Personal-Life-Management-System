import type { CalendarSystem } from "@plms/shared/calendar/calendar-system";
import type { IsoDate } from "@plms/shared/calendar/jalali";
import {
  formatRecurrence,
  formatTime,
  type Occurrence,
  type PersonalEvent,
} from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import { DeleteDialog, Dialog } from "@/shared/components/dialog";
import { quietButton, secondaryButton } from "@/shared/components/styles";
import { EventForm } from "./event-form";

const t = messages.events;

export type EventDialog =
  | { kind: "create"; day: IsoDate; hour?: number }
  | { kind: "details"; event: PersonalEvent; occurrence: Occurrence }
  | { kind: "edit" | "delete"; event: PersonalEvent };

interface EventDialogsProps {
  dialog: EventDialog | null;
  /** The calendar suggested for a new monthly or yearly rule. */
  system: CalendarSystem;
  /** Another dialog, or null to close. */
  onChange: (dialog: EventDialog | null) => void;
}

/** The dialogs about events that a view of the calendar opens. */
export function EventDialogs({ dialog, system, onChange }: EventDialogsProps) {
  const close = () => onChange(null);

  switch (dialog?.kind) {
    case undefined:
      return null;
    case "create":
      return (
        <EventForm
          day={dialog.day}
          hour={dialog.hour}
          system={system}
          onClose={close}
        />
      );
    case "edit":
      return (
        <EventForm
          event={dialog.event}
          day={dialog.event.startOn}
          system={system}
          onClose={close}
        />
      );
    case "delete":
      return (
        <DeleteDialog
          title={t.deleteTitle}
          body={dialog.event.recurrence ? t.deleteAllBody : t.deleteBody}
          path={`/events/${dialog.event.id}`}
          onClose={close}
        />
      );
    case "details": {
      const { event, occurrence } = dialog;
      return (
        <Dialog title={event.title} onClose={close}>
          <p className="text-sm text-subtle">
            {formatTime(occurrence)}
            {event.recurrence && ` · ${formatRecurrence(event.recurrence)}`}
          </p>
          {event.description && (
            <p className="mt-3 whitespace-pre-line wrap-anywhere">
              {event.description}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              data-focus-first
              className={secondaryButton}
              onClick={() => onChange({ kind: "edit", event })}
            >
              {messages.common.edit}
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => onChange({ kind: "delete", event })}
            >
              {messages.common.delete}
            </button>
            <button type="button" className={quietButton} onClick={close}>
              {messages.common.close}
            </button>
          </div>
        </Dialog>
      );
    }
  }
}
