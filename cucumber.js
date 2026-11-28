// A feature file, a scenario (file:line), a folder or a rerun file named on
// the command line of cucumber-js runs alone: `npx cucumber-js
// tests/features/app.feature`. cucumber-js 12 adds the paths of the
// command line to the `paths` of this file instead of using them alone, so
// `paths` is left empty when the command line names any, as in webship-js.
const OPTIONS_WITH_A_VALUE = new Set([
  '-c', '--config', '-f', '--format', '--format-options', '--i18n-keywords',
  '-i', '--import', '-l', '--loader', '--language', '--name', '--order',
  '-p', '--profile', '--parallel', '--plugin', '--plugin-options',
  '-r', '--require', '--require-module', '--retry', '--retry-tag-filter',
  '--shard', '-t', '--tags', '--world-parameters',
]);

function commandLinePaths() {
  // Only when cucumber-js itself runs, not when another script reads this file.
  if (!/cucumber(-js|\.js)?$/.test(String(process.argv[1] || ''))) return [];
  const args = process.argv.slice(2);
  const paths = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i].startsWith('-')) {
      if (OPTIONS_WITH_A_VALUE.has(args[i])) i += 1;
    } else {
      paths.push(args[i]);
    }
  }
  return paths;
}

// The demo of this repository's own suite, made from nothing by .github/scripts/build-demo.sh <line>: the skeleton of
// the framework's command-line tool with this pack's demo/ over it, its API under /v1, its docs at /api. LINE picks
// the line (12 by default, NestJS 12; or 11, the last of 11), PLATFORM the platform it runs on (express by default,
// the whole demo; or fastify, its API):
//   12   http://127.0.0.1:8580 on Express, http://127.0.0.1:8590 on Fastify;
//   11   http://127.0.0.1:8581 on Express, http://127.0.0.1:8591 on Fastify.
// LAUNCH_URL points the suite at another backend (the one the Webship Workspace's plugin builds).
const line = process.env.LINE === '11' ? '11' : '12';
const platform = process.env.PLATFORM === 'fastify' ? 'fastify' : 'express';
const launchUrl = process.env.LAUNCH_URL || `http://127.0.0.1:${platform === 'fastify' ? 859 : 858}${line === '11' ? 1 : 0}`;

// The default lane: no work in progress, no assertion that must fail (tests/check-must-fail.js runs them), only the
// scenarios of the platform (@express: the docs, the document, the shop's page, and what Express answers itself;
// @fastify: what Nest answers on Fastify) and of the line (@line-12, @line-11: what one line answers its own way),
// and without JavaScript (JAVASCRIPT=off) none that needs it.
const lane = [
  'not @wip',
  'not @must-fail',
  platform === 'fastify' ? 'not @express' : 'not @fastify',
  line === '11' ? 'not @line-12' : 'not @line-11',
  ...(process.env.JAVASCRIPT === 'off' ? ['not @needs-javascript'] : []),
].join(' and ');

// The answers the browser logs as console errors ("Failed to load resource: the server responded with a status of …
// @ <address>") for the requests the suite's docs scenarios send to be refused, on purpose, by their status and
// address; any other error fails the scenario. Each of those scenarios checks the refusal itself (the docs should
// show the answer 401, 400, 403), and the must-fail ones show that a refusal where an acceptance is expected fails.
// The status text is any ("401 (Unauthorized)", or "401 ()" over HTTP/2, which has none).
const IGNORED = [
  // A product added from the docs before they are authorized: 401.
  '^Failed to load resource: the server responded with a status of 401 \\([^)]*\\) @ [^ ]+/v1/products$',
  // A product the docs send with a price the backend refuses: 400.
  '^Failed to load resource: the server responded with a status of 400 \\([^)]*\\) @ [^ ]+/v1/products$',
  // A product the editor tries to remove from the docs, which only an admin may: 403.
  '^Failed to load resource: the server responded with a status of 403 \\([^)]*\\) @ [^ ]+/v1/products/\\d+$',
];

