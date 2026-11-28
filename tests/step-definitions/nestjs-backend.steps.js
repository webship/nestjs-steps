'use strict';

// The backend with no browser: signing in through its own sign-in address, and its answers read as Nest writes them
// (accepted; refused field by field by the ValidationPipe; not signed in, not allowed; a status and its message; no
// route), and its health (Terminus). The requests themselves are webship-js's API steps (`When I send a POST request
// to "/products" with body:`): these steps sign them and read their answers.

const { Given, Then } = require('@cucumber/cucumber');
const { friendly, failure } = require('webship-js/tests/step-definitions/webship');
const api = require('webship-js/tests/step-definitions/api.steps');
const h = require('./nestjs-support');

/**
 * Sign an account of the users registry (`worldParameters.users`) in through the backend's sign-in address
 * (`worldParameters.nestjs.signIn`), and sign every request webship-js's API steps send after it with its bearer
 * token. The token is also the placeholder `{{access_token}}`.
 *
 * Example #1: Given I am signed in to the backend as "admin"
 * Example #2: Given we are signed in to the backend as "editor"
 * Example #3: And I am signed in to the backend as "editor"
 * Example #4: Given I am signed in to the backend as "manager"
 * Example #5: And we are signed in to the backend as "admin"
 *
 */
Given(/^(?:I am|we are) signed in to the backend as "([^"]+)"$/, async function (handle) {
  if (typeof api.setHeader !== 'function') {
    throw friendly({
      message: 'This webship-js cannot sign the requests of its API steps: it has no api.setHeader.',
      hint: 'Update webship-js to 2.0.20 or later (npm install webship-js@^2.0.20).',
    });
  }
  const token = await h.signIn(this, handle);
  api.setHeader('Authorization', `Bearer ${token}`);
  if (typeof api.setPlaceholder === 'function') api.setPlaceholder('{{access_token}}', token);
});

/**
 * Stop signing the requests of webship-js's API steps: the bearer token of "I am signed in to the backend as …" is
 * taken off them (any Authorization header the scenario set goes with it).
 *
 * Example #1: Given I am signed out of the backend
 * Example #2: And we are signed out of the backend
 * Example #3: Given we are signed out of the backend
 * Example #4: When I am signed out of the backend
 * Example #5: But I am signed out of the backend
 *
 */
Given(/^(?:I am|we are) signed out of the backend$/, function () {
  api.setHeader('Authorization', null);
});

/**
 * The backend's last answer accepted the request: a status from 200 to 299. A refusal says Nest's message, or each
 * entry of the ValidationPipe's list.
 *
 * Example #1: Then the backend should have accepted the request
 * Example #2: And the backend should have accepted the request
 * Example #3: Then the backend should have accepted the request
 * Example #4: But the backend should have accepted the request
 * Example #5: * the backend should have accepted the request
 *
 */
Then(/^the backend should have accepted the request$/, function () {
  const answer = h.lastAnswer(this.page);
  if (answer.status >= 200 && answer.status <= 299) return;
  throw failure(this.page, `Expected the backend to have accepted ${h.requestLine(answer)}, but it answered ${h.said(answer)}.`, {
    hint: answer.status === 401 ? 'The route wants a signed-in account: Given I am signed in to the backend as "…"'
      : answer.status === 400 ? 'The ValidationPipe refused the body: each entry names a field and why.'
        : 'Nest\'s message says why it refused.',
  });
});

/**
 * The backend's last answer refused a field: a 400 whose message is the ValidationPipe's list, with an entry about
 * the field (its first word, a nested field by its path "address.city", or "property colour should not exist"; a
 * custom message that does not start with the field, one that names it) containing the reason. Letter case and white
 * space do not count.
 *
 * Example #1: Then the backend should have refused "price" with "must not be less than 0"
 * Example #2: And the backend should have refused "name" with "should not be empty"
 * Example #3: Then the backend should have refused "colour" with "should not exist"
 * Example #4: And the backend should have refused "address.city" with "must be a string"
 * Example #5: But the backend should have refused "email" with "must be an email"
 *
 */
