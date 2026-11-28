'use strict';

// The backend's docs, Swagger UI as @nestjs/swagger serves it (at /api in Nest's docs; worldParameters.nestjs.docs):
// opened until its operations are drawn, an operation listed, authorized with an account's bearer token and signed
// out, an operation tried out (with a body, or its parameters), and the answer the docs show. The docs need
// JavaScript: their scenarios carry @needs-javascript.
//
// The token: the Authorize dialog's Value field shows it as typed, so the step applies it at once; after a try-out,
// the docs' Curl box shows the request with it, so the try-out masks it there ("Authorization: Bearer ******") as soon
// as the answer has arrived, before anything is checked. A failing check then takes its screenshot with the token
// already hidden. The network log and a HAR, when a run turns them on, still carry it.

const { When, Then } = require('@cucumber/cucumber');
const { failure, excerpt } = require('webship-js/tests/step-definitions/webship');
const api = require('webship-js/tests/step-definitions/api.steps');
const h = require('./nestjs-support');

/** The block of an operation the docs list, or a failure that lists those they show. */
async function block(world, method, wanted) {
  await h.docsDrawn(world);
  const found = await h.operationBlock(world.page, method, wanted);
  if (found) return found;
  const listed = await h.listedOperations(world.page);
  throw failure(world.page, `The backend's docs do not list ${method} ${wanted}.`, {
    found: listed.slice(0, 20).join(', ') || 'no operation',
    hint: 'Name the operation as the docs show it: its method, and its path with the global prefix and its {parameters} ("/v1/products/{id}").',
  });
}

/** The Authorize dialog, opened from the docs' Authorize button. */
async function openDialog(world) {
  const page = world.page;
  await h.docsDrawn(world);
  const button = page.locator('.auth-wrapper .btn.authorize').first();
  if (!(await button.count())) {
    throw failure(page, 'The backend\'s docs have no Authorize button: the document declares no way to sign in.', {
      hint: 'DocumentBuilder\'s addBearerAuth() declares the bearer token, and @ApiBearerAuth() the routes that need it.',
    });
  }
  await button.click();
  const dialog = page.locator('.modal-ux');
  await dialog.waitFor({ state: 'visible', timeout: h.WAIT.dialog });
  return dialog;
}

async function closeDialog(dialog) {
  await dialog.locator('.btn-done').last().click();
  await dialog.waitFor({ state: 'hidden', timeout: h.WAIT.dialog }).catch(() => {});
}

/**
 * Open the backend's docs (worldParameters.nestjs.docs, /api by default) and wait until they have drawn the
 * operations of the backend's document.
 *
 * Example #1: When I open the backend's docs
 * Example #2: Given we open the backend's docs
 * Example #3: And I open the backend's docs
 * Example #4: When open the backend's docs
 * Example #5: Given I open the backend's docs
 *
 */
When(/^(?:I |we )?open the backend's docs$/, async function () {
  await h.openDocs(this);
});

/**
 * The backend's docs list an operation: its method, and its path as the docs show it (with the global prefix and its
 * {parameters}).
 *
 * Example #1: Then the backend's docs should list "POST /v1/products"
 * Example #2: And the backend's docs should list "GET /v1/products/{id}"
 * Example #3: Then the backend's docs should list "DELETE /v1/products/{id}"
 * Example #4: And the backend's docs should list "POST /v1/auth/login"
 * Example #5: Then the backend's docs should list "GET /v1/health"
 *
 */
Then(/^the backend's docs should list "([A-Z]+) ([^"]+)"$/, async function (method, wanted) {
  await block(this, method, wanted);
});

/**
 * Authorize the backend's docs as an account of the users registry: its bearer token, from the backend's sign-in
 * address (worldParameters.nestjs.signIn), put into the Value field of the dialog's bearer scheme and applied at once,
 * then the dialog closed. The docs then send it with every operation they try out.
 *
 * Example #1: When I authorize the backend's docs as "editor"
 * Example #2: And we authorize the backend's docs as "admin"
 * Example #3: Given I authorize the backend's docs as "admin"
 * Example #4: When authorize the backend's docs as "manager"
 * Example #5: And I authorize the backend's docs as "editor"
 *
 */