module.exports = {
  default: {
    // The step timeout is webship-js's (45 s, set when it loads): WEBSHIP_STEP_TIMEOUT=<milliseconds> changes it; a `timeout` key here is ignored.
    requireModule: ['tsx/cjs'],
    require: [
      'node_modules/webship-js/tests/step-definitions/**/*.js',          // Webship-js core step definitions (auto HTML report on exit; disable: WEBSHIP_REPORT_DISABLE=1).
      'tests/step-definitions/**/*.js',                                  // The step definitions of this pack.
    ],
    // FEATURES=tests/features/a.feature,tests/features/b.feature runs a subset too.
    paths: process.env.FEATURES ? process.env.FEATURES.split(',') : (commandLinePaths().length ? [] : ['tests/features/**/*.feature']),
    // CUCUMBER_TAGS=@critical runs another lane.
    tags: process.env.CUCUMBER_TAGS || lane,
    format: [
      '@cucumber/pretty-formatter',
      // REPORT_NAME=must-fail keeps the report of another run (tests/check-must-fail.js) apart.
      `json:tests/reports/${process.env.REPORT_NAME || 'cucumber_report'}.json`,
    ],
    formatOptions: {
      // Colours follow the terminal (GitHub Actions counts as one); FORCE_COLOR=1
      // or FORCE_COLOR=0 sets them. cucumber-js 12 deprecated `colorsEnabled`.
      theme: {
        'feature keyword': ['bold', 'blue'],
        'feature name': ['blue', 'underline'],
        'feature description': ['blueBright'],
        'scenario keyword': ['bold', 'magenta'],
        'scenario name': ['magenta', 'underline'],
        'step keyword': ['bold', 'green'],
        'step text': ['greenBright', 'italic'],
      },
    },
    worldParameters: {
      launchUrl,
      // The accounts the scenarios name ("admin", "editor"), from the environment: the demo's two, whose passwords
      // .github/scripts/build-demo.sh gives the demo from the same variables.
      users: {
        admin: { username: process.env.NESTJS_ADMIN_USERNAME || 'admin', password: process.env.NESTJS_ADMIN_PASSWORD },
        editor: { username: process.env.NESTJS_EDITOR_USERNAME || 'editor', password: process.env.NESTJS_EDITOR_PASSWORD },
      },
      // The settings of this pack (the README lists them): the demo's API is under /v1, so its sign-in is too; the
      // docs and their document are outside the prefix, where @nestjs/swagger serves them.
      nestjs: {
        signIn: { path: '/v1/auth/login', username: 'username', password: 'password', token: 'access_token' },
        document: '/api-json',
        docs: '/api',
      },
      // Video of the browser: 'off', 'on', 'on-failure' or 'tag' (scenarios tagged @video; @no-video opts out).
      video: { mode: process.env.WEBSHIP_VIDEO || 'off', dir: './videos', size: { width: 1280, height: 720 }, filenamePattern: '{datetime}.{feature_file}.{scenario}.{status}.{ext}' },
      // JavaScript errors the page raises: 'warn' reports them, 'fail' fails the scenario, 'off' ignores them;
      // @js-fail, @js-warn and @js-off per scenario. This pack's own suite fails on any browser error but the refusals
      // its docs scenarios ask for (IGNORED, above).
      javascript: {
        mode: process.env.WEBSHIP_JS_ERROR_MODE || 'fail',
        levels: ['error'],
        ignore: IGNORED.join('|'),
        beforeScenario: false,
        afterScenario: true,
      },
      // The waits webship-js adds around each page, scenario and step (milliseconds). The steps of this pack wait on
      // the backend itself (its answers, the docs drawn, a try-out's answer).
      minWaitTime: {
        page: 0,
        before_scenario: 0,
        after_scenario: 0,
        before_step: 0,
        after_step: 0,
      },
      selectors: {
        css: {},
        xpath: {},
        filesPath: './tests/selectors/',
        files: [],
        offset: 60,
        breakpoints: {
          xs:   { width: 375,  height: 667  },
          sm:   { width: 576,  height: 800  },
          md:   { width: 768,  height: 1024 },
          lg:   { width: 992,  height: 768  },
          xl:   { width: 1200, height: 900, default: true },
          xxl:  { width: 1400, height: 900  },
          xxxl: { width: 1920, height: 1080 },
        },
      },
      screenshot: {
        dir: './screenshots',
        purge: false,
        onFailed: true,
        onEveryStep: false,
        alwaysFullscreen: false,
        failedPrefix: 'failed_',
        filenamePattern: '{datetime}.{feature_file}.feature_{step_line}.{ext}',
        filenamePatternFailed: '{failed_prefix}{datetime}.{feature_file}.feature_{step_line}.{ext}',
        infoTypes: '',
      },
    },
  },
};
