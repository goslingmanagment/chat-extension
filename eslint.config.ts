// ESLint (architecture.md §3 «pnpm check» п. 2, §4 «Правила»): the package
// graph, banned globals and banned deep imports. dependency-cruiser
// (.dependency-cruiser.cjs) checks the same graph on resolved paths plus
// cycles.

import js from '@eslint/js';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

type Restriction = { group?: string[]; regex?: string; message: string };

/** Packages a workspace package must not import, by §4. */
const CG = {
  contracts: '@cg/contracts',
  core: ['@cg/core', '@cg/core/*'],
  platform: ['@cg/platform', '@cg/platform/*'],
  hub: '@cg/hub',
  /**
   * The packages of the page — the shared mechanics (host-kit) and each site's adapter — and Fansly's API package:
   * only the app wires them, a shared package never imports one (docs/project-unite/architecture.md §1.8).
   */
  host: ['@cg/host-chatspace', '@cg/host-chatspace/*', '@cg/host-kit', '@cg/host-kit/*', '@cg/host-fansly', '@cg/host-fansly/*', '@cg/host-telegram', '@cg/host-telegram/*', '@cg/fansly-api', '@cg/fansly-api/*'],
  ui: ['@cg/ui', '@cg/ui/*'],
  testing: '@cg/testing',
  extension: '@cg/extension',
};

const BROWSER_API = ['@wxt-dev/browser', 'wxt', 'wxt/*', 'webextension-polyfill'];
const PREACT = ['preact', 'preact/*', '@preact/*'];
const SDK = ['@kernel/sdk'];
const NODE = ['node:*'];

/** No reaching into another package's files — only its `exports` (§4). */
const DEEP_IMPORTS: Restriction[] = [
  { group: ['@cg/*/src', '@cg/*/src/*'], message: 'Import a package through its `exports`, never its src/ (§4).' },
  {
    regex: '^(\\.\\./)+(packages|apps|vendor)/',
    message: 'No relative imports across packages; import the package by name (§4).',
  },
  {
    // Inside a package nothing needs to name a `src/` folder: climbing out and
    // into `<other>/src` is a cross-package relative import.
    regex: '^(\\.\\./)+[^./][^/]*/src(/|$)',
    message: 'No relative imports across packages; import the package by name (§4).',
  },
  { group: ['**/vendor/**'], message: 'Vendored packages are imported by name (@kernel/sdk, @chatgoose/hotkeys, @hub/look).' },
];

function restrict(...groups: Restriction[]): Linter.RulesRecord {
  return {
    'no-restricted-imports': ['error', { patterns: [...DEEP_IMPORTS, ...groups] }],
  };
}

const flat = (...items: Array<string | string[]>): string[] => items.flat();

/** §4: `core` and `ui` never touch the browser, the network or storage directly. */
const BANNED_GLOBALS = ['browser', 'chrome', 'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage'].map((name) => ({
  name,
  message: `\`${name}\` is not allowed here: capabilities come through ports from the composition root (architecture.md §4).`,
}));
const BANNED_GLOBAL_PROPERTIES = ['window', 'globalThis', 'self'].flatMap((object) =>
  ['browser', 'chrome', 'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage'].map((property) => ({
    object,
    property,
    message: `\`${object}.${property}\` is not allowed here (architecture.md §4).`,
  })),
);

/**
 * §4 «host-chatspace не ходит в сеть», and the same for the shared mechanics of the page (host-kit): the host code
 * receives the page window as a parameter (`win.fetch`), so network and storage are banned as a property of ANY
 * object there, not only of window/globalThis/self.
 */
const HOST_NETWORK = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'localStorage', 'sessionStorage'];
const hostNetworkProperties = (allow: readonly string[] = []) =>
  HOST_NETWORK.filter((property) => !allow.includes(property)).map((property) => ({
    property,
    message: `\`.${property}\` is not allowed in a package of the page (host-chatspace, host-kit): the host never goes to the network or page storage (§4, X3).`,
  }));