When(/^(?:I |we )?authorize the backend's docs as "([^"]+)"$/, async function (handle) {
  let token = await h.signIn(this, handle);
  const dialog = await openDialog(this);
  const schemes = dialog.locator('.auth-container');
  const index = await schemes.evaluateAll((all) => all.findIndex((scheme) => /\(http,\s*bearer\)/i.test((scheme.querySelector('h4') || {}).textContent || '')));
  if (index < 0) {
    const offered = await schemes.locator('h4').allInnerTexts().catch(() => []);
    await closeDialog(dialog);
    throw failure(this.page, 'The Authorize dialog of the backend\'s docs offers no bearer token.', {
      found: offered.map((text) => text.replace(/\s+/g, ' ').trim()).join(', ') || 'no scheme',
      hint: 'This step authorizes with a bearer token, which DocumentBuilder\'s addBearerAuth() declares.',
    });
  }
  const scheme = schemes.nth(index);
  if (await scheme.getByRole('button', { name: 'Remove authorization' }).count()) {
    await scheme.getByRole('button', { name: 'Remove authorization' }).click();
  }
  // The field shows what is typed into it: the token is applied in the same breath.
  await scheme.locator('input').first().fill(token);
  token = '';
  // The dialog's own button is named by its aria-label, not by the word it shows ("Authorize").
  await scheme.getByRole('button', { name: 'Apply credentials' }).click();
  try {
    await scheme.getByRole('button', { name: 'Remove authorization' }).waitFor({ state: 'visible', timeout: h.WAIT.dialog });
  } catch (e) {
    const errors = (await dialog.locator('.errors').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ').trim();
    await closeDialog(dialog);
    throw failure(this.page, `The backend's docs did not take the token of "${handle}"${errors ? `: ${errors}` : ''}.`, {
      hint: 'The dialog applies a token as it is; check that the sign-in answers one (worldParameters.nestjs.signIn.token).',
    });
  }
  await closeDialog(dialog);
});

/**
 * Sign the backend's docs out: every authorization of the Authorize dialog removed (its Logout), the dialog closed.
 *
 * Example #1: When I sign out of the backend's docs
 * Example #2: And we sign out of the backend's docs
 * Example #3: Given I sign out of the backend's docs
 * Example #4: When sign out of the backend's docs
 * Example #5: Then I sign out of the backend's docs
 *
 */
When(/^(?:I |we )?sign out of the backend's docs$/, async function () {
  const dialog = await openDialog(this);
  const logout = dialog.getByRole('button', { name: 'Remove authorization' });
  if (!(await logout.count())) {
    await closeDialog(dialog);
    throw failure(this.page, 'The backend\'s docs are not authorized: there is nothing to sign out of.', {
      hint: 'Authorize them first: When I authorize the backend\'s docs as "…"',
    });
  }
  while (await logout.count()) await logout.first().click();
  await closeDialog(dialog);
});

/**
 * Try an operation out: open it, "Try it out", the body or the parameters, "Execute", and wait for the answer, which
 * is waited for before Execute is pressed. As soon as it has arrived, the token in the docs' Curl box is masked.
 */
