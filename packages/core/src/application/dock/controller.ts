// The dock controller (architecture.md §10.2 DockVM, §6.3, §7; ui-design
// §4.1–§4.10, §8.1): the strip above ChatSpace's composer and the draft
// sheet over it. It turns the workspace into a DockVM — status and banner,
// persona, quota, Tone and Split, the seven actions with their reasons, the
// bar's chips as data (the site's slice of the feature manifest: what has a
// chip here, in which group, with which icon), the
// result of Reply, Fix, Hi or Ping, a refused start with what runs now —
// and takes the actions of the draft features and of every part: Generate,
// «Ещё раз», cancel, hide, expand, tone, Split, insert, Fix's replace and
// restore, the Б2 answer, copy.
//
// A click opens its sheet at once (2026-10-22): while its start is still
// gathered — on ChatSpace the open chat's read, up to a second — the sheet
// shows the feature with the context stage and the button is busy; the
// operation takes the sheet once it is admitted.
//
// Fix is the old extension's (decision X68): the person's Fix click or key
// starts it and nothing opens while it runs; once done, its result replaces
// the draft by itself (InsertService.applyFix, on the token the click left
// for it). Only a result that could not be written that way — a Split Fix
// of several parts, another chat, a field that cannot be checked, an
// error — opens the sheet, with «Заменить мой черновик».
//
// What the strip's chips ask for is in each chip (`ChipVM.action`): for
// Reply, Fix, Hi and Ping — `Generate { targetHandle, feature, options: {} }`,
// which starts a generation (or reopens the same one); Recap opens its sheet
// and Coach its window and never generate by themselves; a window (Spenders,
// «Новые») opens. Review has no chip since 1.51.0: it is a turn of Coach's
// dialog — its state here is what its key and the palette's row say.

import { TONES, type FeatureId } from '@cg/contracts/features';
import { chatKeyOf, type ChatKey } from '@cg/contracts/ids';
import { type AnyActiveOpSummary } from '@cg/contracts/ops';
import {
  DOCK_ACTION_IDS,
  type ActionReceipt,
  type DockActionId,
  type DockActionVM,
  type DockVM,
  type ReasonVM,
  type RefusalVM,
  type ResultVM,
  type RunningOpVM,
  type UiAction,
  type UiActionOf,
  type VmView,
} from '@cg/contracts/vm';

import { dockChips, featureGate, featurePresent, isDraftFeature, policyOf, toggleTone } from '../../domain/features';
import { aiLimitVm } from '../../domain/ai-limit';
import { contractBroken } from '../../domain/host';
import { flagUsable, isTerminalOpState } from '../../domain/ops';
import { targetHandle } from '../ai/handles';
import { chatHandle } from '../navigation/chat-handle';
import { type OpRecord } from '../ai/op-store';
import { resultVm } from '../ai/result-vm';
import { createSurface, done, refused, type ActionHandlers, type AiController, type CauseKind } from '../ai/surface';
import { errorActions, errorVm, featureHotkey, msg, startingPhaseVm, views } from '../ai/view-models';
import { QUOTA_LOW_AT, isOwnSurface, type AiWorkspace, type RefusalState, type Situation, type StartResult } from '../ai/workspace';
import { flagReasonVm } from '../flag-reason';
import { createPartFocus } from './focus-part';

/**
 * 1.65.0: «Онлайн» opens by its own action — the click is the person's start of a pass, its first texts written by it
 * (the tab's online grant) — with the number of fans worth a message now beside it.
 */
const ONLINE_CHIP = (count: number | null): Readonly<Record<string, { readonly action: UiAction; readonly count: number | null }>> => ({ online: { action: { type: 'SetOnline', open: true }, count } });
/**
 * 2026-10-29: «Очереди» opens its window; beside it the queues with work for the person today, or — once someone answered
 * a message from a queue — how many answered («2 ↩»). A page where the person has no queue (or not read yet) has no chip:
 * queues are made only on someone's word, most pages have none (⌘K still opens the window).
 */
const QUEUES_CHIP = (
  tally: { readonly work: number; readonly answered: number; readonly queues: number } | null,
): Readonly<Record<string, { readonly action: UiAction; readonly count: number | null; readonly answered: boolean; readonly hidden: boolean }>> => ({
  queues: { action: { type: 'SetQueues', open: true }, count: tally === null ? null : tally.answered > 0 ? tally.answered : tally.work, answered: tally !== null && tally.answered > 0, hidden: tally === null || tally.queues === 0 },
});

/**
 * 2026-12-06 (the owner: the shift's greeting backlog on the dock too): «Новые» with the fans nobody greeted between an
 * hour and a day ago on every OnlyFans page this ChatSpace has open — «7», «7+» while it is a lower bound, «99+». Its
 * click opens the backlog of this page when fans wait here, else the summary of every page (`OpenNewcomersBacklog`).
 * No count (Fansly): the chip as it was.
 */
