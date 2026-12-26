import { createParamDecorator } from '@nestjs/common';

/** The only user until authentication exists. A migration inserts this row. */
export const LOCAL_OWNER_ID = '00000000-0000-4000-8000-000000000001';

/** Replace the body with the signed-in user's id once authentication exists. */
export const OwnerId = createParamDecorator((): string => LOCAL_OWNER_ID);
