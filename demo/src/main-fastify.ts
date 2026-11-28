// The demo's API on Fastify, under the same prefix /v1, with its OpenAPI document: the same modules as main.ts but the
// shop's page and Swagger UI's docs, so the answers of both of Nest's platforms are tested. A path no route has is answered by Nest on Fastify, inside
// the prefix or outside it ("Cannot GET /nope", in JSON); on Express, outside it, by Express's own HTML page.
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ApiModule } from './api.module.js';
import { serveDocs } from './docs.js';
import { validation } from './validation.js';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(ApiModule, new FastifyAdapter());
  app.setGlobalPrefix('v1');
  app.useGlobalPipes(validation());
  serveDocs(app, false);
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}
bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
