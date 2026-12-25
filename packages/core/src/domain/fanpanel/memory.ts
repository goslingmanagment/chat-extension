// «Память» of the fan panel (Chat Memory week 2): the hub's card of the person across pages as the panel shows it.
// Pure. Pages most paid first; suggestions with why Hub thinks so and the person's «Да» / «Нет»; facts by kind, an empty
// kind said as «не знаю» (the roadmap's rule: where the chat says nothing, the card says so instead of guessing).
// Chat Memory week 4: the customs, open first. Since products package R5 they are Workboard's orders, said in
// Workboard's words (`@hub/look`): the step, who has it, the deadline; «Отдан» when the board lets the person press it;
// the order's card in Workboard. «Записать кастом» and «Спросить» open Workboard's own windows over the site.

import { customDeadlineWords, customLeaderWords } from '@hub/look';
import { PLATFORM_TITLES } from '@cg/contracts/hosts';
import { CUSTOM_ORDER_CODE } from '@cg/contracts/report-board';
import { FAN_CUSTOM_STATES, FAN_FACT_KINDS, type FanCard, type FanCardCustom, type FanCardPage } from '@cg/contracts/hub';
import { type FanCustomStepVM, type FanCustomVM, type FanMemoryCustomsVM, type FanMemoryFactVM, type FanMemoryPageVM, type FanMemorySuggestionVM, type FanMemoryVM, type Msg, type UiAction } from '@cg/contracts/vm';

/** Every page of the person as the panel shows it. */
export function memoryPage(page: FanCardPage): FanMemoryPageVM {
  return {
    pageLabel: page.pageLabel,
    model: page.modelName,
    mine: page.granted,
    alias: page.alias,
    spent: page.spentMills,
    last30: Object.values(page.last30Mills).reduce((sum, mills) => sum + mills, 0),
    subscribed: page.subscribed,
  };
}

/** Why Hub suggests the pair, in the person's words. */
export function suggestionWhy(suggestion: FanCard['suggestions'][number]): Msg {
  const shared = suggestion.shared;
  switch (suggestion.reason) {
    case 'same_alias':
      return { key: 'fanPanel.memory.why.alias', params: { shared, on: suggestion.sharedOn ?? '' } };
    case 'same_username':
      return { key: 'fanPanel.memory.why.username', params: { shared, platform: PLATFORM_TITLES[suggestion.platform] ?? suggestion.platform } };
    case 'replaced_account':
      return { key: 'fanPanel.memory.why.replaced', params: { shared } };
    default:
      return { key: 'fanPanel.memory.why.other', params: { shared } };
  }
}

export interface MemoryInput {
  readonly card: FanCard;
  /** Decisions and fact changes on their way: `link:<platform>:<fanRef>`, `fact:<id>`. */
  readonly busy: ReadonlySet<string>;
  /** The chat of a fact's page in this tab, to open; null — not in this tab, or the one open now. */
  readonly openOf: (pageLabel: string) => UiAction | null;
  /** The hub serves customs (`fan-customs-v1`). */
  readonly customs?: boolean;
  /** This tab opens Workboard's windows over the site (package R5): «Записать кастом», «Спросить». */
  readonly forms?: boolean;
  /** The order whose «Отдан» is being asked about now (round 2, N7); null — none. */
  readonly asking?: number | null;
}

const OPEN_CUSTOM: readonly string[] = ['ordered', 'paid'];

/** The order's real step as the hub names it («У модели», «Снят»), since when; null from a hub before it. */
export function customStep(custom: { readonly stepLabel?: string | undefined; readonly stepAt?: string | undefined }): FanCustomStepVM | null {
  if (custom.stepLabel === undefined || custom.stepLabel.trim() === '') return null;
  return { label: custom.stepLabel, at: custom.stepAt ?? null };
}

/**
 * «Кастомы» of the card, as Workboard says them (products package R5): `busy` keys are `custom:<id>` («Отдан» on its
 * way). `forms` — this tab can open Workboard's form and question window over the site.
 */
/** Workboard's state where «Отдан» is the order's next step (its card shows it as the main button only there). */
const GIVEN_FROM = 'shot';

