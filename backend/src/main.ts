import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  // Default Nest logging does not record request bodies. Keep it that way:
  // descriptions and project facts must never reach logs.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  // Render terminates TLS before forwarding traffic to this single API instance.
  // Trust one proxy hop so IP-based rate limits use the visitor's address.
  if (process.env.RENDER === 'true') app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '10kb' });
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(','),
    methods: ['GET', 'POST'],
  });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}
await bootstrap();
