// The owner's hub configuration as the fake hub models it (hub-pr-plan.md PR 7–8,
// §4.12): the master switch, the `*` and per-page feature flags, the served
// capabilities, limits, minVersion, explicit host bindings, plus the fake
// hub's own knobs. Bootstrap is computed from it the way the hub does
// (apps/runtime/src/services/client-features.ts): a page's feature by
// `evaluateClientFeature` — master → platform → flag (the page's own row
// wins over `*`, which reaches only OnlyFans pages) → binding → capability
// — then the hub lane of the feature, and the top-level `flags` by
// `clientBootstrapFlags`, from the `*` row ALONE. Presets reproduce the
// scenarios' BOOTSTRAP_PILOT_PAGES, BOOTSTRAP_PILOT_ON and BOOTSTRAP_ALL_OFF
// in the client's schema (config.test.ts). The raw server also announces HF-3's
// greetingSendPerMinute, which that client schema intentionally drops (P4c).
//
// What each flag needs of the hub is the HUB's table (`CLIENT_FEATURE_REQUIREMENTS`
// there), repeated in the scenarios (`HUB_FEATURE_REQUIREMENTS`) as it stands at
// SDK bd3eec06, plus HF-15 master-first admission deployed at 29708c44d010: per
// platform since R20 HF-2 (R20 P6c1 models the Fansly column). A Fansly page
// takes no `"*"` row: it is switched on by its own row alone. The client does
// not carry that table (R20 F4: it reads the page's feature, and only its own
// transport needs on top — `CLIENT_FLAG_REQUIREMENTS`).
//
// Telegram (docs/specs/2026-10-27-telegram-site.md §5, hub #909 at 52e09102): a
// page of Mia's Telegram account, `model-one-tg`, bound by the account's user id. It
// has `insertion`, and `drafts` and `coach` behind `telegram-ai-v1`, and nothing
// else (`TELEGRAM_FEATURE_NEEDS`); it reads its own row alone, like a Fansly page;
// its bootstrap entry names the persona it is meant for. No chatter is granted it
// by default, so every bootstrap of the other worlds stays as it was:
// `telegramWorld()` is the owner's change that switches it on for a run.

import { CHAT_IS_FAN, CLIENT_FEATURE_FLAG_NAMES, CLIENT_HUB_CAPABILITY_NAMES, type Bootstrap, type BootstrapLimits, type ClientFeatureFlag, type FeatureAvailability, type HubPageRef } from '@cg/contracts';
import { CUSTOMS_FRAME_CAPABILITY, WORKBOARD_HOST_FRAME_CAPABILITY } from '@cg/contracts/report-board';

import {
  BINDING_KEY_ONE,
  BINDING_KEY_VIP,
  HUB_FEATURE_REQUIREMENTS,
  MODELS,
  PILOT_FLAGS_ON,
  SCENARIO_DATA,
  STAR_ROW_PLATFORMS,
  WORLD,
  hubFeatureNeedsOn,
  type HubFeatureNeeds,
} from '../scenarios/hub';
import { iso } from './clock';
import { type BootstrapPresetName, type CoachDepthKnob, type FakeHubCommand, type FakeHubConfigPatch, type FakeMatter } from './types';
import { DEFAULT_VOICE_DAY, type VoiceDay } from './voice';

/** The preset of a fake hub nobody configured: the pilot as the owner runs it (a row per page, an empty `*`). */
export const DEFAULT_PRESET: BootstrapPresetName = 'pilot-pages';

/** The platforms of the fake hub's pages. */
export type FakePlatform = 'onlyfans' | 'fansly' | 'telegram';

export interface FakePage {
  readonly pageId: number;
  readonly pageLabel: string;
  readonly title: string;
  readonly platform: FakePlatform;
  readonly platformAccountId: string | null;
  readonly bindingRevision: number;
  readonly modelSlug: string;
  readonly modelName: string;
  /** The persona the page is meant to be worked with (bootstrap `defaultPersonaKey`, Telegram spec §5.5); absent — none. */
  readonly defaultPersonaKey?: string;
}

