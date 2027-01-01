import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { LOCAL_OWNER_ID } from '../src/shared/owner.js';

export type Agent = ReturnType<typeof request.agent>;

/** The whole API, and an agent that is signed in as the given user. */
export async function createTestApp(userId = LOCAL_OWNER_ID) {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app: INestApplication<App> = moduleRef.createNestApplication();
  // Otherwise supertest opens and closes the server around every request, and
  // closing can wait forever for a large body that was refused unread.
  await app.listen(0, '127.0.0.1');
  const { token } = await app.get(AuthService).createSession(userId);
  const agent = request
    .agent(app.getHttpServer())
    .set('Authorization', `Bearer ${token}`);
  return { app, agent };
}