const NEWCOMERS_CHIP = (
  backlog: { readonly total: number; readonly complete: boolean } | null | undefined,
): Readonly<Record<string, { readonly action?: UiAction; readonly count?: number | null; readonly plus?: boolean }>> =>
  backlog === undefined || backlog === null || backlog.total <= 0 ? {} : { newcomers: { action: { type: 'OpenNewcomersBacklog' }, count: backlog.total, plus: !backlog.complete || backlog.total > 99 } };

/** A hub page as the dock's «Нет персоны» menu names it: the settings page's own handle form (`page-<id>`). */
const dockPageHandle = (pageId: number): string => `page-${String(pageId)}`;

/** A dock click whose start is still being gathered: what its sheet shows until the operation takes it. */
interface Starting {
  /** The sheet's own id until the operation's (never an operation's). */
  readonly id: string;
  readonly feature: FeatureId;
  /** Epoch ms of the click. */
  readonly at: number;
  /** False — the person's Fix: no sheet while it runs (X68), only its busy button. */
  readonly sheet: boolean;
}

/** The keys footer is shown under the first results (ui-design §4.3). */
export const KEYS_FOOTER_RESULTS = 5;

export function runningVm(ws: AiWorkspace, summary: Pick<AnyActiveOpSummary, 'opId' | 'feature' | 'chat' | 'fanLabel' | 'startedAt' | 'inThisTab'>): RunningOpVM {
  const conversation = ws.ops.get(summary.opId)?.view.target.conversationRef;
  return {
    opId: summary.opId,
    feature: summary.feature,
    fanLabel: summary.fanLabel ?? ws.ports.host.fan(summary.chat)?.displayName ?? null,
    startedAt: summary.startedAt,
    inThisTab: summary.inThisTab,
    go: { type: 'Navigate', to: { kind: 'chat', targetHandle: conversation === undefined || conversation === summary.chat.platformFanId ? targetHandle('dock', summary.chat) : chatHandle(summary.chat, conversation) } },
    cancel: { type: 'CancelGeneration', operationId: summary.opId },
  };
}

/**
 * A refused start (ui-design §4.9). One that failed before admission and carries its action may offer «Повторить»
 * of the same start (X45) — only where the CG registry lets a new click repeat the code (a silent hub, a timeout,
 * the network): nothing was generated, sent or written. Pressed by the person only; a deadline only enables it.
 */
export function refusalVm(ws: AiWorkspace, refusal: RefusalState): RefusalVM {
  const { catalog, clock, i18n } = ws.ports;
  const retry = refusal.retry;
  const actions =
    retry === undefined || refusal.running.length > 0
      ? []
      : errorActions(refusal.error, { catalog, now: clock.now(), again: retry, againHotkey: featureHotkey(catalog, refusal.feature), openChat: null }).filter((button) => button.action === retry);
  return {
    feature: refusal.feature,
    // A refusal stands in the sheet of the open chat: its fan is the one the dock shows.
    targetName: ws.situation().fanName,
    error: errorVm(refusal.error, i18n),
    running: refusal.running.map((summary) => runningVm(ws, summary)),
    ...(refusal.at === undefined ? {} : { at: refusal.at }),
    ...(actions.length === 0 ? {} : { actions }),
  };
}

function viewOf(ws: AiWorkspace, situation: Situation): VmView {
  const { i18n } = ws.ports;
  const error = situation.statusError === null ? null : errorVm(situation.statusError, i18n);
  if (situation.chat === null && situation.status === 'ready') return views.empty(msg('common.empty'));
  switch (situation.status) {
    case 'ready':
      return views.ready();
    case 'loading-chat':
      return views.loading(null, msg('dock.status.chatLoading'));
    case 'not-signed-in':
      return views.forbidden(error ?? errorVm({ code: 'CG-AUTH-REQUIRED' }, i18n), { type: 'OpenSettings', route: { section: 'account', code: 'CG-AUTH-REQUIRED' } });
    case 'no-binding':
      return views.forbidden(error ?? errorVm({ code: 'CG-BINDING-MISSING' }, i18n));
    case 'no-persona':
      return views.forbidden(error ?? errorVm({ code: 'CG-PERSONA-UNASSIGNED' }, i18n), { type: 'OpenSettings', route: { section: 'personas', code: situation.statusError?.code ?? 'CG-PERSONA-UNASSIGNED' } });
    case 'host-degraded':
      return { s: 'partial', gaps: [{ kind: 'host-degraded', capabilities: situation.off === null ? ['insert'] : ['identity', 'route'] }] };
    case 'blocked-fan':
      return { s: 'partial', gaps: [{ kind: 'host-degraded', capabilities: ['insert'] }] };
    case 'hub-down':
      return views.offline(error ?? errorVm({ code: 'CG-HUB-UNAVAILABLE' }, i18n), { type: 'ReloadView', selector: { of: 'dock' } });
    case 'reload-needed':
      return views.error(error ?? errorVm({ code: 'CG-RUNTIME-RELOADED' }, i18n), { type: 'ReloadTab' });
  }
}

export type DockController = AiController;

