export * from "./agent-doors";
// Slice 0a vocabularies: the closed capability matrix a key grant is drawn from,
// and the dataset registry that is the ONLY bridge from a dataset name to code.
export * from "./agent-read-capabilities";
export * from "./agent-read-datasets";
// Agent Read Plane vocabulary. Declared once and derived, so a drift between
// the enum, the counts and the per-operation matrices becomes a compile error
// rather than an inconsistent response body (see the file header).
export * from "./agent-read-registry";
export * from "./agent-reports";
export * from "./agent-team";
export * from "./chat-team";
export * from "./chatter-stats";
// Narrow device-token profiles (the chat extension's, H-3).
export * from "./client-token-scopes";
export * from "./contract-hash";
export * from "./custom-order-rules";
export * from "./custom-orders";
export * from "./fan-pulse";
export * from "./fan-queues";
export * from "./fan-sources";
// Where an invitation's link opens (package C4).
export * from "./join-links";
export * from "./matter-checks";
export * from "./matters";
export * from "./media-looks";
export * from "./of-link-fans";
export * from "./of-links";
export * from "./ofapi-actions-account";
export * from "./ofapi-actions-collections";
export * from "./ofapi-actions-publishing";
export * from "./ofapi-actions";
export * from "./ofapi-smart-links";
export * from "./ofapi-vendor-usage";
export * from "./outreach";
export * from "./own-shift-rows";
// The owner's agent door (`act:owner`, `/api/v1/owner-agent/call`), spread by routes.ts.
export * from "./owner-agent";
// Page management (docs/plans/2026-12-10-page-management): a change of a page's face, its two doors.
export * from "./page-changes";
export * from "./payment-reversals";
export * from "./people-message-kinds";
export * from "./people-messages";
export * from "./people-paths";
export * from "./people";
export * from "./person-start";
// House primitives (mills, platformEnum, the error body, pagination) — extracted
// from routes.ts so the agent route module shares ONE declaration of each.
export * from "./primitives";
// The products a person crosses between (the frames' switcher, `auth/me`).
export * from "./products";
export * from "./publication-files";
export * from "./publication-words";
export * from "./publications";
// Chargeback and refund clawback decisions (0456): owner queue, decision write, Ledger snapshot.
export * from "./reversal-deductions";
// «Мои деньги»: the chatter's own pay behind the person's switch (`GET /api/v1/account/pay`), spread by routes.ts.
export * from "./routes-account-pay";
// The chatter's own shift reports from the agency ledger (`GET /api/v1/account/reports`), spread by routes.ts.
export * from "./routes-account-reports";
// Slice B: owner administration of the Agent Read Plane's keys (issue / list / revoke).
export * from "./routes-agent-keys";
// Agent reports: named markdown pages an agent key publishes (package O), spread by routes.ts.
export * from "./routes-agent-reports";
// Agent Read Plane operations #1-#10 (spread into routeSchemas by routes.ts).
export * from "./routes-agent";
// The Anthropic accounts Hub spends (`/api/v1/admin/ai/accounts`), spread by routes.ts.
export * from "./routes-ai-accounts";
export * from "./routes-ai-openers";
export * from "./routes-ai-spend";
// The avatars of fans and pages (0551), spread by routes.ts.
export * from "./routes-avatars";
// A chatter's statistics (the cabinet's «Статистика»), spread by routes.ts.
export * from "./routes-chatter-stats";
// The chat extension's routes (client bootstrap…), spread by routes.ts.
export * from "./routes-client";
// Connection diagnostics: the report's shape and ChatGoose Doctor's door, spread by routes.ts.
export * from "./routes-connectivity";
// Заказ кастома: the candidates of a custom with no order (customs facts spec §8), spread by routes.ts.
export * from "./routes-custom-candidates";
// Заказ кастома (package I), spread by routes.ts.
export * from "./routes-custom-orders";
// Стирание фана: the ledger's feed, always empty.
export * from "./routes-erasures";
export * from "./routes-fan-queues";
export * from "./routes-fans";
// A model's forbidden words (0461): the owner's dictionary, spread by routes.ts.
export * from "./routes-forbidden-words";
export * from "./routes-learn";
// Дела: what waits for a person, by reason key (package D), spread by routes.ts.
export * from "./routes-matters";
// Media looks: frames of a page's own media for an agent key (look:media), spread by routes.ts.
export * from "./routes-media-looks";
export * from "./routes-model-applications";
export * from "./routes-of-link-fans";
export * from "./routes-of-links";
export * from "./routes-ofapi-banned-words";
export * from "./routes-ofapi-collection";
export * from "./routes-ofapi-exports";
export * from "./routes-ofapi-media";
export * from "./routes-ofapi-read-collections";
export * from "./routes-ofapi-vendor";
// The operator screen's one read (`GET /api/v1/ops/live`), spread by routes.ts.
export * from "./routes-ops-live";
// «Рассылки» kept by Hub (outreach-store-v1), spread by routes.ts.
export * from "./routes-outreach";
// The owner's login of a page's server browser (Project Browser PR 15).
export * from "./routes-page-browser";
// Page management's two doors (0463), spread by routes.ts.
export * from "./routes-page-changes";
export * from "./routes-payment-reversals";
// Система → «Сообщения людям»: the server's sender of messages to people, off twice (package S), spread by routes.ts.
export * from "./routes-people-messages";
// The people registry (team list, the owner's card and writes, the agent feed and proposals), spread by routes.ts.
export * from "./routes-people";
// Workboard pots (0443, H11): owner pot management, distributions, and K2 feed.
export * from "./routes-pots";
export * from "./routes-publication-files";
// Publications: wall posts through Hub (owner + agent drafts), spread by routes.ts.
export * from "./routes-publications";
// Gengar's line of a sale's dispute (the sale game, PR-H3).
export * from "./routes-sale-arbiter";
// Цепочка продажи (package T): from one sale, whose it is down to its payout.
export * from "./routes-sale-chain";
export * from "./routes-sale-claims";
// «Чья продажа» «со слов» through Hub (review R2b-3).
export * from "./routes-sale-decisions";
// The ledger's feed of computed sale homes (0441).
export * from "./routes-sale-homes";
export * from "./routes-shift-handins";
// Workboard's five live numbers of the person's own shift going on (`GET /api/v1/account/shift-live`), spread by routes.ts.
export * from "./routes-shift-live";
// «Смены» and «Мои смены»: what stands between a day's shifts and the report it is paid by (`GET /api/v1/shift-report-notes`).
export * from "./routes-shift-report-notes";
// Команда → «Разбор смены» (`GET /api/v1/team/shift-review`), spread by routes.ts.
export * from "./routes-shift-review";
// One sign-in across the names (the one-time code between names), spread by routes.ts.
export * from "./routes-signin";
// Fansly Sync Engine owner routes (history requests), spread by routes.ts.
export * from "./routes-sync";
// Система → «Состояние»: the routines and copies of every place (package P), spread by routes.ts.
export * from "./routes-system-state";
// Выплаты from the agency ledger (`GET /api/v1/team/ledger-payouts`), spread by routes.ts.
export * from "./routes-team-ledger";
export * from "./routes-team-questions";
export * from "./routes-teams";
export * from "./routes-workboard-live";
export * from "./routes-workboard-rows";
export * from "./routes-workboard-today";
export * from "./routes";
export * from "./sale-claims";
export * from "./sdk-runtime";
// A going shift as it would stand were it closed now: what it still lacks to be counted (the report board's «предварительно»).
export * from "./shift-live-rules";
export * from "./shift-pause-policy";
export * from "./shift-report-board";
export * from "./shift-review-audit";
// «Разбор смены» in parts: the summary, one chat and a search, cut from the one review.
export * from "./shift-review-parts";
// The shift review's quality numbers, one definition for the review's screen and «Смены» (`teamChatterNumbers`).
export * from "./shift-review-rules";
export * from "./system-state";
export * from "./waiting-groups";
// What a session opened without a password leaves to one opened with it.
export * from "./web-session-scopes";
// Client-side stop-reason predicate (coach-chat spec §8): surfaced through the
// contracts barrel — the same path that carries shared TYPES to the SDK — so
// out-of-workspace consumers (the extension) can import it from @kernel/sdk and
// apply it to a terminal stop reason before committing/attaching a generation.
export { isOutputExhausted } from "../shared/index";
// The `hub` CLI's dollar flags (`hub cross-spenders --min-source-spend 20`)
// become mills through the money codec, never through a CLI copy of it.
export { millsFromDollars } from "../shared/index";