const hostBannedGlobals = (allow: readonly string[] = []) => [
  ...BANNED_GLOBALS.filter((global) => !allow.includes(global.name)),
  ...['EventSource', 'sessionStorage']
    .filter((name) => !allow.includes(name))
    .map((name) => ({ name, message: `\`${name}\` is not allowed in a package of the page (host-chatspace, host-kit) (§4, X3).` })),
];

/**
 * Code that runs in the page's own world (§4, D-06; docs/project-unite/architecture.md §1.1): a self-contained
 * bundle, so it imports only what `allowed` names — a regular expression source for the start of a specifier.
 */
const mainWorldRules = (allowed: string, message: string): Linter.RulesRecord => ({
  'no-restricted-imports': ['error', { patterns: [{ regex: `^(?!${allowed})`, message }] }],
  'no-restricted-globals': ['error', ...hostBannedGlobals()],
  'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties()],
  // MAIN runs in the page's world: a promise of ours left to reject is the page's `unhandledrejection` (its Sentry
  // reports it with our frames; decision X22). `void` does not count as handling one there: catch it, or hand it
  // to a two-handler `then` whose handlers cannot throw. Callbacks the page calls go through `guard` (tools/gates).
  '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }],
});
/** What an isolated adapter of the page never imports (§4): the browser, the hub, the UI, the MAIN code next to it. */
const ISOLATED_BANNED = flat(CG.platform, CG.hub, CG.ui, CG.testing, CG.extension, BROWSER_API, PREACT, SDK, NODE, '../main', '../main/*');
/** Every site's own packages: the shared mechanics of the page know no site (docs/project-unite/architecture.md §1.1). */
const SITE_PACKAGES = ['@cg/host-chatspace', '@cg/host-chatspace/*', '@cg/host-fansly', '@cg/host-fansly/*', '@cg/host-telegram', '@cg/host-telegram/*', '@cg/fansly-api', '@cg/fansly-api/*'];

/** The background is the only place that may use the hub facade and the SDK (§4, D-13). */
const BACKGROUND_FILES = ['apps/extension/src/entrypoints/background.ts', 'apps/extension/src/composition/background.ts'];
/** MAIN-world entry points: bundled self-contained, like host-chatspace/main itself (§4, D-06). */
const MAIN_WORLD_ENTRIES = ['apps/extension/src/entrypoints/chatspace-main.content.ts', 'apps/extension/src/entrypoints/chatspace-ws.ts'];
/** Fansly's MAIN-world entry point (docs/project-unite/architecture.md §5): self-contained, the same way. */
const FANSLY_MAIN_ENTRY = 'apps/extension/src/entrypoints/fansly-main.ts';
/** The tap is the one MAIN file that wraps the page's WebSocket constructor (§6.8). */
const WS_TAP_FILE = 'packages/host-chatspace/src/main/ws-tap.ts';
/**
 * The receipt observer is the one MAIN file that touches the page's `fetch`
 * property (§6.7.6): it puts an observer in its place for one synchronous
 * queue call and passes every call through. The global `fetch` stays banned
 * there too: it never makes a request of its own.
 */
const RECEIPT_FILE = 'packages/host-chatspace/src/main/receipt.ts';
/**
 * Our reads of ChatSpace's API (decision X54) are the one MAIN file that calls the page's `fetch` (`win.fetch`): a
 * GET with the page's own session, only what the runtime asks for (the open chat's messages). The global `fetch`
 * stays banned there too.
 */
const OM_API_FILE = 'packages/host-chatspace/src/main/om-api.ts';
/**
 * 2026-11-01 (hub #953): the OnlyFans feed's observer is the other MAIN file that touches the page's `fetch` property:
 * while the owner's `ofFeed` is on it stands in front of the page's fetch, passes every call through and reads a copy of
 * the answers of four reads ChatSpace makes itself. It never makes a request of its own: the global `fetch` stays
 * banned there too.
 */
const FEED_FILE = 'packages/host-chatspace/src/main/feed.ts';
/**
 * The one request of Fansly's isolated world: a GET of a fan's photo on Fansly's CDN as the page (`win.fetch`, only an
 * address on `cdn*.fansly.com`) for an AI start, by the click. The global `fetch` stays banned there too.
 */
