# nestjs-steps

Cucumber step definitions for NestJS, the progressive Node.js framework for server-side applications, for
[webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser automation harness built on Playwright and
Cucumber-js.

A NestJS backend answers in JSON with one shape for every refusal (`statusCode`, `message`, `error`), checks each body
against its class and lists what it refuses field by field, guards its routes with a bearer token, documents itself in
an OpenAPI document with interactive docs, and reports its health. The steps sign in through the backend's own sign-in
address and read those answers as a person reads them. No step phrase names the framework.

The steps, their features, the demo on two lines of NestJS and CI come with the first release, `2.0.0`.
