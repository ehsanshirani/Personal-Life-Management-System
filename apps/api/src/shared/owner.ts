import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Migration 0002 inserts this user. `npm run user:set` gives it a password. */
export const LOCAL_OWNER_ID = '00000000-0000-4000-8000-000000000001';

/** Set by the authentication guard. */
export type SignedInRequest = Request & {
  userId?: string;
  sessionHash?: string;
};

/** The signed-in user, whose data the request may read and change. */
export const OwnerId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const { userId } = context.switchToHttp().getRequest<SignedInRequest>();
    if (!userId) throw new Error('OwnerId needs a route that requires sign-in');
    return userId;
  },
);

/** Identifies the session of the request, for what ends together with it. */
export const SessionHash = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const { sessionHash } = context
      .switchToHttp()
      .getRequest<SignedInRequest>();
    if (!sessionHash) {
      throw new Error('SessionHash needs a route that requires sign-in');
    }
    return sessionHash;
  },
);