/** The Telegram persona of Mia (Telegram spec §7): the page `model-one-tg` names it as its default. */
export const TELEGRAM_PERSONA = { key: 'model-one-telegram', displayName: 'Мия · Telegram', definitionId: 'pdef_loratelegram00001' } as const;

/**
 * The page of Mia's Telegram account (Telegram spec §5.5): its account id is the Telegram user id the stand's slot 1
 * holds (packages/testing/fixture-telegram/src/protocol.ts `TELEGRAM_STAND_IDS.account`).
 */
export const TELEGRAM_PAGE: FakePage = {
  pageId: 14,
  pageLabel: 'model-one-tg',
  title: 'Мия · Telegram',
  platform: 'telegram',
  platformAccountId: '7700100200',
  bindingRevision: 1,
  modelSlug: 'mia',
  modelName: 'Mia',
  defaultPersonaKey: TELEGRAM_PERSONA.key,
};

/** The synthetic pages (scenarios/hub/world.ts): two OF pilot pages, one Fansly page — and the Telegram page nobody is granted by default. */
export const FAKE_PAGES: readonly FakePage[] = [
  { ...WORLD.pages.one, platform: 'onlyfans', ...MODELS.one },
  { ...WORLD.pages.vip, platform: 'onlyfans', ...MODELS.one },
  { ...WORLD.pages.fansly, platform: 'fansly', ...MODELS.two },
  TELEGRAM_PAGE,
];

/**
 * Telegram's column of the hub's `CLIENT_FEATURE_REQUIREMENTS` (hub #909 client-features.ts): insertion needs
 * nothing, Reply and Fix (`drafts`) and Coach the Telegram lane of the AI route; every other flag does not exist there
 * (`platform_unsupported`).
 */
const TELEGRAM_FEATURE_NEEDS: Readonly<Record<string, HubFeatureNeeds>> = {
  insertion: { capabilities: [] },
  drafts: { capabilities: ['telegram-ai-v1'] },
  coach: { capabilities: ['telegram-ai-v1'] },
};

/** What a flag needs on a platform (the hub's table, Telegram's column included); undefined where it does not exist. */
export function featureNeedsOn(flag: string, platform: string): HubFeatureNeeds | undefined {
  if (platform === 'telegram') return Object.hasOwn(TELEGRAM_FEATURE_NEEDS, flag) ? TELEGRAM_FEATURE_NEEDS[flag] : undefined;
  return hubFeatureNeedsOn(flag, platform);
}

export const pageRefOf = (page: FakePage): HubPageRef => ({ id: page.pageId, label: page.pageLabel, platform: page.platform, modelSlug: page.modelSlug, modelName: page.modelName });

