import messages from "@plms/shared/messages";
import { formatDate, today } from "@plms/shared/calendar/jalali";
import type { Note } from "@plms/shared/notes/types";
import { card, quietButton } from "@/shared/components/styles";

const t = messages.notes;

interface NoteCardProps {
  note: Note;
  disabled: boolean;
  onTogglePin: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function NoteCard({
  note,
  disabled,
  onTogglePin,
  onEdit,
  onDelete,
}: NoteCardProps) {
  // Tells the buttons of notes without a title apart.
  const name = note.title || note.body.slice(0, 50);
  const actions = [
    {
      label: note.pinned ? t.unpin : t.pin,
      onClick: onTogglePin,
      disabled,
    },
    { label: messages.common.edit, onClick: onEdit },
    { label: messages.common.delete, onClick: onDelete },
  ];

  return (
    <li className={`${card} flex min-w-0 flex-col gap-3 p-4`}>
      {note.title ? (
        <h2 dir="auto" className="font-bold wrap-anywhere">
          {note.title}
        </h2>
      ) : (
        <h2 className="text-subtle">{t.untitled}</h2>
      )}
      {note.body && (
        <p
          dir="auto"
          className="line-clamp-6 text-sm whitespace-pre-line wrap-anywhere"
        >
          {note.body}
        </p>
      )}
      {note.tags.length > 0 && (
        <ul aria-label={t.tags} className="flex flex-wrap gap-2">
          {note.tags.map((tag) => (
            <li
              key={tag}
              dir="auto"
              className="rounded-md bg-muted px-2 py-0.5 text-sm wrap-anywhere"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto">
        <p className="text-sm text-subtle">
          {note.pinned && (
            <span className="font-medium text-primary">{t.pinned} · </span>
          )}
          {t.updatedOn} {formatDate(today(new Date(note.updatedAt)))}
        </p>
        <div className="-mx-3 -mb-2 flex flex-wrap">
          {actions.map(({ label, ...action }) => (
            <button
              key={label}
              type="button"
              className={quietButton}
              aria-label={`${label} ${name}`}
              {...action}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </li>
  );
}