export function createDockController(ws: AiWorkspace): DockController {
  /** Results counted for the keys footer while it was still due. */
  const footerOps = new Set<string>();
  const counted = new Set<string>();
  /** The part the person's next Enter would insert, once they are not typing (decision X44). */
  const partFocus = createPartFocus();
  /** X68: the Fixes the person started from here, by the cause of their click or key — each writes its own result. */
  const autoFix = new Map<string, CauseKind>();
  /** The click of each chat whose start is still being gathered: its sheet (none for the person's Fix, X68) and its busy button. */
  const starting = new Map<ChatKey, Starting>();
  /** When the person clicked for a generation started here: its stage line counts from the click, not from its admission. */
  const clickedAt = new Map<string, number>();

  /** X68: a Fix of the person's click is over — its result goes into the field; what cannot opens the sheet. */
  async function fixOver(record: OpRecord): Promise<void> {
    const { opId, state } = record.view;
    const cause = autoFix.get(opId);
    if (cause === undefined) return;
    autoFix.delete(opId);
    if (state === 'canceled') return;
    const show = (): void => ws.setSheet(chatKeyOf(record.view.target.chat), { kind: 'draft', opId });
    if (state !== 'done') return show();
    const outcome = await ws.inserts.applyFix(opId, cause);
    if (outcome.kind !== 'applied') show();
  }

  const offOps = ws.onOpEvent((event) => {
    if (event.kind !== 'done') return;
    clickedAt.delete(event.record.view.opId);
    if (autoFix.has(event.record.view.opId)) void fixOver(event.record);
    const { view } = event.record;
    if (view.state !== 'done' || !isDraftFeature(view.feature) || !event.record.own || counted.has(view.opId)) return;
    const settings = ws.env.settings;
    if (settings === null || settings.readOnly) return;
    const footer = settings.settings.onboarding.keysFooter;
    // Past the first results nothing is counted or kept any more.
    if (footer.dismissed || footer.shown >= KEYS_FOOTER_RESULTS) return;
    counted.add(view.opId);
    footerOps.add(view.opId);
    void ws.env.patchSettings({ onboarding: { keysFooter: { shown: footer.shown + 1, dismissed: footer.dismissed } } });
  });

  // ── the view ─────────────────────────────────────────────────────────────

  function actions(situation: Situation, running: OpRecord | null, pending: Starting | null, activeAction: DockActionId | null): Record<DockActionId, DockActionVM> {
    const { catalog } = ws.ports;
    const { chat, ready } = situation;
    const allOff: ReasonVM | null = ws.offReason(situation);
    // A Coach turn is the Coach's whichever of its steps runs: its auto-recap is a recap of the Coach surface, and so is
    // a Review (1.51.0, a turn of Coach) — which is Review's own run too. A click whose start is still being gathered is
    // its button's already.
    const busyAction = running !== null ? (running.view.surface === 'coach' ? 'coach' : policyOf(running.view.feature).dockAction) : pending === null ? null : policyOf(pending.feature).dockAction;
    const busyOf = (id: DockActionId): boolean => busyAction === id || (id === 'review' && running?.view.feature === 'review');
    const recapReady = chat !== null && ready !== null && hasRecapCopy(ready);
    const entries = DOCK_ACTION_IDS.map((id): [DockActionId, DockActionVM] => {
      let reason: ReasonVM | null = allOff;
      if (reason === null && ready !== null) {
        // What the feature needs on THIS page to be generated; the hub's own reason picks the words («выключена», «хаб пока не умеет»…).
        const admitted = ws.admitted(situation.host, ready, id, 'generate');
        // 1.51.0: Coach's window holds Review too — where Coach's questions are off and Review is on, it opens for Review alone.
        const opensForReview = id === 'coach' && !admitted.usable && ws.admitted(situation.host, ready, 'review', 'generate').usable;
        if (!admitted.usable && !opensForReview) reason = flagReasonVm(admitted);
        // UI-008: while a generation runs in this chat only its own button works.
        else if (busyAction !== null && !busyOf(id)) reason = catalog.reason('chat-busy');
        else if (busyAction === null && id !== 'recap' && id !== 'coach') {
          // Recap opens its sheet and Coach its panel: their gates sit on the build and ask buttons.
          const composer = situation.host.composer;
          // A strip action is the AI feature of its own name (`DOCK_ACTION_IDS` are feature ids).
          const gate = featureGate(id, { window: situation.window, draftEmpty: composer === null ? null : composer.draft.provenance === 'empty' }, ws.ports.policy);
          if (gate !== null) reason = catalog.reason(gate.reason);
        }
      }
      const busy = busyOf(id);
      return [
        id,
        {
          enabled: reason === null,
          busy,
          active: busy || activeAction === id,
          reason,
          // A key that does nothing is not printed on the button (ui-design §4.1).
          hotkey: reason === null ? catalog.entry(id).hotkey : null,
          badge: id === 'recap' && recapReady ? 'recap-ready' : null,
        },
      ];
    });
    return Object.fromEntries(entries) as Record<DockActionId, DockActionVM>;
  }

  /** The one status line of a page nothing of ours runs on: the master switch in its own words, an outdated build as its error reads. */
  /** The page's own warning, a state (the ring) with its title and body; null — none. */
  function hostNoticeOf(situation: Situation): NonNullable<DockVM['notice']> | null {
    const notice = situation.hostNotice ?? null;
    return notice === null ? null : { ...errorVm({ code: notice.code }, ws.ports.i18n), tone: 'state' };
  }

  function noticeOf(pageOff: NonNullable<Situation['pageOff']>): NonNullable<DockVM['notice']> {
    const view = errorVm(pageOff.error, ws.ports.i18n);
    return pageOff.why === 'disabled' ? { ...view, title: ws.ports.i18n.t('dock.status.pageOff'), body: '', tone: 'state' } : { ...view, tone: 'state' };
  }

  /**
   * The owner's `insertion` switch of the page is off: parts are copy-only, and one line over the result says why, in
   * the switch's own words (2026-10-22). Other copy-only reasons have a status banner of their own.
   */
  function insertOffOf(situation: Situation): NonNullable<DockVM['insertOff']> | null {
    const block = situation.copyOnly;
    if (block === null || block.reason !== 'feature-disabled' || situation.pageOff !== null || situation.statusError !== null) return null;
    const { i18n } = ws.ports;
    const reason = block.view === undefined ? i18n.t('dock.reason.featureDisabled') : i18n.text(block.view.text);
    return { ...errorVm({ code: block.code }, i18n), title: i18n.t('dock.status.insertOff', { reason }), body: i18n.t('dock.status.insertOffBody'), tone: 'state' };
  }

  /** «Нет персоны»: the catalog's active personas for the open chat's page, picked right in the dock (2026-10-22). */
  function personaChoicesOf(situation: Situation): NonNullable<DockVM['personaChoices']> {
    const catalog = ws.env.catalog;
    if (situation.status !== 'no-persona' || situation.pageId === undefined || catalog.s !== 'ready') return [];
    const pageHandle = dockPageHandle(situation.pageId);
    return catalog.value.personas
      .filter((persona) => persona.status === 'active')
      .map((persona) => ({ key: persona.key, label: persona.displayName, choose: { type: 'ChoosePersona', pageHandle, personaKey: persona.key } as const }));
  }

  /**
   * 1.47.0: the Voice chip — only where the page has voice notes (its `voice` and the hub's lane: a voice profile, the
   * provider, the allowlist); elsewhere no chip at all, as the old Fansly extension hid its 🎙. A take that renders or a
   * script being written makes it busy; a take that got ready while the studio was closed puts its dot on it.
   */
  function panels(situation: Situation, handle: string | null, sheet: ReturnType<AiWorkspace['sheet']>): Record<string, DockActionVM & { readonly action: UiActionOf<'ShowVoice'> | null }> {
    const { chat, ready } = situation;
    if (chat === null || ready === null || handle === null || situation.off !== null) return {};
    if (!ws.admitted(situation.host, ready, 'voice', 'generate').usable) return {};
    const open = sheet?.kind === 'voice';
    const chip = ws.voice.chip(chat.key, ready.page.pageId, chat.conversationRef);
    return {
      voice: {
        enabled: true,
        busy: chip.busy,
        active: open,
        reason: null,
        hotkey: null,
        badge: chip.ready && !open ? 'voice-ready' : null,
        action: { type: 'ShowVoice', targetHandle: handle, open: !open },
      },
    };
  }

  /** UI-010: a recap of this chat can be opened at once (a local copy, or the hub's status line once the chat settled). */
  function hasRecapCopy(ready: NonNullable<Situation['ready']>): boolean {
    return ws.recaps.hasAny(ws.recapOwner(ready), flagUsable(ready.bootstrap, ready.page.pageId, 'recap'));
  }

  /** The sheet of a click whose start is still being gathered: the feature and the fan, the context stage, nothing to act on yet. */
  function startingVm(pending: Starting, targetName: string | null): ResultVM {
    return {
      opId: pending.id,
      feature: pending.feature,
      surface: 'dock',
      state: 'admitted',
      startedAt: pending.at,
      phase: startingPhaseVm(pending.at),
      streamText: null,
      parts: null,
      variants: null,
      meta: [],
      splitRequested: ws.split(),
      targetName,
      draftNotSent: false,
      sendProgress: null,
      error: null,
      errorActions: [],
      stale: null,
      toneUsed: null,
      canRegenerate: false,
      regenerateReason: null,
      confirm: null,
      fix: null,
      unparsed: false,
      cachedAt: null,
      expanded: false,
      debug: null,
    };
  }

  /** A generation started from here counts its stage line from the person's click, as its starting sheet did. */
  function fromClick(result: ResultVM): ResultVM {
    const at = clickedAt.get(result.opId);
    return at === undefined ? result : { ...result, startedAt: at, phase: result.phase === null ? null : { ...result.phase, startedAt: at } };
  }

  function build(): DockVM {
    const { catalog } = ws.ports;
    const situation = ws.situation();
    const { chat } = situation;
    const settings = ws.env.settings?.settings ?? null;
    const running = chat === null ? null : ws.running(chat.key);
    const pending = chat === null ? null : (starting.get(chat.key) ?? null);
    // A click whose start is still being gathered has the sheet until its operation, a refusal or an error takes it.
    const sheet = chat === null || pending?.sheet === true ? null : ws.sheet(chat.key);
    const shown = sheet !== null && sheet.kind === 'draft' ? ws.ops.get(sheet.opId) : null;
    // A canceled generation leaves no sheet; a result of a draft feature is the sheet.
    const result =
      pending?.sheet === true
        ? startingVm(pending, situation.fanName)
        : shown !== null && shown.view.state !== 'canceled'
          ? fromClick(resultVm(ws, shown, { regenerate: { type: 'Regenerate', operationId: shown.view.opId } }))
          : null;
    const activeAction: DockActionId | null = result !== null ? policyOf(result.feature).dockAction : sheet?.kind === 'recap' ? 'recap' : null;
    const generating = running !== null || pending !== null;
    const lockReason = ws.offReason(situation) ?? (generating ? catalog.reason('locked-during-generation') : null);
    const quota = situation.quota;
    const remaining = quota?.remainingRequestsToday ?? null;
    const low = remaining !== null && remaining <= QUOTA_LOW_AT;
    const elsewhere = ws.ops
      .all()
      .filter((record) => record.own && !isTerminalOpState(record.view.state) && (chat === null || chatKeyOf(record.view.target.chat) !== chat.key))
      .map((record) => runningVm(ws, { opId: record.view.opId, feature: record.view.feature, chat: record.view.target.chat, fanLabel: null, startedAt: record.view.startedAt, inThisTab: true }));
    const contract = situation.host.contract;
    const broken = contractBroken(contract);
    const handle = chat !== null && situation.ready !== null ? chat.handle : null;
    const actionVms = actions(situation, running, pending, activeAction);
    const mode = situation.copyOnly === null ? 'insert' : 'copy-only';
    const composer = situation.host.composer;
    const focusPart = partFocus.next(result, mode, composer, chat !== null && composer !== null && chatKeyOf(composer.chat) === chat.key);
    return {
      view: viewOf(ws, situation),
      // A conversation the page never named past the grace shows the strip, all off, and why (audit 2026-10-20 №15).
      // A site that shows nothing on an unbound account (Telegram spec §2) hides the dock until the page is known.
      visible: (chat !== null || situation.unidentified === true) && (ws.ports.dockOnlyWhenBound !== true || situation.bound === true),
      mode,
      status: situation.status,
      statusError: situation.statusError === null ? null : errorVm(situation.statusError, ws.ports.i18n),
      // The owner switched ChatGoose off, or this build is too old for the hub: one line, in place of an error card after a click.
      // Else the page's own warning about the open chat (Telegram spec §4.3, §4.4), a line the person passes.
      notice: chat === null ? null : situation.pageOff !== null ? noticeOf(situation.pageOff) : hostNoticeOf(situation),
      targetHandle: handle,
      persona: situation.persona?.status === 'ok' && situation.persona.label !== null && situation.pageName !== null ? { label: situation.persona.label, pageName: situation.pageName } : null,
      personaChoices: personaChoicesOf(situation),
      insertOff: insertOffOf(situation),
      mark: situation.off !== null ? 'faint' : 'normal',
      // UI-031: silence is the norm — the quota shows only when it is low or gone.
      quota: quota !== null && low ? { remaining, low: remaining !== 0, resetsAt: quota.resetsAt } : null,
      // `ai-limit-v1`: the person's own daily AI limit, always in sight while one is set (the owner, 2026-10-31).
      aiLimit: aiLimitVm(ws.env.aiLimit(ws.ports.clock.now())),
      options: {
        tone: chat === null ? null : ws.tone(chat.key),
        // The site's tones (Telegram: no selling tone), else every one.
        tones: ws.ports.tones ?? TONES,
        // The tab's own Split until its own click or a reload; a new tab starts from «Split по умолчанию» (2026-10-22).
        split: ws.split(),
        locked: generating,
        toneReason: lockReason,
        splitReason: lockReason,
        toneHotkey: catalog.entry('tone').hotkey,
        splitHotkey: catalog.entry('split').hotkey,
      },
      actions: actionVms,
      queue: ws.ports.queues?.strip?.() ?? null,
      // The bar's chips as data: what has a chip on this site, in the manifest's order (`dockChips`, domain/features/admission.ts).
      chips: dockChips(ws.ports.features, actionVms, handle, (action) => catalog.entry(action).hotkey, panels(situation, handle, sheet), { ...ONLINE_CHIP(ws.ports.online?.count() ?? null), ...QUEUES_CHIP(ws.ports.queues?.count() ?? null), ...NEWCOMERS_CHIP(ws.ports.newcomers?.count()) }),
      result,
      focusPart,
      analysis: sheet?.kind === 'recap' ? 'recap' : null,
      voice: sheet?.kind === 'voice',
      refusal: sheet?.kind === 'refusal' ? refusalVm(ws, sheet.refusal) : null,
      runningElsewhere: elsewhere,
      statusWords: situation.status === 'loading-chat' && chat !== null,
      hints: settings?.ui.hints ?? true,
      keysFooter: result !== null && footerOps.has(result.opId) && settings?.onboarding.keysFooter.dismissed !== true,
      resultStyle: settings?.ui.resultStyle ?? 'bare',
      // The palette's key is printed only where the site has the palette (R20 P7d).
      paletteHotkey: featurePresent(ws.ports.features, 'palette') ? catalog.entry('palette').hotkey : null,
      debug: settings?.debug.enabled === true ? { renderTrace: settings.debug.renderTrace, contract: `${contract.build ?? '?'} · ${broken ? 'partial' : 'ok'}` } : null,
    };
  }

  // ── actions ──────────────────────────────────────────────────────────────

  /** The open chat, when the handle names it; otherwise the click was for a chat that is gone. */
  function chatOf(handle: string): NonNullable<Situation['chat']> | null {
    const chat = ws.situation().chat;
    return chat !== null && chat.handle === handle ? chat : null;
  }

  async function generate(action: UiActionOf<'Generate'>, cause: CauseKind, regenerateOf?: OpRecord): Promise<ActionReceipt> {
    const chat = regenerateOf === undefined ? chatOf(action.targetHandle) : ws.situation().chat;
    if (chat === null) return refused(ws, action.type, { code: 'CG-CONTEXT-CHANGED' });
    const running = ws.running(chat.key);
    // AI-127: a repeated click on the running feature brings its sheet back; nothing new is started. A Fix that
    // writes by itself has no sheet to bring: the click does nothing, as in the old extension (X68).
    if (running !== null && regenerateOf === undefined && policyOf(running.view.feature).dockAction === policyOf(action.feature).dockAction) {
      if (!autoFix.has(running.view.opId)) ws.setSheet(chat.key, { kind: 'draft', opId: running.view.opId });
      return done(action.type, 'noop', { opId: running.view.opId });
    }
    // The click's start is still being gathered: this one is that start's click again.
    if (starting.has(chat.key)) return done(action.type, 'noop');
    // What the field held at the click: an answer the person waited for over it may take the focus (X44).
    const composerAtClick = ws.situation().host.composer;
    // The click answers at once: its sheet opens (the person's Fix has none, X68) and its button is busy while the start
    // is gathered; on ChatSpace that is the open chat's read, up to a second.
    const click: Starting = { id: ws.ports.ids.uuid(), feature: action.feature, at: ws.ports.clock.now(), sheet: action.feature !== 'fix' || regenerateOf !== undefined };
    starting.set(chat.key, click);
    ws.bump();
    let result: StartResult;
    try {
      result = await ws.startFeature({
        feature: action.feature,
        surface: 'dock',
        options: action.options,
        cause,
        ...(regenerateOf === undefined ? {} : { regenerateOf, force: true }),
      });
    } finally {
      if (starting.get(chat.key) === click) starting.delete(chat.key);
      ws.bump();
    }
    switch (result.kind) {
      case 'started': {
        if (!result.reopened) {
          clickedAt.set(result.opId, click.at);
          partFocus.started(result.opId, composerAtClick !== null && chatKeyOf(composerAtClick.chat) === chat.key ? composerAtClick : null);
        }
        // X68: the person's Fix shows nothing while it runs; its result goes into the field when it is done.
        if (action.feature === 'fix' && regenerateOf === undefined) {
          autoFix.set(result.opId, cause);
          ws.setSheet(chat.key, null);
          const record = ws.ops.get(result.opId);
          // The same Fix of the same draft, already done (reopened): its result goes in now.
          if (record !== null && isTerminalOpState(record.view.state)) void fixOver(record);
        } else ws.setSheet(chat.key, { kind: 'draft', opId: result.opId });
        return done(action.type, result.reopened ? 'noop' : 'started', { opId: result.opId });
      }
      case 'refused':
        ws.showRefusal(chat.key, result.refusal);
        return refused(
          ws,
          action.type,
          result.refusal.error,
          result.refusal.running.map((summary) => runningVm(ws, summary)),
        );
      case 'failed':
        // «Повторить» repeats this very start: «Ещё раз» of the same operation, or the same Generate (X45).
        ws.startFailed(chat.key, action.feature, result.error, regenerateOf === undefined ? action : { type: 'Regenerate', operationId: regenerateOf.view.opId });
        return refused(ws, action.type, result.error);
    }
  }

  async function writeOutcome(type: UiAction['type'], opId: string, write: ReturnType<AiWorkspace['inserts']['insertPart']>): Promise<ActionReceipt> {
    const outcome = await write;
    switch (outcome.kind) {
      case 'applied':
        return done(type, 'done', { opId });
      case 'needs-confirm':
        return done(type, 'needs-confirm', { opId });
      case 'canceled':
        return done(type, 'noop', { opId });
      case 'busy':
        // A write of this operation is already on its way (a double click): this one changed nothing.
        return done(type, 'noop', { opId });
      case 'failed':
        return refused(ws, type, outcome.error);
    }
  }

  async function savePreference(action: UiActionOf<'SetPreference' | 'ChoosePersona'>, patch: Parameters<AiWorkspace['env']['patchSettings']>[0]): Promise<ActionReceipt> {
    const answer = await ws.env.patchSettings(patch);
    return answer.ok ? done(action.type, 'done', { revision: answer.payload.revision }) : refused(ws, action.type, answer.error);
  }

  /**
   * The operation an action names, when it is the dock's to act on: known to
   * this tab and of the open chat's surfaces. A preview's or «Новые»'s
   * operation — or one this tab does not know — is not: the router asks the
   * next controller (R12's).
   */
  function own(opId: string): OpRecord | null {
    const record = ws.ops.get(opId);
    return record !== null && isOwnSurface(record.view.surface) ? record : null;
  }

  /**
   * The same, and a board's result the dock shows in its own chat (§6.5): its
   * parts are inserted, copied, expanded and hidden from here — while no
   * card shows it. «Ещё раз» and Fix's replacement stay with `own`: a new
   * answer for the open chat is the strip's buttons.
   */
  function shown(opId: string): OpRecord | null {
    const record = ws.ops.get(opId);
    return record !== null && ws.answersFor(record) ? record : null;
  }

  const handlers: ActionHandlers = {
    Generate: (action, cause) => (isDraftFeature(action.feature) ? generate(action, cause) : null),
    Regenerate(action, cause) {
      const record = own(action.operationId);
      if (record === null || !isDraftFeature(record.view.feature)) return null;
      const chat = ws.situation().chat;
      // «Ещё раз» belongs to the chat of its result.
      if (chat === null || chat.key !== chatKeyOf(record.view.target.chat)) return Promise.resolve(refused(ws, action.type, { code: 'CG-CONTEXT-CHANGED' }));
      return generate({ type: 'Generate', targetHandle: chat.handle, feature: record.view.feature, options: {} }, cause, record).then((receipt) => ({ ...receipt, type: action.type }));
    },
    // ⌘. / «Отменить»: explicit only; the terminal view follows as an event. A cancel is by id whatever the
    // surface: «Идут сейчас» lists runs of other tabs and surfaces, and the background ends any of them the same way.
    CancelGeneration: (action) => ws.ops.cancel(action.operationId).then((answer) => (answer.ok ? done(action.type, 'done', { opId: action.operationId }) : refused(ws, action.type, answer.error))),
    HideResult(action) {
      const chat = ws.situation().chat;
      const sheet = chat === null ? null : ws.sheet(chat.key);
      if (chat === null || sheet === null) return null;
      // A board's result that a card shows as well is hidden on that card, by that card's own «Скрыть».
      const record = ws.ops.get(action.operationId);
      const mine =
        (sheet.kind === 'draft' && sheet.opId === action.operationId && (record === null || ws.answersFor(record))) ||
        (sheet.kind === 'refusal' && sheet.refusal.running.some((running) => running.opId === action.operationId));
      if (!mine) return null;
      // A generation that runs is never hidden (2026-10-22): its finished answer would then show nowhere — the «AI готово»
      // toast is not said for the open chat. «Скрыть» is not offered while it runs; Esc passes it by.
      if (sheet.kind === 'draft' && record !== null && !isTerminalOpState(record.view.state)) return Promise.resolve(done(action.type, 'noop'));
      // «Скрыть» keeps the result: the same click with the same parameters opens it again (AI-128).
      ws.setSheet(chat.key, null);
      return Promise.resolve(done(action.type));
    },
    ExpandResult(action) {
      const record = shown(action.operationId);
      if (record === null || !isDraftFeature(record.view.feature)) return null;
      ws.setExpanded(action.operationId, action.expanded);
      return Promise.resolve(done(action.type, action.expanded ? 'opened' : 'done'));
    },
    SetTone(action) {
      const chat = chatOf(action.targetHandle);
      if (chat === null) return Promise.resolve(refused(ws, action.type, { code: 'CG-CONTEXT-CHANGED' }));
      // AI-009: the options are frozen while a generation runs here.
      if (ws.running(chat.key) !== null) return Promise.resolve(done(action.type, 'noop'));
      ws.setTone(chat.key, toggleTone(ws.tone(chat.key), action.tone));
      return Promise.resolve(done(action.type));
    },
    InsertPart(action, cause) {
      if (shown(action.operationId) === null) return null;
      return writeOutcome(action.type, action.operationId, ws.inserts.insertPart(action.operationId, action.variant === undefined ? { index: action.part } : { variant: action.variant, index: action.part }, cause));
    },
    ReplaceMyDraft(action, cause) {
      if (own(action.operationId) === null) return null;
      return writeOutcome(action.type, action.operationId, ws.inserts.replaceMyDraft(action.operationId, action.part, cause));
    },
    RestoreMyDraft(action, cause) {
      if (own(action.operationId) === null) return null;
      return writeOutcome(action.type, action.operationId, ws.inserts.restoreMyDraft(action.operationId, cause));
    },
    AnswerConfirm(action, cause) {
      const pending = ws.ops.all().find((record) => ws.inserts.confirmation(record.view.opId)?.confirmationId === action.confirmationId);
      if (pending === undefined) return null;
      return writeOutcome(action.type, pending.view.opId, ws.inserts.answerConfirm(action.confirmationId, action.choice, cause));
    },
    Copy(action) {
      // A part of a preview's operation, or a handle that names nothing here, is not the dock's to copy.
      if (!ws.holds(action.artifactHandle)) return null;
      return ws.copy(action.artifactHandle).then((copied) => (copied.ok ? done(action.type) : refused(ws, action.type, copied.error)));
    },
    SetSplit(action) {
      const chat = ws.situation().chat;
      // AI-009: Split is frozen while a generation runs in the open chat.
      if (chat !== null && ws.running(chat.key) !== null) return Promise.resolve(done(action.type, 'noop'));
      ws.setSplit(action.split);
      return Promise.resolve(done(action.type));
    },
    SetRecap(action, cause) {
      const chat = ws.situation().chat;
      if (chat === null) return Promise.resolve(done(action.type, 'noop'));
      const record = action.again === undefined ? null : own(action.again);
      // The head's tick asks its answer again with the new tick, as «Ещё раз» would, under the same click.
      if (record !== null && (chat.key !== chatKeyOf(record.view.target.chat) || record.view.feature !== action.feature || !isTerminalOpState(record.view.state))) return Promise.resolve(done(action.type, 'noop'));
      ws.setRecapOn(chat.key, action.feature, action.on);
      if (record === null) return Promise.resolve(done(action.type));
      return generate({ type: 'Generate', targetHandle: chat.handle, feature: record.view.feature, options: {} }, cause, record).then((receipt) => ({ ...receipt, type: action.type }));
    },
    ChoosePersona(action) {
      const situation = ws.situation();
      // Only the open chat's page, from the dock's «Нет персоны»; the settings page handles its own.
      if (situation.pageId === undefined || action.pageHandle !== dockPageHandle(situation.pageId)) return null;
      const pageId = situation.pageId;
      const catalog = ws.env.catalog;
      const persona = catalog.s === 'ready' ? catalog.value.personas.find((entry) => entry.key === action.personaKey && entry.status === 'active') : undefined;
      if (persona === undefined) return Promise.resolve(refused(ws, action.type, { code: 'CG-PERSONA-UNAVAILABLE' }));
      // The settings page's own write: a reference, never a prompt body (§8.2).
      return savePreference(action, { personas: { byPageId: { [String(pageId)]: { key: persona.key, definitionId: persona.definitionId } } } });
    },
    SetPreference(action) {
      // The settings' «Split по умолчанию», and a preview's own Split: stored. The dock's bar switches its own (SetSplit).
      if (action.key === 'generation.split') {
        const chat = ws.situation().chat;
        // AI-009: Split is frozen while a generation runs in the open chat.
        if (chat !== null && ws.running(chat.key) !== null) return Promise.resolve(done(action.type, 'noop'));
        return savePreference(action, { generation: { split: action.value } });
      }
      if (action.key === 'onboarding.keysFooter.dismissed') {
        const shown = ws.env.settings?.settings.onboarding.keysFooter.shown ?? 0;
        return savePreference(action, { onboarding: { keysFooter: { shown, dismissed: action.value } } });
      }
      return null;
    },
    DismissQueueNudge(action) {
      ws.ports.queues?.dismissNudge?.();
      return Promise.resolve(done(action.type));
    },
    ReloadView(action) {
      if (action.selector.of !== 'dock') return null;
      ws.env.reload();
      ws.recaps.retryFailedStatuses();
      return Promise.resolve(done(action.type));
    },
  };

  // «Онлайн N»: a new number draws the bar again; the open chat's page is read soon after it changed.
  const offOnline = ws.ports.online?.subscribe(() => ws.bump()) ?? null;
  const offQueues = ws.ports.queues?.subscribe(() => ws.bump()) ?? null;
  const offNewcomers = ws.ports.newcomers?.subscribe(() => ws.bump()) ?? null;
  let onlinePage: number | null = null;
  const offOnlinePage = ws.subscribe(() => {
    // The page the counts read, known once the chat is ready (ChatSpace names the page before it has the chat's window).
    const page = ws.situation().ready?.target.binding.pageId ?? null;
    if (page === onlinePage) return;
    onlinePage = page;
    ws.ports.online?.touch?.();
    ws.ports.queues?.touch?.();
  });
  return createSurface(ws, {
    kinds: ['dock'],
    build,
    handlers,
    dispose: () => {
      offOps();
      offOnline?.();
      offQueues?.();
      offNewcomers?.();
      offOnlinePage();
    },
  });
}