export interface FakeHubConfig {
  readonly master: boolean;
  readonly flags: Readonly<Record<string, boolean>>;
  readonly pageFlags: Readonly<Record<string, Readonly<Record<string, boolean>>>>;
  readonly capabilities: readonly string[];
  readonly minVersion: string;
  readonly bindingsByHost: Readonly<Record<string, number>>;
  /** HF-3's server limit; the client deliberately does not consume it (P4c). */
  readonly limits: BootstrapLimits & { readonly greetingSendPerMinute: number };
  /** Grows on every owner change (= custody `flagRevision`). */
  readonly configRevision: number;
  readonly narrowTokens: boolean;
  /** H-2: `client/bootstrap` is deployed. */
  readonly clientBootstrap: boolean;
  readonly quotaRequestsToday: number | null;
  /**
   * `ai-limit-v1`: the person's own daily AI limit (the owner's), the same for every user of the stand: what is spent
   * today and what one generation costs. Null — no limit (the hub's default). At the limit 429 `quota_denied` with
   * reason `personal_daily_limit`.
   */
  /** `fansly-proxies-v1`: what `clientFanslyProxies` answers; null — no proxies, as a stand without them. */
  readonly fanslyProxies: readonly { readonly pageLabel: string; readonly platformAccountId: string | null; readonly scheme: string; readonly host: string; readonly port: number; readonly username: string | null; readonly password: string | null }[] | null;
  readonly personalAiLimit: { readonly dailyLimitMicroUsd: number; readonly todayMicroUsd: number; readonly perCallMicroUsd: number; readonly poolMicroUsd?: number } | null;
  /** «Ждут вас»: the person's open matters (types.ts `matters`); null — a hub before them. */
  readonly matters: readonly FakeMatter[] | null;
  /** `me`'s `ownMoney` (products package R5, the popup's «Мои деньги»); null — a Hub that does not say. */
  readonly ownMoney: boolean | null;
  /** The board «Отчёт» (hub package R): the pulse's `report` (types.ts `report`); null — the person has no board. */
  readonly report: { readonly shiftId: number | null; readonly phase: string; readonly needsMe: boolean } | null;
  readonly generationVisibleAfterMs: number;
  readonly spendersTotal: number;
  readonly aiChunkDelayMs: number;
  /** The model «thinks» this long before its first content chunk (the prod model's hidden thinking), ms. */
  readonly aiThinkMs: number;
  /** The model's drafts name the fan they were written for (`@<fanRef>` after every part). */
  readonly aiNameFan: boolean;
  /** The model's whole answer per hub feature, in place of the synthetic one. */
  readonly aiTexts: Readonly<Record<string, string>>;
  /** Pages the hub's voice-notes lane does not serve (R20 HF-4б): their `voice` reads `lane_off` in the bootstrap. */
  readonly voiceLaneOff: readonly string[];
  /** 1.49.0: the lane's day — the budgets, the cap of one script, what pages spent before the stand's own takes (voice.ts). */
  readonly voiceDay: VoiceDay;
  /** 2026-10-27: a long conversation for Coach's depth and Coach's ```more note (types.ts `coachDepth`); null — none. */
  readonly coachDepth: CoachDepthKnob | null;
  /** «Онлайн»: the stand's own presence of a page (types.ts `onlineStand`); off — only what the tabs reported. */
  readonly onlineStand: boolean;
  /** Whether Workboard's rows are served (types.ts `workboardRows`). */
  readonly workboardRows: boolean;
}

/** The owner's `"*"` row over every switch in the contracts (the hub's own top-level names). */
const allFlags = (on: (flag: ClientFeatureFlag) => boolean): Record<string, boolean> => Object.fromEntries(CLIENT_FEATURE_FLAG_NAMES.map((flag) => [flag, on(flag)]));

/**
 * Pilot capabilities: every one the hub serves but client-health (B′ ingest still off), the PPV state of the open
 * chat (X54, `live-ppv-v1`, and Fansly's `live-ppv-fansly-v1`) and the fan's photos (`live-images-v1`). With either of
 * the last every draft start reads the open chat from the stand's API, our own read the stand labels `ours`; the specs
 * that count the stand's history loads of the page are written without them, and the ones that prove the PPV state
 * switch it on (`suite-live-ppv`, `see fansly-ppv`). And `customs-frame-v1`: the stand serves «Кастомы» in the frame (its
 * stub, fake-hub/workboard-customs.ts), an open token the vendored SDK does not list yet (contracts report-board.ts).
 * Not `workboard-host-frame-v1`: production has no one frame of a tab yet; what proves it switches it on
 * (`HOST_FRAME_HUB`, `suite-one-frame`, `see one-frame`).
 */
export const PILOT_CAPABILITIES: readonly string[] = [
  ...CLIENT_HUB_CAPABILITY_NAMES.filter(
    (capability) => capability !== 'client-health-perf-v1' && capability !== 'live-ppv-v1' && capability !== 'live-ppv-fansly-v1' && capability !== 'live-images-v1',
  ),
  CUSTOMS_FRAME_CAPABILITY,
];