const FANSLY_CDN_FILE = 'packages/host-fansly/src/isolated/cdn-photos.ts';
// ChatSpace: the same isolated-world exception for the credentialless GET of an OnlyMonster CDN photo.
const CHATSPACE_CDN_FILE = 'packages/host-chatspace/src/isolated/cdn-photos.ts';
/**
 * The one read of the page's own storage in Fansly's isolated world: Fansly's «Copied …» list (`media_service_copied_media`)
 * for Spenders' «Рассылка», read only — the attach menu keeps it nowhere else. The rest of the page's storage stays banned.
 */
const FANSLY_COPIED_FILE = 'packages/host-fansly/src/isolated/copied-media.ts';

const APP_RESTRICTION: Restriction = {
  // `wxt` and `wxt/utils/*` stay allowed for the define helpers and types;
  // `wxt/browser` is browser.* and goes through @cg/platform (D-01).
  group: flat(CG.testing, '@wxt-dev/browser', 'webextension-polyfill', 'wxt/browser', 'wxt/browser/*', NODE),
  message: 'Entry points and composition roots wire packages; browser.* goes through @cg/platform; test code never ships (§4, D-01).',
};
const HUB_BACKGROUND_ONLY: Restriction = {
  group: flat(CG.hub, SDK),
  message: '`hub` and the SDK are background-only: the token and the network never reach a content script, a page or a lazy chunk (§4, D-13).',
};
/**
 * The background composition root (and entry) imports `hub`: importing it from
 * anywhere else carries the hub into that bundle. ESLint sees one specifier;
 * dependency-cruiser checks the whole graph (`hub-unreachable-outside-background`).
 */
const BACKGROUND_ROOT_IMPORT: Restriction = {
  regex: '^\\.{1,2}/(?:.*/)?background(?:\\.ts)?$',
  message: 'Only the background entry point imports the background composition root: it carries `hub` and the SDK (§4, D-13).',
};