Then(/^the backend should have refused "([^"]+)" with "([^"]*)"$/, function (field, reason) {
  const answer = h.lastAnswer(this.page);
  const list = answer.data && typeof answer.data === 'object' && Array.isArray(answer.data.message) ? h.messages(answer.data) : null;
  if (answer.status !== 400 || !list) {
    throw failure(this.page, `Expected the backend to have refused "${field}" (a 400 listing the fields it refused), but it answered ${h.requestLine(answer)} with ${h.said(answer)}.`, {
      hint: answer.status >= 200 && answer.status <= 299 ? 'The backend accepted the request: send a value its class refuses.'
        : 'Only the ValidationPipe answers with a list; a pipe of a parameter (ParseIntPipe) or a refusal of the app\'s own says one message: Then the backend should have answered 400 with "…"',
    });
  }
  const entries = h.entriesFor(list, field);
  if (!entries.length) {
    const fields = [...new Set(list.map(h.fieldOf))];
    throw failure(this.page, `Expected the backend to have refused "${field}", but its list has no entry about it.`, {
      found: list.map((entry) => `"${entry}"`).join(', '),
      hint: `It refused ${fields.join(', ')}. A nested field is named by its path ("address.city"), an item of a list by its index ("items.0.name").`,
    });
  }
  if (!entries.some((entry) => h.normal(entry).includes(h.normal(reason)))) {
    throw failure(this.page, `Expected the backend to have refused "${field}" with "${reason}", but its entry for "${field}" says ${entries.map((entry) => `"${entry}"`).join(', ')}.`, {
      hint: 'The entry is class-validator\'s message for the rule the value broke; name a part of it.',
    });
  }
});

const REFUSALS = {
  'not signed in': { status: 401, hint: 'A route behind a guard answers 401 without a valid token: send the request before signing in, or after: Given I am signed out of the backend' },
  'not allowed': { status: 403, hint: 'A guard that returns false (a role the account does not have) answers 403: sign in as an account without the role.' },
};

/**
 * The backend's last answer refused the account: 401 (no token, or one it does not take: not signed in) or 403 (a
 * guard that does not let it in: not allowed).
 *
 * Example #1: Then the backend should have refused me as not signed in
 * Example #2: Then the backend should have refused me as not allowed
 * Example #3: And the backend should have refused us as not signed in
 * Example #4: And the backend should have refused us as not allowed
 * Example #5: But the backend should have refused me as not allowed
 *
 */
Then(/^the backend should have refused (?:me|us) as (not signed in|not allowed)$/, function (why) {
  const answer = h.lastAnswer(this.page);
  const wanted = REFUSALS[why];
  if (answer.status === wanted.status) return;
  const other = Object.entries(REFUSALS).find(([, refusal]) => refusal.status === answer.status);
  throw failure(this.page, `Expected the backend to have refused ${h.requestLine(answer)} as ${why} (${wanted.status}), but it answered ${h.said(answer)}.`, {
    hint: other ? `${answer.status} is "${other[0]}": Then the backend should have refused me as ${other[0]}` : wanted.hint,
  });
});

/**
 * The backend's last answer had a status, and Nest's message (or an entry of its list) contains the text. Letter case
 * and white space do not count.
 *
 * Example #1: Then the backend should have answered 404 with "Product 99 not found"
 * Example #2: And the backend should have answered 400 with "numeric string is expected"
 * Example #3: Then the backend should have answered 401 with "Invalid username or password"
 * Example #4: And the backend should have answered 409 with "already exists"
 * Example #5: But the backend should have answered 429 with "Too Many Requests"
 *
 */
Then(/^the backend should have answered (\d{3}) with "([^"]*)"$/, function (status, text) {
  const answer = h.lastAnswer(this.page);
  const list = h.messages(answer.data);
  if (String(answer.status) === status && list.some((entry) => h.normal(entry).includes(h.normal(text)))) return;
  throw failure(this.page, `Expected the backend to have answered ${h.requestLine(answer)} with ${status} "${text}", but it answered ${h.said(answer)}.`, {
    hint: String(answer.status) === status ? 'The status is right: name a part of the message Nest answered.' : 'The status and the message are those of the exception the route threw.',
  });
});