/** A hub with the one frame of a tab, which serves Workboard's rows too. */
export const HOST_FRAME_HUB: Pick<FakeHubConfigPatch, 'capabilities' | 'workboardRows'> = { capabilities: [...PILOT_CAPABILITIES, WORKBOARD_HOST_FRAME_CAPABILITY], workboardRows: true };

const BASE = {
  pageFlags: {},
  narrowTokens: true,
  clientBootstrap: true,
  quotaRequestsToday: 120,
  personalAiLimit: null,
  matters: [],
  ownMoney: true,
  report: null,
  fanslyProxies: null,
  generationVisibleAfterMs: 0,
  spendersTotal: 1240,
  aiChunkDelayMs: 0,
  aiThinkMs: 0,
  aiNameFan: false,
  aiTexts: {},
  voiceLaneOff: [],
  voiceDay: DEFAULT_VOICE_DAY,
  coachDepth: null,
  onlineStand: true,
  workboardRows: false,
} as const;

export function presetConfig(name: BootstrapPresetName): FakeHubConfig {
  switch (name) {
    case 'pilot-pages': {
      // What the owner really does: nothing in `*`, a row per pilot page that names only what is ON there.
      // A flag the row does not name falls back to `*` — so a test still switches X8 on for everyone with
      // `flags`, and switches a pilot flag off with `pageFlags`. No Fansly page has a row (as in production):
      // it reads `flag_off` until a test writes one (`fanslyPageFlags`).
      const row = Object.fromEntries(PILOT_FLAGS_ON.map((flag) => [flag, true]));
      return { ...presetConfig('pilot-on'), flags: allFlags(() => false), pageFlags: { [WORLD.pages.one.pageLabel]: row, [WORLD.pages.vip.pageLabel]: row } };
    }
    case 'pilot-on':
      return {
        ...BASE,
        master: true,
        flags: allFlags((flag) => PILOT_FLAGS_ON.includes(flag)),
        capabilities: PILOT_CAPABILITIES,
        minVersion: '0.1.0',
        bindingsByHost: { [BINDING_KEY_ONE]: WORLD.pages.one.pageId, [BINDING_KEY_VIP]: WORLD.pages.vip.pageId },
        limits: { ...SCENARIO_DATA.limits, greetingSendPerMinute: 30, previewSendReceiptProfiles: [] },
        configRevision: WORLD.configRevision,
      };
    case 'all-off':
      return {
        ...BASE,
        master: false,
        flags: allFlags(() => false),
        capabilities: [],
        minVersion: '0.0.0',
        bindingsByHost: {},
        limits: { ...SCENARIO_DATA.limits, greetingSendPerMinute: 30, deepMax: 1500, previewSendReceiptProfiles: [] },
        configRevision: 0,
      };
    case 'master-off':
      return { ...presetConfig('pilot-on'), master: false };
  }
}

/**
 * An owner change of the pilot pages' own rows (`chatExtensionFeatures["<pageLabel>"]`): the way a flag is
 * switched where the pilot runs page by page — a page's own value wins over `"*"`, so a `flags` patch (the
 * `"*"` row) changes nothing on a page that names the flag itself.
 */
export function pilotPageFlags(flags: Readonly<Partial<Record<ClientFeatureFlag, boolean>>>): Pick<FakeHubConfigPatch, 'pageFlags'> {
  return { pageFlags: { [WORLD.pages.one.pageLabel]: flags, [WORLD.pages.vip.pageLabel]: flags } };
}

/** Every switch a Fansly page has (hub R20 HF-2): the flags of the table's Fansly column. */
export const FANSLY_PAGE_FLAGS: readonly ClientFeatureFlag[] = CLIENT_FEATURE_FLAG_NAMES.filter((flag) => HUB_FEATURE_REQUIREMENTS[flag].fansly !== undefined);

