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
  await app.init();
  const { token } = await app.get(AuthService).createSession(userId);
  const agent = request
    .agent(app.getHttpServer())
    .set('Authorization', `Bearer ${token}`);
  return { app, agent };
}
