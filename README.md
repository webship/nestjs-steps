# nestjs-steps

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/nestjs-steps) · [GitHub](https://github.com/webship/nestjs-steps) · [Issues](https://github.com/webship/nestjs-steps/issues) · [Releases](https://github.com/webship/nestjs-steps/releases) · [Docs](https://webship.co/docs/webship-js/2.0.x/nestjs-step-definitions) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

<p align="center"><img src="https://raw.githubusercontent.com/webship/nestjs-steps/2.0.x/assets/logo.svg" alt="NestJS logo" width="96"></p>

Cucumber step definitions for NestJS backends, for [webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD
browser automation harness built on Playwright and Cucumber-js.

A NestJS backend answers every refusal in one JSON shape (`statusCode`, `message`, `error`), and the ValidationPipe
lists what it refuses in a body field by field. Its guards refuse with 401 and 403. It signs a user in at an address
of its own and wants the token on every later request. It documents itself in an OpenAPI document, with Swagger UI's
interactive docs, and Terminus reports its health. The steps read these answers as a person reads them, and wait on
the backend's own answers, never for a fixed time:

- **its answers, with no browser:** signing in through its sign-in address, so that webship-js's own API steps carry
  the token; a request accepted; a field refused and why; not signed in, not allowed; a status with Nest's message;
  a route it does not have;
- **its health:** Terminus's answer, healthy, degraded or unhealthy, and each of its checks;
- **its OpenAPI document:** an operation documented, as needing a sign-in, with its fields, and an answer that
  matches the schema documented for it;
- **its docs (Swagger UI):** opened, an operation listed, authorized with an account's token and signed out, an
  operation tried out with a body or its parameters, and the answer they show.

The requests themselves are webship-js's own API steps (`When I send a POST request to "/v1/products" with body:`).
No step phrase names the framework: a scenario reads `Given I am signed in to the backend as "editor"` and
`Then the backend should have refused "price" with "must not be less than 0"`.

## Requirements

- Node.js 24 or newer.
- webship-js 2.0.20 or newer (its API steps take the token this pack signs them with).
- A NestJS backend: NestJS 12 and 11 are the two lines this pack is proven on, on Express (Nest's default platform)
  and on Fastify. Its docs and document from `@nestjs/swagger` and its health from `@nestjs/terminus`, for the steps
  of those.

## Install

```bash
npm install --save-dev webship-js @webship-js/nestjs-steps
```

List its step definitions in `cucumber.js`, after webship-js's own, and name the accounts in its world parameters,
their passwords from the environment:

```js
require: [
  'node_modules/webship-js/tests/step-definitions/**/*.js',
  'node_modules/@webship-js/nestjs-steps/tests/step-definitions/**/*.js',
  'tests/step-definitions/**/*.js',
],
worldParameters: {
  launchUrl: 'http://127.0.0.1:3000',
  users: {
    admin: { username: 'admin', password: process.env.NESTJS_ADMIN_PASSWORD },
    editor: { username: 'editor', password: process.env.NESTJS_EDITOR_PASSWORD },
  },
  nestjs: {
    signIn: { path: '/v1/auth/login', username: 'username', password: 'password', token: 'access_token' },
  },
},
```

With the [Webship Workspace](https://github.com/webship/workspace) and its NestJS plugin
(`@webship.co/workspace-nestjs`), a NestJS app is a command away, made from the framework's own command-line tool or
taken from a repository, with this pack in its testing setup.

The Workspace also suggests this pack from a site's front page, and finds NestJS by the one thing a NestJS front page
carries of the framework's own: when no route serves `/` (an API under a global prefix, or one with no page of its
own), Nest's own 404 in JSON, `{"message":"Cannot GET /","error":"Not Found","statusCode":404}`. An app whose front
page is a page of its own is not suggested, and gets the pack by name; the plugin's testing setup adds it for an app
of its builder.

## Quick start

```gherkin
Feature: The shop's products
  Background:
    Given the API base URL is "/"

  Scenario: The ValidationPipe refuses each field it does not take
    Given I am signed in to the backend as "editor"
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "", "price": -1, "colour": "red" }
      """
    Then the backend should have refused "name" with "should not be empty"
    And the backend should have refused "price" with "must not be less than 0"
    And the backend should have refused "colour" with "should not exist"

  Scenario: Only an admin removes a product
    Given I am signed in to the backend as "editor"
    When I send a DELETE request to "/v1/products/1"
    Then the backend should have refused me as not allowed
```

## From nothing to a green run

The demo is made from nothing at each run, for one line of NestJS, in Node.js 24's official image (by its digest).
The framework's own command-line tool makes its skeleton (`nest new`; on 12 with `--no-observe --skip-skills`, see
Findings). This pack's `demo/` goes over it: a shop's
products in memory, two accounts, the ValidationPipe, a guard and roles, Swagger, Terminus, and a page drawn on the
server. The packages in `demo/packages.json` are added at their exact versions, and `nest build` compiles it. It then
runs as the docs' own Dockerfile runs an app, `node dist/main` as the container's first process. The whole demo runs on
Express, its API on Fastify, and the API is under the global prefix `/v1`, as most Nest APIs have one.

```bash
git clone https://github.com/webship/nestjs-steps.git && cd nestjs-steps
npm ci
npx playwright install chromium

# The passwords of the demo's two accounts (any you like; the suite reads the same variables).
export NESTJS_ADMIN_PASSWORD='choose-one' NESTJS_EDITOR_PASSWORD='choose-another'
bash .github/scripts/build-demo.sh 12     # NestJS 12: http://127.0.0.1:8580 (Express), :8590 (Fastify)

npx cucumber-js                           # the suite, on Express
PLATFORM=fastify npx cucumber-js          # its API's scenarios, on Fastify
JAVASCRIPT=off npx cucumber-js            # without JavaScript (all but the docs)
npm run test:must-fail                    # the assertions that must fail, and fail with their message

bash .github/scripts/build-demo.sh 11     # NestJS 11: :8581 (Express), :8591 (Fastify); then LINE=11 for each run
bash .github/scripts/remove-demo.sh       # the containers and demo-app/
```

The suite leaves the demo as it found it. Run it twice and the second run passes the same way, as it does in CI.

### On a backend of your own

Point the suite at the backend with `LAUNCH_URL`, name its accounts in `worldParameters.users` (passwords from the
environment), and set what differs from Nest's docs in `worldParameters.nestjs` (see [Settings](#settings)).

### What the suite tests

- signing in, a wrong password and an empty sign-in refused, signing out;
- the products: the list as documented, a product the shop does not have, an id that is not a number, adding one
  without signing in, the ValidationPipe's refusals, an editor adding one and only an admin removing it;
- routes the backend does not have: under the prefix, outside it, a method a path has no route for, with a query;
- the health: healthy, its heap check up;
- the OpenAPI document: operations, their sign-in, their fields, the answers against it;
- the docs: listed operations, try-outs before and after authorizing, a refused price, a refused removal, signing out;
- the shop's page, with webship-js's own steps.

## Settings

`worldParameters.nestjs` in `cucumber.js`. The defaults are Nest's docs' own:

| Setting | Default | What it is |
| --- | --- | --- |
| `signIn.path` | `/auth/login` | The backend's sign-in address: a global prefix goes in it (`/v1/auth/login`). |
| `signIn.username`, `signIn.password` | `username`, `password` | The names of the sign-in body's two fields. |
| `signIn.token` | `access_token` | The property of its answer that holds the bearer token. |
| `document` | `/api-json` | The OpenAPI document. `SwaggerModule.setup('api', …)` serves it there, outside the global prefix. |
| `docs` | `/api` | The docs (Swagger UI). |

A whole address (`https://…`) in any of them is taken as written, for a backend on another host. The pack's own
requests (the sign-in, the document) go to the launch URL; webship-js's API steps go to the scenario's API base URL
(`Given the API base URL is "/"`).

## How the steps read the answers and wait

- **The answer read is the last one webship-js's API steps got** in the scenario. A step that reads it says which
  request it was for, and what the backend answered: `404 "Product 99 not found"`, or each entry of the
  ValidationPipe's list.
- **A field's entry** in the ValidationPipe's list is the one that starts with the field (`price must not be less than
  0`), with a nested field's path (`address.city …`) or as `property colour should not exist`. A custom message (the
  `message` option of class-validator) that does not start with the field counts when it names the field.
- **A missing route** is a 404 `Cannot GET /nope`, with the method and the path (and query) of the request sent. Nest
  answers it in JSON on Express and on Fastify. On NestJS 12, Express answers a path outside the global prefix itself,
  with its own HTML page, which says the same: the step takes both, and a failure says `(a text/html page)` for the
  second. A 404 of the app's own (`Product 99 not found`) is not a missing route.
- **The document** is read once a run: Nest makes it when the app starts.
- **The docs** are waited on, never for a time: until their operations are drawn after opening them, and until the
  answer of a try-out has arrived. The step starts waiting for that answer before it presses Execute, since an answer
  can arrive before a wait started after the click.

## The docs and the token

The docs show the token in two places, and the steps keep it there as briefly as they can:

- **The Authorize dialog's Value field** shows what is typed into it: the step fills it and applies it at once, and
  the dialog then shows `Value: ******`.
- **The Curl box** of a try-out shows the request with `Authorization: Bearer <token>`: the try-out masks it there
  (`Authorization: Bearer ******`) as soon as the answer has arrived, before anything is checked. Only the text the box
  shows changes. The request has been sent, and its answer is read from its own cell. A failing check then takes its
  screenshot with the token already hidden.

What can still carry the token: the network log or a HAR of the browser, if someone turns them on, and a body a
scenario gives a try-out is shown as given.

## JavaScript

The docs are drawn by JavaScript: their scenarios carry `@needs-javascript`. Everything else (the answers, the health,
the document, the shop's page) runs without it, and `JAVASCRIPT=off` runs that lane.

The browser logs a refused request of the docs as a console error (`Failed to load resource: the server responded with
a status of 401 (Unauthorized)`). This pack's own suite keeps webship-js's error mode at fail, and lets through, by
their status and address, only the refusals its docs scenarios ask for: a 401 and a 400 at `/v1/products`, and a 403
at `/v1/products/<id>` (`IGNORED` in `cucumber.js`, any status text, since HTTP/2 has none). Each of those scenarios
checks the refusal itself, and the must-fail ones show that a refusal where an acceptance is expected still fails.

## Steps

21 step definitions; each has five examples in its JSDoc block.

### `nestjs-backend.steps.js` (9)

- `Given I am signed in to the backend as "<account>"`: the token of `worldParameters.users.<account>` on every later
  request of webship-js's API steps, and as the placeholder `{{access_token}}`.
- `Given I am signed out of the backend`
- `Then the backend should have accepted the request`
- `Then the backend should have refused "<field>" with "<reason>"`
- `Then the backend should have refused me as not signed in` (401) / `… as not allowed` (403)
- `Then the backend should have answered <status> with "<text>"`
- `Then the backend should have found no route for the request`
- `Then the backend should be healthy` / `degraded` / `unhealthy` (a Terminus answer: ok 200, degraded 200, error 503)
- `Then the backend's "<check>" check should be "up"` / `"degraded"` / `"down"`

### `nestjs-document.steps.js` (4)

- `Then the backend should document "<METHOD> <path>"`: the path as the document writes it (`/v1/products/{id}`), or
  one the backend answers (`/v1/products/4`).
- `Then the backend should document "<METHOD> <path>" as needing a sign-in`
- `Then the backend should document "<METHOD> <path>" with the fields "<a, b>"` (or `with the required fields`)
- `Then the backend's answer should match its documented schema`: the last answer, against the schema of its
  operation's response for its status (Ajv, from webship-js; OpenAPI 3.0's `nullable` too). An answer with no body
  matches a response that documents none; a status the document leaves out fails.

### `nestjs-docs.steps.js` (8)

- `When I open the backend's docs`
- `Then the backend's docs should list "<METHOD> <path>"`
- `When I authorize the backend's docs as "<account>"`: the bearer scheme of `addBearerAuth()`.
- `When I sign out of the backend's docs`
- `When I try out "<METHOD> <path>" in the backend's docs`
- `When I try out "<METHOD> <path>" in the backend's docs with:` a doc string (the body) or a table (the parameters,
  one a row: `| id | {{product}} |`); placeholders are replaced.
- `Then the backend's docs should show the answer <status>` (`saying "<text>"`): the number of the code cell, which
  says `Undocumented` beside a status the document leaves out.
- `When I save the "<property>" of the backend's docs' answer as placeholder "{{name}}"`: to remove what a try-out made.

## Users and roles

The accounts this suite signs in as, each with a real role of NestJS (the build makes them with its own tools).

| User | Role in NestJS | What they can do |
| --- | --- | --- |
| `admin` | admin (demo) | Removes products |
| `editor` | editor (demo) | Adds products |

Roles as NestJS documents them: https://docs.nestjs.com/security/authorization

## The accounts

The demo has two, `admin` (removes products) and `editor` (adds them). Their passwords come from
`NESTJS_ADMIN_PASSWORD` and `NESTJS_EDITOR_PASSWORD`. The demo and the suite read the same variables, CI makes them
for each run and masks them, and they are never in the code or on a command line. The failures of the sign-in say
the account and the backend's answer, never its password.

## What a run leaves behind

Nothing. What a scenario adds is named `Webship test …`, and the admin removes it in the same scenario, so the demo
keeps its three products (Notebook, Pencil, Backpack), which it also starts with each time. The must-fail scenarios
only read, or send what the backend refuses.

## Phrases shared with other packs

None. Every phrase says "the backend" or "the backend's docs"; the FastAPI pack's say "the API" and "the API docs", so
the two load together without an ambiguous step. The overlap listing of the release found no phrase this pack shares
with a published pack.

## Findings

From the reading, the measurements and the runs on both lines:

1. **One shape for every refusal**, Nest's global exception filter's: `{ statusCode, message, error }`. An exception
   with no message of its own leaves `error` out: `{ "message": "Unauthorized", "statusCode": 401 }`.
2. **The ValidationPipe lists its refusals** with the property first, a nested one by its path, and an unknown one
   under `forbidNonWhitelisted` as `property colour should not exist`. A pipe of a parameter (ParseIntPipe) says one
   message: `Validation failed (numeric string is expected)`.
3. **A missing route** is Nest's own JSON 404, `Cannot GET /nope`, on Express and on Fastify alike. On NestJS 12,
   Express answers a path outside the global prefix itself, with its HTML page, `<pre>Cannot GET /nope</pre>`; 11
   answers it in Nest's JSON. Fastify's own wording (`Route GET:/nope not found`) never reaches a Nest app: Nest hands
   every path that has no route to its own handler.
4. **Terminus 12 changed its answer:** a `responseTime` in each check, and a `degraded` state (200) besides `ok` (200)
   and `error` (503). It documents two schemas; 11 documents an inline one.
5. **Swagger UI** (5.35.0 with `@nestjs/swagger` 12.1.3, 5.34.1 with 11.4.8) is served by the app itself, with no CDN.
   The Authorize dialog's button is named `Apply credentials` (it shows `Authorize`), so a lookup by its word times
   out. The bearer Value field is plain text until applied. Authorizing is not kept across a reload. The code cell says
   `401 Undocumented` for a status the document leaves out.
6. **The Curl box of a try-out shows the token** (see [The docs and the token](#the-docs-and-the-token)).
7. **On Fastify, Swagger UI's pages need `@fastify/static`:** the demo serves the document only there (`ui: false`).
8. **The stop:** the docs' own Dockerfile runs `node dist/main` as the container's first process. Without
   `app.enableShutdownHooks()`, such a process does not take the stop: `docker stop` waits its whole timeout and kills
   it (10.2 s, exit 137). With it, the demo stops in 0.2 s, exit 0. Under an init (`docker run --init`) it is 0.2 s
   either way.
9. **The two skeletons differ:** 12 is ES modules with TypeScript 6.0, 11 CommonJS with TypeScript 5.9. The same
   source builds on both, with `.js` in its relative imports and no top-level await.
10. **Measured** (one container, Node.js 24, a cold npm cache): `nest new` 88 s (12) and 97 s (11); healthy 0.4–0.7 s
    after start; 70–93 MiB (12) and 52 MiB (11) at start, 105 and 63 MiB after 300 requests.
11. **A page with no favicon** makes the browser ask for `/favicon.ico` and log the 404 as an error: the demo's page
    says it has none (`<link rel="icon" href="data:,">`).
12. **The command-line tool of 12, asked nothing, adds two things the demo does not run:** an observability package
    (`@nestjs/observe`, which sends nothing until it is linked) and the framework's agent skills (`CLAUDE.md`, and the
    skills of three coding agents once the packages are installed). The demo leaves both out (`--no-observe
    --skip-skills`), as the Workspace's NestJS plugin does; `AGENTS.md`, the skeleton's own pointer to the docs, stays.
    The tool of 11 adds neither, and has no such flags.

## NestJS's own samples and this pack

The demo's modules are this pack's own code. NestJS's docs and four of its official samples (`01-cats-app`,
`11-swagger`, `19-auth-jwt`, `15-mvc`, MIT) were read for their shapes only: a sign-in that answers
`{ access_token }`, a guard that reads `Bearer <token>`, `SwaggerModule.setup('api', …)` with `addBearerAuth()`, and
hbs views.

## Testing this package

```bash
npm run test:examples   # every example of every step matches its own definition only; every feature step one
npm run test:paths      # a feature or a scenario named on the command line runs alone
npx cucumber-js --dry-run
```

CI, for each line (12 and 11), builds the demo from nothing and runs three lanes on it: Express, Fastify, and
Express without JavaScript. Each lane runs the suite twice and then the must-fail assertions. `LINE` and `PLATFORM`
pick the lane locally, and `tests/check-must-fail.js` runs the must-fail scenarios of the lane, tagged `@line-12`,
`@line-11`, `@express` or `@fastify` where they are one lane's own.

## Sponsor

Webship-js, its step packs, Webship Workspace and its plugins are free and open source. If they help your team, please [sponsor Webship](https://webship.co/sponsor). Sponsorship keeps them working with every new release of the platforms they test.

## License

MIT

## Logo

The logo is Simple Icons' NestJS icon (`icons/nestjs.svg` of simple-icons 16.37.0, CC0-1.0), in the colour the set
lists for the brand (`#E0234E`); its path is unmodified. It names the framework the pack tests. NestJS and its mark
are its authors'. It is not covered by this package's licence.