/**
 * An owner change of the Fansly page's own row (`chatExtensionFeatures["<pageLabel>"]`) — the ONLY way to switch a
 * Fansly page on: the `"*"` row never reaches it (R20 HF-2). Without `flags`, every switch the page has, on.
 */
export function fanslyPageFlags(flags: Readonly<Partial<Record<ClientFeatureFlag, boolean>>> = Object.fromEntries(FANSLY_PAGE_FLAGS.map((flag) => [flag, true]))): Pick<FakeHubConfigPatch, 'pageFlags'> {
  return { pageFlags: { [WORLD.pages.fansly.pageLabel]: flags } };
}

/** Every switch the Telegram page has: Telegram's column of the hub's table. */
export const TELEGRAM_PAGE_FLAGS: readonly ClientFeatureFlag[] = CLIENT_FEATURE_FLAG_NAMES.filter((flag) => featureNeedsOn(flag, 'telegram') !== undefined);

/**
 * An owner change of the Telegram page's own row (`chatExtensionFeatures["model-one-tg"]`): as on Fansly, the only way to
 * switch it on (the `"*"` row never reaches it). Without `flags`, every switch the page has (drafts, coach, insertion), on.
 */
export function telegramPageFlags(flags: Readonly<Partial<Record<ClientFeatureFlag, boolean>>> = Object.fromEntries(TELEGRAM_PAGE_FLAGS.map((flag) => [flag, true]))): Pick<FakeHubConfigPatch, 'pageFlags'> {
  return { pageFlags: { [TELEGRAM_PAGE.pageLabel]: flags } };
}

/**
 * The owner's changes that put Mia's Telegram into a run (Telegram spec §9.1), as commands of the control API: the
 * page's own row switched on, the Telegram persona in the catalog, and the page granted to the chatter beside every
 * other page (`grantPages` replaces a chatter's list).
 */
export function telegramWorld(username: string = WORLD.user.username): readonly FakeHubCommand[] {
  return [
    { op: 'config', patch: telegramPageFlags() },
    { op: 'persona', key: TELEGRAM_PERSONA.key, displayName: TELEGRAM_PERSONA.displayName, definitionId: TELEGRAM_PERSONA.definitionId },
    { op: 'grantPages', username, pages: FAKE_PAGES.map((page) => page.pageLabel) },
  ];
}