/**
 * The backend's last answer says it has no route for the request sent: a 404 "Cannot GET /nope", with the method and
 * the path (and query) of the request. Nest answers it in JSON, on Express and on Fastify; on Express, a path outside
 * the global prefix gets Express's own HTML page, which says the same. A 404 of the app's own (a NotFoundException,
 * "Product 99 not found") is not one.
 *
 * Example #1: Then the backend should have found no route for the request
 * Example #2: And the backend should have found no route for the request
 * Example #3: Then the backend should have found no route for the request
 * Example #4: But the backend should have found no route for the request
 * Example #5: * the backend should have found no route for the request
 *
 */
Then(/^the backend should have found no route for the request$/, function () {
  const answer = h.lastAnswer(this.page);
  const config = answer.config || {};
  const method = String(config.method || '').toUpperCase();
  const where = h.pathOf(config.url || '', true);
  const wanted = `Cannot ${method} ${where}`;
  const list = h.messages(answer.data);
  if (answer.status === 404 && list.some((entry) => h.normal(entry) === h.normal(wanted))) return;
  throw failure(this.page, `Expected the backend to have found no route for ${method} ${where}, but it answered ${h.said(answer)}${answer.status === 404 ? ': a 404 of the app\'s own' : ''}.`, {
    hint: `A path no route has answers 404 "${wanted}": in JSON from Nest, or on Express outside the global prefix in Express's own HTML page.`,
  });
});

const HEALTH = {
  healthy: { status: 'ok', code: 200 },
  degraded: { status: 'degraded', code: 200 },
  unhealthy: { status: 'error', code: 503 },
};

/**
 * The backend's last answer was its health (Terminus: When I send a GET request to "/health"), and says it is
 * healthy (status "ok", 200), degraded (an indicator is degraded and none is down: "degraded", 200; Terminus 12 and
 * later) or unhealthy (an indicator is down: "error", 503).
 *
 * Example #1: Then the backend should be healthy
 * Example #2: Then the backend should be degraded
 * Example #3: Then the backend should be unhealthy
 * Example #4: And the backend should be healthy
 * Example #5: But the backend should be degraded
 *
 */
Then(/^the backend should be (healthy|degraded|unhealthy)$/, function (state) {
  const answer = h.lastAnswer(this.page);
  const health = h.healthOf(answer);
  if (!health) {
    throw failure(this.page, `Expected the backend's health, but ${h.requestLine(answer)} answered ${h.said(answer)}, not a health check's answer.`, {
      hint: 'Ask for it first: When I send a GET request to "/health" (the route of the app\'s HealthCheckService).',
    });
  }
  const wanted = HEALTH[state];
  if (health.status === wanted.status && answer.status === wanted.code) return;
  throw failure(this.page, `Expected the backend to be ${state}, but its health is ${health.status} (${answer.status}): ${h.checksLine(health)}.`, {
    hint: 'Terminus answers ok (200) when every indicator is up, degraded (200) when one is degraded and none is down, error (503) when one is down.',
  });
});

/**
 * A check of the backend's last health answer (Terminus) has a state: "up", "degraded" or "down". The check is named
 * as the app names its indicator ("memory_heap", "database").
 *
 * Example #1: Then the backend's "memory_heap" check should be "up"
 * Example #2: And the backend's "database" check should be "up"
 * Example #3: Then the backend's "cache" check should be "degraded"
 * Example #4: But the backend's "storage" check should be "down"
 * Example #5: And the backend's "memory_rss" check should be "up"
 *
 */
Then(/^the backend's "([^"]+)" check should be "(up|degraded|down)"$/, function (name, state) {
  const answer = h.lastAnswer(this.page);
  const health = h.healthOf(answer);
  if (!health) {
    throw failure(this.page, `Expected the backend's health, but ${h.requestLine(answer)} answered ${h.said(answer)}, not a health check's answer.`, {
      hint: 'Ask for it first: When I send a GET request to "/health" (the route of the app\'s HealthCheckService).',
    });
  }
  const check = health.details[name];
  if (!check) {
    throw failure(this.page, `Expected the backend's health to have a "${name}" check, but it has ${h.checksLine(health)}.`, {
      hint: 'A check is named by its indicator\'s key: memory.checkHeap(\'memory_heap\', …).',
    });
  }
  if (check.status === state) return;
  throw failure(this.page, `Expected the backend's "${name}" check to be "${state}", but it is "${check.status}"${check.message ? ` (${check.message})` : ''}.`, {
    hint: 'The state is the indicator\'s own: up(), degraded() or down().',
  });
});
