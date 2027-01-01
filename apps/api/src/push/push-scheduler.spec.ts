import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PushDelivery } from './push-delivery.js';
import { PushScheduler } from './push-scheduler.js';

const MINUTE = 60_000;

describe('PushScheduler', () => {
  const run = vi.fn<(now: Date) => Promise<void>>();
  let scheduler: PushScheduler;

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2027-01-02T05:29:20Z') });
    run.mockReset().mockResolvedValue();
    scheduler = new PushScheduler({ run } as unknown as PushDelivery);
  });

  afterEach(async () => {
    await scheduler.onModuleDestroy();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('runs at each full minute', async () => {
    scheduler.start();
    await vi.advanceTimersByTimeAsync(39_999);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1 + MINUTE);
    expect(run.mock.calls).toEqual([
      [new Date('2027-01-02T05:30:00Z')],
      [new Date('2027-01-02T05:31:00Z')],
    ]);
  });

  it('never runs twice at the same time', async () => {
    let finish = () => {};
    run.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    scheduler.start();
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    expect(run).toHaveBeenCalledTimes(1);
    finish();
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('goes on after an error', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    run.mockRejectedValueOnce(new Error('no database'));
    scheduler.start();
    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(run).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith('Run failed: no database');
  });

  it('waits for the current run when it stops, and starts no other', async () => {
    let finish = () => {};
    run.mockReturnValueOnce(new Promise<void>((resolve) => (finish = resolve)));
    scheduler.start();
    await vi.advanceTimersByTimeAsync(MINUTE);
    let isStopped = false;
    const stopping = scheduler.onModuleDestroy().then(() => {
      isStopped = true;
    });
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(isStopped).toBe(false);
    finish();
    await stopping;
    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
