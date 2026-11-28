'use strict';

// Shared helpers for the step files of this pack.
//
// Not a step file: it registers no step definitions. It holds what the steps share, and what a project can require
// for steps of its own: the settings (worldParameters.nestjs), the accounts of worldParameters.users, signing in
// through the backend's own sign-in address, the last answer of webship-js's API steps read as Nest writes it, the
// backend's OpenAPI document, and its docs (Swagger UI).
//
// A NestJS backend answers every refusal in one JSON shape, its global exception filter's: { statusCode, message,
// error }, where `message` is a list when the ValidationPipe refuses a body (one entry per field: "price must not be
// less than 0", "address.city should not be empty", "property colour should not exist"). Its guards refuse with 401
// and 403, and a path no route has is a 404 "Cannot GET /x": Nest's own, in JSON, on Express and on Fastify, and on
// Express outside a global prefix Express's own HTML page. @nestjs/swagger serves the docs (Swagger UI, at /api in the
// docs' examples) and the document they draw (at /api-json), and Terminus answers the health: { status, info, error,
// details }.
//
// Everything builds on webship-js's own helpers (`sendRequest`, `gotoUrl`, `friendly`, `failure`, `excerpt`) and on
// the state of its API steps (`api.steps.js`: the last answer, the headers, the placeholders), so the steps fail the
// way the core webship-js steps do, and the built-in API steps carry what this pack sets.

const path = require('path');
const webship = require('webship-js/tests/step-definitions/webship');
const api = require('webship-js/tests/step-definitions/api.steps');

const { friendly, failure, sendRequest, gotoUrl, excerpt } = webship;

// The budgets of the waits (milliseconds): each is a ceiling, not a pause.
const WAIT = {
  docs: 20000,    // the docs to draw their operations, and to answer a try-out
  dialog: 10000,  // the docs' Authorize dialog to open, take the token and close
};

// ---------------------------------------------------------------------------
// Settings, addresses and accounts
// ---------------------------------------------------------------------------

/**
 * The settings of the pack, `worldParameters.nestjs` in cucumber.js, with their defaults (those of Nest's docs):
 * - `signIn`: the backend's sign-in, `{ path: '/auth/login', username: 'username', password: 'password', token:
 *   'access_token' }`: the address, the names of the body's two fields, and the property of the answer that holds the
 *   bearer token;
 * - `document`: the address of the OpenAPI document, `/api-json` (SwaggerModule.setup('api', …) serves it there);
 * - `docs`: the address of the docs, `/api`.
 * A global prefix or a version goes in these paths; a whole address (https://…) for a backend on another host.
 */
function settings(world) {
  const own = (world.parameters && world.parameters.nestjs) || {};
  const signIn = own.signIn || {};
  return {
    signIn: {
      path: signIn.path || '/auth/login',
      username: signIn.username || 'username',
      password: signIn.password || 'password',
      token: signIn.token || 'access_token',
    },
    document: own.document || '/api-json',
    docs: own.docs || '/api',
  };
}

/** The backend's address, the launch URL of cucumber.js, without a trailing slash. */
function base(world) {
  const url = (world.parameters && world.parameters.launchUrl) || world.launchUrl || '';
  if (!url) {
    throw friendly({
      message: 'No launch URL is set, so the backend has no address.',
      hint: 'Set worldParameters.launchUrl in cucumber.js, or LAUNCH_URL in the environment, to the backend\'s address (http://127.0.0.1:3000).',
    });
  }
  return String(url).replace(/\/+$/, '');
}

