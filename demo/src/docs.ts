import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

// The backend's OpenAPI document, made from its decorators, at /api-json (outside the API's prefix); and, with `ui`,
// its docs (Swagger UI) at /api. On Fastify, Swagger UI's pages need @fastify/static: the demo serves the document
// only there.
export function serveDocs(app: INestApplication, ui: boolean): void {
  const config = new DocumentBuilder()
    .setTitle('Webship shop')
    .setDescription('The products of the demo shop, and who may change them.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config), { ui });
}