export function customsModel(card: FanCard, busy: ReadonlySet<string>, forms: boolean, asking: number | null = null): FanMemoryCustomsVM {
  const custom = (item: FanCardCustom): FanCustomVM => {
    const state = (FAN_CUSTOM_STATES as readonly string[]).includes(item.state) ? (item.state as FanCustomVM['state']) : null;
    const code = item.code !== undefined && CUSTOM_ORDER_CODE.test(item.code) ? item.code : null;
    const deadline = item.deadlineOn === undefined || item.orderState === undefined ? null : customDeadlineWords({ deadlineOn: item.deadlineOn, overdueDays: item.overdueDays ?? null, state: item.orderState }, card.serverNow);
    return {
      id: item.id,
      description: item.description,
      pageLabel: item.pageLabel,
      state,
      price: item.priceMills,
      paidAt: item.paidAt,
      deliveredAt: item.deliveredAt,
      createdBy: item.createdBy,
      createdAt: item.createdAt,
      code,
      step: customStep(item),
      leader: item.leader === undefined ? null : customLeaderWords(item.leader),
      deadline,
      give: code !== null && item.granted && item.mayGive === true && item.orderState === GIVEN_FROM ? { type: 'GiveFanCustom', customId: item.id, code } : null,
      giveAsk:
        code !== null && asking === item.id && item.granted && item.mayGive === true && item.orderState === GIVEN_FROM
          ? { yes: { type: 'ConfirmGiveFanCustom', customId: item.id, code }, no: { type: 'CancelGiveFanCustom', customId: item.id } }
          : null,
      open: code === null ? null : { type: 'OpenWorkboardCustom', code },
      busy: busy.has(`custom:${String(item.id)}`),
    };
  };
  const items = card.customs ?? [];
  // The open first, as the hub sends them; the ended after.
  const ordered = [...items.filter((item) => OPEN_CUSTOM.includes(item.state)), ...items.filter((item) => !OPEN_CUSTOM.includes(item.state))];
  const asked = card.pages.find((page) => page.pageLabel === card.pageLabel);
  const offered = forms && (asked === undefined || asked.granted);
  return { items: ordered.map(custom), record: offered ? { record: { type: 'RecordFanCustom', fanRef: card.fanRef }, ask: { type: 'AskAboutFan', fanRef: card.fanRef } } : null };
}

function contactModel(card: FanCard, contact: NonNullable<FanCard['contact']>): NonNullable<FanMemoryVM['contact']> {
  const who: Msg = !contact.held ? { key: 'fanPanel.contact.free' } : contact.mine ? { key: 'fanPanel.contact.mine' } :
    contact.holder === null ? { key: 'fanPanel.contact.team' } : { key: 'fanPanel.contact.held', params: { name: contact.holder } };
  const restriction = contact.restriction;
  const rule: Msg | null = restriction === null ? null : restriction === 'stop' ? { key: 'fanPanel.contact.stop' } :
    restriction === 'initiative' ? { key: 'fanPanel.contact.initiative' } : restriction === 'pause' ? { key: 'fanPanel.contact.pause' } : { key: 'fanPanel.contact.restricted' };
  return { who, rule, reminder: contact.remindOn, team: contact.teamDay, open: { type: 'OpenWorkboardContact', fanRef: card.fanRef } };
}

export function memoryModel({ card, busy, openOf, customs, forms, asking }: MemoryInput): Omit<FanMemoryVM, 'view' | 'error'> {
  const suggestions: FanMemorySuggestionVM[] = card.suggestions.map((suggestion) => {
    const key = `link:${suggestion.platform}:${suggestion.fanRef}`;
    const decide = (decision: 'same' | 'different'): UiAction => ({ type: 'DecideFanLink', otherPlatform: suggestion.platform, otherFanRef: suggestion.fanRef, decision });
    return {
      key,
      platform: suggestion.platform,
      name: suggestion.displayName,
      username: suggestion.username,
      gone: suggestion.gone,
      linkedBy: null,
      why: suggestionWhy(suggestion),
      pages: [...suggestion.pages].sort((a, b) => b.spentMills - a.spentMills).map(memoryPage),
      same: decide('same'),
      different: decide('different'),
      busy: busy.has(key),
    };
  });
  const facts = FAN_FACT_KINDS.map((kind) => ({
    kind,
    items: card.facts
      .filter((fact) => fact.kind === kind)
      .map(
        (fact): FanMemoryFactVM => ({
          id: fact.id,
          text: fact.text,
          pageLabel: fact.pageLabel,
          at: fact.messageAt,
          author: fact.source === 'chatter' ? fact.author : null,
          mine: fact.granted,
          open: fact.granted ? openOf(fact.pageLabel) : null,
          remove: fact.granted ? { type: 'ChangeFanFact', factId: fact.id, action: 'delete' } : null,
          correctable: fact.granted,
          busy: busy.has(`fact:${String(fact.id)}`),
          quote: fact.quote === undefined || fact.quote === null ? null : { text: fact.quote.text, fromFan: fact.quote.from === 'fan', at: fact.quote.at, media: fact.quote.media },
        }),
      ),
  }));
  return {
    fanRef: card.fanRef,
    ...(card.contact === undefined ? {} : { contact: contactModel(card, card.contact) }),
    accounts: card.accounts.map((account) => ({ key: `${account.platform}:${account.fanRef}`, platform: account.platform, name: account.displayName, username: account.username, gone: account.gone, linkedBy: account.linkedBy })),
    pages: [...card.pages].sort((a, b) => b.spentMills - a.spentMills).map(memoryPage),
    suggestions,
    facts,
    ...(customs === true ? { customs: customsModel(card, busy, forms === true, asking ?? null) } : {}),
  };
}
