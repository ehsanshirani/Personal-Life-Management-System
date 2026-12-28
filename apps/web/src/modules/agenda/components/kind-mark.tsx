import type { AgendaKind } from "@plms/shared/agenda/agenda";

/** Each kind has its own shape, because color alone would not be enough. */
const SHAPES = {
  event: <circle cx="6" cy="6" r="5" fill="currentColor" />,
  task: (
    <rect
      x="1.5"
      y="1.5"
      width="9"
      height="9"
      rx="1.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    />
  ),
  payment: <path d="M6 0 12 6 6 12 0 6Z" fill="currentColor" />,
};

export function KindMark({ kind }: { kind: AgendaKind }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      className="size-2.5 shrink-0 text-primary"
    >
      {SHAPES[kind]}
    </svg>
  );
}
