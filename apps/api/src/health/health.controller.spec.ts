import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  const execute = vi.fn();
  let controller: HealthController;

  beforeEach(async () => {
    execute.mockReset();
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: getDrizzleToken(), useValue: { execute } }],
    }).compile();
    controller = moduleRef.get(HealthController);
  });

  it('reports ok when the database responds', async () => {
    execute.mockResolvedValue({ rows: [] });
    await expect(controller.check()).resolves.toEqual({ status: 'ok' });
  });

  it('responds with 503 when the database is unreachable', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    execute.mockRejectedValue(new Error('connection refused'));
    await expect(controller.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
