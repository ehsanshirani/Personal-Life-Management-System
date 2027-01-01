import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { failureReason } from './failure-reason.js';
import { PushDelivery } from './push-delivery.js';

const MINUTE = 60_000;

/** Starts a delivery at each full minute, and the next one only after it. */
@Injectable()
export class PushScheduler implements OnModuleDestroy {
  private readonly logger = new Logger(PushScheduler.name);
  private timer?: NodeJS.Timeout;
  private run = Promise.resolve();
  private isStopped = false;

  constructor(private readonly delivery: PushDelivery) {}

  /** Called by main.ts only, so that tests decide when something is sent. */
  start(): void {
    this.timer = setTimeout(
      () => {
        this.run = this.deliver();
      },
      MINUTE - (Date.now() % MINUTE),
    );
  }

  /** Waits for the current run, which still needs the database. */
  async onModuleDestroy(): Promise<void> {
    this.isStopped = true;
    clearTimeout(this.timer);
    await this.run;
  }

  private async deliver(): Promise<void> {
    try {
      await this.delivery.run(new Date());
    } catch (error) {
      this.logger.error(`Run failed: ${failureReason(error)}`);
    }
    if (!this.isStopped) this.start();
  }
}