/** Applies an owner change; any change of what bootstrap shows bumps configRevision. */
export function patchConfig(config: FakeHubConfig, patch: FakeHubConfigPatch): FakeHubConfig {
  const next: FakeHubConfig = {
    ...config,
    ...(patch.master === undefined ? {} : { master: patch.master }),
    ...(patch.flags === undefined ? {} : { flags: { ...config.flags, ...(patch.flags as Record<string, boolean>) } }),
    ...(patch.pageFlags === undefined
      ? {}
      : {
          pageFlags: {
            ...config.pageFlags,
            ...Object.fromEntries(Object.entries(patch.pageFlags).map(([page, flags]) => [page, { ...config.pageFlags[page], ...(flags as Record<string, boolean>) }])),
          },
        }),
    ...(patch.capabilities === undefined ? {} : { capabilities: [...patch.capabilities] }),
    ...(patch.minVersion === undefined ? {} : { minVersion: patch.minVersion }),
    ...(patch.bindingsByHost === undefined ? {} : { bindingsByHost: { ...patch.bindingsByHost } }),
    ...(patch.limits === undefined ? {} : { limits: { ...config.limits, ...(patch.limits as Partial<BootstrapLimits>) } }),
    ...(patch.narrowTokens === undefined ? {} : { narrowTokens: patch.narrowTokens }),
    ...(patch.clientBootstrap === undefined ? {} : { clientBootstrap: patch.clientBootstrap }),
    ...(patch.quotaRequestsToday === undefined ? {} : { quotaRequestsToday: patch.quotaRequestsToday }),
    ...(patch.fanslyProxies === undefined ? {} : { fanslyProxies: patch.fanslyProxies }),
    ...(patch.personalAiLimit === undefined ? {} : { personalAiLimit: patch.personalAiLimit }),
    ...(patch.ownMoney === undefined ? {} : { ownMoney: patch.ownMoney }),
    ...(patch.matters === undefined ? {} : { matters: patch.matters === null ? null : patch.matters.map((matter) => ({ ...matter })) }),
    ...(patch.report === undefined ? {} : { report: patch.report === null ? null : { ...patch.report } }),
    ...(patch.generationVisibleAfterMs === undefined ? {} : { generationVisibleAfterMs: patch.generationVisibleAfterMs }),
    ...(patch.spendersTotal === undefined ? {} : { spendersTotal: patch.spendersTotal }),
    ...(patch.aiChunkDelayMs === undefined ? {} : { aiChunkDelayMs: patch.aiChunkDelayMs }),
    ...(patch.aiThinkMs === undefined ? {} : { aiThinkMs: patch.aiThinkMs }),
    ...(patch.aiNameFan === undefined ? {} : { aiNameFan: patch.aiNameFan }),
    ...(patch.aiTexts === undefined ? {} : { aiTexts: { ...patch.aiTexts } }),
    ...(patch.voiceLaneOff === undefined ? {} : { voiceLaneOff: [...patch.voiceLaneOff] }),
    ...(patch.voiceDay === undefined ? {} : { voiceDay: { ...config.voiceDay, ...patch.voiceDay, spentToday: { ...config.voiceDay.spentToday, ...patch.voiceDay.spentToday } } }),
    ...(patch.coachDepth === undefined ? {} : { coachDepth: patch.coachDepth === null ? null : { ...patch.coachDepth } }),
    ...(patch.onlineStand === undefined ? {} : { onlineStand: patch.onlineStand }),
    ...(patch.workboardRows === undefined ? {} : { workboardRows: patch.workboardRows }),
  };
  const owner = ['master', 'flags', 'pageFlags', 'capabilities', 'minVersion', 'bindingsByHost', 'limits'].some((key) => key in patch);
  return owner ? { ...next, configRevision: config.configRevision + 1 } : next;
}

/**
 * The flag on this page: the page's own entry wins over `*`, and `*` reaches only the pages of a platform that takes
 * it — a Fansly page reads its own row alone (hub `clientStarRowReaches`, R20 HF-2); master off → off.
 */
export function flagOn(config: FakeHubConfig, page: Pick<FakePage, 'pageLabel' | 'platform'>, flag: string): boolean {
  if (!config.master) return false;
  return config.pageFlags[page.pageLabel]?.[flag] ?? (STAR_ROW_PLATFORMS.includes(page.platform) && config.flags[flag] === true);
}

/** The host apps whose accounts an owner binding names, with the platforms of those accounts (hub `CLIENT_HOST_PLATFORMS`). */
const HOST_PLATFORMS: Readonly<Record<string, readonly string[]>> = { onlymonster: ['onlyfans'] };

/** Whether an owner binding of this host account can point at a page of this platform (hub `hostBindingFitsPlatform`). */
export function hostBindingFits(hostAccount: string, platform: string): boolean {
  const [host = ''] = hostAccount.split(':', 1);
  return HOST_PLATFORMS[host]?.includes(platform) ?? false;
}

/** The extension can bind a host account to the page: by its platform account id, or by an owner binding from a host of the page's platform. */
function bindable(config: FakeHubConfig, page: FakePage): boolean {
  return page.platformAccountId !== null || Object.entries(config.bindingsByHost).some(([host, pageId]) => pageId === page.pageId && hostBindingFits(host, page.platform));
}

