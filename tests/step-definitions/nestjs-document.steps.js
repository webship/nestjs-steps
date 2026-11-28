'use strict';

// The backend's OpenAPI document, as @nestjs/swagger makes it from the app's decorators (@ApiProperty, @ApiOkResponse,
// @ApiBearerAuth …) and serves it (at /api-json when the docs are at /api): the operations it documents, the sign-in
// they need, the fields of their bodies, and whether an answer matches the schema documented for it. The document is
// read once a run (worldParameters.nestjs.document).

const { Then } = require('@cucumber/cucumber');
const { failure, excerpt } = require('webship-js/tests/step-definitions/webship');
const h = require('./nestjs-support');

/** The operation a step names ("POST /v1/products"), or a failure that lists those the document has. */
async function documented(world, method, wanted) {
  const { doc, address } = await h.documentOf(world);
  const found = h.operationOf(doc, method, wanted);
  if (found) return { doc, address, found };
  const all = h.operations(doc).map((o) => `${o.method} ${o.path}`);
  const near = all.filter((line) => line.endsWith(` ${wanted}`) || line.startsWith(`${method} `));
  throw failure(world.page, `The backend's document does not document ${method} ${wanted}.`, {
    found: (near.length ? near : all).slice(0, 20).join(', ') || 'no operation',
    hint: `The document is ${address}: a path is written as it documents it, with the global prefix and its {parameters} ("/v1/products/{id}"); a controller with @ApiExcludeController() is left out of it.`,
  });
}

/**
 * The backend's OpenAPI document documents an operation: its method and its path as the document writes it (with the
 * global prefix and its {parameters}), or a path the backend answers ("/v1/products/4").
 *
 * Example #1: Then the backend should document "POST /v1/products"
 * Example #2: And the backend should document "GET /v1/products/{id}"
 * Example #3: Then the backend should document "DELETE /v1/products/4"
 * Example #4: And the backend should document "POST /v1/auth/login"
 * Example #5: Then the backend should document "GET /v1/health"
 *
 */
Then(/^the backend should document "([A-Z]+) ([^"]+)"$/, async function (method, wanted) {
  await documented(this, method, wanted);
});

/**
 * The backend's document says an operation needs a sign-in: a security requirement of its own (@ApiBearerAuth() on the
 * route or its controller), or the document's (DocumentBuilder's addSecurityRequirements), that it does not set aside.
 *
 * Example #1: Then the backend should document "POST /v1/products" as needing a sign-in
 * Example #2: And the backend should document "DELETE /v1/products/{id}" as needing a sign-in
 * Example #3: Then the backend should document "GET /v1/auth/profile" as needing a sign-in
 * Example #4: And the backend should document "PATCH /v1/orders/{id}" as needing a sign-in
 * Example #5: Then the backend should document "GET /v1/users/me" as needing a sign-in
 *
 */
Then(/^the backend should document "([A-Z]+) ([^"]+)" as needing a sign-in$/, async function (method, wanted) {
  const { doc, address, found } = await documented(this, method, wanted);
  const own = found.operation.security;
  const security = Array.isArray(own) ? own : (Array.isArray(doc.security) ? doc.security : []);
  const needs = security.length > 0 && security.every((requirement) => requirement && Object.keys(requirement).length > 0);
  if (needs) return;
  throw failure(this.page, `Expected the backend's document to say ${found.method} ${found.path} needs a sign-in, but it documents ${Array.isArray(own) && own.length ? 'an anonymous way in for it' : 'no sign-in for it'}.`, {
    found: `security: ${JSON.stringify(Array.isArray(own) ? own : (doc.security || []))}`,
    hint: `The document is ${address}: @ApiBearerAuth() on the route or its controller documents it (with DocumentBuilder's addBearerAuth()).`,
  });
});

/**
 * The body of an operation in the backend's document has fields: the properties of its JSON schema (with its $refs and
 * allOf followed), and with "required" fields the schema requires. The fields are named with commas between them.
 *
 * Example #1: Then the backend should document "POST /v1/products" with the required fields "name, price"
 * Example #2: And the backend should document "POST /v1/auth/login" with the required fields "username, password"
 * Example #3: Then the backend should document "POST /v1/products" with the fields "name"
 * Example #4: And the backend should document "PATCH /v1/products/{id}" with the fields "name, price"
 * Example #5: Then the backend should document "PUT /v1/users/{id}" with the required fields "email"
 *
 */
