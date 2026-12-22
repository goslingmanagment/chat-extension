// The i18n key catalog (architecture.md §9.7): every user-visible string has a
// typed key; the `ru` (default) and `en` catalogs in core/domain/i18n must
// carry exactly these keys (a missing or extra key is a type error there and
// a failing parity test). Texts never live here, only their names. The CG
// registry texts are not listed: their keys are derived from the code
// (`CG-QUOTA-DAILY` → `cg.quotaDaily.title` / `.body`), so a new code gets
// its keys with no edit here. No imports: errors.ts builds `I18nKey` from
// this module, and the reverse edge would be a cycle.

/** Catalog locales; `ru` is the default (§9.7). The `system` setting resolves to one of them. */
export const LOCALES = ['ru', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ru';

/**
 * Plural categories each locale's catalog must spell out: what
 * `Intl.PluralRules(locale).resolvedOptions().pluralCategories` reports
 * (integers and fractions together, so Russian needs `other` too).
 */
export const PLURAL_CATEGORIES = {
  ru: ['one', 'few', 'many', 'other'],
  en: ['one', 'other'],
} as const satisfies Record<Locale, readonly Intl.LDMLPluralRule[]>;

/** A plural message: one form per category of the locale; the count is the `{n}` parameter. */
export type PluralMessage<L extends Locale> = { readonly [C in (typeof PLURAL_CATEGORIES)[L][number]]: string };

/** Plain messages; `{name}` marks a parameter. */
export const UI_TEXT_KEYS = [
  'status.details.tabs',
  'status.details.accountTabs',
  // 1.15.0 P14b2: local per-site diagnostics.
  'status.details.access',
  'status.details.accessValue',
  'status.details.noData',
  'status.details.yes',
  'status.details.no',
  'status.details.build',
  'status.details.anchors',
  'status.details.companion',
  'status.details.companionValue',
  'status.details.wordFilter',
  'status.details.session',
  'status.details.sessionValue',
  'status.details.headerNames',
  'status.details.mode',
  'status.details.background',
  'status.details.relay',
  'status.details.pacer',
  'status.details.pacerPending',
  'status.details.health',
  'status.details.observed',
  'status.details.freshness',
  'status.details.freshnessScope',
  'status.details.persisted',
  'status.details.memory',
  'status.details.freshnessValue',
  'debugPage.generation',

  // 1.15.0 P9a: optional-site activation and per-site status.
  'siteAccess.enable', 'siteAccess.disable', 'siteAccess.reload', 'siteAccess.waiting', 'siteAccess.reloaded', 'settings.status.site.title', 'settings.status.site.closed', 'settings.status.site.closedNote', 'settings.status.site.checking', 'settings.status.site.value', 'settings.status.site.checked', 'settings.status.site.notYetNote', 'settings.status.site.partial', 'settings.status.site.partialNote', 'settings.status.site.copyOnlyNote',
  'common.copy', 'common.copied', 'common.close', 'common.cancel', 'common.cancelOp', 'common.hide', 'common.again', 'common.retry',
  'common.copyCode', 'common.settings', 'common.openChat', 'common.refreshArchive', 'common.go', 'common.details', 'common.save', 'common.saving',
  'common.signIn', 'common.signOut', 'common.reloadTab', 'common.loading', 'common.empty', 'common.unknown', 'common.errorSource',
  'common.agoSuffix', 'common.dataAsOf', 'common.dataAsOfCap', 'common.archiveAsOf', 'common.coverage.complete', 'common.coverage.partial',
  'common.coverage.unknown', 'common.seconds', 'common.key.esc', 'common.age.now', 'common.age.minutes', 'common.age.hours', 'common.age.days',
  'common.money.plus', 'common.money.minus',
  'dock.label', 'dock.action.reply', 'dock.action.fix', 'dock.action.hi', 'dock.action.ping', 'dock.action.review',
  'dock.action.recap', 'dock.action.coach', 'dock.action.more', 'dock.action.tooltip', 'dock.action.unavailable', 'dock.action.busy',
  'dock.action.moreTooltip', 'dock.action.moreUnavailable', 'dock.badge.recapReady', 'dock.reason.quotaZero', 'dock.reason.notSignedIn',
  'dock.reason.hubDown', 'dock.reason.chatLoading', 'dock.reason.reloadNeeded', 'dock.reason.claimedBy', 'dock.reason.coachBusy',
  'dock.reason.noBinding', 'dock.reason.notGranted', 'dock.reason.noPersona', 'dock.reason.featureDisabled', 'dock.reason.chatBusy',
  'dock.reason.needsDraft', 'dock.reason.noHistory', 'dock.reason.hiGate', 'dock.reason.hiGreeted', 'dock.reason.pingGate', 'dock.reason.pingFew', 'dock.reason.language', 'dock.reason.fanBlocked',
  'dock.reason.fanUnknown', 'dock.reason.conversationUnknown', 'dock.reason.overlayOpen', 'dock.reason.hostDegraded',
  'dock.reason.composerMissing', 'dock.reason.hostUnidentified',
  'dock.reason.lockedDuringGeneration', 'dock.reason.hotkeyReserved', 'dock.reason.keyInField', 'dock.reason.pageOff', 'dock.reason.hubNotReady',
  'dock.reason.platformUnsupported', 'dock.reason.clientOutdated', 'dock.reason.runtimeUnreachable', 'dock.option.tone',
  'dock.option.toneValue', 'dock.option.toneTooltip', 'dock.option.toneLocked', 'dock.option.toneUnavailable', 'dock.option.toneMenuTitle',
  'dock.tone.casual', 'dock.tone.flirty', 'dock.tone.upsell', 'dock.tone.spicy', 'dock.option.split',
  'dock.option.splitTooltip', 'dock.option.splitLocked', 'dock.option.splitUnavailable', 'dock.option.splitNotMessage',
  'dock.paletteHint.tooltip', 'dock.quota.low', 'dock.quota.zero', 'dock.quota.zeroTooltip',
  'dock.status.chatLoading', 'dock.status.pageOff', 'dock.helpRemoved', 'dock.fixRunning',
  // 2026-10-22: the copy-only line of the page's `insertion` switch; the persona picker of the «Нет персоны» banner.
  'dock.status.insertOff', 'dock.status.insertOffBody', 'dock.persona.menu',
  // 1.13.0 (decision X28): one sentence under a control's name in its hover hint — what the button does, in the chatter's own language.
  'dock.hint.reply', 'dock.hint.replyAs', 'dock.hint.fix', 'dock.hint.hi', 'dock.hint.ping', 'dock.hint.recap', 'dock.hint.coach',
  'dock.hint.tone.casual', 'dock.hint.tone.flirty', 'dock.hint.tone.upsell', 'dock.hint.tone.spicy', 'dock.hint.toneOff', 'dock.hint.split',
  'dock.hint.spenders', 'dock.hint.newcomers', 'dock.hint.online', 'dock.hint.queues',
  'result.label', 'result.own', 'result.meta.tone', 'result.meta.inserted', 'result.meta.onePart',
  'result.meta.forFan', 'result.meta.byYourDraft', 'result.meta.draftChanged', 'result.meta.failed', 'result.meta.notStarted', 'result.meta.unparsed',
  'result.meta.sentProgress', 'result.againTooltip', 'result.againBlocked', 'result.hideTooltip',
  'result.timerTooltip', 'result.stage.context',
  'result.stage.thinking', 'result.stage.writing', 'result.stage.retry503', 'result.stage.parsing', 'result.stage.saving',
  // 2026-10-22: «✨ Дополнить из чата» of «Заметки» (Fansly): the stage of its answer.
  'result.stage.fillForm', 'result.stale.title',
  'result.stale.body', 'result.keys.part',
  // 2026-10-22: Split was asked and one message came (the old Fansly extension's note).
  'result.splitOne.title', 'result.splitOne.body', 'result.draftPhotos',
  'result.keys.variant', 'result.keys.insert', 'result.keys.copy', 'result.keys.collapse', 'result.keys.hideTooltip',
  'result.expand', 'result.collapse', 'result.announce.stage', 'result.announce.canRetry',
  'part.aria', 'part.ariaSent', 'part.insert', 'part.insertTooltip', 'part.insertAgain', 'part.copyN', 'part.edit', 'part.editTooltip', 'part.revert', 'part.editAria', 'part.inserted', 'part.variant',
  'confirm.humanDraft', 'confirm.draftChanged', 'confirm.formatLoss', 'confirm.replace', 'confirm.append',
  'fix.yourText', 'fix.after', 'fix.afterInField', 'fix.replace', 'fix.replaced', 'fix.restore', 'fix.restoreExpired', 'fix.cannotCheck',
  'cg.retryIn', 'cg.quotaDaily.countdown', 'cg.hubUnavailable.banner', 'cg.hostContract.banner',
  'cg.authRequired.action', 'cg.personaUnassigned.page', 'cg.personaUnassigned.action',
  'cg.runtimeReloaded.action', 'cg.opTabLimit.listLabel', 'cg.claimBusy.named', 'cg.claimBusy.release',
  'cg.uiFailed.reload', 'cg.uiFailed.export', 'cg.recapSave.line', 'cg.recapSave.action', 'cg.recapSave.actionTooltip',
  'recap.lengthLabel', 'recap.short', 'recap.full', 'recap.copy', 'recap.refresh', 'recap.refreshTooltip', 'recap.openLast',
  'recap.madeAgo', 'recap.archiveComplete', 'recap.forFan',
  'recap.checking', 'recap.build.short', 'recap.build.full',
  // 1.20.0 (X47): the sections of the hub's fan profile and of a full Recap, named in the reader's language.
  'recap.section.dossier', 'recap.section.portrait', 'recap.section.stage', 'recap.section.communication', 'recap.section.money',
  'recap.section.openLoops', 'recap.section.strategy',
  // 2026-10-22: the short Recap's sections (the hub's WHO … NEXT MOVE), what it covers, a failed «Обновить» under the kept text.
  'recap.section.who', 'recap.section.spend', 'recap.section.triggers', 'recap.section.boundaries', 'recap.section.threads',
  'recap.section.nextMove', 'recap.newAfterSome', 'recap.coverage.window', 'result.notRefreshed',
  'review.copy', 'review.againTooltip', 'review.madeNow', 'review.section.verdict', 'review.section.money',
  'review.section.persona', 'review.section.mistakes', 'review.section.works', 'review.section.recommendations', 'review.example',
  'debug.label', 'debug.prompt', 'debug.gutter.cost', 'debug.gutter.ms', 'debug.stage.request', 'debug.stage.meta', 'debug.stage.firstChunk',
  'debug.stage.stream', 'debug.stage.parse', 'debug.stage.render', 'debug.total', 'debug.hubStages', 'debug.profilerAria',
  'spenders.title', 'spenders.boardLabel', 'spenders.period.label', 'spenders.period.lifetime', 'spenders.period.d30', 'spenders.period.month',
  'spenders.period.d7', 'spenders.period.today', 'spenders.search.placeholder', 'spenders.closeTooltip', 'spenders.filter.all',
  'spenders.filter.waiting', 'spenders.filter.new', 'spenders.filter.weWrote', 'spenders.filter.fanWrote', 'spenders.filter.history',
  'spenders.filter.noHistory', 'spenders.col.fan',
  'spenders.col.lastMessage', 'spenders.col.lifetime', 'spenders.col.lifetimeShort', 'spenders.col.weWrote',
  'spenders.tag.deleted',
  // 2026-11-12: the fans the page does not see — the row's words in place of the @handle and their card (the shared
  // catalog has OnlyFans' words, Fansly lays its own over them), «Ушедшие» of «Фильтр».
  'spenders.tag.blocked', 'spenders.tag.unchecked', 'spenders.gone.deletedHint', 'spenders.gone.blockedHint', 'spenders.gone.uncheckedHint',
  'spenders.gone.since', 'spenders.gone.filter', 'spenders.gone.show', 'spenders.gone.hide', 'spenders.gone.only', 'spenders.gone.hidden', 'spenders.gone.onlyOn',
  'spenders.ourPrefix', 'spenders.footerShown', 'spenders.shelfMore', 'spenders.empty', 'spenders.keys.row', 'spenders.resetFilters',
  'spenders.shelf.from', 'spenders.shelf.range', 'spenders.shelf.none', 'spenders.truncated', 'spenders.truncatedNoTotal', 'spenders.waitingLocal',
  'spenders.refresh', 'spenders.refreshTooltip',
  // 1.37.0 (X65): the border of the preview under the list.
  'spenders.previewSplit',
  // 1.38.0 (X67): the old extension's tier chips and shelf names, the fan's wait as a chip of the row, the filters' menu.
  'spenders.tiers', 'spenders.tier.whale', 'spenders.tier.top', 'spenders.tier.prime', 'spenders.tier.base', 'spenders.tier.low', 'spenders.tier.micro',
  'spenders.filter.menu',
  // 2026-10-22: the old Fansly board's chat chip of a row whose chat is not known yet.
  'spenders.chat.find', 'spenders.chat.findHint', 'spenders.chat.finding', 'spenders.chat.missing', 'spenders.chat.missingHint',
  'stats.title', 'stats.titleFull', 'stats.expand', 'stats.collapse', 'stats.today', 'stats.d7', 'stats.payers',
  'stats.avgCheck', 'stats.shelves', 'stats.colFans', 'stats.table.shelf',
  'stats.attention', 'stats.awaiting', 'stats.silent8to21', 'stats.silentOver21', 'stats.noData',
  'stats.chart.title', 'stats.chart.max', 'stats.chart.axisToday', 'stats.chart.dayTip', 'stats.tile.todaySub',
  'stats.tile.payersSub', 'stats.footer', 'stats.footerFull', 'stats.regionLabel', 'stats.shelf.untiered', 'stats.shelf.unattributed',
  // 1.26.0 (X55): a known zero of the period in words, as the rows and the fan panel say it.
  'stats.none',
  // 1.44.0: the board as a table — its columns, the groups of a sort, the batch's row; the statistics in the model's net,
  // a rail by default, «Кому написать».
  'spenders.col.waiting', 'spenders.col.spent', 'spenders.col.tier', 'spenders.noChat', 'spenders.sort.by', 'spenders.group.waiting',
  'spenders.group.waitingNote', 'spenders.group.rest', 'spenders.group.restNote', 'spenders.filter.silent8to21', 'spenders.filter.silentOver21',
  'spenders.batch.picked', 'spenders.batch.write', 'spenders.batch.unpick', 'spenders.batch.hint',
  'stats.open', 'stats.close', 'stats.netCap', 'stats.paid', 'stats.fee', 'stats.d7Same', 'stats.d7Change', 'stats.byTier', 'stats.colNet',
  'stats.show', 'stats.monthNote',
  'preview.label', 'preview.moneyIn', 'preview.meta', 'preview.metaFanUnknown', 'preview.metaOurUnknown', 'preview.closeAria', 'preview.notOpened',
  'preview.notOpenedTooltip', 'preview.notOpenedAfterSend', 'preview.notOpenedAfterSendTooltip', 'preview.readByCheck', 'preview.readByCheckTooltip', 'preview.archiveLag', 'preview.fanWroteNew', 'preview.feed.tip', 'preview.feed.bought', 'preview.feed.empty',
  'preview.feed.emptySubscribed', 'preview.feed.label', 'preview.feed.fanPrefix', 'preview.feed.deleted', 'preview.feed.automatic', 'preview.feed.priced',
  'preview.feed.notBought', 'preview.feed.older', 'preview.ping.segment', 'preview.ping.segmentNoDays', 'preview.ping.active', 'preview.ping.unknown',
  'preview.draft.placeholder', 'preview.draft.aria', 'preview.draft.send', 'preview.draft.sendTooltip', 'preview.draft.sendEmpty', 'preview.empty', 'preview.emptyNewcomers',
  // 1.37.0 (X65): the preview under the list — the neighbouring fans in its header, the row's last message while the archive has none.
  'preview.previousFan', 'preview.nextFan', 'preview.feed.lastOnly',
  // Whether the fan read our newest message, live from the site: under its bubble, or beside the header's ages.
  'preview.seen.read', 'preview.seen.readAt', 'preview.seen.unread',
  // 1.30.0 (X53): the media picker of a preview.
  'preview.media.button', 'preview.media.buttonTooltip', 'preview.media.label', 'preview.media.close', 'preview.media.all', 'preview.media.foldersMore',
  'preview.media.loading', 'preview.media.empty', 'preview.media.notReady', 'preview.media.fan.paid', 'preview.media.fan.unpaid',
  'preview.media.fan.free', 'preview.media.fanTip.paid', 'preview.media.fanTip.unpaid', 'preview.media.fanTip.free', 'preview.media.type.photo',
  'preview.media.type.video', 'preview.media.type.anim', 'preview.media.type.audio', 'preview.media.pickedAria', 'preview.media.preview', 'preview.media.locked',
  'preview.media.step.paid', 'preview.media.step.paidTooltip', 'preview.media.step.previewTooltip',
  'preview.media.slot.add', 'preview.media.slot.pickInGrid', 'preview.media.slot.free', 'preview.media.unpick', 'preview.media.price', 'preview.media.pricePlaceholder', 'preview.media.price.format',
  'preview.media.price.decimals', 'preview.media.price.min', 'preview.media.price.max', 'preview.media.allFree', 'preview.media.blocked.price',
  'preview.media.blocked.allFree', 'preview.media.blocked.tagsLoading', 'preview.media.tagsLoading',
  'preview.media.tagsFailed', 'preview.media.retry', 'preview.media.clear', 'preview.media.hint', 'preview.media.attachedHint', 'preview.media.summaryFree',
  'preview.media.summaryPaid', 'preview.media.summaryPaidPreviews', 'send.buttonMedia', 'send.buttonMediaPaid', 'send.buttonMediaTooltip', 'send.reason.media', 'send.reason.pace',
  'send.button', 'send.buttonTooltip', 'send.openAndInsert', 'send.openAndInsertTooltip', 'send.openAndInsertWaiting',
  'send.unavailable', 'send.unavailableReason', 'send.queued', 'send.sending', 'send.accepted', 'send.sent', 'send.rejected', 'send.retry', 'send.retryTooltip',
  'send.rejectedTail', 'send.uncertain', 'send.openToVerify', 'send.uncertainTail', 'send.uncertainRetryTooltip', 'send.heldStale', 'send.heldStaleTail', 'send.unverified', 'send.talking', 'talking.mark', 'talking.notice', 'talking.ok', 'otherPages.title', 'otherPages.wrote', 'otherPages.subscriber', 'otherPages.follower',
  // hub 0454: «Был чарджбэк» / «Был возврат» on the fan panel and Fansly's chat header.
  'chargebackRisk.chargeback', 'chargebackRisk.refund', 'chargebackRisk.times', 'chargebackRisk.last', 'chargebackRisk.here', 'chargebackRisk.elsewhere',
  'send.anyway', 'send.anywayTooltip', 'send.after',
  'send.codeLine', 'send.reason.off', 'send.reason.host', 'send.reason.hostNotYet', 'send.reason.receipt', 'send.reason.activeChat',
  'send.reason.permission', 'send.reason.fan', 'send.reason.mimic', 'send.reason.translator', 'send.reason.freshness', 'send.reason.busy',
  'send.reason.queue', 'send.reason.part', 'send.reason.otherVariant', 'send.reason.guard',
  'send.reason.contextChanged', 'send.reason.claimBusy', 'send.reason.rateLimit', 'send.reason.otherUncertain',
  'batch.pick', 'batch.pickAll', 'batch.picked', 'batch.generate', 'batch.generateTooltip', 'batch.unpick', 'batch.stop', 'batch.clear', 'batch.progress', 'batch.failedCount', 'batch.hint', 'batch.state.queued', 'batch.state.generating', 'batch.state.ready', 'batch.state.sent', 'batch.state.failed', 'batch.sendAll', 'batch.sendAllTooltip', 'batch.sending', 'batch.sendingHeld', 'batch.sendDone', 'batch.sendFailed', 'batch.sendStop',
  // 1.63.0: the window of «Рассылка».
  'outreach.title', 'outreach.button', 'outreach.buttonTooltip', 'outreach.forPicked', 'outreach.forPickedTooltip', 'outreach.listLabel',
  'outreach.minimize', 'outreach.minimizeTooltip', 'outreach.refresh', 'outreach.writing', 'outreach.empty', 'outreach.empty.search',
  'outreach.empty.todo', 'outreach.empty.audience', 'outreach.textOnly', 'outreach.tab.todo', 'outreach.tab.all', 'outreach.asideGroup',
  'outreach.tick', 'outreach.untick', 'outreach.line.count', 'outreach.line.spent', 'outreach.line.persona', 'outreach.audience.lead',
  'outreach.audience.locked', 'outreach.audience.nobody', 'outreach.audience.tiers', 'outreach.audience.conditionsHead', 'outreach.condition.spent', 'outreach.condition.amount',
  'outreach.condition.active', 'outreach.condition.notBought', 'outreach.condition.notBoughtVideo', 'outreach.condition.noWaiting', 'outreach.condition.noGone', 'outreach.note.noneBought', 'outreach.note.checking',
  'outreach.note.unknown', 'outreach.note.noneWaiting', 'outreach.names.and', 'outreach.names.more', 'outreach.row.queued', 'outreach.row.writing',
  'outreach.row.stopped', 'outreach.row.unwritten', 'outreach.row.unwrittenWhy', 'outreach.row.sent', 'outreach.row.sentNow', 'outreach.row.boughtLead',
  'outreach.row.replied', 'outreach.row.uncertain', 'outreach.row.uncertainShort', 'outreach.row.byArchive', 'outreach.row.waiting', 'outreach.row.weWrote',
  'outreach.row.talked', 'outreach.row.noChat', 'outreach.row.more', 'outreach.state.sending', 'outreach.state.failed', 'outreach.send',
  'outreach.sendAnyway', 'outreach.retry', 'outreach.sendTooltip', 'outreach.retryTooltip', 'outreach.anywayArchive', 'outreach.anywayStale',
  'outreach.anywayTalking', 'outreach.paused', 'outreach.cannot', 'outreach.reason.empty', 'outreach.reason.price', 'outreach.needText',
  'outreach.foot.label', 'outreach.foot.picked', 'outreach.foot.unpick', 'outreach.foot.pickAll', 'outreach.foot.writeTooltip', 'outreach.foot.needText',
  'outreach.foot.needFans', 'outreach.foot.writing', 'outreach.foot.stopped', 'outreach.foot.resume', 'outreach.foot.ready', 'outreach.foot.clearTooltip',
  'outreach.foot.clearSentTooltip', 'outreach.foot.sent', 'outreach.foot.failed', 'outreach.foot.uncertain', 'outreach.foot.replied', 'outreach.foot.summary',
  'outreach.foot.changed', 'outreach.foot.rewrite', 'outreach.foot.rewriteTooltip', 'outreach.offer.title', 'outreach.offer.text', 'outreach.offer.textLang',
  'outreach.offer.placeholder', 'outreach.offer.hint', 'outreach.offer.changed', 'outreach.offer.media', 'outreach.offer.mediaAll', 'outreach.offer.remove',
  'outreach.offer.change', 'outreach.offer.addMedia', 'outreach.offer.addMediaHint', 'outreach.offer.addPostsHint', 'outreach.offer.textOnly', 'outreach.offer.plateTooltip',
  'outreach.medium.video', 'outreach.medium.photo', 'outreach.medium.gif', 'outreach.medium.audio', 'outreach.media.paidOne', 'outreach.media.paidMany',
  'outreach.media.freeOne', 'outreach.media.freeMany', 'outreach.media.plusFreeVideo', 'outreach.media.plusFreePhoto', 'outreach.media.many', 'outreach.media.post',
  'outreach.media.postPrice', 'outreach.media.preview', 'outreach.media.free', 'outreach.media.freeFirst', 'outreach.media.forPrice', 'outreach.media.samePurchase',
  'outreach.aside.bought', 'outreach.aside.boughtIt', 'outreach.aside.waiting', 'outreach.aside.waitingFor', 'outreach.aside.spent', 'outreach.aside.inactive',
  'outreach.aside.manual', 'outreach.saved.button', 'outreach.saved.tooltip', 'outreach.saved.head', 'outreach.saved.noText', 'outreach.saved.now', 'outreach.saved.notWritten', 'outreach.saved.sentOf', 'outreach.saved.replied', 'outreach.saved.bought', 'outreach.saved.media', 'outreach.saved.foot', 'outreach.aside.gone', 'outreach.condition.noTouched', 'outreach.touch.outreach', 'outreach.touch.queue', 'outreach.touch.online', 'outreach.touched', 'outreach.touchedBy', 'outreach.card.touchedTail', 'outreach.card.hubWarn', 'outreach.card.hubRefused', 'outreach.card.hubTail', 'outreach.card.editedBy', 'outreach.card.sendingBy', 'outreach.saved.headTeam', 'outreach.saved.footTeam', 'outreach.saved.uncertain', 'outreach.line.author', 'outreach.line.offline', 'outreach.card.label', 'outreach.card.period', 'outreach.card.archiveKept', 'outreach.card.archiveAfterSend', 'outreach.card.archiveByCheck',
  'outreach.card.archiveTooltip', 'outreach.card.noChat', 'outreach.card.fromOutreach', 'outreach.card.bubbleBought', 'outreach.card.textOnly', 'outreach.card.mediaFor',
  'outreach.card.otherFor', 'outreach.card.ownFor', 'outreach.card.common', 'outreach.card.archiveWarn', 'outreach.card.byArchiveAt', 'outreach.card.staleWarn',
  'outreach.card.staleTail', 'outreach.card.talkingWarn', 'outreach.card.talkingTail', 'outreach.card.aside', 'outreach.card.notIn', 'outreach.card.writeFor',
  'outreach.card.later', 'outreach.card.versionFor', 'outreach.card.writing', 'outreach.card.queued', 'outreach.card.writingLong', 'outreach.card.queuedLong',
  'outreach.card.stopped', 'outreach.card.resume', 'outreach.card.unwritten', 'outreach.card.again', 'outreach.card.againTooltip', 'outreach.card.edit',
  'outreach.card.edited', 'outreach.card.restore', 'outreach.card.draft', 'outreach.card.going', 'outreach.card.wentText', 'outreach.card.wentPaid',
  'outreach.card.wentMedia', 'outreach.card.at', 'outreach.card.replied', 'outreach.card.sent', 'outreach.card.sentNow', 'outreach.card.next',
  'outreach.card.nextTooltip', 'outreach.card.toSummary', 'outreach.card.clicked', 'outreach.card.repliedCheck', 'outreach.card.uncertainTail', 'outreach.card.verify',
  'outreach.sheet.title', 'outreach.sheet.sub', 'outreach.sheet.fanTitle', 'outreach.sheet.fanSub', 'outreach.sheet.done', 'outreach.sheet.clear',
  'outreach.sheet.fixPrice', 'outreach.sheet.nothing', 'outreach.posts.title', 'outreach.posts.bundle', 'outreach.posts.media', 'outreach.posts.tooltip',
  'outreach.posts.reading', 'outreach.posts.empty', 'outreach.posts.hint', 'outreach.posts.unchecked', 'outreach.posts.refresh', 'outreach.summary.title',
  'outreach.summary.span', 'outreach.summary.sent', 'outreach.summary.bought', 'outreach.summary.noneBought', 'outreach.summary.replied', 'outreach.summary.of',
  'outreach.summary.noneReplied', 'outreach.summary.repliedTail', 'outreach.summary.check', 'outreach.summary.checkTail', 'outreach.summary.checkTitle', 'outreach.summary.clicked',
  'outreach.summary.buyers', 'outreach.summary.repliers', 'outreach.summary.media', 'outreach.summary.quietPurchases', 'outreach.summary.quietReplies', 'outreach.summary.skipped',
  'outreach.summary.fresh', 'outreach.summary.freshTooltip', 'outreach.summary.left', 'outreach.summary.leftOpen', 'outreach.summary.leftReady', 'outreach.summary.leftFailed', 'outreach.summary.leftUnwritten', 'outreach.summary.leftStopped', 'outreach.summary.leftWriting', 'outreach.summary.leftIdle', 'outreach.card.blocked', 'outreach.card.archiveOpen', 'outreach.card.insertTooltip', 'outreach.card.insertMediaTooltip', 'outreach.chip.open', 'outreach.chip.sent', 'outreach.chip.empty',
  // 1.65.0: the window of «Онлайн».
  'online.title', 'online.listLabel', 'online.tab.todo', 'online.tab.all', 'online.period.label', 'online.period.minutes', 'online.period.hours',
  'online.stage', 'online.search', 'online.refresh', 'online.line.first', 'online.line.persona', 'online.line.guide', 'online.line.sourceHub',
  'online.line.sourceTab', 'online.line.sourceChatspace', 'online.line.probeError', 'online.line.probeTimeout', 'online.group.waiting', 'online.group.new', 'online.group.expiring', 'online.group.silent', 'online.group.quiet',
  'online.group.never', 'online.group.none', 'online.group.aside', 'online.act.reply', 'online.act.hi', 'online.act.ping', 'online.act.template',
  'online.act.templateLower', 'online.act.text', 'online.act.fix', 'online.act.own', 'online.act.ownLower', 'online.why.waiting', 'online.why.waitingNow', 'online.why.answered', 'online.why.new',
  'online.why.newNow', 'online.why.expiring', 'online.why.expiringSoon', 'online.why.silent', 'online.why.silentNow', 'online.why.quiet',
  'online.why.quietNow', 'online.why.never', 'online.why.neverFor', 'online.why.none', 'online.why.noneLast', 'online.aside.talking',
  'online.aside.talkingSomeone', 'online.aside.wrote', 'online.aside.wroteRecently', 'online.aside.tried', 'online.aside.triedRecently',
  'online.aside.dismissed', 'online.aside.dismissedYou', 'online.aside.unreachable', 'online.seen.live', 'online.seen.liveLong',
  'online.seen.liveTooltip', 'online.seen.came', 'online.seen.was', 'online.seen.unknown', 'online.row.notPaid',
  'online.row.writing', 'online.row.sending', 'online.row.sent', 'online.row.sentNow', 'online.row.replied', 'online.row.uncertain',
  'online.row.failed', 'online.row.unwritten', 'online.row.skipped', 'online.card.label', 'online.card.period', 'online.card.subscribed',
  'online.card.asideLead', 'online.card.asideTail', 'online.card.lead.silent', 'online.card.lead.none', 'online.card.why.waiting',
  'online.card.why.answered', 'online.card.why.new', 'online.card.why.expiring', 'online.card.why.ping', 'online.card.why.short',
  'online.card.why.never', 'online.card.why.none', 'online.card.why.noneLast', 'online.card.named', 'online.card.unnamed', 'online.card.textFor',
  'online.card.draft', 'online.card.template', 'online.card.fromGuide', 'online.card.otherTemplate', 'online.card.restore', 'online.card.again',
  'online.card.edit', 'online.card.skip', 'online.card.skipTooltip', 'online.card.dismiss', 'online.card.dismissTooltip', 'online.card.skipped',
  'online.card.dismissed', 'online.card.back', 'online.card.send', 'online.card.sendAnyway', 'online.card.retry', 'online.card.sendTooltip',
  'online.card.paused', 'online.card.sentFrom', 'online.card.sentTail', 'online.card.next', 'online.card.noChat',
  'online.card.media', 'online.card.mediaFree', 'online.card.noFeed', 'online.card.empty', 'online.card.noAi', 'online.card.noAiNoTemplate', 'online.compose.fix', 'online.compose.sendTooltip', 'online.pick.lead', 'online.pick.advice',
  'online.pick.tooltip', 'online.pick.again', 'online.pick.template', 'online.card.unwritten', 'online.card.byArchiveAt', 'online.card.staleTail',
  'online.elsewhere.lead', 'online.elsewhere.other', 'online.empty.onlyfans', 'online.empty.fansly', 'online.empty.chatspace', 'online.empty.period',
  'online.empty.todo', 'online.empty.search', 'online.foot.sent', 'online.foot.skipped', 'online.foot.replied', 'online.foot.keys',
  'online.badge.tier.basic', 'online.badge.tier.bronze', 'online.badge.tier.silver', 'online.badge.tier.gold', 'online.badge.tier.platinum', 'online.badge.recent',
  'online.fbuddy.off', 'online.fbuddy.enable', 'online.fbuddy.signedOut',
  'online.filter.label', 'online.filter.on', 'online.filter.all', 'online.filter.reset', 'online.filter.platinum', 'online.filter.gold', 'online.filter.silver', 'online.filter.bronze', 'online.filter.card', 'online.filter.basic', 'online.filter.none', 'online.empty.filter',
  'online.pane.pick', 'online.pane.nobody', 'online.end.title', 'online.end.sent', 'online.end.skipped', 'online.end.replied',
  'online.end.noReplies', 'online.end.note', 'online.end.showAll', 'online.reason.openCard', 'online.reason.making', 'online.reason.retry', 'online.reason.empty',
  // 2026-10-29: «Очереди», the window of the page's fan queues.
  // 2026-11-02: the queue in the chat, what the hub took out of a portion, what the work came to.
  'queues.strip.left', 'queues.strip.today', 'queues.strip.card', 'queues.strip.cardTooltip', 'queues.strip.next', 'queues.strip.nextName', 'queues.strip.answeredName', 'queues.strip.written', 'queues.strip.writtenNote', 'queues.strip.skipped', 'queues.strip.answered', 'queues.strip.gone', 'queues.strip.end', 'queues.strip.endNone', 'queues.strip.more', 'queues.strip.stop',
  'queues.nudge.text', 'queues.nudge.start', 'queues.nudge.later',
  'queues.left.fan_wrote', 'queues.left.messaged', 'queues.left.bought', 'queues.left.unreachable', 'queues.left.dismissed', 'queues.left.talking', 'queues.left.waits', 'queues.left.other', 'queues.section.gone', 'queues.gone.line',
  'queues.foot.results', 'queues.foot.resultsMoney', 'queues.foot.start', 'queues.foot.startTooltip',
  'queues.title', 'queues.listLabel', 'queues.me', 'queues.chip.standing', 'queues.chip.mine', 'queues.chip.paused', 'queues.chip.count', 'queues.chip.tooltip', 'queues.line.goal', 'queues.line.who', 'queues.line.pool', 'queues.line.people', 'queues.line.by', 'queues.how.template', 'queues.how.templateOwn', 'queues.how.auto', 'queues.how.ping', 'queues.how.hi', 'queues.how.reply', 'queues.how.own', 'queues.how.batch', 'queues.how.one', 'queues.section.answered', 'queues.section.portion', 'queues.section.portionCount', 'queues.foot.today', 'queues.foot.todayOpen', 'queues.foot.page', 'queues.foot.pageOpen', 'queues.foot.pending', 'queues.foot.keys', 'queues.batch.ready', 'queues.batch.send', 'queues.batch.sendTooltip', 'queues.batch.running', 'queues.batch.held', 'queues.batch.stop', 'queues.batch.went', 'queues.end.portion.title', 'queues.end.portion.sent', 'queues.end.portion.day', 'queues.end.portion.dayOpen', 'queues.end.portion.page', 'queues.end.portion.left', 'queues.end.portion.none', 'queues.end.portion.note', 'queues.end.portion.more', 'queues.end.day.title', 'queues.end.day.note', 'queues.end.day.noteOpen', 'queues.end.day.more', 'queues.end.day.full', 'queues.end.paused.title', 'queues.end.paused.note', 'queues.end.paused.noteNoTime', 'queues.end.paused.others', 'queues.end.limit.title', 'queues.end.limit.note', 'queues.end.empty.title', 'queues.end.empty.note', 'queues.end.pick', 'queues.empty', 'queues.why.lead', 'queues.why.goal', 'queues.why.answered', 'queues.why.answeredNow', 'queues.card.why.answered', 'queues.card.noFeedMass', 'queues.card.noFeedMassLast', 'queues.why.mass', 'queues.why.massLast', 'queues.line.mine', 'queues.taking', 'queues.how.templateAny', 'queues.card.ownText', 'queues.card.sentFrom', 'queues.card.variant', 'queues.card.otherVariant', 'queues.card.named', 'queues.card.unnamed', 'queues.skip', 'queues.skip.not_fit', 'queues.skip.later', 'queues.skip.talking', 'queues.skip.dismiss', 'queues.skip.hint.not_fit', 'queues.skip.hint.later', 'queues.skip.hint.talking', 'queues.skip.hint.dismiss', 'queues.skipped', 'queues.paused.list', 'queues.dayDone.list',
  'newcomers.title', 'newcomers.personaNote', 'newcomers.col.fan', 'newcomers.col.greeting',
  'newcomers.kind.new', 'newcomers.kind.renewed', 'newcomers.kind.returning', 'newcomers.status.none', 'newcomers.status.sendingOther',
  'newcomers.status.sending', 'newcomers.status.stopped',
  'newcomers.status.greeted', 'newcomers.status.replied', 'newcomers.hint', 'newcomers.range', 'newcomers.cardMeta', 'newcomers.stopped', 'newcomers.listLabel',
  'newcomers.cardLabel', 'newcomers.noAutoSend', 'newcomers.tab.todo', 'newcomers.tab.all', 'newcomers.filter.any', 'newcomers.filter.none',
  'newcomers.filter.sending', 'newcomers.filter.stopped', 'newcomers.filter.greeted', 'newcomers.filter.replied', 'newcomers.claim.renew',
  'newcomers.claim.release', 'newcomers.claim.mine', 'newcomers.incomplete', 'newcomers.incomplete.body', 'newcomers.draft', 'newcomers.draftStale',
  'newcomers.backlog.quiet', 'newcomers.backlog.unknown', 'newcomers.backlog.on', 'newcomers.backlog.others',
  'newcomers.scanProgress', 'newcomers.window.label', 'newcomers.greetingDraft.placeholder', 'newcomers.greetingDraft.aria',
  'newcomers.period', 'newcomers.refresh', 'newcomers.pickAll', 'newcomers.pickTooltip', 'newcomers.batch.picked', 'newcomers.batch.generate',
  'newcomers.batch.generating', 'newcomers.batch.ready', 'newcomers.batch.sent', 'newcomers.batch.failed', 'newcomers.batch.review',
  'newcomers.card.label', 'newcomers.card.placeholder', 'newcomers.card.generate', 'newcomers.card.generating', 'newcomers.card.send',
  'newcomers.card.ai', 'newcomers.card.aiTooltip', 'newcomers.card.notDrafted', 'newcomers.card.part', 'newcomers.card.empty',
  'newcomers.row.send', 'newcomers.row.sendTooltip', 'newcomers.row.sendBlocked', 'newcomers.row.sendPaused', 'newcomers.row.failed',
  'fanPanel.label', 'fanPanel.tab.fan', 'fanPanel.tab.recap', 'fanPanel.tab.memory', 'fanPanel.tab.queue', 'queue.tab.waiting',  'queue.tab.handoff', 'queue.waiting.total', 'queue.waiting.none', 'queue.waiting.since', 'queue.handoff.recent', 'queue.handoff.recentNone', 'queue.handoff.wrote', 'queue.handoff.waiting', 'queue.handoff.promises', 'fanPanel.memory.pages', 'fanPanel.memory.notYours', 'fanPanel.memory.subscribed', 'fanPanel.memory.notSubscribed', 'fanPanel.memory.accounts', 'fanPanel.memory.linkedBy', 'fanPanel.memory.gone', 'fanPanel.memory.suggest', 'fanPanel.memory.why.alias', 'fanPanel.memory.why.username', 'fanPanel.memory.why.replaced', 'fanPanel.memory.why.other', 'fanPanel.memory.same', 'fanPanel.memory.different', 'fanPanel.memory.facts.about', 'fanPanel.memory.facts.promise', 'fanPanel.memory.facts.agreement', 'fanPanel.memory.unknown', 'fanPanel.memory.fix', 'fanPanel.memory.delete', 'fanPanel.memory.correctedBy', 'fanPanel.memory.quote.show', 'fanPanel.memory.quote.fan', 'fanPanel.memory.quote.model', 'fanPanel.memory.quote.media', 'fanPanel.memory.nobody', 'fanPanel.memory.pageSpent', 'fanPanel.memory.customs', 'fanPanel.memory.custom.ordered', 'fanPanel.memory.custom.paid', 'fanPanel.memory.custom.delivered', 'fanPanel.memory.custom.cancelled', 'fanPanel.memory.custom.unknown', 'fanPanel.memory.custom.step', 'fanPanel.memory.custom.record', 'fanPanel.memory.custom.ask', 'fanPanel.memory.custom.leader', 'fanPanel.memory.custom.give', 'fanPanel.memory.custom.giveAsk', 'fanPanel.memory.custom.giveYes', 'fanPanel.memory.custom.giveNo', 'fanPanel.memory.custom.open', 'fanPanel.memory.custom.none', 'queue.handoff.customs', 'fanPanel.sub', 'fanPanel.spent', 'fanPanel.spentIn', 'fanPanel.spentNone', 'fanPanel.byKind.messages',
  'fanPanel.byKind.tips', 'fanPanel.byKind.subscription', 'fanPanel.subscription', 'fanPanel.autoRenew',
  'fanPanel.autoRenew.on', 'fanPanel.autoRenew.off', 'fanPanel.churn', 'fanPanel.bio', 'fanPanel.lists', 'fanPanel.recap.made', 'fanPanel.recap.hub',
  'fanPanel.recap.hubSaved', 'fanPanel.recap.archive', 'fanPanel.recap.archiveComplete', 'fanPanel.recap.refresh', 'fanPanel.empty.title',
  'fanPanel.empty.body', 'fanPanel.subscribedLabel', 'fanPanel.subscribedValue', 'fanPanel.subscribedMonths', 'fanPanel.subscribedSince',
  'fanPanel.churn.low', 'fanPanel.churn.medium', 'fanPanel.churn.high', 'fanPanel.churn.unknown', 'fanPanel.byKind.posts', 'fanPanel.byKind.other',
  'fanPanel.subOnline', 'fanPanel.lastSeen', 'fanPanel.online', 'fanPanel.buyingPower', 'fanPanel.recap.archivePartial',
  'coach.title', 'coach.newDialog', 'coach.newDialogTooltip', 'coach.archiveAsOf', 'coach.refresh',
  'coach.empty.title', 'coach.empty.body', 'coach.ask.placeholder', 'coach.ask.aria', 'coach.ask.button', 'coach.ask.hint', 'coach.draft',
  'coach.chip.situation', 'coach.chip.offer', 'coach.chip.another', 'coach.chip.shorter', 'coach.chip.refusal',
  'coach.block.situation', 'coach.block.missed', 'coach.block.move', 'coach.block.risk',
  'coach.group.sell', 'coach.group.return', 'coach.group.understand',
  'coach.hint.sell.how', 'coach.hint.sell.price', 'coach.hint.sell.discount',
  'coach.hint.return.revive', 'coach.hint.return.seen', 'coach.hint.return.afterPrice',
  'coach.hint.understand.likes', 'coach.hint.understand.person', 'coach.hint.understand.topics',
  'coach.attachDraft', 'coach.sentToCoach', 'coach.memoryBoundary',
  // 1.36.0 (X63): the old window's Coach — the draft card's title, the attached reply under a question, the line under
  // «Приложить мой ответ», a turn the person stopped.
  'coach.draftOne', 'coach.attached', 'coach.attachHint', 'coach.canceled',
  'coach.draft.calm', 'coach.draft.flirt', 'coach.recapStep.full', 'coach.recapStep.short',
  // 2026-10-22: what Coach stands on, said in its topbar and under every answer; what a Reply or a Ping stood on.
  'coach.recap.use', 'coach.recap.age', 'coach.recap.ageBoth', 'coach.recap.ageShort', 'coach.turn.recapOff', 'result.meta.recapOff',
  'recap.tick', 'recap.tick.onHint', 'recap.tick.offHint', 'recap.usedBy.off', 'result.recap.onHint', 'result.recap.offHint', 'coach.recap.noneSome', 'coach.recap.ahead', 'coach.recap.aheadShort',
  'coach.recap.aheadRefresh', 'coach.recap.building', 'coach.recap.build', 'coach.recap.refresh',
  // 2026-10-24: a Recap built from Coach opens no sheet of the dock behind the window; a failed build is said in Coach.
  'coach.recap.failed',
  // 2026-10-26: «Собрать Recap ▾» / «Обновить Recap ▾» in Coach asks which one: the full or the short.
  'coach.recap.menu.full', 'coach.recap.menu.short', 'coach.recap.menu.fullTime', 'coach.recap.menu.shortTime', 'coach.recap.menu.have',
  'coach.recap.menu.missing', 'coach.recap.menu.depth',
  'coach.turn.recap', 'coach.turn.recapBoth', 'coach.turn.recapShort', 'coach.turn.noRecap', 'result.meta.recap',
  'recap.usedBy.full', 'recap.usedBy.short', 'recap.usedBy.one', 'recap.usedBy.some', 'recap.picker.explain',
  // 2026-10-28: the Recap window as a dossier (a contents rail, the document, the build's ribbon) and its folded «Шпаргалка».
  'recap.win.sections', 'recap.win.ghost', 'recap.win.arriving', 'recap.win.keysSections', 'recap.win.keysClose', 'recap.win.freshNote', 'recap.win.freshEta', 'recap.win.end', 'recap.win.top', 'recap.win.foldTooltip', 'recap.win.emptyTitle', 'recap.win.emptyLead', 'recap.win.emptyFullTitle', 'recap.win.emptyFullLead', 'recap.win.emptyShortTitle', 'recap.win.emptyShortLead', 'recap.win.reads', 'recap.win.takes', 'recap.win.usedByMany', 'recap.win.usedByOne', 'recap.win.readsFull', 'recap.win.readsShort', 'recap.win.takesFull', 'recap.win.takesShort', 'recap.win.usedFull', 'recap.win.usedShort', 'recap.win.building', 'recap.win.buildingShort', 'recap.win.rebuilding', 'recap.win.rebuildingShort', 'recap.win.buildingNote', 'recap.win.keptNote', 'recap.win.of', 'recap.win.writing', 'recap.win.ready', 'recap.win.refreshed', 'recap.win.readyNote', 'recap.win.canceled', 'recap.win.canceledKept', 'recap.win.canceledNone', 'recap.win.stage', 'recap.win.spend', 'recap.crib.title', 'recap.crib.from', 'recap.crib.next', 'recap.crib.keep', 'recap.crib.avoid', 'recap.crib.open', 'recap.crib.openTooltip', 'recap.crib.hide',
  // 2026-10-28: «Сводка», the board view of the Recap window (the owner's second pick).
  'recap.view.label', 'recap.view.dossier', 'recap.view.board', 'recap.board.now', 'recap.board.who', 'recap.board.stage', 'recap.board.open', 'recap.board.inside', 'recap.board.insideMore', 'recap.board.months', 'recap.board.monthsShort', 'recap.board.zero',
  'coach.newDialog.confirm', 'coach.newDialog.keep',
  // The old card's line under a Coach draft in Cyrillic for a fan who does not write Cyrillic: neither Insert nor Copy.
  'coach.draftLanguage',
  // 1.51.0: Review is a turn of Coach — its chip and hint by the ready questions, the window of a page whose Coach is off.
  'coach.chip.review', 'coach.chip.reviewHint', 'coach.reviewOnly.title', 'coach.reviewOnly.body', 'coach.reviewOnly.placeholder',
  // 2026-10-27: how much of the chat Coach reads (the chip by «Спросить» and its menu), and «Coach хочет дочитать».
  'coach.depth.aria', 'coach.depth.all', 'coach.depth.allShort', 'coach.depth.count', 'coach.depth.allDetail', 'coach.depth.allCapped', 'coach.depth.note.usual',
  'coach.depth.note.faster', 'coach.depth.note.slower', 'coach.depth.footer', 'coach.depth.span.day', 'coach.depth.last.day', 'coach.depth.since',
  'coach.more.title', 'coach.more.optimal', 'coach.more.upTo', 'coach.more.ideal', 'coach.more.idealUpTo', 'coach.more.ofStored', 'coach.more.dismiss',
  'coach.more.exhaustedSome', 'coach.more.capped',
  'settings.generation.coachWindow', 'settings.generation.coachWindowHint',
  'palette.label', 'palette.placeholder', 'palette.group.actions', 'palette.group.running', 'palette.group.waiting', 'palette.group.chats',
  'palette.group.accounts', 'palette.group.navigation', 'palette.group.online', 'palette.empty', 'palette.foot.hostOnly',
  'palette.item.running', 'palette.item.waiting', 'palette.item.spenders', 'palette.item.newcomers', 'palette.item.outreach', 'palette.item.online', 'palette.item.queues', 'palette.group.queues', 'palette.queue.paused', 'palette.queue.batch', 'palette.queue.one', 'palette.queue.done', 'palette.queue.today', 'palette.queue.todayOpen', 'palette.item.tone', 'palette.item.split',
  'palette.item.cheatsheet', 'palette.item.settings', 'palette.foot.select', 'palette.foot.run', 'palette.foot.allKeys', 'palette.partial',
  'quickJump.title', 'quickJump.empty',
  'cheatsheet.title', 'cheatsheet.group.ai', 'cheatsheet.group.windows', 'cheatsheet.group.before', 'cheatsheet.group.result',
  'cheatsheet.group.navigation', 'cheatsheet.row.fanPanel', 'cheatsheet.row.quickJump',
  'cheatsheet.row.palette', 'cheatsheet.row.spenders', 'cheatsheet.row.self', 'cheatsheet.row.tone', 'cheatsheet.row.split', 'cheatsheet.row.cancel',
  'cheatsheet.row.nextPart', 'cheatsheet.row.insert', 'cheatsheet.row.copy', 'cheatsheet.row.collapse', 'cheatsheet.row.help',
  'cheatsheet.row.chatNext', 'cheatsheet.row.chatPrevious', 'cheatsheet.row.nextUnread', 'cheatsheet.row.search', 'cheatsheet.row.sendNote', 'cheatsheet.row.notes', 'cheatsheet.row.applyFix',
  'cheatsheet.note',
  // 2026-10-22: the sheet's one-line descriptions, as the old Fansly sheet had them.
  'cheatsheet.row.reply', 'cheatsheet.row.fix', 'cheatsheet.row.hi', 'cheatsheet.row.ping', 'cheatsheet.row.review', 'cheatsheet.row.recap',
  'cheatsheet.row.coach', 'cheatsheet.row.spendersBoard', 'cheatsheet.row.newcomers', 'cheatsheet.row.splitSeries',
  'toast.aiReady', 'toast.greetDue', 'toast.greetWaiting', 'toast.later', 'toast.greetedAlready', 'toast.greetedAlreadyOpened',
  'toast.greetNoTab', 'toast.greetNoTabBody', 'toast.greetWriting', 'toast.greetAgain', 'toast.greetSending', 'toast.greetSent', 'toast.greetGreetedHere', 'toast.greetUncertain', 'toast.greetFailed', 'toast.greetHiAt', 'toast.greetAway', 'toast.greetAwayAccount', 'toast.greetArrived', 'toast.greetArrivedAccount', 'toast.greetInField', 'toast.greetBack', 'toast.greetBackGone', 'toast.closeAria', 'toast.hubSettingsUpdating', 'toast.splitOn', 'toast.splitOff', 'toast.noUnread',
  'popup.pill.chatspace.closed', 'popup.persona', 'popup.personaFor',
  'popup.personaNone', 'popup.notConnected', 'popup.account', 'popup.signOut', 'popup.dialog', 'popup.dialogAccount', 'popup.copiedId', 'popup.copyChatId',
  'popup.quota', 'popup.quotaLeft', 'popup.quotaReset', 'popup.btn.spenders', 'popup.btn.newcomers',
  // The person's own daily AI limit (`ai-limit-v1`): the dock's chip, the popup's line, the 80 % and 100 % toasts.
  'dock.aiLimit.label', 'dock.aiLimit.tooltip', 'dock.aiLimit.tooltipPool', 'dock.aiLimit.pool', 'dock.aiLimit.poolTooltip', 'dock.aiLimit.out', 'dock.aiLimit.poolShort', 'popup.aiLimit', 'popup.aiLimitValue', 'popup.aiLimitLeft', 'popup.aiLimitResets', 'popup.aiLimitOwnSpent', 'popup.aiLimitPoolLeft', 'popup.aiLimitOff', 'popup.aiLimitTooltip', 'popup.aiNoLimit', 'popup.aiNoLimitTooltip', 'toast.aiLimitLow.title', 'toast.aiLimitLow.body', 'toast.aiLimitLow.bodyPool', 'toast.aiLimitPool.title', 'toast.aiLimitPool.body', 'toast.aiLimitOut.title', 'toast.aiLimitOut.body',
  // 2026-11-04: the check of Fansly's «Новые» left running when its window closed.
  'toast.newcomersRunning.title', 'toast.newcomersRunning.body', 'toast.newcomersRunning.bodyList', 'toast.newcomersDone.title', 'toast.newcomersDone.body', 'toast.newcomersDone.bodyNone', 'toast.newcomersDone.bodyEmpty', 'toast.newcomersStopped.title', 'toast.newcomersStopped.body', 'toast.newcomersStopped.bodyList', 'toast.newcomersOpen', 'toast.newcomersPartial.title', 'toast.newcomersPartial.body', 'toast.newcomersPartial.bodyList',
  'toast.backlogTitle', 'toast.backlogBody', 'toast.backlogOpen',
  'popup.btn.keys', 'popup.btn.settings', 'popup.whatsNew', 'popup.history', 'popup.refreshStatus', 'popup.version',
  // 2026-11-12: «Мои смены» — Workboard's «Мои смены» in a new tab, signed in by the hub's one-time link.
  'popup.myShifts', 'popup.myShiftsHint', 'popup.myMoney', 'popup.myMoneyHint', 'popup.workboard', 'popup.workboardHint',
  // 2026-11-12: «Ждут вас: 2» over «Мои смены» (the hub's matters), and «Сдать смену» for a shift not handed in.
  'popup.waiting', 'popup.waitingHint', 'popup.handIn', 'popup.handInHint',
  'signIn.title', 'signIn.login', 'signIn.password', 'signIn.submit', 'signIn.pending',
  'settings.label',
  'settings.nav.label',
  'settings.section.status', 'settings.section.account', 'settings.section.personas', 'settings.section.accounts', 'settings.section.generation',
  'settings.section.hotkeys', 'settings.section.appearance', 'settings.section.diagnostics',
  'settings.status.lead', 'settings.status.ready', 'settings.status.unknown', 'settings.status.checkAll', 'settings.status.copyReport',
  'settings.status.reportNote', 'settings.status.row.extension', 'settings.status.row.extensionValue', 'settings.status.row.extensionUpdated',
  'settings.status.row.chatspace', 'settings.status.row.chatspaceValue', 'settings.status.row.chatspaceChecked', 'settings.status.row.hub',
  'settings.status.row.hubValue', 'settings.status.row.hubLatency', 'settings.status.row.account',
  'settings.status.row.binding', 'settings.status.row.bindingValue', 'settings.status.row.bindingOthers', 'settings.status.row.persona',
  'settings.status.row.personaFor', 'settings.status.row.quota', 'settings.status.row.quotaReset', 'settings.status.row.running',
  'settings.status.row.lastError', 'settings.status.row.lastErrorValue', 'settings.status.row.contract', 'settings.status.row.previewSend',
  'settings.status.row.sound', 'settings.status.row.consent', 'settings.status.row.spenders', 'settings.status.row.support',
  'settings.status.consentOff', 'settings.status.consentAsk',
  'settings.onboarding.title', 'settings.onboarding.hide', 'settings.onboarding.install', 'settings.onboarding.hosts', 'settings.onboarding.signIn',
  'settings.onboarding.persona', 'settings.onboarding.openChatSpace', 'settings.onboarding.binding', 'settings.onboarding.consent',
  'settings.onboarding.soundAndHotkeys',
  'settings.account.hubAddress', 'settings.account.advanced', 'settings.account.hostAccess', 'settings.account.grantAccess',
  'settings.account.connection', 'settings.account.thisDevice', 'settings.account.signInAgain', 'settings.account.pages',
  'settings.account.compatibility', 'settings.account.hubErrorsToday', 'settings.account.lastDossierSave',
  'settings.personas.catalog', 'settings.personas.readOnly', 'settings.personas.archived', 'settings.personas.intended',
  'settings.accounts.label',
  'settings.accounts.hubPage', 'settings.accounts.sound', 'settings.accounts.toTab',
  'settings.generation.windows', 'settings.generation.windowQuick', 'settings.generation.windowPing', 'settings.generation.windowImprove',
  'settings.generation.windowDeep', 'settings.generation.splitDefault', 'settings.generation.coachHistory', 'settings.generation.coachAutoRecap',
  'settings.generation.coachAutoRecap.off', 'settings.generation.coachAutoRecap.short', 'settings.generation.coachAutoRecap.full',
  'settings.generation.debug',
  'settings.hotkeys.reference', 'settings.hotkeys.outsideScheme', 'settings.hotkeys.platform', 'settings.hotkeys.delivery',
  'settings.appearance.lead', 'settings.appearance.theme', 'settings.appearance.themeHint', 'settings.appearance.theme.host',
  'settings.appearance.theme.system', 'settings.appearance.theme.light', 'settings.appearance.theme.dark', 'settings.appearance.theme.systemNow',
  'settings.appearance.locale', 'settings.appearance.locale.system', 'settings.appearance.locale.ru', 'settings.appearance.locale.en',
  'settings.appearance.hints', 'settings.appearance.hintsHint', 'settings.appearance.resultStyle', 'settings.appearance.resultStyleHint',
  'settings.appearance.resultStyle.bare', 'settings.appearance.resultStyle.sheet', 'settings.appearance.notifications',
  'settings.appearance.notificationsHint',
  'settings.appearance.notificationsText', 'settings.appearance.sounds', 'settings.appearance.soundMessage', 'settings.appearance.soundSubscriber',
  'settings.appearance.volume', 'settings.appearance.testSound',
  'sound.tone.chime', 'sound.tone.drop', 'sound.tone.bell', 'sound.tone.arpeggio', 'sound.tone.knock', 'sound.tone.double', 'sound.tone.soft',
  'sound.tone.blip',
  'settings.diagnostics.export', 'settings.diagnostics.clear', 'settings.diagnostics.clearConfirm',
  'settings.diagnostics.journals',
  // ── Extension pages: popup, options, debug (R16, contracts 1.2.0) ──
  'popup.fanId', 'popup.dialogNone', 'popup.needsChatSpace', 'popup.newcomersTooltip',
  'popup.refreshing', 'popup.signInLead',
  'popup.openSettings', 'popup.problems', 'signIn.lead', 'signIn.help', 'signIn.accessNote', 'signIn.signOutUnconfirmed',
  'signIn.againLead', 'signIn.sound', 'settings.save.saved', 'settings.save.failed', 'settings.nav.problem', 'settings.nav.new',
  'settings.onboarding.lead', 'settings.onboarding.progress', 'settings.onboarding.stepDone', 'settings.onboarding.stepTodo',
  // 1.26.0 (X55): the team lead's steps folded under «Ещё»; «Размер текста» of «Вид и звук».
  'settings.onboarding.more', 'settings.appearance.textSize', 'settings.appearance.textSizeHint', 'settings.appearance.textSizeLarge',
  'settings.appearance.textSizeNote',
  // 1.64.0: «Дать доступ к хабу» — the access step of a chatter of another site only (Fansly).
  'settings.onboarding.hub',
  'settings.status.warningOne', 'settings.status.warning.staleTabs', 'settings.status.row.extensionUpdatedToday',
  'settings.status.row.extensionUpdatedOn', 'settings.status.row.extensionStaleTabs', 'settings.status.leadPending',
  'settings.status.checkAllTooltip', 'settings.status.warning.quotaLow', 'settings.status.warning.quotaZero', 'settings.status.warning.sendUncertain',
  'settings.status.warning.hostPartial', 'settings.status.warning.hostModule', 'settings.status.go.account', 'settings.status.go.accounts', 'settings.status.go.personas',
  'settings.status.fanId', 'settings.status.consentOn', 'settings.status.consentNote', 'settings.status.row.chatspaceClosed',
  'settings.status.row.chatspaceClosedNote', 'settings.status.row.chatspaceChecking', 'settings.status.row.chatspacePartial',
  'settings.status.row.chatspacePartialNote', 'settings.status.row.chatspaceCopyOnlyNote', 'settings.status.row.chatspaceNotYetNote', 'settings.status.row.hubNoAccess', 'settings.status.row.hubDown', 'settings.status.row.hubUnknown',
  'settings.status.row.hubRefused', 'settings.status.row.accountNone', 'settings.status.row.accountNote', 'settings.status.row.bindingNoAccount',
  'settings.status.row.bindingNoAccountNote', 'settings.status.row.bindingChecking', 'settings.status.row.bindingMissing',
  'settings.status.row.bindingOnly', 'settings.status.row.personaNoPage', 'settings.status.row.personaNone', 'settings.status.row.personaArchived',
  'settings.status.row.personaReplace', 'settings.status.row.quotaUnknown', 'settings.status.row.quotaUnknownNote', 'settings.status.row.runningNone',
  'settings.status.row.runningItem', 'settings.status.row.soundOff', 'settings.status.row.soundNoTabs', 'settings.status.row.soundOn',
  'settings.status.row.soundNever', 'settings.status.row.soundLast', 'settings.status.row.contractValue', 'settings.status.row.contractOk',
  'settings.status.row.contractMissing', 'settings.status.row.contractNotYet', 'settings.status.row.previewSendOn', 'settings.status.row.previewSendOff',
  'settings.status.row.previewSendNote', 'settings.status.row.previewSendExact', 'settings.status.row.previewSendAnyBuild',
  'settings.status.row.previewSendAnyBuildNote', 'settings.status.row.contractReceiptExact', 'settings.status.row.contractReceiptAnyBuild',
  'settings.status.row.spendersOn', 'settings.status.row.spendersOff', 'settings.status.row.supportValue',
  'settings.status.row.supportNote', 'settings.role.owner', 'settings.role.teamLead', 'settings.role.chatter', 'settings.role.unknown',
  'settings.account.lead', 'settings.account.zone.connection', 'settings.account.zone.account',
  'settings.account.zone.diagnostics', 'settings.account.signedInAs', 'settings.account.signOut', 'settings.account.signOutTitle',
  'settings.account.signOutBody', 'settings.account.hubAddressLocked', 'settings.account.hubAddressHint', 'settings.account.hubAddressSave',
  'settings.account.access.granted', 'settings.account.access.missing', 'settings.account.connection.ok', 'settings.account.connection.down',
  'settings.account.connection.unknown', 'settings.account.connectionMeta', 'settings.account.connectionChecked', 'settings.account.checkConnection',
  'settings.account.deviceSignedIn', 'settings.account.deviceSince', 'settings.account.noPages', 'settings.account.noPersona',
  'settings.account.sdk.compatible', 'settings.account.sdk.incompatible', 'settings.account.sdk.unknown', 'settings.account.sdkHash',
  'settings.account.hubErrorsNone', 'settings.account.hubAccount', 'settings.account.hubAccountHint', 'settings.personas.lead',
  'settings.personas.pages', 'settings.personas.none', 'settings.personas.notFound', 'settings.personas.choose', 'settings.personas.emptyCatalog',
  'settings.personas.emptyPages', 'settings.personas.unavailable', 'settings.personas.loading', 'settings.personas.syncedAt',
  'settings.personas.syncNever', 'settings.personas.syncNow', 'settings.personas.toAccounts', 'settings.personas.onIt', 'settings.personas.unused',
  'settings.personas.archivedTag', 'settings.accounts.lead', 'settings.accounts.count', 'settings.accounts.empty',
  'settings.accounts.labelPlaceholder', 'settings.accounts.labelHint', 'settings.accounts.pageNone', 'settings.accounts.persona',
  'settings.accounts.soundOn', 'settings.accounts.copyId', 'settings.accounts.toTabUnavailable', 'settings.accounts.noSessionsHint',
  'settings.accounts.workingHint', 'settings.accounts.group.working', 'settings.accounts.group.seen', 'settings.accounts.group.noSessions',
  'settings.generation.lead', 'settings.generation.windowsHint', 'settings.generation.savedAs', 'settings.generation.deepClipped',
  'settings.generation.range', 'settings.generation.less', 'settings.generation.more', 'settings.generation.splitHint', 'settings.generation.on',
  'settings.generation.coachHistoryHint', 'settings.generation.coachAutoRecapHint', 'settings.generation.coachAutoRecapFullNote',
  'settings.generation.debugTitle', 'settings.generation.debugHint', 'settings.generation.renderTrace', 'settings.generation.renderTraceHint',
  'settings.generation.recapDefault', 'settings.generation.recapHint',
  'settings.hotkeys.lead', 'settings.hotkeys.platform.mac', 'settings.hotkeys.platform.win', 'settings.hotkeys.col.action',
  'settings.hotkeys.col.keys', 'settings.hotkeys.col.delivery', 'settings.hotkeys.delivery.delivered', 'settings.hotkeys.delivery.cancelable',
  'settings.hotkeys.delivery.reserved', 'settings.hotkeys.delivery.unverified', 'settings.hotkeys.deliveryNote', 'settings.hotkeys.fallback',
  'settings.hotkeys.removed', 'settings.hotkeys.buttonOnly', 'settings.appearance.scheme.light', 'settings.appearance.scheme.dark',
  'settings.appearance.localeHint', 'settings.appearance.hintsOn', 'settings.appearance.hintsNote', 'settings.appearance.soundOn',
  'settings.appearance.soundMessageHint', 'settings.appearance.soundSubscriberHint', 'settings.appearance.toneLabel',
  'settings.appearance.volumeHint', 'settings.appearance.soundState', 'settings.appearance.soundStateHint', 'settings.appearance.soundStateOk',
  'settings.appearance.soundStateNoTabs', 'settings.appearance.soundStateOff', 'settings.appearance.soundStateUnknown',
  'settings.appearance.soundFailed', 'settings.appearance.muteNote', 'settings.diagnostics.lead', 'settings.diagnostics.exportLabel',
  'settings.diagnostics.exportHint', 'settings.diagnostics.exported', 'settings.diagnostics.sizeLabel', 'settings.diagnostics.sizeHint',
  'settings.diagnostics.caches', 'settings.diagnostics.logs', 'settings.diagnostics.kb', 'settings.diagnostics.mb', 'settings.diagnostics.clearTitle',
  'settings.diagnostics.cleared', 'settings.diagnostics.counters', 'settings.diagnostics.countersNone', 'settings.diagnostics.journalsHint',
  'settings.diagnostics.previews', 'settings.diagnostics.previews.hint', 'settings.diagnostics.previews.check', 'settings.diagnostics.previews.running',
  'settings.diagnostics.previews.ok', 'settings.diagnostics.previews.cut', 'settings.diagnostics.previews.blocked', 'settings.diagnostics.previews.offline',
  'settings.diagnostics.previews.partly', 'settings.diagnostics.previews.server', 'settings.diagnostics.previews.site', 'settings.diagnostics.previews.tabReads',
  'settings.diagnostics.previews.tabCut', 'settings.diagnostics.previews.tabEmpty', 'settings.diagnostics.previews.tabNone', 'settings.diagnostics.previews.tabSilent',
  // E2: «Проверить связь», ChatGoose Doctor and the consent to the named reports of the connection.
  'settings.diagnostics.connection', 'settings.diagnostics.connection.hint', 'settings.diagnostics.connection.check', 'settings.diagnostics.connection.running',
  'settings.diagnostics.connection.ok', 'settings.diagnostics.connection.hubError', 'settings.diagnostics.connection.hubBlocked', 'settings.diagnostics.connection.offline',
  'settings.diagnostics.connection.adviceHubError', 'settings.diagnostics.connection.adviceHubBlocked', 'settings.diagnostics.connection.adviceOffline', 'settings.diagnostics.connection.lineHub',
  'settings.diagnostics.connection.lineHubError', 'settings.diagnostics.connection.lineHubNone', 'settings.diagnostics.connection.lineOther', 'settings.diagnostics.connection.lineOtherNone',
  'settings.diagnostics.connection.send', 'settings.diagnostics.connection.sent', 'settings.diagnostics.connection.queued', 'settings.diagnostics.connection.refused',
  'settings.diagnostics.doctor', 'settings.diagnostics.doctor.hint', 'settings.diagnostics.doctor.open', 'settings.diagnostics.reports',
  'settings.diagnostics.reports.hint', 'settings.diagnostics.reports.needTechnical', 'settings.diagnostics.reports.on', 'settings.diagnostics.reports.off', 'settings.diagnostics.reports.queued', 'settings.diagnostics.reports.example',
  'settings.diagnostics.reports.ex.who', 'settings.diagnostics.reports.ex.when', 'settings.diagnostics.reports.ex.calls', 'settings.diagnostics.reports.ex.probes',
  'settings.diagnostics.reports.ex.computer', 'settings.diagnostics.reports.ex.previews', 'settings.diagnostics.reports.ex.address', 'settings.diagnostics.reports.ex.never',
  'settings.diagnostics.reports.askTitle', 'settings.diagnostics.reports.askBody', 'settings.diagnostics.reports.askYes', 'settings.diagnostics.reports.askNo',
  'settings.diagnostics.journalsOff', 'journal.kind.operations', 'journal.kind.hubCalls', 'journal.kind.sendAttempts', 'journal.kind.newcomersCheck',
  // 1.20.0 (X47): «Аккаунт → Дополнительно» (DB-027) and the AI spend by feature (DB-022), debug only.
  'settings.account.advanced.signIn', 'settings.account.advanced.signInValue', 'settings.account.advanced.noExpiry',
  'settings.account.advanced.host', 'settings.account.advanced.hostValue', 'settings.account.advanced.noHosts',
  'settings.account.advanced.contract.ok', 'settings.account.advanced.contract.broken', 'settings.account.advanced.app',
  'settings.account.advanced.hint', 'settings.diagnostics.aiSpend', 'settings.diagnostics.aiSpendHint', 'settings.diagnostics.aiSpend.today',
  'settings.diagnostics.aiSpend.week', 'settings.diagnostics.aiSpend.feature', 'settings.diagnostics.aiSpend.runs',
  'settings.diagnostics.aiSpend.inserts', 'settings.diagnostics.aiSpend.tokens', 'settings.diagnostics.aiSpend.cache',
  'settings.diagnostics.aiSpend.cost', 'settings.diagnostics.aiSpend.total', 'settings.diagnostics.aiSpend.none',
  'debugPage.prompt.title', 'debugPage.prompt.lead', 'debugPage.prompt.copy', 'debugPage.prompt.source.echo', 'debugPage.prompt.source.cache',
  'debugPage.prompt.captured', 'debugPage.prompt.expires', 'debugPage.prompt.truncated', 'debugPage.prompt.manifest', 'debugPage.prompt.blocks',
  'debugPage.prompt.expiredTitle', 'debugPage.prompt.expiredBody', 'debugPage.prompt.echoOff', 'debugPage.prompt.fromCache',
  'debugPage.prompt.debugOff', 'debugPage.journal.title', 'debugPage.journal.lead', 'debugPage.journal.save', 'debugPage.journal.refresh',
  'debugPage.journal.empty', 'debugPage.journal.truncated', 'debugPage.journal.runs', 'debugPage.journal.run', 'debugPage.journal.kinds',
  'debugPage.journal.col.time', 'debugPage.journal.col.level', 'debugPage.journal.col.scope', 'debugPage.journal.col.text',
  'debugPage.journal.debugOff',
  // The journal's filters, pages and auto-refresh (NF-029), the stored deep window above the hub's limit, a sentence-case row of the reference.
  'debugPage.journal.filterAll', 'debugPage.journal.filterNone', 'debugPage.journal.matched', 'debugPage.journal.page', 'debugPage.journal.prev',
  'debugPage.journal.next', 'debugPage.journal.auto', 'settings.generation.deepOver', 'settings.hotkeys.row.variant',
  // 1.35.0 (X61): the popup's stage — the verdict, what to fix and its remedy; a site's switch in its own quiet row.
  'popup.verdict.readyLine', 'popup.verdict.checking', 'popup.alert.reloadOne', 'popup.alert.reloadMany', 'popup.alert.openTitle',
  'popup.alert.openBody', 'popup.alert.openFix', 'popup.alert.recheck', 'popup.alert.personaFix',
  'popup.alert.reloadShort', 'popup.alert.reloadTitleOne', 'popup.alert.reloadTitleMany', 'popup.alert.reloadBody',
  // 2026-10-21: «Скачать лог» (the popup and the dock)
  'log.download', 'log.downloadHint', 'log.downloaded',
  // 1.47.0: Voice — the chip, its studio in the dock's sheet, its takes and their handover into the chat's field.
  'dock.action.voice', 'dock.hint.voice', 'dock.badge.voiceReady',
  'voice.empty.title', 'voice.empty.body', 'voice.empty.write', 'voice.source',
  'voice.tone.label', 'voice.tone.calm', 'voice.tone.warm', 'voice.tone.playful',
  'voice.rewrite', 'voice.rewriteTooltip', 'voice.writing', 'voice.cancel', 'voice.script.label',
  'voice.script.placeholder', 'voice.script.revert', 'voice.script.counter', 'voice.script.tooLong', 'voice.script.badTag',
  'voice.script.markup', 'voice.script.empty', 'voice.script.edited', 'voice.tags', 'voice.tagsTooltip', 'voice.tag.warmly',
  'voice.tag.cheerfully', 'voice.tag.thoughtful', 'voice.tag.excited', 'voice.tag.whispers', 'voice.tag.chuckles', 'voice.tag.giggles',
  'voice.tag.sighs', 'voice.tag.shortPause', 'voice.tag.longPause', 'voice.make', 'voice.makeAgain',
  'voice.makeNew', 'voice.attach', 'voice.attachNoName',
  'voice.attach.waiting', 'voice.attach.attached', 'voice.attach.unknown', 'voice.attach.again', 'voice.attach.againLead',
  'voice.attach.againQuestion', 'voice.attach.failed', 'voice.leftover', 'voice.leftoverClear', 'voice.leftoverCleared', 'voice.leftoverRestore', 'voice.download', 'voice.downloaded',
  'voice.takes.label', 'voice.take', 'voice.take.working', 'voice.take.slow', 'voice.take.stale', 'voice.take.attached',
  'voice.take.attachedUnknown', 'voice.take.play', 'voice.take.pause', 'voice.take.seek', 'voice.take.check', 'voice.take.checkTooltip',
  'voice.take.select', 'voice.take.selected', 'voice.take.playFailed', 'voice.take.loading',
  'voice.take.notCharged', 'voice.take.maybeCharged', 'voice.restart', 'voice.confirm.unattached',
  'voice.confirm.working', 'voice.confirm.question', 'voice.confirm.yes', 'voice.reason.writing',
  'voice.reason.noScript', 'voice.reason.issue', 'voice.reason.working', 'voice.reason.attachOff', 'voice.reason.takesFull',
  'voice.reason.attaching', 'voice.reason.creating',
  // 1.49.0: the day's allowance beside «Озвучить» (the left and short lines are plural keys).
  'voice.allowance.out',
  // ── end of the extension pages ──
] as const;
export type UiTextKey = (typeof UI_TEXT_KEYS)[number];

/** Plural messages (`PluralMessage`): the form is chosen by `Intl.PluralRules` on `{n}`. */
export const UI_PLURAL_KEYS = [
  'popup.waitingReload',
  'common.hours', 'common.days', 'common.fans', 'common.money.dollars',
  'outreach.audience.conditions', 'outreach.audience.picked', 'outreach.audience.pickedNote', 'outreach.note.bought', 'outreach.note.waiting', 'outreach.note.gone', 'outreach.note.touched',
  'outreach.line.bought', 'outreach.line.aside', 'outreach.foot.write', 'outreach.offer.metaText', 'outreach.offer.metaMedia',
  'outreach.offer.bought', 'outreach.media.plusFree', 'outreach.media.posts', 'outreach.media.postsShort', 'outreach.media.count',
  'outreach.media.previews', 'outreach.media.previewsN', 'outreach.sheet.bought', 'outreach.summary.sentOf', 'outreach.summary.boughtFans',
  'outreach.chip.notWritten',
  'dock.quota.lowTooltip',
  'result.meta.parts', 'result.meta.variants', 'result.meta.partsEach', 'result.announce.ready', 'result.announce.retryIn',
  'recap.archiveLag', 'recap.newAfter', 'recap.coverage.whole',
  'recap.win.sectionsCount',
  'recap.board.more',
  'spenders.footer', 'spenders.footerNoTotal',
  // 2026-10-22: the Spenders header's count of a list the hub has more fans for than it holds («1000 из 1240 фанов»).
  'spenders.headOf',
  // 2026-11-12: «· N ушли» of the header.
  'spenders.gone.count',
  'fanPanel.footer', 'fanPanel.footerCoverage',
  'coach.archiveLag', 'coach.recap.none',
  // 2026-10-26: what each Recap of Coach's menu reads, and the line while one is built.
  'coach.recap.menu.fullWhat', 'coach.recap.menu.shortWhat', 'coach.recap.menu.fullAgain', 'coach.recap.menu.shortAgain',
  'coach.recap.buildingFull', 'coach.recap.buildingShort',
  // 2026-10-27: Coach's depth — «300 сообщений», how far back it reaches, what the archive holds, what an answer read.
  'coach.depth.messages', 'coach.depth.span.days', 'coach.depth.span.weeks', 'coach.depth.span.months', 'coach.depth.last.days',
  'coach.depth.last.weeks', 'coach.depth.last.months', 'coach.depth.footerStored', 'coach.more.exhausted', 'coach.turn.read', 'coach.turn.readAll',
  'coach.stage.reading',
  // 2026-10-26: a site whose «Новые» are not the hub's list (Fansly): the palette looked in Spenders alone.
  'palette.foot.chats', 'palette.foot.spenders',
  // «Онлайн»: how many online fans this pass already handled («1 разобран», «3 разобраны»).
  'online.elsewhere.done',
  'quickJump.unread',
  'settings.status.needActions', 'settings.status.warnings', 'settings.status.row.quotaLeft', 'settings.status.row.runningCount',
  // 1.30.0 (X53)
  'preview.media.count', 'preview.media.previews',
  // 1.35.0 (X61)
  'popup.site.reloadBody',
  // 1.49.0: what the page may still voice today; `{chars}` is the count as the studio prints it, the form follows `n`.
  'voice.allowance.left', 'voice.allowance.short',
] as const;
export type UiPluralKey = (typeof UI_PLURAL_KEYS)[number];

type CgWords<S extends string> = S extends `${infer Head}-${infer Tail}`
  ? `${Capitalize<Lowercase<Head>>}${CgWords<Tail>}`
  : Capitalize<Lowercase<S>>;

/** `CG-HUB-HOST-PERMISSION` → `hubHostPermission`. */
export type CgTextBase<C extends string> = C extends `CG-${infer Rest}` ? Uncapitalize<CgWords<Rest>> : never;
export type CgTitleKey<C extends string> = `cg.${CgTextBase<C>}.title`;
export type CgBodyKey<C extends string> = `cg.${CgTextBase<C>}.body`;

export function cgTextBase<C extends string>(code: C): CgTextBase<C> {
  const words = code.replace(/^CG-/, '').toLowerCase().split('-');
  return words.map((word, index) => (index === 0 ? word : `${word.charAt(0).toUpperCase()}${word.slice(1)}`)).join('') as CgTextBase<C>;
}

export function cgTitleKey<C extends string>(code: C): CgTitleKey<C> {
  return `cg.${cgTextBase(code)}.title`;
}

export function cgBodyKey<C extends string>(code: C): CgBodyKey<C> {
  return `cg.${cgTextBase(code)}.body`;
}
