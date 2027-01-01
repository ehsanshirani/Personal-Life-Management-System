import type { AgendaItem } from "./agenda";

type EventItem = Extract<AgendaItem, { kind: "event" }>;

/** The place of an event in the hours of one day. */
export interface TimeBlock {
  item: EventItem;
  /** Minutes from 00:00. */
  start: number;
  end: number;
  /** Counted from 0. Events that overlap share the width in equal lanes. */
  lane: number;
  lanes: number;
}

interface DayGrid {
  /** All-day events, payments, tasks, and events that fill the whole day. */
  untimed: AgendaItem[];
  blocks: TimeBlock[];
}

const DAY = 24 * 60;
/** Shorter events are drawn this long, so that they can be read and clicked. */
const MIN_LENGTH = 30;
const USUAL_HOURS = { from: 7, to: 22 };

/** Takes the items of one day, as buildAgenda returns them. */
export function buildDayGrid(items: AgendaItem[]): DayGrid {
  const untimed: AgendaItem[] = [];
  const timed: Omit<TimeBlock, "lane" | "lanes">[] = [];

  for (const item of items) {
    if (item.kind !== "event" || item.occurrence.startTime === null) {
      untimed.push(item);
      continue;
    }
    const { startOn, endOn, startTime, endTime } = item.occurrence;
    const start = startOn < item.date ? 0 : toMinutes(startTime);
    const end = endOn > item.date ? DAY : toMinutes(endTime ?? startTime);
    if (start === 0 && end === DAY) {
      untimed.push(item);
      continue;
    }
    const top = Math.min(start, DAY - MIN_LENGTH);
    timed.push({ item, start: top, end: Math.max(end, top + MIN_LENGTH) });
  }
  return { untimed, blocks: placeInLanes(timed) };
}

/** The usual hours of a day, and more when an event needs them. */
export function visibleHours(blocks: Pick<TimeBlock, "start" | "end">[]): {
  from: number;
  to: number;
} {
  return {
    from: Math.min(
      USUAL_HOURS.from,
      ...blocks.map(({ start }) => Math.floor(start / 60)),
    ),
    to: Math.max(
      USUAL_HOURS.to,
      ...blocks.map(({ end }) => Math.ceil(end / 60)),
    ),
  };
}

/**
 * The hour at a place in the column, as a part of its height. Browsers round
 * the place of a click, so that it can be just outside.
 */
export function hourAt(
  part: number,
  { from, to }: { from: number; to: number },
): number {
  const hour = from + Math.floor(part * (to - from));
  return Math.min(Math.max(hour, from), to - 1);
}

function placeInLanes(timed: Omit<TimeBlock, "lane" | "lanes">[]): TimeBlock[] {
  const blocks: TimeBlock[] = [];
  // Events that overlap, directly or through others, and the end of each lane.
  let group: TimeBlock[] = [];
  let laneEnds: number[] = [];
  const closeGroup = () => {
    for (const block of group) block.lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };

  // Equal ones keep their order.
  for (const span of timed.sort((a, b) => a.start - b.start || b.end - a.end)) {
    if (laneEnds.every((end) => end <= span.start)) closeGroup();
    const free = laneEnds.findIndex((end) => end <= span.start);
    const block = {
      ...span,
      lane: free === -1 ? laneEnds.length : free,
      lanes: 1,
    };
    laneEnds[block.lane] = span.end;
    group.push(block);
    blocks.push(block);
  }
  closeGroup();
  return blocks;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}
