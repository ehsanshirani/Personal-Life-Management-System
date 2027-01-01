import {
  formatRecurrence,
  formatTime,
  type Occurrence,
  type PersonalEvent,
} from "@plms/shared/events/types";
import messages from "@plms/shared/messages";
import { KindMark } from "@/modules/agenda/components/kind-mark";
import { quietButton } from "@/shared/components/styles";

interface EventRowProps {
  event: PersonalEvent;
  occurrence: Occurrence;
  onEdit: () => void;
  onDelete: () => void;
}

export function EventRow({
  event,
  occurrence,
  onEdit,
  onDelete,
}: EventRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="flex items-center gap-2 font-medium">
          <KindMark kind="event" />
          <span className="min-w-0 wrap-anywhere">{event.title}</span>
        </p>
        <p className="text-sm text-subtle">
          {messages.agenda.kinds.event} · {formatTime(occurrence)}
          {event.recurrence && ` · ${formatRecurrence(event.recurrence)}`}
        </p>
        {event.description && (
          <p className="text-sm whitespace-pre-line text-subtle wrap-anywhere">
            {event.description}
          </p>
        )}
      </div>
      <div className="flex">
        <button
          type="button"
          className={quietButton}
          aria-label={`${messages.common.edit} ${event.title}`}
          onClick={onEdit}
        >
          {messages.common.edit}
        </button>
        <button
          type="button"
          className={quietButton}
          aria-label={`${messages.common.delete} ${event.title}`}
          onClick={onDelete}
        >
          {messages.common.delete}
        </button>
      </div>
    </li>
  );
}
