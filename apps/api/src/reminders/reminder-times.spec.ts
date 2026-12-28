import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../events/occurrences.js';
import { reminderTimes, type ReminderRule } from './reminder-times.js';

const TEHRAN = 'Asia/Tehran';
const AT_NINE = -540;

const allDay = (startOn: string, endOn = startOn): Occurrence => ({
  startOn,
  endOn,
  startTime: null,
  endTime: null,
});
const timed = (startOn: string, startTime: string, endTime: string) => ({
  startOn,
  endOn: startOn,
  startTime,
  endTime,
});
const rule = (
  minutesBefore: number,
  rest: Partial<ReminderRule> = {},
): ReminderRule => ({
  minutesBefore,
  dismissedThrough: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...rest,
});

const find = (
  reminder: ReminderRule,
  occurrences: Occurrence[],
  now: string,
  timeZone = TEHRAN,
) => {
  const times = reminderTimes(reminder, occurrences, timeZone, new Date(now));
  return {
    due: times.due?.remindAt.toISOString(),
    next: times.next?.remindAt.toISOString(),
  };
};

describe('reminderTimes', () => {
  it('counts from the start of a timed event', () => {
    const meeting = [timed('2026-12-28', '09:00', '10:00')];
    // 09:00 in Tehran is 05:30 UTC.
    const at = '2026-12-28T05:20:00.000Z';
    expect(find(rule(10), meeting, '2026-12-28T05:19:59Z')).toEqual({
      due: undefined,
      next: at,
    });
    expect(find(rule(10), meeting, at)).toEqual({ due: at, next: undefined });
  });

  it('counts on the clock from midnight for all-day events', () => {
    const now = '2026-12-01T00:00:00Z';
    const day = [allDay('2026-12-28')];
    expect(find(rule(AT_NINE), day, now).next).toBe('2026-12-28T05:30:00.000Z');
    expect(find(rule(900), day, now).next).toBe('2026-12-27T05:30:00.000Z');
    expect(find(rule(AT_NINE), day, now, 'UTC').next).toBe(
      '2026-12-28T09:00:00.000Z',
    );
  });

  it('keeps 09:00 on a day when the clocks change', () => {
    const day = [allDay('2026-03-29')];
    const now = '2026-03-20T00:00:00Z';
    expect(find(rule(AT_NINE), day, now, 'Europe/Berlin').next).toBe(
      '2026-03-29T07:00:00.000Z',
    );
  });

  it('shows only the latest due time and the next one of a repeated event', () => {
    const days = ['26', '27', '28', '29', '30'].map((day) =>
      allDay(`2026-12-${day}`),
    );
    expect(find(rule(AT_NINE), days, '2026-12-28T12:00:00Z')).toEqual({
      due: '2026-12-28T05:30:00.000Z',
      next: '2026-12-29T05:30:00.000Z',
    });
  });

  it('stays quiet after it is dismissed, until the next time', () => {
    const days = [allDay('2026-12-27'), allDay('2026-12-28')];
    const seen = rule(AT_NINE, {
      dismissedThrough: new Date('2026-12-27T05:30:00Z'),
    });
    expect(find(seen, days, '2026-12-27T12:00:00Z').due).toBeUndefined();
    expect(find(seen, days, '2026-12-28T12:00:00Z').due).toBe(
      '2026-12-28T05:30:00.000Z',
    );
  });

  it('ignores what was over when the reminder was added', () => {
    const added = rule(AT_NINE, {
      createdAt: new Date('2026-12-28T12:00:00Z'),
    });
    const now = '2026-12-28T12:00:01Z';
    expect(find(added, [allDay('2026-12-27')], now).due).toBeUndefined();
    // Today is not over yet.
    expect(find(added, [allDay('2026-12-28')], now).due).toBeDefined();
    const morning = [timed('2026-12-28', '09:00', '10:00')];
    expect(find({ ...added, minutesBefore: 0 }, morning, now).due).toBe(
      undefined,
    );
  });

  it('forgets a missed reminder after 30 days', () => {
    const day = [allDay('2026-11-28')];
    expect(find(rule(AT_NINE), day, '2026-12-28T05:30:00Z').due).toBeDefined();
    expect(
      find(rule(AT_NINE), day, '2026-12-28T05:30:01Z').due,
    ).toBeUndefined();
  });
});