async function tryOut(world, method, wanted, given) {
  const page = world.page;
  const op = await block(world, method, wanted);
  if (!(await op.evaluate((node) => node.classList.contains('is-open')))) await op.locator('.opblock-summary-control').first().click();
  const start = op.locator('.try-out__btn');
  await start.first().waitFor({ state: 'visible', timeout: h.WAIT.docs });
  if (/try it out/i.test(await start.first().innerText())) await start.first().click();
  if (typeof given === 'string') {
    const body = op.locator('textarea.body-param__text');
    if (!(await body.count())) {
      throw failure(page, `${method} ${wanted} takes no JSON body in the backend's docs, and the step gives one.`, {
        hint: 'Give its parameters in a table instead (| id | 4 |), or try out an operation that takes a body.',
      });
    }
    await body.fill(api.replacePlaceHolder(given.trim()));
  } else if (given) {
    for (const [name, value] of given.raw()) {
      const field = op.locator(`tr[data-param-name="${String(name).replace(/"/g, '\\"')}"]`).locator('input, select, textarea').first();
      if (!(await field.count())) {
        const names = await op.locator('tr[data-param-name]').evaluateAll((rows) => rows.map((row) => row.getAttribute('data-param-name')));
        throw failure(page, `${method} ${wanted} has no parameter "${name}" in the backend's docs.`, {
          found: names.join(', ') || 'no parameter',
          hint: 'Name a parameter as the docs show it; a body goes in a doc string instead of a table.',
        });
      }
      const text = api.replacePlaceHolder(String(value));
      if (await field.evaluate((node) => node.tagName === 'SELECT')) await field.selectOption(text);
      else await field.fill(text);
    }
  }
  // An answer of an earlier try-out goes first, so the one read is this one's.
  if (await op.locator('.btn-clear').count()) await op.locator('.btn-clear').first().click();
  const pattern = h.templatePattern(wanted, false);
  const answered = page.waitForResponse((r) => r.request().method() === method && pattern.test(h.pathOf(r.url())), { timeout: h.WAIT.docs });
  await op.locator('.execute-wrapper .btn.execute').first().click();
  try {
    await answered;
  } catch (e) {
    throw failure(page, `The backend's docs sent no ${method} ${wanted} in 20 s after Execute.`, {
      found: (await op.locator('.parameters .invalid, .validation-errors').allInnerTexts().catch(() => [])).join(' ').replace(/\s+/g, ' ').trim() || undefined,
      hint: 'The docs send nothing while a required parameter is empty: give it in the step\'s table.',
    });
  }
  const status = op.locator('.live-responses-table .response .response-col_status').first();
  await status.waitFor({ state: 'visible', timeout: h.WAIT.docs }).catch(() => {});
  await h.maskToken(op);
  world.nestjsTried = { method, path: wanted };
}

/**
 * Try an operation out in the backend's docs: open it, press "Try it out", then "Execute", and wait for the answer
 * the docs show. An operation with a required parameter takes it in a table (the form "with:").
 *
 * Example #1: When I try out "GET /v1/products" in the backend's docs
 * Example #2: And we try out "GET /v1/health" in the backend's docs
 * Example #3: When I try out "GET /v1/auth/profile" in the backend's docs
 * Example #4: Then I try out "GET /v1/products" in the backend's docs
 * Example #5: When try out "GET /v1/orders" in the backend's docs
 *
 */
When(/^(?:I |we )?try out "([A-Z]+) ([^"]+)" in the backend's docs$/, async function (method, wanted) {
  await tryOut(this, method, wanted, null);
});

/**
 * Try an operation out in the backend's docs with its body (a doc string, as the docs' body field takes it) or its
 * parameters (a table: one parameter a row, its name then its value). Placeholders ({{product}}) are replaced.
 *
 * Example #1: When I try out "POST /v1/products" in the backend's docs with:
 * Example #2: And we try out "DELETE /v1/products/{id}" in the backend's docs with:
 * Example #3: When I try out "GET /v1/products/{id}" in the backend's docs with:
 * Example #4: Then I try out "POST /v1/auth/login" in the backend's docs with:
 * Example #5: When try out "PATCH /v1/products/{id}" in the backend's docs with:
 *
 */
When(/^(?:I |we )?try out "([A-Z]+) ([^"]+)" in the backend's docs with:$/, async function (method, wanted, given) {
  await tryOut(this, method, wanted, given);
});

