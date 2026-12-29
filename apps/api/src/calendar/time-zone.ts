import type { IsoDate } from './dates.js';

export interface LocalDateTime {
  date: IsoDate;
  /** HH:mm */
  time: string;
}

const DAY = 86_400_000;
/** Names are accepted in any case, so there are more of them than zones. */
const MAX_FORMATTERS = 500;
const formatters = new Map<string, Intl.DateTimeFormat>();

/** Throws a RangeError for an unknown zone. */
function formatterOf(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    // Swedish writes dates as 2026-12-28 09:30:00.
    formatter = new Intl.DateTimeFormat('sv-SE', {
      timeZone,
      dateStyle: 'short',
      timeStyle: 'medium',
    });
    if (formatters.size >= MAX_FORMATTERS) formatters.clear();
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

export function isTimeZone(timeZone: string): boolean {
  try {
    formatterOf(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The clock in the zone, read as if it showed UTC. */
const wallClock = (instant: number, timeZone: string) =>
  Date.parse(`${formatterOf(timeZone).format(instant).replace(' ', 'T')}Z`);

/**
 * When clocks change, a time that happens twice means the first one, and a
 * time that is skipped moves forward by the skipped duration.
 */
export function toInstant(
  { date, time }: LocalDateTime,
  timeZone: string,
): number {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const [before, after] = [wall - DAY, wall + DAY].map(
    (instant) => wall - (wallClock(instant, timeZone) - instant),
  );
  return wallClock(before, timeZone) !== wall &&
    wallClock(after, timeZone) === wall
    ? after
    : before;
}

export function convertTimeZone(
  local: LocalDateTime,
  from: string,
  to: string,
): LocalDateTime {
  if (from === to) return local;
  const wall = new Date(wallClock(toInstant(local, from), to)).toISOString();
  return { date: wall.slice(0, 10), time: wall.slice(11, 16) };
}