/** A path of the backend as a whole address; a whole address as written. */
function absolute(world, where) {
  const text = String(where || '');
  if (/^https?:\/\//i.test(text)) return text;
  return `${base(world)}/${text.replace(/^\/+/, '')}`;
}

/** The path of an address (and its query when `withQuery`). */
function pathOf(url, withQuery) {
  try {
    const u = new URL(url, 'http://localhost');
    return withQuery ? `${u.pathname}${u.search}` : u.pathname;
  } catch (e) {
    return String(url);
  }
}

/**
 * An account of the users registry in cucumber.js (`worldParameters.users`), by the name a scenario gives it.
 *
 * @returns {{handle: string, username: string, password: string}}
 */
function user(world, handle) {
  const users = (world.parameters && world.parameters.users) || {};
  const entry = users[handle];
  const variable = `NESTJS_${String(handle).toUpperCase().replace(/[^A-Z0-9]+/g, '_')}_PASSWORD`;
  if (!entry) {
    throw friendly({
      message: `The account "${handle}" is not in worldParameters.users. Known accounts: ${Object.keys(users).join(', ') || '(none)'}.`,
      hint: `Add it in cucumber.js: users: { ${handle}: { username: '…', password: process.env.${variable} } }.`,
    });
  }
  if (!entry.username || !entry.password) {
    throw friendly({
      message: `The account "${handle}" has no ${entry.username ? 'password' : 'user name'} in worldParameters.users.`,
      hint: `Set worldParameters.users.${handle}.username and .password in cucumber.js, the password from the environment (${variable}).`,
    });
  }
  return { handle, username: String(entry.username), password: String(entry.password) };
}

// ---------------------------------------------------------------------------
// The backend's answers
// ---------------------------------------------------------------------------

/**
 * A request of the pack's own (a sign-in, the document), through webship-js's transport (the browser context's HTTPS
 * setting), outside the browser session. `json` goes out as a JSON body.
 *
 * @returns {Promise<{status: number, data: *, headers: Object, config: {method: string, url: string}}>}
 */
async function request(world, method, where, options) {
  const { headers, json } = options || {};
  const sent = { ...(headers || {}) };
  let data;
  if (json !== undefined) {
    data = JSON.stringify(json);
    sent['Content-Type'] = 'application/json';
  }
  const url = absolute(world, where);
  try {
    return await sendRequest(world, { method, url, headers: sent, data, session: false });
  } catch (e) {
    throw friendly({
      message: `The backend did not answer ${method} ${url}.`,
      cause: e,
      hint: 'Check that the backend is up at the launch URL of cucumber.js (LAUNCH_URL).',
    });
  }
}

/** The answer webship-js's API steps got last in the scenario. */
function lastAnswer(page) {
  const answer = typeof api.getApiResponse === 'function' ? api.getApiResponse() : null;
  if (!answer) {
    throw failure(page, 'There is no answer of the backend to read: no request was sent in this scenario.', {
      hint: 'Send one first with webship-js\'s API steps: Given the API base URL is "/", then When I send a GET request to "/products".',
    });
  }
  return answer;
}

/** "POST /products?x=1", the request an answer is for. */
function requestLine(answer) {
  const config = (answer && answer.config) || {};
  return `${String(config.method || '').toUpperCase()} ${pathOf(config.url || '', true)}`;
}

/** The text a person reads on an HTML page: its <pre> (Express's own error page), else its body without the tags. */
function pageText(html) {
  const pre = String(html).match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
  const body = pre ? pre[1] : String(html).replace(/<(script|style|title)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
  return body.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

/** Whether an answer is an HTML page rather than Nest's JSON. */
function isPage(answer) {
  const type = String((answer && answer.headers && answer.headers['content-type']) || '');
  return /text\/html/i.test(type) || (typeof (answer && answer.data) === 'string' && /^\s*<(?:!doctype|html)/i.test(answer.data));
}

/**
 * Nest's `message`, always as a list of texts (none for an answer that has none). An HTML page (Express's own,
 * outside a global prefix: "Cannot GET /nope") gives the text it shows.
 */
function messages(data) {
  if (typeof data === 'string') {
    const text = /^\s*<(?:!doctype|html)|<pre[^>]*>/i.test(data) ? pageText(data) : data.trim();
    return text ? [text] : [];
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const { message } = data;
  if (Array.isArray(message)) return message.map((entry) => (typeof entry === 'string' ? entry : JSON.stringify(entry)));
  if (typeof message === 'string') return [message];
  return [];
}

/**
 * An answer as a person reads it: its status, and Nest's message or each entry of its list; an HTML page's text, said
 * to be one ("404 "Cannot GET /nope" (a text/html page)").
 */
function said(answer) {
  const list = messages(answer.data);
  if (list.length) return `${answer.status} ${list.map((entry) => `"${excerpt(entry, 160)}"`).join(', ')}${isPage(answer) ? ' (a text/html page)' : ''}`;
  const body = answer.data === undefined || answer.data === null || answer.data === '' ? '' : excerpt(typeof answer.data === 'string' ? answer.data : JSON.stringify(answer.data), 160);
  return body ? `${answer.status}: ${body}` : `${answer.status}`;
}

/** Letter case and white space do not count. */
function normal(text) {
  return String(text === undefined || text === null ? '' : text).replace(/\s+/g, ' ').trim().toLowerCase();
}

function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The field an entry of the ValidationPipe's list is about: its first word ("price must …", "address.city …"), or
 * the property of "property colour should not exist" (with its path: "address.property zip should not exist").
 */
function fieldOf(entry) {
  const text = String(entry).trim();
  const unknown = text.match(/^(?:(.+)\.)?property (\S+) should not exist$/i);
  if (unknown) return normal(unknown[1] ? `${unknown[1]}.${unknown[2]}` : unknown[2]);
  return normal(text.split(/\s+/)[0]);
}

/**
 * The entries of the list about a field: those it starts with; failing that (a custom message, class-validator's
 * `message` option, need not start with the field), those that name it as a word.
 */
function entriesFor(list, field) {
  const wanted = normal(field);
  const own = list.filter((entry) => fieldOf(entry) === wanted);
  if (own.length) return own;
  const named = new RegExp(`(^|[^\\w.])${escapeRegex(wanted)}([^\\w.]|$)`, 'i');
  return list.filter((entry) => named.test(String(entry)));
}

/** A Terminus answer ({ status, info, error, details }), or null. */
function healthOf(answer) {
  const data = answer && answer.data;
  return data && typeof data === 'object' && typeof data.status === 'string' && data.details && typeof data.details === 'object' ? data : null;
}

/** "memory_heap up, database down (Could not connect)", the checks of a Terminus answer. */
function checksLine(health) {
  const entries = Object.entries(health.details || {});
  if (!entries.length) return 'no check';
  return entries.map(([name, check]) => `${name} ${check && check.status}${check && check.message ? ` (${excerpt(check.message, 80)})` : ''}`).join(', ');
}

// ---------------------------------------------------------------------------
// Signing in
// ---------------------------------------------------------------------------

/**
 * Sign an account in through the backend's sign-in address (settings), and return its bearer token. The failures say
 * the account's name and the backend's answer, never its password.
 */
async function signIn(world, handle) {
  const who = user(world, handle);
  const own = settings(world).signIn;
  const answer = await request(world, 'POST', own.path, { json: { [own.username]: who.username, [own.password]: who.password } });
  if (answer.status < 200 || answer.status > 299) {
    throw friendly({
      message: `The backend refused to sign "${handle}" (${who.username}) in at ${own.path}: ${said(answer)}.`,
      hint: answer.status === 404
        ? `The backend has no sign-in at ${own.path}: set worldParameters.nestjs.signIn.path in cucumber.js to its own.`
        : `Check worldParameters.users.${handle} in cucumber.js (its password from the environment), and the names of the sign-in's fields in worldParameters.nestjs.signIn (now "${own.username}" and "${own.password}").`,
    });
  }
  const token = answer.data && typeof answer.data === 'object' ? answer.data[own.token] : undefined;
  if (typeof token !== 'string' || !token) {
    const keys = answer.data && typeof answer.data === 'object' ? Object.keys(answer.data) : [];
    throw friendly({
      message: `The backend signed "${handle}" in at ${own.path}, but its answer has no token in "${own.token}".`,
      hint: `Its answer has ${keys.length ? keys.map((key) => `"${key}"`).join(', ') : 'no JSON object'}: set worldParameters.nestjs.signIn.token in cucumber.js to the property that holds the token.`,
    });
  }
  return token;
}

// ---------------------------------------------------------------------------
// The OpenAPI document
// ---------------------------------------------------------------------------

// The document of each backend, read once a run: Nest makes it when the app starts.
const DOCUMENTS = new Map();

/** The backend's OpenAPI document and its address. */
async function documentOf(world) {
  const address = absolute(world, settings(world).document);
  if (DOCUMENTS.has(address)) return DOCUMENTS.get(address);
  const answer = await request(world, 'GET', address);
  const doc = answer.data;
  if (answer.status !== 200 || !doc || typeof doc !== 'object' || !doc.openapi || !doc.paths) {
    throw friendly({
      message: `The backend serves no OpenAPI document at ${address}: it answered ${said(answer)}.`,
      hint: 'SwaggerModule.setup(\'api\', app, document) serves it at /api-json; set worldParameters.nestjs.document in cucumber.js to another address (its jsonDocumentUrl).',
    });
  }
  const found = { doc, address };
  DOCUMENTS.set(address, found);
  return found;
}

const METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

/** Every operation of a document: { method, path, operation }. */
function operations(doc) {
  const all = [];
  for (const [where, item] of Object.entries(doc.paths || {})) {
    for (const method of METHODS) {
      if (item && item[method]) all.push({ method: method.toUpperCase(), path: where, operation: item[method] });
    }
  }
  return all;
}

/** A path template as a pattern: "/products/{id}" matches "/products/4". */
function templatePattern(template, anchored) {
  const pattern = String(template).split(/\{[^}]+\}/).map(escapeRegex).join('[^/]+');
  return new RegExp(`${anchored ? '^' : ''}${pattern}$`);
}

/**
 * The operation of a document for a method and a path: the path as the document writes it ("/products/{id}"), or one
 * the backend answered ("/products/4", its query left out), with the path of the document's first server taken off.
 */
function operationOf(doc, method, wanted) {
  const verb = String(method).toUpperCase();
  const all = operations(doc).filter((o) => o.method === verb);
  let where = pathOf(wanted);
  const exact = all.find((o) => o.path === where);
  if (exact) return exact;
  const server = (doc.servers || [])[0];
  if (server && server.url) {
    const prefix = pathOf(server.url).replace(/\/+$/, '');
    if (prefix && where.startsWith(`${prefix}/`)) where = where.slice(prefix.length);
  }
  return all.find((o) => o.path === where) || all.find((o) => templatePattern(o.path, true).test(where)) || null;
}

/** A schema with its references followed (#/components/schemas/…). */
function resolve(doc, schema) {
  let current = schema;
  const seen = new Set();
  while (current && typeof current.$ref === 'string' && current.$ref.startsWith('#/') && !seen.has(current.$ref)) {
    seen.add(current.$ref);
    current = current.$ref.slice(2).split('/').reduce((node, key) => (node ? node[key.replace(/~1/g, '/').replace(/~0/g, '~')] : undefined), doc);
  }
  return current || {};
}

/** The fields of a schema: its properties and those it requires, with those of an allOf. */
function fieldsOf(doc, schema) {
  const own = resolve(doc, schema);
  const properties = new Set(Object.keys(own.properties || {}));
  const required = new Set(Array.isArray(own.required) ? own.required : []);
  for (const part of own.allOf || []) {
    const more = fieldsOf(doc, part);
    more.properties.forEach((name) => properties.add(name));
    more.required.forEach((name) => required.add(name));
  }
  return { properties, required };
}

let validators = {};

/**
 * Ajv, from webship-js's own dependencies (or the project's): JSON Schema draft-07 for OpenAPI 3.0 (with its
 * `nullable`), 2020-12 for 3.1; OpenAPI's own formats taken as they come.
 */
function validator(openapi) {
  const which = /^3\.0\./.test(String(openapi)) ? 'ajv' : 'ajv/dist/2020';
  if (validators[which]) return validators[which];
  const from = [process.cwd()];
  try { from.push(path.dirname(require.resolve('webship-js/package.json'))); } catch (e) { /* the project's own */ }
  const load = (name) => {
    const mod = require(require.resolve(name, { paths: from }));
    return mod && mod.default ? mod.default : mod;
  };
  const Ajv = load(which);
  const addFormats = load('ajv-formats');
  const ajv = new Ajv({ strict: false, allErrors: true, logger: false, validateFormats: true });
  addFormats(ajv);
  for (const format of ['int32', 'int64', 'float', 'double', 'password', 'binary', 'byte']) ajv.addFormat(format, true);
  validators[which] = ajv;
  return ajv;
}

// ---------------------------------------------------------------------------
// The docs (Swagger UI)
// ---------------------------------------------------------------------------

function pause(ms) {
  return new Promise((done) => setTimeout(done, ms));
}

/** Open the docs, at their address in the settings. */
async function openDocs(world) {
  const address = absolute(world, settings(world).docs);
  await gotoUrl(world.page, address);
  await docsDrawn(world);
}

/** Wait until the docs have drawn their operations. */
async function docsDrawn(world) {
  const page = world.page;
  const deadline = Date.now() + WAIT.docs;
  let ui = false;
  while (Date.now() < deadline) {
    if (await page.locator('.swagger-ui .opblock').count().catch(() => 0)) return;
    ui = ui || (await page.locator('.swagger-ui').count().catch(() => 0)) > 0;
    await pause(100);
  }
  throw failure(page, ui ? 'The backend\'s docs drew no operation in 20 s.' : 'This page is not the backend\'s docs: it has no Swagger UI.', {
    hint: ui
      ? `The docs draw what the document at ${settings(world).document} describes: check that it lists operations.`
      : `Open them first (When I open the backend's docs), at worldParameters.nestjs.docs in cucumber.js (now ${settings(world).docs}).`,
  });
}

/** The operations the docs list, as "METHOD /path". */
async function listedOperations(page) {
  return page.locator('.opblock').evaluateAll((blocks) => blocks.map((block) => {
    const method = block.querySelector('.opblock-summary-method');
    const where = block.querySelector('.opblock-summary-path');
    return method && where ? `${method.textContent.trim().toUpperCase()} ${where.getAttribute('data-path') || where.textContent.trim()}` : '';
  }).filter(Boolean)).catch(() => []);
}

/** The block of an operation in the docs, by its method and its path as the docs show it; null when they list none. */
async function operationBlock(page, method, wanted) {
  const index = await page.locator('.opblock').evaluateAll((blocks, [verb, where]) => blocks.findIndex((block) => {
    const m = block.querySelector('.opblock-summary-method');
    const p = block.querySelector('.opblock-summary-path');
    return Boolean(m && p && m.textContent.trim().toUpperCase() === verb && (p.getAttribute('data-path') || p.textContent.trim()) === where);
  }), [String(method).toUpperCase(), wanted]).catch(() => -1);
  return index < 0 ? null : page.locator('.opblock').nth(index);
}

/**
 * Hide the token of the request in the docs' Curl box (and in its request snippets, when the app turns them on):
 * "Authorization: Bearer ******". Only the text the box shows changes: the request has been sent, and its answer is
 * read from its own cell. The box keeps its elements, so the docs draw the next answer over it as before.
 */
async function maskToken(block) {
  await block.locator('.curl-command pre, .request-snippets pre').evaluateAll((nodes) => {
    const header = /(authorization:\s*(?:bearer|basic)\s+)([^'"\s\\]+)/gi;
    for (const node of nodes) {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const texts = [];
      for (let text = walker.nextNode(); text; text = walker.nextNode()) texts.push(text);
      const whole = texts.map((text) => text.nodeValue).join('');
      const secrets = [];
      header.lastIndex = 0;
      for (let found = header.exec(whole); found; found = header.exec(whole)) {
        secrets.push([found.index + found[1].length, found.index + found[0].length]);
      }
      if (!secrets.length) continue;
      let offset = 0;
      for (const text of texts) {
        const value = text.nodeValue;
        let masked = '';
        for (let i = 0; i < value.length; i += 1) {
          const at = offset + i;
          const secret = secrets.find(([from, to]) => at >= from && at < to);
          if (!secret) masked += value[i];
          else if (at === secret[0]) masked += '******';
        }
        if (masked !== value) text.nodeValue = masked;
        offset += value.length;
      }
    }
  }).catch(() => {});
}

module.exports = {
  WAIT,
  settings,
  base,
  absolute,
  pathOf,
  user,
  request,
  lastAnswer,
  requestLine,
  pageText,
  isPage,
  messages,
  said,
  normal,
  fieldOf,
  entriesFor,
  healthOf,
  checksLine,
  signIn,
  documentOf,
  operations,
  operationOf,
  templatePattern,
  resolve,
  fieldsOf,
  validator,
  pause,
  openDocs,
  docsDrawn,
  listedOperations,
  operationBlock,
  maskToken,
};
