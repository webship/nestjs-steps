// The demo of the NestJS step pack, on Express (Nest's default platform): the backend's API under the global prefix
// /v1 (as most Nest APIs have one), its health (/v1/health), its docs (Swagger UI at /api, the OpenAPI document at
// /api-json) and the shop's page (/), those two outside the prefix. The same source builds on NestJS 12 (ES modules)
// and 11 (CommonJS): relative imports carry .js, and there is no top-level await.
import { RequestMethod } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module.js';
import { serveDocs } from './docs.js';
import { validation } from './validation.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // A path outside the prefix that no route has is answered by Express itself, with its own HTML page ("Cannot GET
  // /nope"); one inside it by Nest, in JSON ("Cannot GET /v1/nope").
  app.setGlobalPrefix('v1', { exclude: [{ path: '/', method: RequestMethod.GET }] });
  app.useGlobalPipes(validation());
  serveDocs(app, true);
  // The shop's page, drawn on the server from views/ (the folder the app starts in).
  app.setBaseViewsDir(join(process.cwd(), 'views'));
  app.setViewEngine('hbs');
  // A stop (SIGTERM, SIGINT) closes the app, so node dist/main stops at once as the container's first process.
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}
bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