/**
 * The answer the backend's docs show for the operation tried out last: its status (the number of the code cell, which
 * says "Undocumented" beside a status the document leaves out), and a text inside its body when the step names one.
 * Letter case and white space do not count.
 *
 * Example #1: Then the backend's docs should show the answer 200
 * Example #2: Then the backend's docs should show the answer 201 saying "Webship test lamp"
 * Example #3: And the backend's docs should show the answer 401 saying "Unauthorized"
 * Example #4: Then the backend's docs should show the answer 403 saying "Forbidden resource"
 * Example #5: And the backend's docs should show the answer 400 saying "price must not be less than 0"
 *
 */
Then(/^the backend's docs should show the answer (\d{3})(?: saying "([^"]*)")?$/, async function (status, text) {
  const tried = this.nestjsTried;
  if (!tried) {
    throw failure(this.page, 'No operation was tried out in the backend\'s docs in this scenario.', {
      hint: 'Try one out first: When I try out "GET /v1/products" in the backend\'s docs',
    });
  }
  const op = await block(this, tried.method, tried.path);
  const cell = (await op.locator('.live-responses-table .response .response-col_status').first().innerText().catch(() => '')).trim();
  const shown = (cell.match(/\d{3}/) || [''])[0];
  const body = excerpt(await op.locator('.live-responses-table .response-col_description pre').first().innerText().catch(() => ''), 300);
  if (shown !== status) {
    throw failure(this.page, `Expected the backend's docs to show the answer ${status} for ${tried.method} ${tried.path}, but they show ${shown || 'none'}.`, {
      found: body || undefined,
      hint: shown === '401' ? 'Authorize the docs first: When I authorize the backend\'s docs as "…"' : 'The status is the one the backend answered the docs\' request with.',
    });
  }
  if (text !== undefined && !h.normal(body).includes(h.normal(text))) {
    throw failure(this.page, `Expected the backend's docs to show the answer ${status} saying "${text}" for ${tried.method} ${tried.path}, but it says: ${body || '(nothing)'}.`, {
      hint: 'The text is read in the answer\'s body as the docs show it.',
    });
  }
});

/**
 * Keep a property of the answer the backend's docs show (its body, as JSON) as a placeholder for the steps after it:
 * the id of what a try-out made, to remove it again. The property is a dot path ("id", "items.0.id").
 *
 * Example #1: When I save the "id" of the backend's docs' answer as placeholder "{{product}}"
 * Example #2: And we save the "id" of the backend's docs' answer as placeholder "{{order}}"
 * Example #3: When I save the "access_token" of the backend's docs' answer as placeholder "{{token}}"
 * Example #4: And I save the "items.0.id" of the backend's docs' answer as placeholder "{{first}}"
 * Example #5: When save the "name" of the backend's docs' answer as placeholder "{{name}}"
 *
 */
When(/^(?:I |we )?save the "([^"]+)" of the backend's docs' answer as placeholder "([^"]+)"$/, async function (property, name) {
  const tried = this.nestjsTried;
  if (!tried) {
    throw failure(this.page, 'No operation was tried out in the backend\'s docs in this scenario.', {
      hint: 'Try one out first: When I try out "POST /v1/products" in the backend\'s docs with:',
    });
  }
  const op = await block(this, tried.method, tried.path);
  const text = await op.locator('.live-responses-table .response-col_description pre').first().innerText().catch(() => '');
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw failure(this.page, `The answer the backend's docs show for ${tried.method} ${tried.path} is not JSON, so it has no "${property}".`, {
      found: excerpt(text, 200) || '(no body)',
      hint: 'An answer with no body (204) has nothing to keep.',
    });
  }
  const value = api.getNestedProperty(data, property);
  if (value === undefined || value === null || typeof value === 'object') {
    throw failure(this.page, `The answer the backend's docs show for ${tried.method} ${tried.path} has no value at "${property}".`, {
      found: excerpt(text, 200),
      hint: 'Name a property of the answer with a dot path ("id", "items.0.id").',
    });
  }
  api.setPlaceholder(name, value);
});