Then(/^the backend should document "([A-Z]+) ([^"]+)" with the (required )?fields "([^"]+)"$/, async function (method, wanted, required, names) {
  const { doc, address, found } = await documented(this, method, wanted);
  const body = found.operation.requestBody ? h.resolve(doc, found.operation.requestBody) : null;
  const content = (body && body.content) || {};
  const media = content['application/json'] || Object.values(content)[0];
  if (!media || !media.schema) {
    throw failure(this.page, `Expected the backend's document to document the body of ${found.method} ${found.path}, but it documents none.`, {
      hint: `The document is ${address}: a @Body() parameter whose class has @ApiProperty() fields documents it.`,
    });
  }
  const { properties, required: needed } = h.fieldsOf(doc, media.schema);
  const fields = names.split(',').map((name) => name.trim()).filter(Boolean);
  const missing = fields.filter((name) => !properties.has(name));
  if (missing.length) {
    throw failure(this.page, `Expected the backend's document to document ${missing.map((name) => `"${name}"`).join(', ')} in the body of ${found.method} ${found.path}, but it does not.`, {
      found: `fields: ${[...properties].join(', ') || 'none'}`,
      hint: 'A field of the body\'s class is documented by its @ApiProperty() (or by the Swagger plugin of the Nest CLI).',
    });
  }
  const optional = required ? fields.filter((name) => !needed.has(name)) : [];
  if (optional.length) {
    throw failure(this.page, `Expected the backend's document to require ${optional.map((name) => `"${name}"`).join(', ')} in the body of ${found.method} ${found.path}, but it documents ${optional.length === 1 ? 'it' : 'them'} as optional.`, {
      found: `required: ${[...needed].join(', ') || 'none'}`,
      hint: '@ApiProperty() documents a field as required, @ApiPropertyOptional() (or required: false) as optional.',
    });
  }
});

/**
 * The backend's last answer (webship-js's API steps) matches the schema its document gives for that answer: the
 * operation of the request, the response for its status (or its family, "2XX", or "default"), its JSON schema. An
 * answer with no body matches a response that documents none.
 *
 * Example #1: Then the backend's answer should match its documented schema
 * Example #2: And the backend's answer should match its documented schema
 * Example #3: Then the backend's answer should match its documented schema
 * Example #4: But the backend's answer should match its documented schema
 * Example #5: * the backend's answer should match its documented schema
 *
 */
Then(/^the backend's answer should match its documented schema$/, async function () {
  const answer = h.lastAnswer(this.page);
  const { doc, address } = await h.documentOf(this);
  const config = answer.config || {};
  const found = h.operationOf(doc, config.method, config.url || '');
  if (!found) {
    throw failure(this.page, `Expected ${h.requestLine(answer)} to be an operation of the backend's document, but the document does not document it.`, {
      hint: `The document is ${address}: a controller with @ApiExcludeController() (or a route with @ApiExcludeEndpoint()) is left out of it.`,
    });
  }
  const responses = found.operation.responses || {};
  const status = String(answer.status);
  const response = responses[status] || responses[`${status[0]}XX`] || responses.default;
  if (!response) {
    throw failure(this.page, `Expected the backend's document to document the answer ${status} of ${found.method} ${found.path}, but it documents ${Object.keys(responses).join(', ') || 'none'}.`, {
      found: h.said(answer),
      hint: 'A status is documented by its decorator on the route: @ApiOkResponse, @ApiCreatedResponse, @ApiNotFoundResponse … (or @ApiResponse({ status })).',
    });
  }
  const content = h.resolve(doc, response).content || {};
  const media = content['application/json'] || Object.values(content)[0];
  const empty = answer.data === undefined || answer.data === null || answer.data === '';
  if (!media || !media.schema) {
    if (empty) return;
    throw failure(this.page, `Expected the answer ${status} of ${found.method} ${found.path} to match its documented schema, but the document gives it none.`, {
      found: excerpt(typeof answer.data === 'string' ? answer.data : JSON.stringify(answer.data), 200),
      hint: 'The decorator of the status documents the answer\'s schema with its type: @ApiOkResponse({ type: ProductDto }).',
    });
  }
  const check = h.validator(doc.openapi).compile({ ...media.schema, components: doc.components || {} });
  if (check(answer.data)) return;
  const errors = (check.errors || []).slice(0, 5).map((e) => `${e.instancePath || '(the answer)'} ${e.message}`);
  throw failure(this.page, `Expected the answer ${status} of ${h.requestLine(answer)} to match its documented schema, but it does not: ${errors.join('; ')}.`, {
    found: excerpt(typeof answer.data === 'string' ? answer.data : JSON.stringify(answer.data), 200),
    hint: `The operation is ${found.method} ${found.path} in ${address}; its schema comes from the type of the status's decorator.`,
  });
});
