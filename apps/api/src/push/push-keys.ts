import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateVAPIDKeys } from 'web-push';
import { pushKeys } from '../db/schema.js';
import { withoutValues } from './failure-reason.js';

/** Browsers accept messages only from the key that they subscribed with. */
@Injectable()
export class PushKeys {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async find(): Promise<{ publicKey: string; privateKey: string }> {
    const stored = await this.findStored();
    if (stored) return stored;
    // Another request may create the keys at the same moment. The first wins.
    await withoutValues(
      this.db
        .insert(pushKeys)
        .values(generateVAPIDKeys())
        .onConflictDoNothing(),
    );
    return (await this.findStored())!;
  }

  private async findStored() {
    const [keys] = await this.db
      .select({
        publicKey: pushKeys.publicKey,
        privateKey: pushKeys.privateKey,
      })
      .from(pushKeys);
    return keys as typeof keys | undefined;
  }
}
