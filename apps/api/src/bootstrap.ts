import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import { NestFactory } from '@nestjs/core';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { FastifyAdapter } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { pino } from 'pino';

import { AppModule } from './app.module.js';
import { buildLoggerOptions } from './common/logging/logger-options.js';
import { PinoNestLogger } from './common/logging/pino-nest-logger.js';
import { REQUEST_ID_HEADER, generateRequestId } from './common/logging/request-id.js';
import { AppConfig } from './config/app-config.js';
import { parseEnv } from './config/env.schema.js';

export const API_PREFIX = 'api/v1';
const BODY_LIMIT_BYTES = 1024 * 1024;

/** Builds a fully configured (but not listening) application. Shared by main.ts and tests. */
export async function createApp(): Promise<NestFastifyApplication> {
  // Validate env before anything else so a misconfigured deploy fails at boot.
  const env = parseEnv(process.env);
  const logger = pino(buildLoggerOptions(env.LOG_LEVEL, env.NODE_ENV === 'development'));

  const adapter = new FastifyAdapter({
    loggerInstance: logger,
    genReqId: generateRequestId,
    requestIdHeader: false,
    bodyLimit: BODY_LIMIT_BYTES,
    // Only Caddy (on the private Docker network) may set X-Forwarded-For.
    trustProxy: env.NODE_ENV === 'production' ? ['loopback', 'uniquelocal'] : false,
  });

  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter, {
    logger: new PinoNestLogger(logger),
  });
  const config = app.get(AppConfig);

  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();
  app.enableCors({
    origin: config.get('CORS_ORIGINS'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });
  await app.register(cookie);
  await app.register(helmet, {
    // The API only serves JSON; a locked-down CSP is safe. Swagger UI (dev only) needs inline assets.
    contentSecurityPolicy: config.isProduction
      ? { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } }
      : false,
  });
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onSend', async (request, reply) => {
      void reply.header(REQUEST_ID_HEADER, request.id);
    });

  if (!config.isProduction) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('Gym Tracker API').setVersion('1').build(),
    );
    SwaggerModule.setup(`${API_PREFIX}/docs`, app, document);
  }

  return app;
}