/**
 * `evaluateClientFeature`: whether a page's feature is available and why not, in the hub's order — the feature exists
 * on the page's platform after the master switch, then the flag (the page's own row; `*` only where it reaches), the binding,
 * the capabilities it needs on that platform.
 */
export function featureVerdict(config: FakeHubConfig, page: FakePage, flag: string): FeatureAvailability {
  if (!config.master) return { available: false, reason: 'disabled' };
  const needs = featureNeedsOn(flag, page.platform);
  if (needs === undefined) return { available: false, reason: 'platform_unsupported' };
  if (!flagOn(config, page, flag)) return { available: false, reason: 'flag_off' };
  if (!bindable(config, page)) return { available: false, reason: 'binding_missing' };
  if (!needs.capabilities.every((capability) => config.capabilities.includes(capability))) return { available: false, reason: 'hub_not_ready' };
  return { available: true };
}

/**
 * A page's feature as the bootstrap shows it (hub `evaluateClientPageFeatures`): the evaluation, and then, for a
 * feature it offers that runs on a hub lane, that lane — `lane_off` where the lane does not serve the page (R20
 * HF-4б: `voice` on the voice-notes lane). Only the bootstrap asks the lane; a call is answered by the lane itself.
 */
export function pageFeature(config: FakeHubConfig, page: FakePage, flag: string): FeatureAvailability {
  const verdict = featureVerdict(config, page, flag);
  const lane = featureNeedsOn(flag, page.platform)?.lane;
  return verdict.available && lane === 'voice-notes' && config.voiceLaneOff.includes(page.pageLabel) ? { available: false, reason: 'lane_off' } : verdict;
}

/** Where a chat of this page is its fan (OnlyFans); a Fansly chat is a group with an id of its own. */
export const chatIsFan = (page: Pick<FakePage, 'platform'>): boolean => CHAT_IS_FAN[page.platform];

export interface BootstrapIdentity {
  readonly userId: number;
  readonly username: string;
  readonly role: string;
  readonly tokenClient: string | null;
}

/** Bootstrap for one caller at `now` (H-2a form). */
export function bootstrapOf(config: FakeHubConfig, pages: readonly FakePage[], identity: BootstrapIdentity, now: number): Bootstrap {
  // Every page and the top-level flags list every contract name, plus a test's future names.
  const flagNames = [...new Set<string>([...CLIENT_FEATURE_FLAG_NAMES, ...Object.keys(config.flags)])];
  const pageOf = (pageId: number): FakePage | undefined => pages.find((page) => page.pageId === pageId);
  return {
    protocol: 1,
    issuedAt: iso(now),
    ttlSec: 300,
    configRevision: config.configRevision,
    minVersion: config.minVersion,
    identity: { userId: identity.userId, username: identity.username, role: identity.role, tokenClient: identity.tokenClient },
    pages: pages.map((page) => ({
      pageId: page.pageId,
      pageLabel: page.pageLabel,
      title: page.title,
      platform: page.platform,
      platformAccountId: page.platformAccountId,
      bindingRevision: page.bindingRevision,
      features: Object.fromEntries(flagNames.map((flag) => [flag, pageFeature(config, page, flag)])),
      ...(page.defaultPersonaKey === undefined ? {} : { defaultPersonaKey: page.defaultPersonaKey }),
    })),
    // The caller's pages only, and only a binding from a host of the page's platform (hub `hostBindingFitsPlatform`).
    bindingsByHost: Object.fromEntries(
      Object.entries(config.bindingsByHost).filter(([host, pageId]) => {
        const page = pageOf(pageId);
        return page !== undefined && hostBindingFits(host, page.platform);
      }),
    ),
    // `clientBootstrapFlags`: the `*` row alone — a page's own row never shows here.
    flags: Object.fromEntries(flagNames.map((flag) => [flag, config.master && config.flags[flag] === true])),
    limits: config.limits,
    capabilities: [...config.capabilities],
  };
}