export default defineConfig(
  {
    ignores: [
      '**/node_modules/**',
      '**/.output/**',
      '**/.wxt/**',
      '**/.tsbuild/**',
      '**/dist/**',
      '**/coverage/**',
      'vendor/**',
      'docs/**',
      '.dev-profile/**',
      '.cache/**',
      'tests/fixtures/**',
      // One-off `pnpm see` scenarios of an agent (not committed: .gitignore).
      'packages/testing/e2e/see/scratch/**',
      // Worktrees of agent sessions inside the checkout (`.claude/worktrees/*`): whole copies of the repo, linted in their own.
      '.claude/**',
      // The P3a spike's probe code (docs/project-unite/spike.md): browser-run scripts and test extensions, never shipped.
      'packages/testing/spike/**',
    ],
  },
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
      // Every package boundary goes through `exports` (§4).
      'no-restricted-imports': ['error', { patterns: DEEP_IMPORTS }],
    },
  },
  {
    // Plain JS/CJS files are not in a TS project: no type-aware rules.
    files: ['**/*.{js,cjs,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // Tests, the stand and the e2e harness never ship: `tsc -b` type-checks them, the lint reads their syntax only.
    // Type-aware linting of them was most of `pnpm lint`'s time in CI.
    files: ['**/*.test.{ts,tsx}', 'packages/*/test/**/*.{ts,tsx}', 'apps/extension/test/**/*.ts', 'packages/testing/**/*.{ts,tsx}', 'tests/**/*.ts'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['.dependency-cruiser.cjs', 'tools/gates/site-paths.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: ['packages/testing/stand/**/*.js'],
    languageOptions: { sourceType: 'script', globals: globals.browser },
  },

  // ── Package graph (architecture.md §4) ──
  {
    files: ['packages/contracts/src/**/*.ts'],
    rules: restrict({
      group: flat(CG.core, CG.platform, CG.hub, CG.host, CG.ui, CG.testing, CG.extension, BROWSER_API, PREACT, SDK, NODE, '@chatgoose/*'),
      message: '`contracts` imports only zod (§4).',
    }),
  },
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      ...restrict({
        group: flat(CG.platform, CG.hub, CG.host, CG.ui, CG.testing, CG.extension, BROWSER_API, PREACT, SDK, NODE, 'zod', 'zod/*'),
        message: '`core` has no DOM, browser.*, fetch, Preact or SDK: only @cg/contracts and the vendored hotkey engine (§4).',
      }),
      'no-restricted-globals': ['error', ...BANNED_GLOBALS],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES],
    },
  },
  {
    files: ['packages/platform/src/**/*.ts'],
    rules: restrict({
      group: flat(CG.core, CG.hub, CG.host, CG.ui, CG.testing, CG.extension, PREACT, SDK, 'wxt', 'wxt/*'),
      message: '`platform` wraps browser.* via @wxt-dev/browser and depends only on @cg/contracts (§4).',
    }),
  },
  {
    files: ['packages/hub/src/**/*.ts'],
    rules: restrict({
      group: flat(CG.host, CG.ui, CG.testing, CG.extension, PREACT, BROWSER_API),
      message: '`hub` is background-only: contracts, core, platform and the vendored SDK (§4).',
    }),
  },
  {
    files: ['packages/host-chatspace/src/main/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: mainWorldRules(
      '\\./|@cg/host-kit/(?:main|common)/',
      'The MAIN bridge is a self-contained bundle: only same-folder imports and the MAIN part of @cg/host-kit — its boot and what both worlds share (§4; docs/project-unite/architecture.md §1.1).',
    ),
  },
  {
    // The shared mechanics of the page (R20 P5): what a MAIN bundle of any site carries imports nothing at all.
    files: ['packages/host-kit/src/main/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: mainWorldRules('\\./|\\.\\./common/', '`host-kit/main` — the MAIN boot of every site — is self-contained: only its own folder and host-kit/common (docs/project-unite/architecture.md §1.1).'),
  },
  {
    files: ['packages/host-kit/src/common/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: mainWorldRules('\\./', '`host-kit/common` is what both worlds of the page share: the MAIN bundles carry it, so it imports nothing (docs/project-unite/architecture.md §1.1).'),
  },
  {
    // Fansly's MAIN script (docs/project-unite/architecture.md §5, §3.1): one self-contained bundle, like ChatSpace's.
    files: ['packages/host-fansly/src/main/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: mainWorldRules(
      '\\./|@cg/host-kit/(?:main|common)/',
      'Fansly\'s MAIN script is one self-contained bundle: only same-folder imports and the MAIN part of @cg/host-kit — its boot and what both worlds share (docs/project-unite/architecture.md §5, §3.1).',
    ),
  },
  {
    // Fansly's taps (docs/project-unite/architecture.md §5.2, §5.4): each puts a construct-only Proxy over the one page
    // constructor it watches and reads the global back for the contract. Neither ever makes a connection or a
    // request of its own: the global stays banned as a call, the other constructors stay banned as properties.
    files: ['packages/host-fansly/src/main/ws-tap.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties(['WebSocket'])],
    },
  },
  {
    files: ['packages/host-fansly/src/main/xhr-tap.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties(['XMLHttpRequest'])],
    },
  },
  {
    files: [WS_TAP_FILE],
    rules: {
      'no-restricted-globals': ['error', ...hostBannedGlobals(['WebSocket'])],
      'no-restricted-properties': [
        'error',
        ...BANNED_GLOBAL_PROPERTIES.filter((rule) => rule.property !== 'WebSocket'),
        ...hostNetworkProperties(['WebSocket']),
      ],
    },
  },
  {
    files: [RECEIPT_FILE, OM_API_FILE, FEED_FILE],
    rules: {
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties(['fetch'])],
    },
  },
  {
    files: ['packages/host-chatspace/src/isolated/**/*.ts'],
    rules: {
      ...restrict(
        {
          // Exact match: core/domain/text is allowed, core's other entries are not.
          regex: '^@cg/core(/(domain|services|application))?$',
          message: '`host-chatspace/isolated` may import only @cg/core/domain/text from core (§4).',
        },
        {
          group: ISOLATED_BANNED,
          message: '`host-chatspace/isolated` imports only @cg/host-kit, @cg/contracts and @cg/core/domain/text; no token, no network (§4).',
        },
      ),
      'no-restricted-globals': ['error', ...hostBannedGlobals()],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties()],
    },
  },
  {
    // The isolated half of the shared mechanics of the page (R20 P5): as the ChatSpace adapter it was moved out of —
    // and no site's package.
    files: ['packages/host-kit/src/isolated/**/*.ts'],
    rules: {
      ...restrict(
        {
          regex: '^@cg/core(/(domain|services|application))?$',
          message: '`host-kit/isolated` may import only @cg/core/domain/text from core (docs/project-unite/architecture.md §1.1).',
        },
        {
          group: flat(ISOLATED_BANNED, SITE_PACKAGES),
          message: '`host-kit/isolated` imports only @cg/contracts and @cg/core/domain/text, and knows no site; no token, no network (docs/project-unite/architecture.md §1.1).',
        },
      ),
      'no-restricted-globals': ['error', ...hostBannedGlobals()],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties()],
    },
  },
  {
    // Fansly's isolated adapter (docs/project-unite/architecture.md §7): as ChatSpace's — and never ChatSpace's package.
    files: ['packages/host-fansly/src/isolated/**/*.ts'],
    rules: {
      ...restrict(
        {
          regex: '^@cg/core(/(domain|services|application))?$',
          message: '`host-fansly/isolated` may import only @cg/core/domain/text and Fansly\'s own text pack from core (docs/project-unite/architecture.md §7).',
        },
        {
          group: flat(ISOLATED_BANNED, '@cg/host-chatspace', '@cg/host-chatspace/*', '@cg/fansly-api', '@cg/fansly-api/*'),
          message: '`host-fansly/isolated` imports only @cg/host-kit, @cg/contracts and @cg/core/domain/text; no token, no network, no MAIN code, no other site (docs/project-unite/architecture.md §7).',
        },
      ),
      'no-restricted-globals': ['error', ...hostBannedGlobals()],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties()],
    },
  },
  {
    // Telegram's isolated adapter (docs/specs/2026-10-27-telegram-site.md §4): as Fansly's — no network, no page storage
    // (the entry point hands in the one session entry it reads), no other site.
    files: ['packages/host-telegram/src/isolated/**/*.ts'],
    rules: {
      ...restrict(
        {
          regex: '^@cg/core(/|$)',
          message: '`host-telegram/isolated` imports nothing of core (docs/specs/2026-10-27-telegram-site.md §4).',
        },
        {
          group: flat(ISOLATED_BANNED, '@cg/host-chatspace', '@cg/host-chatspace/*', '@cg/host-fansly', '@cg/host-fansly/*', '@cg/fansly-api', '@cg/fansly-api/*'),
          message: '`host-telegram/isolated` imports only @cg/host-kit and @cg/contracts; no token, no network, no other site (docs/specs/2026-10-27-telegram-site.md §4).',
        },
      ),
      'no-restricted-globals': ['error', ...hostBannedGlobals()],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties()],
    },
  },
  {
    files: [FANSLY_CDN_FILE, CHATSPACE_CDN_FILE],
    rules: {
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties(['fetch'])],
    },
  },
  {
    files: [FANSLY_COPIED_FILE],
    rules: {
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES, ...hostNetworkProperties(['localStorage'])],
    },
  },
  {
    // Fansly's API (docs/project-unite/architecture.md §8.1, §8.3; R20 P9b): the only code that requests Fansly — the
    // global `fetch` is its own; the browser API is the core's (reached through the kit), and it knows no page, hub or UI.
    files: ['packages/fansly-api/src/**/*.ts'],
    rules: {
      ...restrict(
        {
          regex: '^@cg/core/(services|application)(/|$)',
          message: '`fansly-api` imports only @cg/contracts, @cg/core/domain and zod (docs/project-unite/architecture.md §8.1).',
        },
        {
          group: flat(CG.platform, CG.hub, CG.host, CG.ui, CG.testing, CG.extension, BROWSER_API, PREACT, SDK, NODE),
          message: '`fansly-api` imports only @cg/contracts, @cg/core/domain and zod: no browser API, hub, page or UI (docs/project-unite/architecture.md §8.1).',
        },
      ),
      'no-restricted-globals': ['error', ...BANNED_GLOBALS.filter((global) => global.name !== 'fetch')],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES.filter((rule) => rule.property !== 'fetch')],
    },
  },
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    rules: {
      ...restrict({
        group: flat(CG.core, CG.platform, CG.hub, CG.host, CG.testing, CG.extension, BROWSER_API, SDK, NODE, 'preact/compat'),
        message: '`ui` renders view models from AppClient: only @cg/contracts, ui/kit and Preact; no preact/compat (§4, §10.2, D-05).',
      }),
      'no-restricted-globals': ['error', ...BANNED_GLOBALS],
      'no-restricted-properties': ['error', ...BANNED_GLOBAL_PROPERTIES],
    },
  },
  {
    // Content-script and page composition roots, entry points, lazy chunks.
    files: ['apps/extension/src/**/*.ts', 'apps/extension/lazy/entries/**/*.ts', 'apps/extension/lazy/fansly/**/*.ts', 'apps/extension/lazy/chatspace/**/*.ts', 'apps/extension/lazy/telegram/**/*.ts'],
    ignores: BACKGROUND_FILES,
    rules: restrict(APP_RESTRICTION, HUB_BACKGROUND_ONLY, BACKGROUND_ROOT_IMPORT),
  },
  {
    files: BACKGROUND_FILES,
    rules: restrict(APP_RESTRICTION),
  },
  {
    // A site's background chunk (docs/project-unite/architecture.md §3.3): the hub, the SDK and the browser API are the
    // core's, reached through the kit.
    files: ['apps/extension/bg/**/*.ts'],
    ignores: ['apps/extension/bg/vite.config.ts'],
    rules: restrict(APP_RESTRICTION, HUB_BACKGROUND_ONLY, BACKGROUND_ROOT_IMPORT, {
      group: CG.platform,
      message: 'A site\'s background chunk reaches the browser only through the core\'s kit (architecture §3.3).',
    }),
  },
  {
    files: MAIN_WORLD_ENTRIES,
    rules: restrict({
      regex: '^(?!@cg/host-chatspace/main$|wxt$|wxt/utils/define-[a-z-]+$|\\.\\./hosts/runtime/chatspace$)',
      message: 'MAIN-world entry points bundle only @cg/host-chatspace/main, the WXT define helpers and ../hosts/runtime/chatspace (§4, D-06).',
    }),
  },
  {
    files: [FANSLY_MAIN_ENTRY],
    rules: restrict({
      regex: '^(?!@cg/host-fansly/main$|wxt$|wxt/utils/define-[a-z-]+$|\\.\\./hosts/runtime/fansly$)',
      message: 'Fansly\'s MAIN-world entry point bundles only @cg/host-fansly/main, the WXT define helpers and ../hosts/runtime/fansly (docs/project-unite/architecture.md §5, §3.1).',
    }),
  },
  {
    files: ['packages/*/src/**/*.test.{ts,tsx}', 'packages/*/test/**/*.ts', 'apps/extension/test/**/*.ts', 'tools/**/*.ts', 'tests/**/*.ts', 'packages/testing/**/*.ts'],
    rules: { 'no-restricted-imports': 'off', 'no-restricted-globals': 'off', 'no-restricted-properties': 'off', 'no-console': 'off' },
  },
  {
    files: ['tools/**/*.ts', 'tests/**/*.ts', 'packages/testing/**/*.ts', 'packages/*/test/**/*.ts', 'apps/extension/{build,test,lazy}/**/*.ts', 'apps/extension/bg/vite.config.ts', '*.config.ts', 'apps/extension/wxt.config.ts'],
    languageOptions: { globals: globals.node },
  },
);
