import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

const defaultOrigins = 'http://localhost:3100';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? defaultOrigins).split(','),
  });
  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
