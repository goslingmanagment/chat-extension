# R20: ChatGoose на fansly.com — архитектура

Версия 2 (набор документов v7), 2026-10-12, после арены-ревью (Opus 5.5 + astra, max, два раунда); ответы владельца —
2026-10-13 (X37). Как построить второй хост — fansly.com — правильно по устройству и быстро: пакеты и границы, интерфейсы, миры страницы, фон, потоки, бюджеты,
стенд, изменения хаба. **Что** строим — `spec.md` (требования `FS-*`); **в каком порядке** — `plan.md` (PR); **как** —
этот документ. Где спецификация и этот документ расходятся в устройстве, действует этот документ; в поведении для
чаттера — спецификация. Всё, что здесь не сказано, — как у ChatSpace (`docs/architecture.md`).

**Основание.** Семь исследований 2026-10-12: код расширения (S1a, S1b), бандл fansly.com `main.2e6b96097a4bb73b` (S2),
старое расширение 2.9.0 → 2.10.1 (S3), хаб на проде `a3449f77` (S4), FBuddy (S5), Firefox (S6). Затем арена-ревью
версии 1: два независимых отчёта, сверка и единый список правок; решающие утверждения координатор перепроверил по коду,
бандлу и проду (только чтение). Всё вне репозитория: исследования — `~/Documents/Codex/r20-detail-2026-10-12/research/`,
арена — `~/Documents/Codex/r20-detail-2026-10-12/arena/`. Ссылки `main:N` — строка `pretty/main.2e6b96097a4bb73b.js`
снимка `~/Documents/Codex/fansly-web-bundle-2026-10-12/`.

## 0. Главное

| # | Решение | Почему |
|---|---|---|
| А1 | Два сайта — одно расширение с **реестром хостов**, **адаптером хоста**, **манифестом фич** с допуском по действиям и **профилем сайта**. Общий код сайт не называет | вопрос владельца: фичи на одной или обеих платформах, разный вид панели. Сейчас ChatSpace прошит в шести местах ядра, а контракты закрыты под него (S1a §6, S1b §6) |
| А2 | **Бюджеты ChatSpace не двигаются.** Общий код меняется только с оплатой в том же PR (реестр байтов, §3.2); код только одного сайта не меняет ни одного файла, который грузит другой. Это держат раздельные сборки ленивых чанков по сайтам, срезы общих таблиц по сайту и гейт | запас ChatSpace (0.2.4): MAIN 71 Б, тап 37 Б, ранний изолированный 704 Б (после F3 — 444 Б, §3.2), слой `ai` 763 Б, реестр протокола вкладки 1 357 Б; фон — 7 500 Б до сигнального порога |
| А3 | Фон — ядро и ленивые чанки сайтов (`bg/chatspace`, `bg/fansly`) с контрактом `BackgroundHostModule`; ядро **измеримо освобождается** до первой службы Fansly | `background.js` — 811 700 Б при сигнальном пороге 819 200, ни одного `import()` (проверено) |
| А4 | MAIN Fansly только наблюдает сеть страницы: один скрипт ≤ 16 КиБ gzip, ≤ 1 мс. DOM, вставка, передача файлов — в изолированном мире | у Fansly нет моста вставки, поле — `textarea` с `ngModel`; `execCommand` расширения даёт честные `beforeinput`/`input` (S6 Q6) |
| А5 | Тексты сообщений не покидают MAIN, кроме снимка генерации по запросу. Через мост — метаданные; печатание (46 % кадров) и квитанции прочтения не идут. У всей удержанной памяти и очередей — общие пределы; переполнение даёт `unknown`, а не ложный результат | дорогое место — мост, а не разбор (S2 §1.4); FS-PRIV-1 |
| А6 | Маршрут без хука `history`: путь, три наблюдателя маршрута, два узких наблюдателя внутренних якорей, `popstate`/`pageshow`; Navigation API — дополнительный сигнал (Firefox ≥ 147) | смена чата пересоздаёт контейнер в той же задаче, что `pushState` (S2 Q4, Q6); поле и блок контакта Fansly пересоздаёт и без смены адреса (`main:56262-56275`, `main:74512`). FS-RTE-3 закрыт |
| А7 | Отправку человеком распознаёт MAIN: последнее **доверенное** событие жеста и проверка «его доставка ещё идёт» (`eventPhase !== NONE`) в нативном `loadstart` XHR → квитанция ровно `POST /api/v1/message` → эхо по id | между слушателями нативного события браузер исполняет микрозадачи, поэтому метка «до микрозадачи» гасла раньше `send()` страницы (проба в Gecko 155 и Chromium 153); FBuddy может «проглотить» отправку без единого события XHR (S5 §2.6) |
| А8 | Hi на Fansly: начало разговора доказывает и личные сообщения считает клиент — вкладка по ответам страницы или проход «Новых»; хаб проверяет id и порог. Решение владельца — §15.1 п. 2 (X37) | правило хаба «пустая страница» доказано у 0 из 593 новых чатов, правило старого «короткая страница» — у 562 (S4 HF-5) |
| А9 | Свои запросы к Fansly делает только фон, через пакет `fansly-api` и по списку. Сессия и статусы ответов страницы — из `webRequest` (`onBeforeSendHeaders`, `onCompleted`); шаблон и охлаждение переживают сон фона в `storage.session` | X4, FS-NET-1; фон засыпает через 30 с (S6 Q3); 429 вызывают и чужие запросы со страницы |
| А10 | Отправка приветствия — своя машина состояний HTTP и свой журнал, с последней сверкой и надёжной записью перед сетью; X8 ChatSpace не трогается. На хабе у Fansly свой допуск приветствия, без флага `previewSend` | контракт X8 построен на очереди ChatSpace и `generationRef` (S1a §2.1.5); хаб сейчас требует для приветствия `previewSend` (`client-claim.ts:52-66, 198-212`) |
| А11 | FBuddy стоит у всех чаттеров. Отсюда правила: только `construct`-ловушки, без копий методов на экземплярах, без постоянного слушателя `message` на `window`, идемпотентный слот шапки, тосты не справа снизу | иначе молча ломаются его фильтр слов и журнал, а его постинг тел ответов в `window` будил бы наши слушатели (S5 §3) |
| А12 | Права Fansly опциональные (`optional_host_permissions` + `optional_permissions: ["webRequest"]`). Скрипты регистрирует фон после выдачи и заново на каждом старте; уже открытым вкладкам — маленький изолированный баннер «перезагрузите вкладку» через `scripting.executeScript` | статические хосты дали бы права и точку внимания всем установкам (S6 Q2); регистрация не внедряется в открытые документы, а обновление её стирает (S6 Q1) — без баннера ≈ 10 вкладок молча гасли бы после каждого обновления |

## 1. Два сайта в одном расширении

### 1.1 Что общее и что своё

| Слой | Общее для сайтов | Своё у сайта |
|---|---|---|
| контракты | идентичности, `HostPort`, операции, AI, фасад хаба, модели видов, авторский манифест фич | реестр моста, протокол вкладки сайта, ветка отчёта контракта, ключ настроек сайта, коды ошибок, операции AI сайта |
| логика (`core`) | домен, службы, контроллеры; сайт берётся из привязки и профиля; порты политики AI | `core/src/{domain,services,application}/hosts/fansly/*` |
| интерфейс (`ui`) | kit, док, доски, страницы; вид меняет профиль | `ui/src/hosts/fansly/*`: заметки, войс, vault, «Регистрация», «Новые» Fansly |
| страница | `host-kit`: загрузчик MAIN, мост, `guard`, слои, keep-bottom, проба клавиш — перенос из ChatSpace байт в байт | `host-chatspace`, `host-fansly` |
| сеть | `hub` (только фон) | `fansly-api` (только фон, только Fansly) |
| сборка | корни композиции, общий исходник | своя сборка ленивых чанков со своим планом слоёв, свои входы, фоновый чанк, тексты, бюджеты |
| тесты | e2e-обвязка, поддельный хаб | стенд сайта, поддельный API и сокет сайта, сосед (FBuddy), `TestHostConfig` |

### 1.2 Реестр хостов

`apps/extension/src/hosts/{index,types,chatspace,fansly}.ts` — данные, читаются при сборке, заменили `hosts.ts` (F2):
```ts
interface HostDescriptor extends RuntimeHostRow {             // адреса — из строки рантайм-таблицы сайта
  kind: HostKind; platform: Platform;
  scripts: { main: ScriptSpec; isolated: ScriptSpec; notice?: ScriptSpec; extra?: readonly ScriptSpec[] };
  permissions: { origins: readonly string[]; optional: boolean; api?: readonly OptionalApi[] };
  lazy: HostLazyBuild;                                          // своя сборка ленивых чанков (§3.2), F2b
  background?: { chunk: string };                               // фоновый модуль сайта (§3.3), F1
  mainWorldSources: readonly string[];                          // папки кода мира страницы: гейт `guard`
  budgets: {                                                    // строки `pnpm size`, по порядку
    scripts: readonly { entry: string; label: string; gzipBytes: number }[];
    contracts: readonly { label: string; entry: string; gzipBytes: number }[];  // пробы контрактов сайта (F2b)
  };
  contractCheck: { module: string; bundlesRootEnv: string };   // модуль контракта; переменная с корнем копий бандлов
  archiveMarkers: { code: readonly RegExp[]; libraries: readonly RegExp[] };  // чужой код, который не уходит никогда
  test: TestHostConfig;                                         // подмены тестовой сборки (§13); пока `pageMatches` стенда
}
interface HostLazyBuild {
  root: string;                                   // папка в XPI: `<root>/<вход>.js`, общие чанки — `<root>/chunks/`
  entries: Readonly<Record<string, string>>;      // имя входа → исходник (от `apps/extension/lazy`), в порядке входов сборки
  layers: readonly string[];                      // слои по порядку бюджетов, первый — док; [] — режет сам сборщик
  beforeTheDock: readonly string[];               // слои до дока: общее с ними у дока — чанк `kernel`
}
interface RuntimeHostRow { matches: readonly string[]; quietDomains: readonly string[] }  // [] — сайт не «тихий» (X4)
type ScriptSpec = { entry: string; file: string; world: 'MAIN' | 'ISOLATED'; registration: 'manifest' | 'dynamic' | 'execute' };
```
Из реестра выводятся: манифест и его проверка (`build/manifest.ts`), входы WXT, **сборки ленивых чанков по сайтам**, WAR по
сайту, хосты RPC фона и звука, регистрация скриптов, онбординг страниц, гейты (`MAIN_WORLD_*`, `ISOLATED_BUNDLES`), строки
бюджетов, `archive-check`, `host-contract-check --host`. Код одного сайта никогда не импортирует запись другого.
Сборки ленивых чанков (как построено в F2b): `lazySitesOf(test)` даёт сборки сайтов реестра по порядку, `buildLazyChunks`
собирает их одну за другой, каждую в свою папку, `finalizeManifest` пишет по записи WAR на сборку — для страниц её сайта.
До P7a0 у тестовой сборки с одним сайтом была ещё пустая вторая (`SECOND_LAZY_BUILD`, `lazy/second-site/empty.js`) —
чтобы путь «две сборки рядом» работал в e2e; с записью Fansly (P7a0) её место заняла сборка `lazy/fansly` в обоих видах
сборки, а заглушка удалена.

**Сделано P7a0 (запись Fansly).** `hosts/fansly.ts`: оба скрипта — `fansly-main.js` (MAIN) и `fansly.js` (ISOLATED) —
`registration: 'dynamic'` в выпуске **и в тестовой сборке**; сборка `lazy/fansly` (пока один вход — `bridge-validation`,
слоёв нет); права — опциональные `https://fansly.com/*`, `https://apiv3.fansly.com/*` и `webRequest`; стенд —
`FANSLY_TEST` (`localhost`); строки бюджета 16 и 30 КиБ (§3.1); маркеры архива (папка копии бандла, атрибут
`_ngcontent-…` Angular, пакеты `@angular/*`); модуль проверки контракта — P7h (`tools/host-contract-check/anchors-fansly.ts`, §7.16). Строка рантайма —
`hosts/runtime/fansly.ts` (адреса, `FANSLY_LAZY_ROOT`); в P7a0 в таблицу `RUNTIME_HOSTS` она **ещё не входила** (P9a подключает её для рукопожатия, см. §4): таблицу целиком
читают ядро фона и страницы, её строка Fansly двигает их байты и включает разводку `PerHost` (хосты RPC вкладок, модули
фона, срезы фич, страницы, платформы bootstrap старого хаба) — это P7i и P9a вместе с регистрацией вкладки и
скриптов.

Рантайму достаётся отдельная лёгкая таблица — `apps/extension/src/hosts/runtime/{index,<сайт>}.ts`: адреса сайта (`matches`,
`quietDomains`), `isQuietHost`, loopback тестовой сборки; вид и платформа — из контрактов (`HostKind`, `Platform`, P4a1).
Корень ленивой сборки сайта (`CHATSPACE_LAZY_ROOT` в `runtime/chatspace.ts`) — константа рядом со строкой, не поле таблицы:
он нужен только вкладке сайта (вход отдаёт его адаптеру, `HostAdapter.lazy.root`, §1.3), фону и страницам — нет.
Входы сайта читают только свою строку (`runtime/<сайт>.ts`), фон и страницы — всю таблицу; запись реестра берёт адреса из
строки, а не наоборот. Поля сборки в бандлы не попадают: реестр не импортирует никто из того, что уходит в XPI, и сама
таблица его не читает (правило `host-registry-build-only` в `.dependency-cruiser.cjs`); тест манифеста и гейт `build-data`
(`pnpm gates`, §1.8) ищут поля сборки в собранных файлах. Разводка сайтов в корне композиции (хосты RPC, источники звука) пишется `satisfies PerHost<…>`: новая
строка таблицы не проходит typecheck, пока корень её не учёл; байты ChatSpace при этом не меняются (выведение карт в рантайме
стоило бы ≈ 240 Б фона).

### 1.3 Адаптер хоста

Вход сайта передаёт свой адаптер в общий корень композиции вкладки: `composeTab(env, adapter)`. `tab/runtime`, `keys`,
`app`, `controllers`, `host-facts`, `action-gate`, `surfaces` работают с общим `HostPort` и адаптером и не импортируют
пакет сайта (F3). Тип `HostAdapter` живёт в композиции приложения (`apps/extension/src/composition/tab/adapter.ts`): ему
нужен `TabEnv` приложения, а нижним пакетам импортировать приложение нельзя (`.dependency-cruiser.cjs`,
`nothing-imports-the-app`). Пакеты хостов отдают стартеры (`host-chatspace/src/isolated/starter.ts`), адаптер
собирается во входе сайта (`entrypoints/chatspace.content.ts`).

Адаптер — **две половины**, по тому, когда вкладке нужен их код (F3). Ранняя — в изолированном бандле сайта, с
`document_start`. Половина приложения — в чанке `tab-app` своей ленивой сборки, вместе с приложением: чего приложение не
зовёт до своей загрузки, в раннем бандле не лежит. Одно `liveConfigOf` ChatSpace тянет за собой правила флагов bootstrap —
≈ 2 КиБ gzip при запасе раннего бандла около 0,5 КиБ (§3.2).
```ts
// ранняя половина — изолированный бандл сайта
interface HostAdapter<P extends HostPort = HostPort> {
  readonly kind: HostKind;
  start(env: HostStartEnv): StartedHost<P>;                     // наши хосты мёртвого экземпляра прочь; монтирование и тема сразу, мост и HostPort за ними
  keyProbe(doc: Document, roots: ShadowRegistry): KeyOwnership;  // чьё поле в фокусе, открыто ли окно сайта
  keyPending(dock: Element): (waiting: boolean) => void;        // метка ждущей клавиши на хосте дока (HK-024)
  routeOfLocation(location: Pick<Location, 'pathname'>): RouteKey;  // ранний разбор адреса для клавиш
  readonly hotkeyClient: HotkeyClient;                          // клиент схемы клавиш: 'extension' | 'fansly' (§1.5, F5)
  readonly lazy: HostLazyPlan;                                  // { root }: где лежит своя ленивая сборка
}
interface HostStartEnv extends TabEnv { redeem; lazy(entry); navInsertTimeoutMs(); onDiagnostic(diagnostic) }
interface StartedHost<P> { staleHosts; mounts: HostMounts; theme: HostThemeSource; bridge: Promise<HostBridge | null>; host: Promise<P> }

// половина приложения — чанк tab-app сборки сайта
interface HostAppAdapter<P extends HostPort = HostPort, C = unknown> {
  liveConfigOf(bootstrap: Bootstrap | null, fuse: SendFuseState | null): C;  // у ChatSpace — часть B (тап, X8, пометка AI)
  configure(host: P, config: C): Promise<unknown>;                         // вкладка применяет только новое значение
  readonly features: FeatureSlice;                                         // срез манифеста фич сайта (§1.4, F4)
  readonly contract: HostContractShape;                                    // ожидаемый набор якорей сайта (§7.12, F7)
  ui(theme: HostThemeSource): HostUiProfile;                               // профиль сайта для интерфейса (§1.5, F5)
  ai(lazy: <T>(entry: LazyEntryName) => Promise<T>): AiHostPolicy | Promise<AiHostPolicy>;  // политика AI сайта (§1.6, F10)
}
```
- **Половина приложения.** Срез манифеста фич — `HostAppAdapter.features` (§1.4, сделано в F4); порты политики AI —
  `HostAppAdapter.ai` (§1.6, §9.1, сделано в F10). Профиль сайта (§1.5) разложен по тому же правилу (сделано в F5):
  клиент схемы клавиш (`HostAdapter.hotkeyClient`) читает ранний диспетчер — он в ранней половине; палитра, вариант и
  лист дока, фразы — с приложением (`HostAppAdapter.ui`).
- **План ленивых чанков** — данные: каждый чанк — `<root>/<вход>.js` своей сборки. Хост с первым кадром MAIN грузит
  `bridge-validation`; ранний бандл с первым местом для дока, первой нашей клавишей или первой командой страницы —
  `tab-protocol` и `tab-app` (с половиной приложения); остальное приложение грузит по имени. Имена входов у сайтов
  общие, корень свой: у ChatSpace — `lazy`, сборка по сайтам (F2b) переносит его в `lazy/chatspace`.
- **Монтирование, реестр корней, тема** (`HostMounts`, `ShadowRegistry`, `HostThemeSource`) описаны в `adapter.ts`
  структурно: это общий механизм наших закрытых хостов (`host-kit`, P5), а не ChatSpace.
- **Типы.** Порт сайта виден как свой тип только в его половинах (`HostAdapter<ChatSpaceHostPort>` во входе,
  `HostAppAdapter<ChatSpaceHostPort, ChatSpaceLiveConfig>` в `composition/tab/hosts/chatspace/app.ts`); общий код
  держит `HostPort`.

Каждый бандл несёт ровно одну половину одного адаптера — выбор при сборке, поэтому код второго сайта в бандл не попадает.

### 1.4 Манифест фич и допуск

Манифест — данные в трёх файлах контрактов: `contracts/src/features/common.ts` (вид фичи, чип, клавиша — для фич
обоих сайтов, без сведений о сайте), `features/chatspace.ts` и `features/fansly.ts` (ветки своего сайта и фичи только
этого сайта). Корень композиции сайта импортирует `common` и **свой** файл: срез делает граф модулей при сборке.
Фильтр в рантайме оставил бы записи другого сайта в бандле — так до F4 `FEATURE_POLICIES` целиком лежал в
`background.js`. Инструменты (паритет, гейт полноты) читают все три файла; строки паритета живут в `tools/parity` по
ключу фичи.
```ts
// contracts/src/features/types.ts — контрактам доступен только zod (.dependency-cruiser.cjs:63)
interface FeatureCommon {
  kind: 'ai' | 'board' | 'panel' | 'host-action' | 'service';
  chip?: { group: DockChipGroup; priority: number; icon: DockIconId | null };  // объединения в contracts/src/vm/dock.ts; null — слово на любой ширине
  hotkey?: HotkeyActionId;                                                      // строковое объединение в контрактах
}
interface Requirement<F = ClientFeatureFlag, C = HostCapability> {  // всё внутри — AND
  flags: readonly F[];                            // флаги страницы из bootstrap
  hostCapabilities: readonly C[];                 // возможности отчёта сайта
  clientNeeds?: readonly ClientHubCapability[];   // что нужно собственным вызовам клиента сверх решения хаба
}
interface FeatureOnHost<F, C, S = MountSurfaceKind> {
  base: Requirement<F, C>;                                                     // общее для всех действий
  actions: Partial<Record<'generate' | 'insert' | 'send', Requirement<F, C>>>; // своё у действия, вдобавок к base; нет ключа — у фичи на сайте нет такого действия
  surfaces: readonly S[];
  source?: 'hub' | 'host-pass' | 'page';
}
```
Иконки и группы чипов отображает `ui/kit` (`kit/chips.ts`) — его тест проверяет, что у каждой группы есть слот, а
каждая иконка нарисована; действия клавиш проверяет тест `core/src/domain/hotkeys` против вендоренной схемы.

**Как построено в F4.** Файлы манифеста — только подпути (`@cg/contracts/features/{types,common,chatspace,fansly}`):
корень `@cg/contracts` импортирует ранний изолированный бандл, и всякий модуль, который корень реэкспортирует, стоил бы
ему байтов. Файл сайта может называть флаги, возможности и поверхности, которых в общих словарях ещё нет (параметры
`Requirement`): у Fansly это `FanslyCapability` и `FANSLY_SURFACES_AHEAD` (`header-slot` и панели); свои флаги Fansly
(`drafts`, `voice`, `notesFill`, `notes`, `vault`, `registration`) F4 называл впереди словаря (`FANSLY_FLAGS_AHEAD`), P4b3
перенёс их в `CLIENT_FEATURE_FLAG_NAMES`. Называет их только файл Fansly: флаги файла ChatSpace — `ChatSpaceFeatureFlag`,
общий словарь без этих шести (их нет на странице OnlyFans, HF-2), так что компилятор не пустит их туда;
флаг, которого страница не перечисляет, читается `flag_off`. Срез сайта собирает корень его композиции:
`apps/extension/src/composition/features/chatspace.ts` (`featureSlice(FEATURES_COMMON, CHATSPACE_FEATURES)`), фон и
страницы берут срезы по сайту из `composition/features/index.ts` (`satisfies PerHost<FeatureSlice>`), вкладка — из
половины приложения своего адаптера (`HostAppAdapter.features`, §1.3). Срез Fansly ядро фона импортировать не может:
`features/fansly.ts` — файл Fansly, и граф ядра его не содержит (§1.8, правило `background-core-graph`). Ядру его
отдаёт работающий модуль `bg/fansly` (P7i, §7.22: поле `BackgroundHostHandle.features`); пока модуль не поднялся,
`featuresOf('fansly-web')` в фоне — `null`, и фон ничего Fansly не допускает. Страницы расширения несут оба сайта и
берут срез Fansly сами (`PAGE_FEATURES` в `composition/pages.ts`). Тест сборки
`apps/extension/test/feature-slices.test.ts` дописывает в `features/fansly.ts` новую запись и собирает ленивые чанки
ChatSpace: ни байта разницы, и сборка этот файл не загружает.

Чистая функция `core/src/domain/features/admission.ts`: `admission(slice, id, action, facts)`, где `action` —
`generate` / `insert` / `send` или `null` (сама фича: `base`), `facts` — как читает спрашивающий: `flag(name)` (флаг
страницы; у шлюза токенов в фоне — свежий bootstrap слоя хаба), `serves(capability)` (что объявил bootstrap — для
`clientNeeds`), `host?(capability)` (отчёт сайта; во вкладке есть, в фоне нет — возможности сайта проверяет вкладка).
`onPage(bootstrap, page, host?)` даёт факты одной страницы. Ответ:
- `{state: 'absent'}` — фичи нет в срезе сайта (или у неё нет такого действия): не рисуется, клавиша зарезервирована;
- `{state: 'off', reason}` — не выполнено что-то из `base` или требования действия, первое по порядку: флаг страницы
  (причина хаба: `flag_off`, `disabled`, `hub_not_ready`…), `clientNeeds` (`hub_not_ready`), возможность сайта
  (`host_degraded` → CG-HOST-CONTRACT);
- `{state: 'on'}`.
Права и настройки сайта (`via-tab`, «Включить Fansly») добавляют в факты PR Fansly, которые их вводят (P9a, P14b1).
`admissionState` читает ответ как флаг (`FlagState`), чтобы слова и коды отказа были прежние (`flagReasonVm`,
`flagRefusal`); `absent` — как `platform_unsupported`.

Правила:
- Решение хаба о странице клиент не повторяет: платформу и готовность хаба (`hub_not_ready`) хаб уже учёл в
  `pages[].features[flag]` по своей таблице `CLIENT_FEATURE_REQUIREMENTS`. До F4 клиентская `CLIENT_FLAG_REQUIREMENTS`
  эту таблицу дублировала (и для `newcomers` требовала `audience-new-v1` — на Fansly неверно). С F4 в ней только нужда
  транспорта самого клиента — `{freshText: ['context-v1']}`, она же `clientNeeds` у `fresh-text` в обоих срезах;
  `pageFlagState` (`core/src/domain/ops/flags.ts`) читает одну функцию страницы. Таблица хаба повторена только в
  поддельном хабе (`HUB_FEATURE_REQUIREMENTS` в `packages/testing/src/scenarios/hub/http.ts`, по `bd3eec06`):
  P6c1 добавил столбец Fansly HF-2; `HUB_FEATURE_CAPABILITIES` выводится из столбца OnlyFans, того же, что в `6ee3d627`.
  Что таблица флагов ChatSpace на нынешнем хабе та же, держит `packages/testing/src/fake-hub/flag-table.test.ts`:
  прежнее правило, замороженное по `main`, против нового на каждом пресете поддельного хаба и на каждом отставании хаба.
- Генерация, вставка и отправка допускаются раздельно. «Только копировать» (FS-DOCK-3) — состояние чата, его
  вычисляет `core/src/application/ai/workspace.ts` (`readSituation`) — по допуску `insert` у `reply`.
- `admission` читают: док (действия, чипы, «только копировать»), старт генерации во вкладке и в планировщике фона
  (`startPrecondition`, свежий текст), справочник клавиш (строки фич, которых у сайта нет, не рисуются), popup (счёт
  «Новых» — только где они из хаба), токен `insert` (`background/token-gate.ts`: допуск вставки хоть одной фичи
  сайта). `FEATURE_FLAGS` и `FEATURE_POLICIES.flag` удалены. Доски, «Статус» и фоновые службы читают флаги своей
  страницы, как прежде: им допуск понадобится с первой фичей Fansly, которая там отличается (P9*, P10*).
- Вне манифеста и корней композиции нет второй таблицы платформенных условий (гейт §1.8). Отрицательные фикстуры F4:
  выключенный `insertion` не закрывает генерацию; отправка из превью ChatSpace требует и `previewSend`, и `newcomers`.

| Фича | ChatSpace | Fansly |
|---|---|---|
| `reply`, `fix`, `hi`, `ping` | `base` — без флагов (мастер-выключатель и версию проверяет хаб); `insert` — `insertion` | `base` — `drafts` (новый флаг, только Fansly, HF-12); `insert` — `insertion` |
| свежий текст для них | `freshText`, `clientNeeds: context-v1` | то же |
| `recap`, `review`, `coach` | `recap`, `review`, `coach` | те же |
| `spenders`, `fan-panel`, `sound` | `spenders`, `fanPanel`, `sound` | те же; `groupId` фана в Spenders — §8.11 |
| `newcomers` | `base` — `newcomers`, источник — хаб (`audience-new`); `send` — вдобавок `previewSend` и возможности сайта `previewSend`, `receipt` | `base` — `newcomers`, источник — проход (Б17); `send` — `newcomers` (HF-3), без `previewSend` |
| `preview-send` | `previewSend`; возможности сайта `previewSend`, `receipt` (`newcomers` не нужен: его просит только приветствие) | `absent` |
| `voice` | `absent` | `voice` (скрипт и озвучка) |
| `notes`, `notes-fill` | `absent` | `notes`; заполнение — `notesFill` |
| `registration`, `vault` | `absent` | `registration`, `vault` |
| `via-tab` | `absent` | настройка, без флага |
| `human-send` (P7i) | `wsTap` страницы операции: отправку видит сокет ChatSpace | без флага: отправку видит MAIN (жест, квитанция, эхо) |
| `navigation`, `palette` | `navigation`; окно палитры — без флага, её переходы в чаты — `navigation` | `absent` до P17 |

`wsTap` — только ChatSpace: он регистрирует отдельный тап `chatspace-ws.js`. У Fansly наблюдение сети — часть
единственного MAIN, его регистрируют «Fansly включён» и права (§4).

### 1.5 Профиль сайта для интерфейса

Как построено в F5 (`contracts/src/vm/host-profile.ts`, 1.15.0):
```ts
interface HostUiProfile {                                         // в MountDeps.profile каждой поверхности вкладки
  palette?: ValueSignal<HostPalette>;   // HostPalette = Record<`--color-om-${string}`, string>; нет — палитра страницы по наследованию
  dock: { variant: DockVariant };       // 'chatspace' | 'fansly' → data-dock-variant на хосте
  sheet?: HostSheet;                    // { id, css }: правила варианта дока и иконки чипов сайта
  phrases: Record<Locale, HostPhrases>; // целые фразы с именем сайта (§3.4): { site, onSite, siteAccount, sitePlatform }
}
// клиент схемы клавиш — в ранней половине адаптера: HostAdapter.hotkeyClient ('extension' | 'fansly', §1.3)
```
- **Половины.** Профиль отдаёт половина приложения адаптера (`HostAppAdapter.ui(theme)` — один раз, при старте
  приложения; `theme` — тема сайта, как её показывает страница, для палитры, которая следует за страницей). Клиент схемы
  клавиш читает ранний диспетчер (`createKeyResolver(platform, client)`, `core/src/domain/hotkeys/resolver.ts`), поэтому
  он — поле ранней половины `HostAdapter.hotkeyClient`, а не профиля. Профиль ChatSpace —
  `host-chatspace/src/isolated/profile.ts` (`CHATSPACE_UI`, подпуть `@cg/host-chatspace/isolated/profile`): его
  импортируют только половина приложения ChatSpace (чанк `tab-app`) и галереи стенда.
- **Цвета.** Kit по-прежнему читает `--color-om-*`. У ChatSpace палитры в профиле нет: его тройки стоят на `<html>` и
  доходят до наших хостов наследованием. Сайт, у страницы которого таких переменных нет, отдаёт их в `palette`; на Fansly
  адаптер переводит переменные страницы (`--blue-1`, `--dark-1…8`, `--font-1`, `--border-color` и др., S2 Q9) в эти
  тройки (P8d). Монтирование kit (`ui/kit/mount.tsx`) ставит их на наш хост правилом `:host { … }` одного общего листа
  (`paletteSource`, id `cg-host-palette`, `ui/kit/tokens.ts`): страница не видит инлайн-стиля, все наши корни документа
  делят один лист, и новое значение сигнала переписывает его во всех сразу.
- **Вариант дока** — атрибут `data-dock-variant` на хосте рядом с `data-scheme` (имя нейтральное, X22; его держат
  `mount.dom.test.ts` и `sentry-gate.e2e.ts`). Правила ширины и иконки чипов варианта Fansly приходят листом стилей
  из сборки Fansly (`profile.sheet`, после листов поверхности), а не правилами в общем `ui/src/dock/styles.ts`. Лист —
  данные, а не `() => Promise<CSSStyleSheet>`: половина приложения сайта и так ленивая, а лист, пришедший после первого
  кадра, перерисовал бы док (скачок ширины).
- **Что не в профиле.** Порог низа ленты (keep-bottom: у ChatSpace 100 px, `NEAR_BOTTOM_PX`; у Fansly 350 px) и слои
  оверлеев (у ChatSpace под его диалогами, у Fansly — над его модалками, X46, §7.27) — параметры старта хоста в ранней половине: keep-bottom и слои перенёс в `host-kit` P5
  (`host-kit/src/isolated/{keep-bottom,hosts}.ts`, порог там пока константа), параметром старта сайта его делает P7d
  вместе с порогом Fansly. Общий интерфейс их не читает. Таблица клавиш сайта (уступка модалкам, Enter) — ранний щуп
  `keyProbe` (P7i). Ширины — лист варианта.
- **Фразы (F9b).** Общие тексты сайт не называют: вместо «ChatSpace», «в ChatSpace», «OnlyMonster», «OnlyFans» в каталогах
  стоят `{site}`, `{onSite}`, `{siteAccount}`, `{sitePlatform}` — имена полей `HostPhrases` (`HOST_PHRASE_NAMES`). Их
  заполняет порт I18n из фраз сайта, от имени которого он говорит, на своём языке: во вкладке — `profile.phrases`
  (`createLiveI18n(…, { phrases })` в `tab/app.ts`; профиль читается один раз, до порта); на страницах расширения —
  фразы сайта сборки (`PageEnv.phrases`, у переводчика контроллера тоже), а платформа страницы хаба называется фразой
  того сайта, который её обслуживает (`PageEnv.platformPhrases` → `PageTagVM.platformName`, «OnlyFans · model-one-vip»).
  Порт без фраз (тест поверхности без сайта) оставляет плейсхолдер видимым. Фразы — в пакете текстов сайта
  `core/src/domain/hosts/<сайт>/i18n` (ChatSpace — `CHATSPACE_PHRASES`, их берёт его профиль; Fansly — `FANSLY_PHRASES`,
  их берёт его профиль `fanslyUi`, P8d, §7.18); страницы несут оба пакета. Свои формулировки общих текстов у сайта —
  тоже в его пакете (у Fansly — `FANSLY_TEXTS`, «фан не принимает сообщения»): каталог его сборки кладёт их поверх
  общего, каталоги ChatSpace их не несут. Слово в слово: каждый из 2 654 текстов каталогов (ru и
  en, формы множественного числа тоже) с фразами ChatSpace равен тексту `main` до F9b; поменялись 142 шаблона.
- **Чипы — данными.** `DockVM.chips: ChipVM[]` (добавочно; `actions` для замороженных семи остаётся) строится из среза
  манифеста и `admission`. Чип 🎙 — запись в манифесте, а не ветка в `Strip`.
- **Слоты.** Поверхность `header-slot` есть только у Fansly; что в неё рисуется («Регистрация», «Заметки»), решает срез.
- **Где сайты могут различаться:** цвета, плотность, вариант раскладки, набор и порядок чипов, слоты, фразы. **Нельзя:**
  копировать компонент под сайт. Если вид расходится сильнее — отдельная поверхность сайта в `ui/src/hosts/<host>/`,
  зарегистрированная в его срезе.
- Галерея рисует каждую поверхность в профиле каждого сайта: параметр `?host=` у галерей kit, дока и досок
  (`packages/testing/src/kit/profiles.ts`); по умолчанию — профиль ChatSpace, как его монтирует вкладка; `?host=test` —
  тестовый второй сайт (своя палитра и лист варианта); `?host=fansly` — профиль Fansly на странице, которая играет
  fansly.com (P8d, §7.18). Визуальную правку проверяют по снимкам обоих сайтов.

### 1.6 Свои реестры у сайта

| Что | ChatSpace (как есть) | Fansly (новое) |
|---|---|---|
| манифест фич | `contracts/src/features/chatspace.ts` | `contracts/src/features/fansly.ts` |
| ленивые чанки | своя сборка `lazy/chatspace/*` со своим планом слоёв (сегодняшняя цепочка `LAZY_LAYERS`) | своя сборка `lazy/fansly/*` со своим планом; общий исходник в XPI дублируется, вкладка сайта чужих файлов не грузит |
| мост MAIN ↔ изолированный мир | `bridge.ts`, `bridge-messages.ts` | `bridge-fansly.ts` (лёгкие списки), `bridge-messages-fansly.ts` (схемы), конверт пачки `fx.batch`; чанк `bridge-validation` своей сборки |
| протокол вкладки | `tab-messages.ts` | `tab-messages-fansly.ts`, `RequestSpec.hosts`; ядро фона проверяет отправителя, вкладку, хост, права, размер и базовый конверт, а тело разбирает чанк `bg/fansly` |
| отчёт контракта | полная схема `anchors` (16 якорей, как сейчас) | ветка `host: 'fansly-web'` с обязательным блоком `extensions['fansly-web']` (§12) |
| ошибки | реестр CG | `errors-fansly.ts`: `CG-FAN-*`, `CG-NOTE-*`, `CG-VOICE-*`, `CG-VAULT-*`, `CG-FNEW-*`; сливается с общим реестром только во вкладке Fansly, на страницах расширения и в `bg/fansly` |
| настройки | общий v1 (`settings`) | раздел сайта в версионированном ключе `settings.ext` (§12): старые сборки его не знают и не трогают |
| операции AI | общие `FeatureId` | `voice-script`, `notes-fill` — операции среза Fansly со своим драйвером и схемой результата, через общий допуск (§8.8) |
| политика AI | `CHATSPACE_AI` (`core/src/application/hosts/chatspace/ai.ts`, в чанке `tab-app`; F10) | порты `AiHostPolicy`: доказательство, предпроверка, поля запроса сайта, вердикт и его отпечаток; реализации — в слое `ai-fansly` |
| тексты | общий каталог | пакеты `i18n-ru-fansly`, `i18n-en-fansly` своей сборки |
| фоновые службы | `bg/chatspace` (после F1) | `bg/fansly` |
| телеметрия | окно `chatspace:<сборка>` | окно `fansly-web:<сборка>` |

**Политика AI (как построено в F10).** Что в старте генерации и в её результате решает сайт, общий контроллер AI
(`core/src/application/ai`) спрашивает у политики сайта и сайта не называет. Типы — в `contracts/src/ops.ts`
(`AiHostPolicy<P, F>`, `AiProofAsk`, `AiStartFields`), готовая модель пометки — `ResultMarkVM` (там же, рядом с `OpView.stale`: модели видов импортируют `ops`, не наоборот);
политику отдаёт половина приложения адаптера (`HostAppAdapter.ai(lazy)`, §1.3), её зовут один раз при старте
приложения вместе с чанками дока — сайт, у которого политика лежит в своём ленивом чанке (Fansly: `ai-fansly`), грузит
его здесь. Пять портов:
- **предпроверка** `preflight(feature, window, proof)` — причина сайта, по которой функция не стартует. Общие правила
  (чат грузится, Fix без черновика, мало истории для Review и полного Recap, `core/src/domain/features/gates.ts`)
  идут первыми, потом — правило сайта. Без доказательства её спрашивают вид дока и первая проверка старта; ещё раз — с
  доказательством старта, до токена: так сайт, которому для отказа нужно доказательство (Hi на Fansly, FS-AI-2), отказывает,
  ничего не потратив;
- **доказательство** `proof(host, ask)` — что старт собирает в открытом чате после предпроверки, только из памяти
  страницы; `ask.messageCount` — итоговый счёт старта после разового окна, настроек и предела хаба (P8b1 после ревью);
  `ask.fresh` — сколько свежего текста можно взять (D-14), `null` — нельзя. Ответ `null` — собирать нечего,
  ничего не ждём; отказ или ошибка — доказательства нет, старт идёт без него;
- **поля запроса** `fields(proof)` — поля `StartOp` от сайта: `fresh` общий план обрезает по D-14, остальное кладёт в
  старт как есть, и его проверяет схема `StartOp` (неизвестное поле — отказ CG-UI-FAILED, до фона не доходит); у Fansly
  это `proof` — `CoverageProof` из P4b1, в который его политика превращает снимок (P8b1): в общий слой ничего дописывать
  не надо;
- **отпечаток** `fingerprint(proof)` — что вкладка хранит от доказательства при операции, пока жив результат
  (`StartMemo.fingerprint`), для вердикта; никогда не текст (F8). Ключ запроса фона с отпечатком доказательства —
  P8b3 (`RequestIdentity.proofDigest` от P4b1), не этот порт;
- **вердикт** `verdict(view, fingerprint)` — готовая модель пометки общего результата (`ResultVM.stale`); общий `Result`
  её только рисует.

ChatSpace (`CHATSPACE_AI`) — ровно прежнее поведение контроллера: доказательство — видимый хвост
(`readVisibleTail`), и только когда старт может нести свежий текст; поля — `{fresh: хвост}`; предпроверка — Hi не
предлагается при окне больше десяти сообщений (AI-031), Ping не блокируется (AI-036); отпечатка нет; вердикт — пометка
фона «фан написал новое». Политика ChatSpace лежит в его `tab-app`: в общем слое `ai` остались только вызовы портов.
Fansly — снимок `freshness`, `StartProofV1` и вердикт таблицы §3.5 спецификации в `ai-fansly` (P8b1–P8c); правило Ping
для активного фана (до F10 — ветка `platform === 'fansly'` в общем `pingGate`, ни разу не вызванная с сегментом) — его
предпроверка (P8c).

### 1.7 Как добавить фичу (рецепты для агентов)

1. **Общая, на обоих сайтах.** Запись в `features/common.ts` и ветки в `features/chatspace.ts` и `features/fansly.ts` →
   логика в `core` без имени сайта →
   поверхность в `ui` → строки паритета и e2e на стенде каждого сайта. Если сайты дают разные данные — порт в контрактах и
   его реализация в каждом хосте. В PR — дельта по реестру байтов ChatSpace (§3.2).
2. **Только Fansly.** Запись в `features/fansly.ts` → домен и службы в `core/src/*/hosts/fansly/` → поверхность в
   `ui/src/hosts/fansly/` → свои сообщения в `tab-messages-fansly.ts` → тексты в пакете Fansly → e2e только на стенде
   Fansly. Файлы ChatSpace и набор файлов, которые грузят его вкладка и фон, не меняются — это проверяет гейт (§1.8).
3. **Только ChatSpace.** Зеркально (так уже устроена X8: `preview-send`).
4. **Панель на сайте выглядит иначе.** Профиль сайта: цвета, вариант дока, порядок чипов, слоты, лист стилей варианта.
   Компоненты не копируются; в PR — снимки галереи обоих сайтов.

### 1.8 Гейты, которые держат разнос

Ранние гейты построены в F9a. Граф — `.dependency-cruiser.cjs` (`pnpm lint`); литералы, байты, маркерные строки и поля
сборки — `tools/gates/sites.ts` (`pnpm gates`); чей файл чей — одна таблица `tools/gates/site-paths.cjs`, её читают и
граф, и гейты. У каждого правила — отрицательные фикстуры (`tests/lint-boundaries.test.ts`, `tools/gates/sites.test.ts`).

- **Чей файл.** Файл сайта — файл, **названный сайтом**: путь, в котором имя сайта стоит целым словом имени папки или
  файла. Это и есть «по принадлежности, а не по одной папке»: у Fansly — `packages/host-fansly/**`,
  `packages/fansly-api/**`, `**/hosts/fansly/**`, `apps/extension/src/hosts/fansly.ts`,
  `apps/extension/src/entrypoints/fansly*`, `apps/extension/lazy/fansly/**`, `apps/extension/bg/fansly.ts`,
  `packages/contracts/src/**/*fansly*.ts` (в том числе `features/fansly.ts`, `errors-fansly.ts`, `bridge-*-fansly.ts`,
  `tab-messages-fansly.ts`, `send-fansly.ts`, `fansly.ts`), пакеты текстов Fansly — и всё, что позже назовут так же.
  Имени не верят на слово: правила графа `chatspace-graph-without-fansly` и `background-core-graph` падают, если бандл
  ChatSpace или ядро фона достигают такого файла. Одно исключение: строка рантайм-таблицы
  `apps/extension/src/hosts/runtime/<сайт>.ts` файлом сайта **не считается** — таблицу целиком читают ядро фона и
  страницы расширения (§1.2), её правка двигает байты, которые грузят оба сайта, это общий код.
- **Байты по сайтам.** Сравнение файлов ChatSpace с `main` идёт в **каждом** PR — как именно, ниже («Как сравниваются
  байты»). Файлы ChatSpace: его скрипты из реестра хостов (`content-scripts/chatspace-main.js`,
  `content-scripts/chatspace.js`, `chatspace-ws.js`), вся его ленивая сборка `lazy/chatspace/**`, его чанк фона
  `bg/chatspace.js` и ядро фона `background.js` — всё, что грузят вкладка ChatSpace и её фон. Если дифф трогает только
  файлы Fansly, разница — ноль; остальные PR называют дельту по реестру байтов (§3.2).
- **В бандлах ChatSpace нет данных `fansly-web`.** Маркерные строки выводятся при запуске гейта из исходников: имена,
  которые несут только файлы Fansly, — типы моста (`fx.batch`), запросы вкладки (`fansly.voice.*`), коды `CG-FAN-*`,
  ключи текстов, адрес API. Маркер — имя из реестра (имя через точку, код CG, абсолютный адрес), а не слово и не
  токен веб-платформы; то, что называет и общий код или вендоренный пакет (вид хоста, платформа, адрес из схемы хаба),
  маркером не становится — бандл ChatSpace несёт это по праву. Ни одного маркера — ошибка: гейт, который ничего не
  ищет, не проходит.
- **Литералы сайтов** — по AST и по смыслу. Общий код (`core/src/**`, `ui/src/**`, `hub/src/**`) не называет сайт:
  нет строки, равной значению `HostKind` или `Platform`, сравнения с ней, таблицы с таким ключом и чтения такого
  ключа. Значение считается, где бы оно ни стояло, — в сравнении, `case`, литеральном типе, ключе без кавычек, — и
  считается только значение: `platform === 'mac'` (ОС), `host === null`, комментарий, более длинный текст, ключ текста
  и имя переменной гейт не трогает. Свой код сайта (`**/hosts/<host>/**`, пакет `host-*`, любой файл, названный сайтом)
  может называть свой сайт, но не чужой. С F9b общий код — это и `host-kit/src/**`: общая механика страницы тоже не
  знает сайта. Не проверяются: `admission.ts`, контракты (`ids.ts`, `hosts.ts`, манифест фич), `platform`, корни
  композиции, реестр хостов, тесты. Ранний гейт (F9a) стоял со списком долга §1.9; финальный (F9b) убрал из него всё,
  чем не владеет PR в работе, — остаётся только запись PR, который ещё не слит, и уходит вместе с ним (на F9b — одна
  запись F10). Запись списка — файл, значение и число вхождений, а не строка: строки едут от любой правки файла, число
  меняется только когда литерал появился или ушёл. Гейт падает на литерале вне списка, на записи, которую код уже
  перерос (число надо снизить или запись убрать), и на записи PR, отмеченного в плане сделанным, — список может только
  сокращаться.
- **Имена сайтов в общих текстах** («ChatSpace», «OnlyMonster», «OnlyFans», «Fansly») запрещены (F9b, гейт `site-name`
  в `pnpm gates`): ни строка, ни кусок шаблона, ни текст JSX общего кода не называет сайт — только его фразы (§1.5).
  Имена берутся из фраз пакетов текстов сайтов (`SITE_NAMES`), целым словом, по AST: комментарий, ключ текста
  (`popup.needsChatSpace`) и идентификатор не в счёт. Свой код сайта не называет чужой.
- **Полнота манифеста** (F9b; `tools/gates/manifest.ts`, проверяет `tools/gates/manifest.test.ts` в `pnpm test`: модули
  манифеста — контракты с импортами без расширения, их читает Vitest, а не голый Node): каждая `FeatureId` (и операция
  сайта, когда у сайтов появится свой словарь — P4b3), каждый флаг хаба (и флаги Fansly «впереди» словаря), каждая
  поверхность, каждое действие справочника (`CATALOG_ACTION_IDS`, карта строк к фичам — `ROW_FEATURE` шпаргалки) и
  каждый ленивый вход сборки сайта упомянуты записью — ключом, требованием или переключателем (`switches`, 1.15.0),
  поверхностями, — либо названы собственными приложения (страницы расширения, тосты, шпаргалка, базовые чанки) в
  списках гейта поимённо. У каждой записи каждого сайта есть строки паритета (`FEATURE_PARITY`), запланированные на его
  хосте; как только владелец одной из них на этом хосте сделан (рабочие пакеты ChatSpace; PR R20 с `✓`), её называет
  e2e на стенде этого сайта. Закрытие строк поштучно — по-прежнему P1b (`pnpm parity`).
- **Граф пакетов** (`.dependency-cruiser.cjs`):
  - код Fansly импортирует только код Fansly, индекс реестра хостов и корень композиции страниц расширения — страницы
    несут оба сайта (`fansly-code-only-from-fansly`); из того, из чего собраны бандлы ChatSpace, файл Fansly не
    достижим (`chatspace-graph-without-fansly`), из ядра фона — тоже, вместе с чанками сайтов и опекой ChatSpace
    (`background-core-graph`);
  - реализацию ChatSpace (пакет `host-chatspace`, папки `hosts/chatspace/`) импортирует только свой код: входы
    ChatSpace, его половины адаптера и два ленивых входа, которые их несут (`chatspace-code-only-from-chatspace`);
  - `host-kit`: то, что несёт MAIN (`main`, `common`), ничего не импортирует; `isolated` — контракты,
    `core/domain/text`, zod; пакет не знает ни одного сайта (`host-kit-*`). `host-chatspace` и `host-fansly`: MAIN —
    свой код и MAIN-часть `host-kit`; изолированный — `host-kit`, контракты, `core/domain/text`, zod
    (`host-main-self-contained`, `host-isolated`, `host-fansly-*`); вход MAIN Fansly — только `host-fansly/main`,
    помощники WXT и своя строка рантайм-таблицы (`fansly-main-entry-self-contained`);
  - `fansly-api`: контракты, `core/domain`, zod — без хаба, SDK и `platform` (`fansly-api-graph`); импортирует его
    только чанк `bg/fansly` (`fansly-api-only-in-its-chunk`);
  - кадр relay — контракты и порт `platform`, без ядра, интерфейса и `fansly-api` (`relay-entry-graph`);
  - чанки `bg/*` — контракты, `core` (домен и службы), `fansly-api` (его берёт только `bg/fansly`), zod, типы кита;
    хаб, SDK и `platform` — только через кит (`background-chunk-boundaries`, `background-chunk-through-the-kit`);
    чанк одного сайта не импортирует чанк другого (`background-chunks-apart`).
  Пакеты, которых ещё нет (`host-kit` — P5, `host-fansly` — P7a0, `fansly-api` — P9b, relay — P9c), получили граф
  заранее: PR, который приносит пакет, меняет правило в том же диффе, если ему нужно иное, и объясняет зачем.
  `host-fansly` (P7a0) лёг в граф как написан; добавлены правила ESLint пакета (MAIN — как у ChatSpace, изолированный —
  без пакета ChatSpace и `fansly-api`), входа MAIN Fansly и ленивых входов `lazy/fansly/`, а `hub-unreachable-outside-
  background` считает корнями и `lazy/fansly/`.
- **Поля сборки** реестра хостов и строки паритета в рантайм-бандлы не попадают: граф — `host-registry-build-only`,
  собранные файлы — гейт `build-data` (метки бюджетов, исходники ленивых входов, модуль и переменная проверки
  контракта, папки MAIN, маркеры архива; номера отрицательных проверок реестра исключений).

**Как сравниваются байты ChatSpace (решение F9a).** Сравнение с `main` в каждом PR — без второй сборки:

- В репозитории лежат **закрепы** `tools/gates/chatspace-bytes.json`: размер и sha256 каждого файла ChatSpace в
  выпускной сборке, по строке на файл (сейчас 47 файлов). `pnpm gates` — шаг `pnpm check` после `pnpm build` — считает
  то же по только что собранному и падает на любом расхождении, называя файл и сколько байт ушло или пришло. На `main`
  закрепы равны сборке `main` (иначе `main` красный), поэтому сверка с ними и есть сравнение с `main`.
- PR, который двигает байты ChatSpace, **переписывает закрепы сам**: `pnpm gates:bytes`. Дифф файла в PR — список
  сдвинувшихся файлов с размерами до и после; дельту по строкам реестра байтов (gzip, `pnpm size`) PR по-прежнему
  называет в «готово» (§3.2).
- PR только с файлами Fansly закрепы не трогает — «разница ноль» доказана той же сверкой. Переписать их он не может:
  гейт `site-bytes-diff` читает дифф PR (в CI — против первого родителя merge-коммита, `fetch-depth: 2` у джобы
  `check`; локально — от точки ответвления от `origin/main`, вместе с незакоммиченным) и падает, если закрепы изменены,
  среди остального есть файлы Fansly и нет ни одного общего. Документы, тесты и инструменты в счёт не идут (из них
  ничего не собирается). Правка одних закрепов разрешена — так чинят закрепы, отставшие от `main`.
- **Почему не сборка базы и головы в CI.** Ей нужны второй checkout, вторая установка и вторая сборка в каждом
  `pnpm check` — на раннерах на ПК владельца и на Mac, где тяжёлые прогоны идут по одному; в PR она не оставляет
  следа: сдвиг байт виден только в логе. Закрепам нужна воспроизводимая сборка — она такая: выпускная сборка на macOS
  (arm64, Node 26.7) и в Linux-контейнерах `node:26-bookworm-slim` arm64 и amd64 (Node 26.10, как у раннеров CI; другой
  путь checkout, без `.git`) совпала байт в байт по всем 63 файлам, `pnpm gates` там зелёный (замер F9a). Цена сверки —
  sha256 двух мегабайт.
- **Цена решения.** Два PR, которые оба двигают один файл ChatSpace (обычно `background.js`), конфликтуют в строке
  закрепов: второй после слияния первого делает rebase, сборку и `pnpm gates:bytes` заново — в этот же момент устарели
  и его числа по реестру байтов. Обновление зависимостей или сборщика, которое меняет вывод, тоже переписывает закрепы.
- Не закреплены `manifest.json`, чанки страниц расширения и иконки: их грузят оба сайта, страницы несут оба.

### 1.9 Что общий код перестаёт знать (долг ChatSpace, закрывается до кода Fansly)

| Место | Сейчас | Станет | Кто закрывает |
|---|---|---|---|
| `core/src/application/newcomers/controller.ts:205, 664`; `spenders/controller.ts:571`; `preview/controller.ts:809, 1495, 1770` | `host: 'chatspace'` | `binding.host` | F6a · гейт |
| `core/src/application/ai/workspace.ts:482`; `preview/controller.ts:1496` | `conversationRef = fanRef` | из маршрута или разрешения группы | F6a |
| тост фона, `ChatNavigator.open`, `NavigationIntent.target`, `RequestIdentity` | без `conversationRef` | с ним | F6a |
| чтения хаба по разговору (`apps/extension/src/composition/background/hub-data.ts:55-57`, `hub/src/facade.ts:664`, лента) | по `fanRef` | по таблице «маршрут → ключ» (§11.1, HF-10; F6b) | F6b |
| `core/src/domain/telemetry/health.ts:242`; `core/src/services/telemetry/health.ts:33, 193` | один хост `chatspace`, `chatSpaceOpen` | окно на (хост, сборка) | F7 · гейт (литерал `health.ts:242`) |
| `core/src/application/pages/view-status.ts:139-151, 474, 489`; `contracts/src/vm/pages.ts:86-102`; `ui/src/pages/options/Status.tsx:45`; `Options.tsx:59` | строка «ChatSpace» обязательна | строка на каждый сайт с привязками | F7 · гейт |
| `core/src/application/pages/model.ts:181`; `client.ts:910` | перечисление двух видов хоста | `HOST_KINDS` | F6a · гейт |
| `core/src/domain/hotkeys/resolver.ts:50` | клиент схемы `'extension'` | клиент сайта из ранней половины адаптера (сделано в F5: `HostAdapter.hotkeyClient` → `createKeyResolver(platform, client)`) | F5 ✓ |
| `ui/src/kit/tokens.ts:18-55` | палитра только из `<html>` ChatSpace | `profile.palette` (сделано в F5: правило `:host` общего листа; у ChatSpace — наследование, как было) | F5 ✓ |
| `ui/src/dock/Strip.tsx:47-60`; `dock/styles.ts:112-235`; `contracts/src/vm/dock.ts:15-16` | семь чипов и пороги под них | чипы данными (сделано в F4: `DockVM.chips`, `Strip` по группам и порядку данных, слоты групп — `ui/kit/chips.ts`); лист варианта (сделано в F5: `profile.sheet` и `data-dock-variant`) | F4 ✓, F5 ✓ |
| `hub/src/facade.ts:343` | «… · ChatSpace» в имени устройства | нейтрально (сделано в F9b: «Firefox · ОС · ChatGoose») | F9b ✓ |
| `hub/src/ai-request.ts` с `HubFacade.buildStreamRequest` | мёртвый сборщик (`conversationRef = fanRef`), вызывают только тесты, но он в `background.js`; рабочий — `core/src/domain/ops/request.ts:105` | удалить (освобождает байты фона) | F6a |
| `host-chatspace/src/main/requests.ts:9, 23` | MAIN ChatSpace принимает оба вида хоста | только `'chatspace'` (освобождает байты MAIN) | F6a · гейт |
| ≈ 47 текстов с именами сайтов на общих путях | захардкожены | фразы профиля (сделано в F9b: 71 текст каталога `ru` и 71 — `en`, §1.5; ещё имена платформ и метка устройства) | F9b ✓ |
| `core/src/domain/sound/policy.ts:72` (нашёл гейт F9a) | своя копия таблицы «хост → платформа» | `HOST_PLATFORM` контрактов | F6a · гейт |
| `core/src/domain/features/gates.ts:47` (нашёл гейт F9a) | `platform === 'fansly'` в `pingGate` | порт предпроверки `AiHostPolicy` (сделано в F10: правила Hi и Ping — предпроверка сайта; у ChatSpace — `CHATSPACE_AI`, запись долга снята) | F10 ✓ |
| `core/src/application/pages/view-status.ts:62` (`PLATFORM_NAMES`); `ui/src/pages/shared.tsx:267` (`PLATFORM_WORDS`) (нашёл гейт F9a) | имена платформ таблицей по ключу платформы | фразы профиля (сделано в F9b: `sitePlatform` фраз сайта, который обслуживает платформу, — `PageEnv.platformPhrases`, `PageTagVM.platformName`) | F9b ✓ |
| `core/src/domain/sound/tones.ts:107-108` (`PLATFORM_DEFAULT_TONES`) (нашёл гейт F9a) | тоны по умолчанию таблицей по платформе | умолчание сайта (сделано в F9b: `resolveTone(…, siteDefault)`, пару сайта даёт таблица корня композиции фона `SITE_TONES` — у ChatSpace своей нет, у Fansly — умолчание его раздела `settings.ext`) | F9b ✓ |
| `core/src/domain/settings/ext.ts:31` (нашёл гейт F9a; появилось с P4a3) | раздел Fansly ключа `settings.ext` читается по имени `'fansly-web'` | по разделам, которые называет схема ключа (сделано в F9b: чтение и запись обходят `SettingsExtSchema`) | F9b ✓ |
| `hub/src/bootstrap-rules.ts:173` (нашёл гейт F9a) | `platform !== 'onlyfans'` в bootstrap, собранном для старого хаба | решение хаба по странице (сделано в F9b: платформы сайтов сборки даёт корень композиции, `compatPlatforms`; чужая — `platform_unsupported`, как сказал бы хаб) | F9b ✓ |

«Гейт» в последнем столбце — запись списка долга `SITE_LITERAL_DEBT` в `tools/gates/sites.ts` (файл, значение, число
вхождений, PR): PR-владелец убирает литерал и запись в одном диффе; с отметкой `✓` в плане при живой записи `pnpm gates`
падает. Шесть строк «нашёл гейт F9a» в версии 7 не значились; те, у которых в плане нет владельца раньше, были записаны
на F9b — и F9b убрал все пять своих. На F9b в списке одна запись — `gates.ts` за F10, он ещё в работе: уходит с ним.
Строки без «гейт» литералом сайта не являются: их держат строка плана своего PR и его тесты.

**Сделано F6a.** Сайт общий код берёт из привязки (`binding.host`). Разговор дока — из маршрута
(`RouteState.conversationRef`, нет поля — фан); превью — из списка, который разрешил фана
(`PreviewTargetInfo.conversationRef?`: шов для разрешения группы на Fansly, FS-SPD-2, P8a, P10*; читается в момент клика,
никогда не из маршрута открытого чата); тоста, «Открыть и вставить», «Открыть чат для проверки» и бегущей операции в
палитре — из цели операции. В `NavigationIntent.target`, тосте (`BackgroundToast.conversationRef?`, 1.15.0), ручке чата
(`nav.chat.<аккаунт>.<фан>.<разговор>`) и ключе запроса разговор стоит, только когда это не фан: на ChatSpace всё байт
в байт прежнее (значения, записанные на `main` до F6a, — `packages/core/test/support/chatspace-recorded.ts`). Помощник
`conversationOf` (`core/src/domain/ops/conversation.ts`) — только фоновый; код вкладки пишет ту же проверку на месте:
модуль, общий двум ленивым слоям, план слоёв кладёт в первый слой, который до него дотягивается, — общий помощник
перетянул слой `navigation` в `ai` целиком.

**Сделано F6b.** Чтения хаба ключуются по таблице §11.1. Рекапы (статус, чтение, сохранение досье — вкладкой и
сохранителем фона) и лента (голова Coach, страницы превью, покрытие в панели фана) называют разговор рядом с фаном
(`conversationRef?` в `recap.status`, `recap.read`, `recap.save`, `feed.read`, в запросах хаба рекапов, ленты и
сохранения досье), только когда это не фан; разговор вкладка берёт там же, где F6a: док и Coach — из цели (маршрута),
превью — из списка (проход ленты держит разговор своей первой страницы), панель фана — из маршрута открытого чата.
Слой хаба шлёт поле только хабу с `conversation-recaps-v1` (иначе отказ у себя, `CG-HUB-CAPABILITY`, и запроса нет),
а страницу ленты другого разговора считает нарушением контракта. Карточка, досье, бронь и опека — фан: досье читается
по `CHAT_IS_FAN` платформы страницы (контракты `ids`; у хаба — `clientConversationsHaveOwnIds`) — где чат и есть фан,
как прежде (`pageConversationProfile`), иначе по фану (`pageFanProfile`): id фана на Fansly не называет разговора.
На ChatSpace запросы к хабу байт в байт прежние — с возможностью и без неё (`apps/extension/test/support/
chatspace-recorded-reads.ts`, вкладка — `packages/core/test/support/chatspace-recorded.ts`). Поддельный хаб повторяет
правила HF-10: незнакомое поле у хаба без возможности — 400, на OnlyFans разговор ≠ фан — 409
`conversation_fan_mismatch`, на Fansly без разговора — 400; рекапы, лента и её курсор — по разговору.

Гейт F9b проверяет литералы, тексты и граф; смысл чтений по разговору (F6b) он не проверяет — его держат тесты F6b.

## 2. Карта

```
fansly.com (вкладка модели; права выданы «Включить Fansly»)
 ├─ MAIN: fansly-main.js — document_start, регистрирует фон; ≤ 16 КиБ gzip, ≤ 1 мс
 │    Proxy (только construct) над WebSocket и XMLHttpRequest; слушатели на экземплярах
 │    разбор кадров wsv3 и ответов API; наблюдение чатов, сертификаты, снимок генерации
 │    жест: доверенное событие → loadstart во время его доставки → квитанция → эхо
 │    не пишет в DOM, не шлёт запросов и кадров, не трогает прототипы
 │        ⇅ MessagePort host-kit (рукопожатие ChatSpace; пачки fx.batch Fansly)
 ├─ isolated: fansly.js — document_start; адаптер Fansly, HostPort, маршрут и якоря, монтирование, слот шапки,
 │    вставка (execCommand), передача файлов, тема, клавиши;
 │    лениво из lazy/fansly: дока, ai-fansly, панели Fansly (заметки, войс, vault), «Новые», тексты Fansly
 ├─ fansly-notice.js — только в уже открытых вкладках после обновления или выдачи прав (executeScript)
 ├─ iframe relay — только при «Fansly через вкладку», на время запросов + 60 с
 │        ⇅ runtime.Port 'cg-tab' / 'cg-relay'
background (event page)
   ядро: вход и хаб, bootstrap, операции AI, настройки, логи, телеметрия, звук, синхронизация прав и регистраций,
         слушатели webRequest (onBeforeSendHeaders, onCompleted), приём tab.register, проверка конвертов сайтов,
         регистрация ручных отправок (общая для сайтов)
   лениво bg/chatspace: службы только ChatSpace (опека и журнал X8, «Новые» ChatSpace)
   лениво bg/fansly: fansly-api, пейсер, транспорт и relay, «Новые» (Б17), отправка с опекой, войсы, заметки,
         «Регистрация», Spenders Fansly
   → хаб https://gosling-agency.ru;  → https://apiv3.fansly.com/api/v1/ только по списку FS-NET-1
```

Потоки — §9.

## 3. Сборка, бандлы, бюджеты

### 3.1 Бандлы Fansly

| Файл | Что | Бюджет |
|---|---|---|
| `fansly-main.js` (регистрируется) | MAIN целиком: загрузчик host-kit, два Proxy, разбор, наблюдение, снимок, жест | ≤ 16 КиБ gzip; ≤ 1 мс на `document_start` |
| `fansly.js` (регистрируется) | ранний изолированный: адаптер, клиент моста, маршрут, монтирование, вставка и «Открыть и вставить», клавиши, кадр relay и его аренда | ≤ 38 КиБ gzip (38 912 Б): 30 → 31 КиБ в P7g для сосуществования рядом с доком P7d (§7.15), 31 → 36 КиБ в P7e для вставки и «Открыть и вставить» (§7.17), 36 → 38 КиБ в P9c для кадра relay (§8.15; 36,04 КиБ); из них общая часть — 18 227 Б (замер F3, ниже); ≤ 3 мс |
| `fansly-notice.js` (по `executeScript`) | баннер «перезагрузите вкладку», уборка наших осиротевших хостов | ≤ 2 КиБ |
| `lazy/fansly/bridge-validation.js` | схемы моста Fansly | ≤ 30 КиБ |
| `lazy/fansly/tab-protocol.js` | схемы протокола вкладки Fansly | ≤ 30 КиБ |
| `lazy/fansly/ai-fansly.js` | свежесть, снимок, вердикт, доказательство Hi на стороне вкладки | ≤ 30 КиБ |
| `lazy/fansly/` слои `tab-app` и дока | общий исходник, своя нарезка | как у ChatSpace: ≤ 30 КиБ; первый чанк дока ≤ 45 КиБ |
| `lazy/fansly/{notes,newcomers,voice,vault}.js` | панели сайта | ≤ 30 КиБ каждый (войс при превышении делится) |
| `lazy/fansly/i18n-{ru,en}.js` | тексты Fansly | ≤ 30 КиБ |
| `bg/fansly.js` | службы Fansly в фоне | своя строка; стартово ≤ 200 КиБ raw, утверждается по базе P3d |

Оба скрипта — «unlisted script» WXT в корне XPI (`src/entrypoints/{fansly-main,fansly}.ts`, как `chatspace-ws.js`), а не
`content-scripts/*`: вход `*.content.ts` WXT вписал бы в манифест, а с `registration: 'runtime'` — вписал бы его адреса в
`host_permissions` (P7a0). Обёртку WXT у обоих снимают те же плагины, что у ChatSpace (`build/main-world-entry.ts`,
`build/isolated-entry.ts` — с P7a0 и для «unlisted» изолированного).

**Общая часть раннего изолированного бандла (замер F3).** Бандл любого сайта несёт её до своего первого байта: обёртку
входа WXT, `composeTab`, ранний диспетчер клавиш, рантайм вкладки (порт к фону, регистрация, присутствие, загрузчик
ленивых чанков), клиент порта `@cg/platform` и лёгкие контракты (конверты, `tab.register`, zod mini). Замер — сборка
выпуска (`pnpm build`, `main` + F3), в которой вход ChatSpace временно заменён входом с пустым адаптером (заглушки
`start`, `keyProbe`, `keyPending`, `routeOfLocation`, ≈ 0,1 КиБ): `chatspace.js` такой сборки — **18 227 Б gzip**
(17,80 КиБ). Полный `chatspace.js` той же сборки — 30 276 Б: свой код ChatSpace (мост, `HostPort`, монтирование,
keep-bottom, проба клавиш, отчёт контракта) — около 12 050 Б. Общая часть растёт только с оплатой в том же PR (реестр
байтов, §3.2): её рост съедает запас обоих сайтов.

16 КиБ для MAIN: у ChatSpace два MAIN-скрипта, 10 + 6 КиБ (X11, X25; с X48 — 10 + 6,25 КиБ). У Fansly всё в одном: тап должен стоять до первого
XHR Angular, а второй MAIN-скрипт — лишняя точка, которую страница может перехватить (довод X11). Реалистичность
подтверждает прототип полного MAIN в спайке P3a, а не размер старого тапа (1,8 КиБ): у нового есть наблюдатель XHR,
сертификаты и снимок. Прототип вместе с загрузчиком и мостом host-kit — 8,8 КиБ gzip, установка на `document_start`
0,28 мс (`spike.md` п. 4): запас под доработку P7a есть.

### 3.2 ChatSpace не платит за Fansly

- **Раздельные сборки ленивых чанков** (F2b). У каждого сайта своя сборка со своим планом слоёв из реестра хостов; общая
  цепочка `LAZY_LAYERS` (`apps/extension/lazy/entries/names.ts:49`) и распределение по первому слою
  (`layerPlan` в `lazy/vite.config.ts`) стали планом ChatSpace, его чанки — `lazy/chatspace/**`, байт в байт прежние.
  Входы Fansly в общей сборке сдвигали бы нарезку общих модулей и байты чанков ChatSpace (тест
  `apps/extension/test/lazy-sites.test.ts` это показывает: фиктивный вход второго сайта со своей ошибкой и схемой рядом с
  ChatSpace не меняет ни байта, внутри его сборки — меняет); раздельные сборки этого не допускают. Цена — дубли общего
  исходника в XPI, замер F2b на 0.2.4: вся сборка ChatSpace — 42 файла, 929 189 Б, в XPI (deflate -9) 288 583 Б; вторая
  сборка общих входов (без только-ChatSpace `bridge-validation`, `navigation`, `palette`, `preview`, `newcomers`) — 32
  файла, 858 771 Б, в XPI 262 791 Б ≈ 257 КиБ, +31 % к XPI 852 577 Б. Это только размер установки и скачивания: вкладка
  грузит файлы своей сборки, память и время вкладки дубли не трогают. Свои чанки Fansly (схемы, `ai-fansly`, панели,
  тексты) — сверх этого, это не дубли.
- **Срезы общих таблиц** (§1.4, §1.6): записи Fansly не лежат в общих статических таблицах, которые попадают в бандлы
  ChatSpace (манифест фич, ошибки, схемы, тексты).
- **Реестр байтов** (`plan.md` §4): каждый PR с общим кодом называет дельту по каждой строке ChatSpace и откуда взяты байты.
  Строки и запас (сборка 0.2.4):

| Строка ChatSpace | Сейчас / предел | Запас |
|---|---|---|
| MAIN `chatspace-main.js` | 10 174 / 10 240 Б gzip (перед F6a — 10 169; F6a — −9: только `'chatspace'`; P5 — +14: тот же код в другом порядке модулей — литералы протокола в двух модулях, `host-kit` и ChatSpace) | 66 Б |
| тап `chatspace-ws.js` | 6 105 / 6 144 (P5 — −2: две строки протокола в другом порядке) | 39 Б |
| ранний изолированный `chatspace.js` | 30 324 / 30 720 (замер F3: `main` `d159743` — 30 154, F3 — +122; перед F4 — 30 285, F4 — −13: те же модули в другом порядке; F7 — 0; P5 — +38: два правила сайта в щупе клавиш `host-kit` — замыканиями, список несклеиваемых событий — параметром клиента моста, порядок модулей; F5 — +14: клиент схемы клавиш из ранней половины адаптера) | 396 Б |
| слой `ai` | 29 935 / 30 720 (перед F4 — 29 887; F4 — −50: таблица флагов и `FEATURE_FLAGS` ушли, чипы — в `tab-app`; F6a — +47: разговор дока из маршрута, «Открыть и вставить»; F7 — +51, замер F5 на `main` `9845f54`; F5 — 0) | 785 Б |
| проба реестра запросов вкладки | 27 775 / 28 672 (F1: +39 Б — `hostModules` диагностики; перед F6a — 27 521, F6a — +5: `BackgroundToast.conversationRef`; F7 — +249, замер F5 на `main` `9845f54`; F5 — 0) | 897 Б |
| проба раннего контракта (конверты, `tab.register`) | 10 816 / 12 288 (замер F5 на `main` `9845f54` и на ветке — тот же) | 1 472 Б |
| проба `UiAction` | 14 319 / 16 384 (замер F5 на `main` `9845f54` и на ветке — тот же) | 2 065 Б |
| слой `tab-app` | 26 790 / 30 720 (перед F4 — 25 407; F4 — +1 072: срез манифеста ChatSpace, `admission`, чипы данными; F6a — +27: разговор тоста через порт ручки чата; F7 — +128: ожидаемый набор якорей сайта, замер F5 на `main` `9845f54` — 26 634; F5 — +76: профиль ChatSpace в половине приложения; F6b — 0; F9b — +107, замер на `main` `a4622c5`: фразы сайта в порту I18n, переключатели `switches` среза манифеста; на ветке после P4b1 — 26 790) | 3 930 Б |
| первый чанк дока | ≈ 42 350 / 46 080 (F4 — −308: таблицы чипов ушли из `Strip`; F5 — +144: профиль на хосте — вариант, палитра, лист сайта; P8b2 — +165 Б raw: общий `Result` выбирает слова пометки по её причине, `pnpm size` после — 41,36 КиБ) | ≈ 3 730 Б |
| каталог `ru` | 23 933 Б / 30 КиБ (F1: +40 Б gzip — предупреждение «Статуса»; F6b — 0; F9b — −15, замер на `main` `a4622c5`: 71 имя сайта стало плейсхолдером фразы; `en` — −4) | 6 787 Б (тексты Fansly в него не идут) |
| **ядро фона** `background.js`, raw (сигнальный порог `archive-check`) | 786 446 / 819 200 (F1; до F1 — 811 317; перед F4 — 771 369; F4 — +2 956: срезы манифеста, `admission`, токен `insert` по допуску; F6a — −2 141: мёртвый сборщик −2 276, разговор тоста и ключа запроса +135; F7 — +3 753, замер F5 на `main` `9845f54`; P2v — +6 443: SDK из `bd3eec06` (план §4); F5 — 0; F6b — +949 (план §4); P4b1 — +2 348 (по закрепам); F9b — +769, `pnpm gates:bytes` на `main` `c355aab`: переключатели `switches` среза манифеста, таблица тонов сайтов `SITE_TONES`, чтение `settings.ext` по схеме) | **32 754 Б** |
| чанк фона `bg/chatspace.js`, raw (F1; потолок — реестр хостов) | 90 691 / 98 304 (перед F4 — 91 722; F4 — −1 031: таблица `CLIENT_FLAG_REQUIREMENTS` ушла) | 7 613 Б |

  Известные источники байтов: мёртвый `hub/src/ai-request.ts` с `HubFacade.buildStreamRequest` (F6a, освобождён:
  −2 276 Б фона raw — 2 057 сборщик и 219 метод фасада), `StartMemo.start` (F8), `FEATURE_FLAGS` и дубли
  `CLIENT_FLAG_REQUIREMENTS` (F4, освобождены), второй вид хоста в `host-chatspace/src/main/requests.ts:9, 23` (F6a,
  освобождён: −26 Б raw, −9 Б gzip MAIN). Общие изменения могут менять байты, но не превышать согласованные пределы.
- **Код только Fansly — в сборке Fansly.** Свежесть, снимок, вердикт, доказательство Hi — в слое `ai-fansly` через порты
  `AiHostPolicy`; общий контроллер AI зовёт порты, общий `Result` получает готовую модель пометки (F10). Доменную политику
  AI не кладём в DOM-адаптер ради удобства.

### 3.3 Фон: ядро, чанки сайтов и их контракт

- Вторая сборка Vite для фона: `bg/<name>.js` (ES-модуль), загрузка `import(runtime.getURL(…))` из **классического** event
  page. Спайк P3a (`spike.md` п. 1): Firefox такой `import()` принимает, сборка WXT 0.21.4 (IIFE) оставляет вызов как есть;
  холодная загрузка чанка 200 КБ — 8–23 мс. `background.type: "module"` отвергнут: WXT 0.21.4 собирает такой фон в одной
  ESM-группе со страницами расширения (общие чанки с popup и настройками, нарезка `splitPageChunks`), и ядро фона
  перестаёт быть одним файлом, независимым от страниц. Ошибка исполнения чанка кэшируется по адресу в реалме фона:
  повторный старт в том же реалме — только по новому адресу (`?attempt=N`), следующий старт фона грузит заново.
- **Ядро измеримо освобождается до Fansly (F1):** службы только ChatSpace (опека и журнал X8, «Новые» ChatSpace) уходят
  в `bg/chatspace.js`, мёртвые зависимости удаляются. Замер F1: ядро 811 317 → 767 944 Б (−43 373), **запас ядра —
  51 256 Б** (строка `pnpm size` «background core» печатает его при каждой сборке); `bg/chatspace.js` — 91 633 Б (zod и
  схемы, которые разбирает X8, едут в чанке своей копией). Регистрация ручных отправок (`core/src/services/native-send.ts`, «a
  part of a preview or of a «Новые» card») и её журнал долгов остаются в ядре — она нужна обоим сайтам, а второй
  владелец журнала запрещён; чанкам она доступна портом `BackgroundKit.nativeSends`. F1 записывает запас ядра до
  сигнального порога **числом** в реестр байтов; каждый P2v и P9a сверяется с ним; исчерпан — следующая служба
  выносится в чанк. Порог 800 КиБ заранее не поднимается; поднять его можно только отдельным решением с обоснованием.
- **Контракт чанка сайта** (как построен в F1: `apps/extension/src/composition/background/host-module.ts`, только типы;
  чанк — default-экспорт `apps/extension/bg/<сайт>.ts`):
```ts
interface BackgroundHostModule { host: HostKind; start(kit: BackgroundKit): Promise<BackgroundHostHandle> }  // идемпотентно
interface BackgroundKit {        // порты ядра; чанк импортирует только их типы
  hub: HubPort;                  // фасад (claim, claimStatus), call = forCore, resolve, errorWire, session, bootstrap, page
  storage: StoragePort;          // local / session в двух диалектах служб ядра
  clock: Clock; ids: IdSource; log: LogPort;
  telemetry: TelemetryPort;      // report (ai_acceptance), countCode (client_health)
  router: TabRouterPort;         // события вкладкам, список сессий
  ops: OpsPort;                  // forSend, view, environment — операции планировщика ядра
  tokens: Pick<ActionTokens, 'redeem'>;
  install: InstallPort;          // instanceId, owner
  nativeSends: NativeSendPort;   // регистрация ручных отправок и её журнал — у ядра
  networkSession?: NetworkSession; // P9a: единственный владелец шаблонов, алиасов и фактов 429; ready — барьер восстановления
  site?: SitePort;               // P13b: свой реестр вкладки сайта (`fansly.*`) — модуль подключает его в RPC ядра (§7.21)
}
interface BackgroundHostHandle {
  onTabMessage(msg: VerifiedTabMessage): Promise<HostAnswer>;  // ядро уже проверило отправителя, сессию и тело
  onEvent(event: HostModuleEvent): Promise<void>;              // bootstrap, смена человека, «Очистить», ручная отправка
  facts(): HostModuleFacts;                                    // диагностика: счёт и журнал без текста
  dispose(): Promise<void>;
}
```
  Порты, которые нужны только Fansly, добавляются вместе с его службами, добавочно: `permissions`, `tabs` (вкладки
  браузера, relay), `settings` (раздел сайта). P9a добавил `networkSession` вместо передачи сырых событий через
  `onWebRequest`: слушатель сохраняет факт без загрузки чанка, а тот читает восстановленное состояние через порт
  (§8.2). Запросы своего сайта ядро передаёт модулю по таблице корня композиции (`HOST_REQUESTS`, у
  ChatSpace — `send.*` и `newcomers.claim`). Чанк не создаёт вторых владельцев журнала, настроек, телеметрии и хаба:
  граф держит `.dependency-cruiser.cjs` (`background-chunk-boundaries`, `background-chunk-through-the-kit`), а сборка
  чанка проверяет, что в файл не попал ни один модуль ядра (`build/background-bundles.ts`). Ошибка импорта или
  старта — состояние сайта `failed` в диагностике (`hostModules`) и предупреждение «Статуса», запросы сайта отвечают
  `CG-RUNTIME-UNREACHABLE`, ядро продолжает работать; следующая попытка — со следующим поводом, не раньше чем через
  10 с и не больше 5 раз за реалм, каждая по новому адресу; следующий старт фона пробует заново и восстанавливает
  сохранённые состояния.
- **Что в ядре:** слушатели `webRequest` на верхнем уровне (иначе событие не разбудит фон, S6 Q3), синхронизация прав и
  регистраций, приём `tab.register`, проверка отправителя и конверта сообщений сайта. Слушатели кладут шаблон и факты
  ответов в память и `storage.session` и чанк Fansly не тянут.
- **Когда грузится чанк:** рукопожатие вкладки сайта (`runtime.onConnect`), выдача прав, старт фона при включённом сайте и
  незавершённых работах (журналы отправок, попытки войсов, загрузка vault, долги регистраций). Незавершённые работы —
  ключи хранилища, которые корень композиции называет для сайта (`HOST_MODULE_SPECS`; у ChatSpace — журнал X8,
  предохранитель и аренды приветствий): есть хоть один — модуль стартует шагом барьера готовности, как до F1 стартовали
  эти службы. Ещё — первый запрос сайта (страница «Статус» спрашивает предохранитель).
- Профиль только ChatSpace чанк Fansly не грузит и не разбирает никогда; профиль только Fansly не грузит `bg/chatspace`.

### 3.4 Тексты

Общие ключи берут **целые фразы** из профиля сайта (`phrases`): «в ChatSpace» и «на Fansly» — разные предлоги, одной
подстановки имени мало. Как устроено с F9b — §1.5 «Фразы»: общие каталоги сайта не называют (гейт `site-name`), порт
I18n ставит фразы сайта на место `{site}`, `{onSite}`, `{siteAccount}`, `{sitePlatform}`.

**Пакеты текстов по сайтам.** У каждого сайта свой пакет `core/src/domain/hosts/<сайт>/i18n`: его фразы и его
собственные тексты. ChatSpace — `CHATSPACE_PHRASES` (его профиль берёт их, граф: `host-chatspace/isolated` →
`core/domain/hosts/chatspace/i18n`); Fansly — `FANSLY_PHRASES` и тексты кодов `CG-FAN-*`… (`FANSLY_CG_CATALOGS`, P4a3);
ключи только Fansly — пространство `fansly.*` там же, ленивые чанки `i18n-*-fansly` его сборки. Страницы расширения
(popup, настройки) несут оба пакета (корень композиции страниц может импортировать код обоих сайтов, граф
`chatspace-code-only-from-chatspace` и `fansly-code-only-from-fansly`). Каталог `ru` ChatSpace тексты Fansly не
получает: ленивые `i18n-ru`/`i18n-en` его сборки — общий каталог, фразы приходят с профилем во вкладку.

## 4. Права, регистрация скриптов, открытые вкладки

**Сделано P9a.** Строка `fansly-web` входит в `RUNTIME_HOSTS` уже здесь: рукопожатие после первой выдачи прав
должно восстановить `bg/fansly.js`. Это перенос минимального подключения из P7i; допуск фич в фоне — срез Fansly от
его модуля — сделан в P7i (§7.22). В core — службы `site-access` и `network-session`,
параметры сайта задаёт корень композиции; слушатели platform устанавливаются до первого await, доставленные при
пробуждении события ждут восстановления настроек и сессии. Одна очередь platform сериализует также регистрации
ChatSpace. `BackgroundKit.networkSession` даёт чанку единственного владельца шаблонов, алиасов и фактов 429;
пейсер и длительность паузы — P9b, повторной копии состояния он не создаёт. По 429 сохраняются requestId, время,
источник и креатор либо весь профиль. Заголовки и ожидающие 2xx — только в `storage.session`, без логов и RPC.

В popup/options добавлена минимальная поверхность включения и счёт перезагрузок; `site.access` доступен только
этим страницам. `permissions.request` вызывается в исходном стеке клика, до RPC. Фон доводит `onAdded` самостоятельно;
оставшиеся права на старте не меняют выключенную настройку. Полная раскладка страниц и остановка выполняющихся
операций при отзыве остаются P14b/P14c. Браузерные цепочки — `suite-fansly-background.e2e.ts`.

**Сделано P14b1 (страница настроек).** Разделы общие (X32); сайт кладёт в них своё через места страницы
(`ui/pages/options/slots.tsx`: «Аккаунты», окна «Генерации», карточка «Звук», экран входа, чек-лист), общий код сайта
не называет — компоненты Fansly (`ui/hosts/fansly/pages`) и его контроллер (`core/application/hosts/fansly/pages.ts`)
подаёт корень композиции страниц.
- **Своя часть Fansly — у модуля сайта.** Страница говорит с реестром Fansly: `fansly.settings.*` (часть `settings.ext`
  через единственного владельца ключа в ядре, порт кита `settingsExt`) и `fansly.accounts.*`. Ядро направляет запрос
  страницы в реестр сайта по префиксу типа (`pageSite`, `platform/rpc-background.ts`) и поднимает для него модуль, пока
  сайт включён; выключен — сразу `CG-RUNTIME-UNREACHABLE`. После ожидания модуля доступ проверяется повторно,
  синхронно перед передачей обработчику: отключение во время загрузки отменяет ожидающий запрос.
  Схемы `settings.ext` в реестр вкладки ChatSpace так и не
  попали (P4a3): байты вкладки ChatSpace не сдвинулись, сдвинулся только `background.js` (маршрут и порты кита).
- **«Аккаунты» на Fansly.** Модели — строки общих групп: креатор, которого назвала вкладка (присутствие, общий
  `accounts.seen`), и живая сессия фона, которой вкладка не назвала (вкладка, открытая до включения, наших скриптов не
  несёт, а её запросы видны). Сверка legacy ↔ canonical (ST-079): чтение `fansly.accounts.read` использует только
  подтверждённые связи владельца сетевых сессий. **Уточнение после ревью P14b1:** `tab.presence` не содержит
  доказательства, какая сессия дала ответ `/account/me`; совпадение номера вкладки не доказывает связь.
  Чтение настроек больше не вызывает `resolveIdentity`. Разные id без коррелированного ответа остаются отдельными
  строками; источник такого ответа должен передать именно сессию запроса, а не текущую сессию вкладки. **X62:** этот
  источник — клиент API: не найдя сессию по id креатора, он спрашивает `/account/me` (цель `identity`) с каждой ещё не
  опознанной сессией и передаёт её заголовки в `resolveIdentity`. Уже
  подтверждённая связь даёт строку по id креатора, legacy id — её алиас: подпись под ним видна, правка пишет id
  креатора и стирает алиас. Политика обоих звуков читает те же подтверждённые алиасы из владельца сессий: mute,
  сохранённый до появления canonical id, действует и после сверки, без открытия настроек и без переписи хранения.
  «к вкладке» —
  `fansly.accounts.focus`: вкладка по регистрации, иначе по сессии, `tabs.update`/`windows.update` без права `tabs`,
  вкладке ничего не шлётся. Заголовок — 18–19 цифр id по первым и последним четырём, копируется целиком.
- **Карточка Fansly** — в «Аккаунтах» и на экране входа: «Включить Fansly» (`site.access`, запрос прав в клике),
  вкладки (открыто, ждут перезагрузки с «Перезагрузить вкладки», «без атрибуции»), «Fansly через вкладку»; тоны Fansly —
  в «Звуке»; глубина Recap выше 3000 — в «Генерации», только когда хаб берёт больше (`limits.deepMax`), 3000 там значит
  «как в строке выше». Шаги Fansly первого запуска — под восемью общими. Всё это — тому, кого Fansly касается: он
  включён, страница входа на Fansly или браузер видел модель Fansly; у чаттера ChatSpace страница прежняя. Popup,
  «Статус» и страницы отладки — P14b2.


- **Манифест** (добавочно):
  - `optional_host_permissions`: `https://fansly.com/*`, `https://apiv3.fansly.com/*` (их уже покрывает `https://*/*`
    для адреса хаба; перечисляем явно, чтобы запрос был понятным);
  - `optional_permissions: ["webRequest"]`;
  - `web_accessible_resources` для `https://fansly.com/*` — сборка `lazy/fansly/*` и страница relay.
- **Никаких** `host_permissions` и статических `content_scripts` для Fansly. Обновление они не задержали бы, но выдали бы
  fansly.com каждой новой установке, поставили бы точку внимания на вкладках Fansly и внедрили бы тап чаттерам, которые
  ещё не перешли (S6 Q2). **И в тестовой сборке тоже** (P7a0; план писал «статическая регистрация только в тестовой
  сборке»): Firefox при установке MV3-дополнения выдаёт все адреса манифеста, `content_scripts[].matches` в том числе
  (`Extension.getManifestOrigins()` при `extensions.originControls.grantByDefault = true`, умолчание Firefox 127+), так
  что статический скрипт выдал бы стенд и fansly.com при установке — против P6a (стенд опционален, `manifest.test.ts`
  это держит). До P9a скрипты на стенде регистрирует сам e2e тем же одним вызовом `[fansly-main, fansly]` со страницы
  расширения (`packages/testing/e2e/support/fansly-site.ts`), права стенда выдаёт как человек (`grantOptional`);
  с P9a это делает фон.
- **«Включить Fansly»** — один синхронный `permissions.request({origins: [fansly, apiv3], permissions: ['webRequest']})`
  в обработчике клика popup или настроек. Включение доводит фон по `permissions.onAdded`: popup может закрыться раньше.
  «Fansly включён» — пользовательская настройка в `settings.ext`, отдельно от выдачи прав: оставшиеся права не включают
  выключенное.
- **Синхронизация** — на каждом старте фона (на верхнем уровне), на `onAdded`/`onRemoved` и на переключателе. Если оба адреса
  выданы и Fansly включён — зарегистрированы `fansly-main` (MAIN) и `fansly` (ISOLATED), оба `document_start`,
  `allFrames: false`, `persistAcrossSessions: true`; иначе сняты. Обновление расширения стирает регистрации (S6 Q1),
  синхронизация возвращает их в первую секунду (на стенде — через 0,1–0,5 с после переустановки, P3a). Регистрация —
  **одним вызовом `[fansly-main, fansly]`**: скрипты исполняются в порядке регистрации, оба — до первого скрипта страницы
  (P3a). Регистрация без выданных прав проходит, но в документы не попадает. `platform/scripting.ts` учится регистрировать
  изолированные скрипты и наборы скриптов сайта.
- **Открытые вкладки.** Регистрация не внедряется в уже открытые документы, а позднее внедрение MAIN неполноценно: сокет
  страницы к тому времени уже создан. Поэтому на старте фона с причиной install/update и при новой регистрации фон делает
  `tabs.query({url: 'https://fansly.com/*'})` (с правом на адрес права `tabs` не нужно) и `scripting.executeScript`
  маленького изолированного `fansly-notice.js`: баннер «перезагрузите вкладку» и уборка **наших** осиротевших хостов по
  `data-host` (чужие и неопознанные узлы не трогаем). В popup и «Статусе» — «N вкладок Fansly ждут перезагрузки» и кнопка
  `tabs.reload`. Старая MAIN-копия остаётся в такой вкладке до перезагрузки, без партнёра: старый изолированный скрипт
  после обновления мёртв, его узлы и атрибуты в DOM остаются (P3a). До выдачи прав `tabs.query({url})` вкладок Fansly
  не возвращает вовсе — считать «ждут перезагрузки» можно только после выдачи.
  Новую регистрацию определяет результат `syncDynamicScripts`: `registered`, а не изменение состояния в памяти фона.
  Так выдача прав во время сна фона получает баннер и счётчик, даже если стартовая синхронизация опередила `onAdded`.
  Оба триггера идут через одну очередь; `unchanged` при обычном пробуждении не повторяет уведомление уже объявленной
  выдачи. Install/update по-прежнему обновляет баннеры старой версии, чьи обработчики больше не работают.
- **WAR Fansly** (`lazy/fansly/*`, relay) доступны страницам fansly.com и до выдачи прав (`fetch` — 200, `<script>`
  грузится): это поверхность отпечатка (UUID расширения случайный на установку), а не данные. `import()` изолированного
  мира требует записи в WAR: файл вне списка не грузится (P3a).
- **Переход чаттера** (FS-CO-2): выключить старое → «Включить Fansly» → дождаться выдачи прав и регистрации → перезагрузить
  все вкладки Fansly.
- **Отзыв прав.** Регистрации снимаются; уже внедрённые копии живут до перезагрузки, новые документы скриптов не получают
  (S6 Q2). Начатые операции доводятся или останавливаются по FS-PERM-5.

## 5. MAIN-мир Fansly (`packages/host-fansly/src/main`)

### 5.1 Установка

- Регистрируемый скрипт `document_start` выполняется до скриптов страницы (S6 Q1). Сокет страница создаёт только после
  ответа `GET /account/me` (≈ 0,7 с), XHR — с первых запросов Angular. Оба конструктора страница берёт из глобала в
  момент вызова (S2 Q1, Q2), поэтому Proxy видит все экземпляры.
- На старте захватываем только то, что вызываем сами: `Reflect.construct`, `EventTarget.prototype.addEventListener` (для
  своих слушателей), `JSON.parse`, `queueMicrotask`, `requestIdleCallback`, `MessageChannel`/`postMessage` для
  рукопожатия. **Не** захватываем и не вызываем методы, которые зовёт страница
  (`XMLHttpRequest.prototype.open/send/setRequestHeader`), и не трогаем `Map.prototype`: на старте его временно
  подменяет FBuddy (S5 §2.3).
- **Старое расширение:** `Symbol.for('chatgoose.socketTap')` на `window` → новое отступает целиком (FS-CO-1). Порядок
  скриптов разных расширений не определён, поэтому проверка — при установке и на `DOMContentLoaded`. Если старое
  выключили без перезагрузки, символ остаётся до перезагрузки: баннер говорит «выключите старое и перезагрузите
  вкладку» (S3 G7).
- Все колбэки страницы и браузера — через `guard` host-kit (X22), никакой консоли, имена, которые видит страница,
  нейтральны.

### 5.2 Тап сокета

- `window.WebSocket = new Proxy(Native, { construct })`; ловушка возвращает `Reflect.construct(target, args, newTarget)` —
  родной экземпляр. Других ловушек нет. Наблюдаем экземпляр, только если `new URL(args[0]).hostname ===
  'wsv3.fansly.com'` (адрес приходит как `wss://wsv3.fansly.com?v=3`).
- На экземпляр вешаем свои `open`, `message`, `close`, `error` захваченным `addEventListener`. Страница ставит
  `on*`-свойства позже, поэтому наш слушатель стоит первым и `stopImmediatePropagation` страницы его не скрывает (S6 Q5).
  Цена — наша работа идёт до обработчика страницы; отсюда бюджет кадра.
- **Эпоха сокета** — номер созданного экземпляра; **подтверждена** — на нём пришёл кадр `t:1`. Страница пересоздаёт сокет
  при обрыве и если он не открылся за 3 с (S2 Q1.1): каждый новый экземпляр — новая эпоха, все чаты `unknown` до
  сертификата.
- Заметность Proxy: `toString` без имени и `prototype.constructor !== WebSocket`. Это остаточная заметность, как у
  старого расширения, без инцидентов; `Function.prototype` не правим (S6 Q5). Страница Fansly таких проверок не делает
  (S2 Q10).

### 5.3 Разбор кадров

- Каждый текстовый кадр: пинг `"p"` — без разбора; иначе `JSON.parse` → `{t, d}`. Для `t:10000` `d` — строка →
  `{serviceId, event}`, `event` — строка → объект: три разбора (S2 Q1.3). `t:10001` — массив строк, рекурсия. У
  `t:0/1/2` `d` не разбираем (`t:1` несёт токен).
- **Признак полноты кадра:** превышен предел (размер > 1 МиБ, глубина пакета > 4, узлов > 256), кадр повреждён, у
  `t:10001` `d` не массив → наблюдение затронутых чатов (если чат не определить — всех) становится `unknown` (FS-WS-2).
  Тихих обрезаний нет.
- **Проекции одного разбора:**
  - наблюдение: `5/1` новое сообщение; `5/10` удаление, а для удалённого сообщения `type 3` ещё и каскад — удаляются
    во **всех** чатах сообщения, чей `correlationId` равен id удалённого (S2 Q1.4); квитанции прочтения `5/2` и `4/2`
    (на проде приходят как `4/2`); участники `4/6–4/8`;
  - звук: `5/1` не от модели; новый подписчик `3/2`;
  - эхо отправки: `5/1` от креатора — по `id`.
- Сообщения сокета принимаем без правила страницы «старше 180 с — выбросить»; у звука своё правило свежести.
- Печатание (`5/22`, 46 % кадров) и квитанции через мост не идут.
- Бюджет — ≤ 0,1 мс на кадр в среднем: три разбора кадра до 2 КиБ стоят единицы–десятки микросекунд; пик — 12 кадров в
  секунду (S2 Q1.8). Прототип P3a: 4,5 мкс на кадр в среднем на смеси самой нагруженной страницы (под нагрузкой машины —
  9 мкс), сообщение 1 КБ — 6 мкс, 5 КБ — 17 мкс. Печатание и квитанции разбираются полностью (1–4 мкс): пропуск третьего
  разбора по префиксу строки не нужен.

### 5.4 Наблюдатель XHR

- `window.XMLHttpRequest = new Proxy(Native, { construct })`, родной экземпляр; на экземпляр — `loadstart` (жест
  отправки, §5.9) и `loadend` (разбор). **Никаких** своих `open`/`send`/`setRequestHeader` на экземплярах и вызовов
  захваченных методов прототипа: иначе мы обходим прототипные хуки FBuddy и молча отключаем его фильтр слов и журнал
  (S5 §2.3). `video.js` забирает `window.XMLHttpRequest`, когда грузится его скрипт, — он получает наш Proxy, это
  безопасно.
- `loadend` срабатывает после всех `load`-слушателей (Angular и FBuddy), в той же задаче: страница уже обработала ответ.
  Классификация без хука `open` — по `responseURL` и форме ответа (S2 §3.2):

| Путь (`ngsw-bypass=true` игнорируется) | Значение |
|---|---|
| `/message` с `groupId`, без `before` | свежий конец истории — кандидат в сертификат |
| `/message` с `groupId` и `before` | старая страница |
| ровно `/api/v1/message` без `groupId` | квитанция `POST /message`: нужны `response.id`, `groupId`, `senderId === креатор` |
| `/messages?ids=` | сообщения по id |
| `/message/unread` | id и группы непрочитанных — метаданные |
| `/group/<id>/` или `/group/<id>` | группа, если `response.id === <id>`, `type` — число и `users` — массив: участники, правила ЛС, `lastMessage`. Тот же адрес у `POST` (добавить участников группового чата): из его ответа страница читает только `users[].userId` (`main:28340-28346`, `:28890-28904`), остальная форма по бандлу неизвестна — неполный ответ знание о группе не понижает (P3a) |
| `/messaging/groups` | группы, `lastMessageId`, `aggregationData` |
| `/account/me` | креатор |
| `/account?ids=` | кэш аккаунтов страницы: адреса аватаров фанов (FX-018, P7b) |
| `/message/automated` | приветственные тексты — классификатор Hi (§5.8) |
| ровно `/vault/albums/media` (только `POST`) | подтверждение vault (§7.11): страница проверяет только `success`, тело ответа не читает (`main:30320-30326`, `:12818-12827`), его форма по бандлу неизвестна (P3a) |
| `/media/vaultnew` | альбом, который страница загрузила (§7.11, P13a): `albumId=` адреса, `null` у альбома-типа (`type=`); ответ 2xx, **тело не читается** — `fx.vaultLoaded` |

- `JSON.parse(xhr.responseText)` — Angular ставит `responseType = 'text'`, готового объекта нет — только для путей
  таблицы, `status` 2xx и `success === true`. Ответ до 64 КиБ разбирается сразу на `loadend`. Больший (`/messaging/groups`
  до 115 КБ) копируется строкой в ограниченную очередь отложенного разбора (§5.5) и разбирается в `requestIdleCallback`;
  сам XHR не удерживаем. Ответ дороже предела разбора — не долгая блокировка, а явная потеря: затронутая область
  `unknown`. Калибровка P3a: ответ 115 КБ — `JSON.parse` 0,16 мс и с нашим обходом 0,18 мс (медианы; под нагрузкой машины
  0,9 и 1,7 мс); предел — 1 МиБ на ответ, очередь — до 8 ответов и 1 МиБ.
- Перед снимком генерации очередь сливается **с бюджетом**: не успели — снимок `unknown` с причиной `pending-parse`. Пока не
  разобран ответ групп, полнота затронутой области аккаунта — `unknown` (группы не угадываем).
- Бюджет: ≤ 2 мс на задачу; ответ вне таблицы — ≤ 0,01 мс (сравнение строк).

### 5.5 Наблюдение чатов и пределы памяти

- **Метаданные:** кольцо последних 120 записей на чат (id, направление, время, тип, `correlationId`, `inReplyTo`, медиа,
  удалён — с эпохой и номером наблюдения), не больше 300 чатов. **Тексты:** последние 60 сообщений для 20 недавно активных
  чатов. Вытеснение по давности активности; вытесненный чат — `unknown`.
- **Единый учёт памяти** всего, что удерживает наблюдение: записи колец (оценка с накладными расходами объектов, а не только
  длина строк), тексты, надгробия, очередь отложенного разбора, карта «фан → группа» (свой предел, чистится вместе с
  группами), исходящая очередь моста, копии снимка. Тексты ≤ 2 МиБ, всё ≤ 4 МиБ (FS-TAIL-5). Пределы числа записей —
  потолки, а не обещание, что все заполнятся одновременно; оценка консервативная и калибруется по `about:memory` в P7b и
  P16a. Превышение — вытеснение и `unknown`, а не рост.
- **Раскладка колец — компактная** (калибровка P3a, `spike.md` п. 4): объект на запись стоит в SpiderMonkey 167 Б, и
  потолок 300 × 120 = 36 000 записей занял бы 6 МБ — больше общего предела. Поэтому на чат — массив строк id, а время,
  тип, направление и флаги — в типизированных массивах: 33 Б на запись, потолок ≈ 1,2 МБ. Стартовые оценки учёта: 40 Б на
  запись, `64 + 2 × длина` на текст (150 знаков: латиница — 220 Б, кириллица — 364 Б по замеру).
- Порядок — по snowflake-id (сравнение длины, затем строки), а не по `createdAt` в секундах: сообщения одной секунды
  страница вставляет в обратном порядке (S2 Q1.5).
- Вложенный `inReplyToMessage` — не сообщение чата.
- Источники — всё, что приносит сообщения или их id (FS-TAIL-3), плюс `data[].lastMessageId` из `/messaging/groups` и
  `/message/unread`.

### 5.6 Полнота, сертификаты, порядок слияния

> Сделано по правилу §5.12 «Правило полноты» (P7b, после ревью): правит сертификат самого позднего запроса, интервал —
> его охват; восстановление после потери не требует перекрытия — интервал начинается заново со следующего сертификата.
> Текст ниже — исходный замысел.

**Состояние чата:** `seenMetadata` (группа известна), `everCertified`, `lossSinceCertificate`, `observationFloor` (самое
старое сообщение непрерывного интервала), `completeness` (`complete` | `unknown`), `startProven` и основание счёта личных.

**Сертификат** — ответ страницы на `GET /message?groupId=…&limit=25` без `before`, запрос которого **начат после `t:1`
текущего сокета** (`loadstart` в эпохе) и закончен в той же эпохе, без потерь разбора между ними:
- **первый сертифицированный интервал** чата в документе — независимо от того, знала ли вкладка метаданные группы (при
  обычной загрузке `/messaging/groups` и `/group` приходят раньше истории, `main:28951-28994`); начинает непрерывное
  наблюдение с самого старого сообщения ответа;
- **восстановление** после потери (`lossSinceCertificate`) — только если ответ перекрывает наблюдение (содержит последнее
  неудалённое сообщение, известное до потери) или доходит до начала разговора (короче 25). Если граничное сообщение удалено
  и перекрытие не доказать — чат остаётся `unknown`.

`complete` → `unknown`: новая эпоха сокета, повреждённый кадр, вытеснение, источник сообщил о непросмотренном сообщении
(`lastMessage`/`lastMessageId` новее наблюдения), bfcache, переполнение очередей (`fx.gap`).

**Порядок слияния.** Каждое наблюдение получает монотонный номер в документе; XHR помнит номер на своём `loadstart`. Поздний
HTTP-ответ не отменяет более новое событие сокета (удаление, каскад), не воскрешает удалённый текст и не понижает известную
границу. Частичные источники (`lastMessageId`) только снижают полноту и никогда её не доказывают.

**Начало разговора доказано** (`startProven`), если сертификат-ответ короче 25 сообщений (правило старого, S4 HF-5).
Доказательство и счёт личных живут, пока живо их основание: непрерывное наблюдение с этого ответа без вытеснения записей
чата. 25-е сообщение само по себе его не сбрасывает.

Свежий конец открытого чата страница сама перезапрашивает после каждого `t:1` и после скрытия вкладки дольше 30 с
(S2 Q1.7) — это естественные точки восстановления. Запрос, начатый до `t:1` при загрузке страницы, сертификатом не
считается. A → B → A запросов не делает и полноту не теряет, если соблюдено всё выше.

### 5.7 Личность

- Креатор — `account.id` из ответа страницы на `GET /account/me`. HF-1 проверен: у всех шести страниц он равен
  `external_page_id` (S4).
- Группа: тип (1 — ЛС, 3 — рассылка) и участники. Фан — участник, отличный от креатора, при ровно двух участниках; иначе
  групповой чат — без AI и слота шапки (FS-IDN-3).
- Правила ЛС (`dmPermissionFlags`, `accountDmPermissionFlags`) — для «только копировать» (FS-DOCK-3): чтение самого
  Fansly (`verifyNew`), как его перенёс старый (`fansly-chat/src/shared/fansly-dm-permissions.ts:53-70`); ответ без правил
  знания не меняет, неизвестно — `null`.
- Группа типа 3 (рассылка) — групповой чат при любом числе участников. Кадры участников (`4/6`, `4/7`) меняют состав;
  сменился фан или вид — полнота чата `unknown` (`participants`).
- **Аватар фана для Hi (FX-018, дополнено в P7b)** — строка адреса из ответов, которые страница получает сама:
  `aggregationData.accounts[]` инбокса (`/messaging/groups`) и `GET /account?ids=` её кэша аккаунтов. Правило старого
  (`fansly-chat/src/shared/followers.ts:101-129`): сначала вариант шириной ≤ 512 px (самый широкий из них), затем сам
  аватар; адрес — первая `locations[].location`, подпись CDN (`Key-Pair-Id`, `Policy`, `Signature` из её `metadata`)
  дописывается в запрос; https, хост `*.fansly.com`, без пользователя и порта; и правило хаба (`fanslyAvatarUrlSchema`,
  ≤ 4096 знаков). Не прошёл — аватара нет. Хранится по id аккаунта (≤ 300, последние), в учёте памяти; идёт только в
  снимок Hi. Ни MAIN, ни клиент адрес не загружают.
- Изолированный мир узнаёт личность из события `fx.identity`, группу открытого чата — из `fx.chat`.

### 5.8 Снимок генерации и доказательство Hi

По запросу `fx.generationSnapshot {groupId, feature, window, withText}` MAIN после ограниченного слива очереди разбора за
один синхронный шаг отдаёт (`contracts/src/fansly.ts`, P4a2; `null` — MAIN не знает креатора, группу и фана чата):
```ts
interface FanslySnapshot {
  feature: FeatureId;                                            // для кого снимок: решает, можно ли хвост и доказательство
  identity: { creatorId: NativeId; groupId: NativeId; fanId: NativeId };
  epochs: { document: string; socket: number; route: number };   // route — эпоха маршрута последнего fx.focus
  completeness: 'complete' | 'unknown'; gap?: FanslyCoverageReason; // ровно при unknown: pending-parse, evicted, socket, gap, …
  window: Array<{ id: NativeId; dir: 'fan' | 'model' }>;          // до min(60, окно функции), по порядку snowflake; медиа тоже
  knownFanMessageIds: NativeId[];                                // до 10 последних сообщений фана окна
  deletedIds: NativeId[];                                        // удалённые в окне, которые видела вкладка; не в window
  startProof?: StartProofV1;                                     // только Hi, этого же groupId
  fanAvatarUrl?: string;                                         // только Hi: адрес аватара фана из ответов страницы (FX-018)
  tail?: LiveTextMessage[];                                      // только Reply, Fix, Hi, Ping; только с текстом; id — из window
  truncated: boolean;                                            // только при хвосте
}
interface StartProofV1 {
  v: 1; source: 'tab-short-page' | 'pass-empty-page'; groupId: NativeId;
  startWitnessId: NativeId | null;   // вкладка: самое старое сообщение короткого сертификата;
                                     // проход: самое раннее сообщение всей пройденной истории (из последней непустой
                                     // страницы перед подтверждённым концом); null — только если вся история пуста
  coveredCount: number;              // сообщений с начала, которые видела вкладка или проход
  personalCount: number;             // вкладка: по всей доказанной истории, а не по последним 25; проход: по последним 30
  automatedIds: NativeId[];          // ≤ 120 последних (ёмкость кольца); предел — в схеме и тесте предела тела
}
```
- Кадр ≤ 128 КиБ UTF-8; при переполнении первыми отбрасываются старые тексты, `truncated: true`.
- Аватар для Hi (FX-018, X37) — только строка адреса CDN Fansly по правилу хаба (`fanslyAvatarUrlSchema`); MAIN берёт
  её из ответов страницы (P7b), клиент адрес не загружает. Другого пути из MAIN в изолированный мир у неё нет.
- Сообщения только с медиа — в окне проверки, но не в текстовом хвосте: хаб требует непустой текст
  (`packages/contracts/src/routes.ts:2300-2301` хаба). Пустой хвост при полном наблюдении — законный снимок (своя схема, не
  `LiveTextTail` с `min(1)`).
- **Окно счёта у прохода** (решение координатора по матрице паритета, P1a): у `source: 'pass-empty-page'` `coveredCount` —
  вся пройденная история до пустой страницы, а `personalCount` — личные среди её последних 30 сообщений, как у старого
  (`fansly-chat/src/background/followers-service.ts:880-883, 938`); у вкладки счёт идёт по всей доказанной истории.
- **Счёт личных** (как у старого, NF-033): автоматические — сообщения модели с `type === 2`, или с `correlationId` без
  `inReplyTo`, или с текстом, равным приветственному тексту из ответа `/message/automated` после нормализации; сообщения
  фана — всегда личные. Неизвестный признак — не автоматика.
- **Предела нет** (решение владельца 2026-10-21, FS-AI-2): ни клиент, ни хаб не отказывают Hi по счёту личных или за
  недоказанное начало. Доказательство и счёт вкладка шлёт, только если они у неё уже есть; дополнительных чтений
  истории ради них нет.

### 5.9 Отправка человеком

1. MAIN в фазе захвата на `window` хранит **последнее доверенное событие жеста**: `keydown` (`isTrusted`, Enter без Shift, не
   `isComposing`, не `Process`) или `click` по `.send-button`, если цель внутри `app-messages-conversation-route >
   app-group-message-container > app-group-message-input`. Слушатели пассивны: ничего не отменяют.
2. На `loadstart` XHR получает метку жеста, только если **доставка этого события ещё идёт** (`eventPhase !== Event.NONE`,
   ненулевой `currentTarget`) и совпадают документ, маршрут и группа. Микрозадачи между слушателями на это не влияют;
   отправка, начатая позже (таймер, асинхронная отправка с медиа), видит `NONE` и метки не получает. Таймер нужен только,
   чтобы отпустить ссылку на событие.
3. `loadend` помеченного XHR засчитывается, только если путь `responseURL` ровно `/api/v1/message` (не `/message/ack`,
   `/message/typing`, `/message/broadcast`). На жест — не больше одного кандидата; два — не атрибутируем.
4. Эхо — `5/1` с тем же `id` от креатора. Квитанция и эхо в любом порядке → `fx.sent {groupId, msgId, contentDigest}`;
   отпечаток `content` ответа считает MAIN, текст через мост не идёт.
5. Не было `loadstart` во время доставки — отправки не было: например, её «проглотил» фильтр слов FBuddy (S5 §2.6).
   Следующая отправка атрибутируется как обычно.
6. Отправка с медиа идёт асинхронно (шаблоны медиа) и не атрибутируется — это правило, а не ошибка.
7. Изолированный мир связывает `fx.sent` со вставкой нашего черновика по записи вставки (ревизия и отпечаток поля, снятые до
   очистки поля, §7.5) и проверочно — по `contentDigest` с той же нормализацией → `op.reportSent`. Совпадение текста без
   жеста `reportSent` не даёт.

Спайк P3a проверил правило на geckodriver доверенными кликом и Enter в 21 сценарии (`spike.md` п. 3): `loadstart` идёт
внутри `send()` страницы; отправка в микрозадаче — и после последнего слушателя — видит фазу 2 или 3; таймер и
`MessageChannel` видят `NONE`; квитанция и эхо сходятся в обоих порядках. «Один кандидат» проверяется, когда закончились
все XHR, помеченные жестом: их число окончательно к первому `loadend`. Реальный порядок квитанции и эха на Fansly стенд
не покажет — в `client_health` счётчик «эхо раньше / позже квитанции».

### 5.10 Чужие скрипты на странице

- **FBuddy** (S5): прототипные хуки XHR и подмена `fetch` ставятся после нашего скрипта; его сокеты живут в его
  изолированном мире, наш тап их не видит. Признаки для диагностики: `script#fbuddy-window-bridge-script`,
  `window.__FBUDDY_NETWORK_HOOK__`, `style#fb-fansly-style-fixes`, непустой `script#fbuddy-restricted-words-data`
  (фильтр слов активен). В «Статус» и `client_health` — только булевы.
- **video.js** забирает конструктор XHR — это наш Proxy, безопасно.
- Общий сигнал несовместимости тапа (чужой Proxy над конструктором поверх нашего, пропавшие события при живом сокете) —
  в отчёте контракта (`fx.contract`).

### 5.11 Сделано в P7a

Код — `packages/host-fansly/src/main/{index,protocol,ws-tap,xhr-tap,frame-parse,responses,emitter}.ts`. Наблюдение
чатов, сертификаты, личность групп и снимок — P7b, эхо и квитанция своей отправки — P7f, старое расширение и булевы FBuddy —
P7g: эти проекции разбираются, но ещё никуда не идут. Что сделано иначе или уточнено против §5.1–§5.4 и §6:

- **Адреса — от входа.** Хост сокета и origin API (`FANSLY_NETWORK` в строке рантайма Fansly) передаёт вход
  `fansly-main.ts`; тестовая сборка под `__CG_TEST_HOSTS__` добавляет `localhost` стенда (`FANSLY_STAND_NETWORK`: API на
  своём порту — origin совпадает и с портом после себя), выпускная его не несёт (гейт `release-bundle`).
- **Захват:** `Reflect.construct`, `EventTarget.prototype.addEventListener`, `JSON.parse`/`stringify`,
  `requestIdleCallback`, `setTimeout`, `URL`. `queueMicrotask` и `MessageChannel` не нужны: порт держит загрузчик.
- **Сокет:** слушателя `open` нет — его ничего не ждёт; слушаем `message`, `close`, `error`. Кадры прежнего экземпляра
  читаются (сообщение не теряется), но подтверждает (`t:1`) и обрывает (`close`/`error`) только новейший.
- **Разбор** (`readFrame`): `known` — кадр, который читает страница (пинг или известный `t`), `whole`, `touched` — чаты
  неполного кадра (`null` — все), проекции, счёт печатания. Неизвестный `t` — не потеря; повреждённая подписка `3/2` —
  тоже (чата не называет). «Кадры видны, ни один не разобран» (FS-WS-5): ≥ 3 кадров новейшего сокета без единого
  `known` → все чаты `unknown` (`socket`) один раз и якорь `frames: shape`.
- **Что MAIN шлёт с P7a:** `fx.incoming` на каждое `5/1` (`fanId: null` до групп P7b; `fromFan: false`, пока
  `/account/me` не назвал креатора; `automated` — `type 2` или `correlationId` без `inReplyTo`, правило приветственных
  текстов — P7b), `fx.follow`, `fx.identity` (креатор; `legacy` и FBuddy — `false` до P7g), `fx.contract` (якоря
  `notYet` → `ok`, `frames: shape`; `tap: wrapped` — глобал заменён поверх нашего Proxy, `silent` — подтверждённый
  сокет без кадров 75 с; считается при отправке, без таймера), `fx.vaultAdded {seq}` (номер наблюдения `loadstart`
  запроса), `fx.coverage … unknown` с причинами `socket` (новый сокет, его конец, ни одного разобранного кадра),
  `frame` (затронутые чаты или все), `late-install` (`readyState` при установке не `loading`), `parse-limit` (чат из
  адреса ответа или все).
- **Таблица ответов:** вид `other` — ответ API вне таблицы: считается (`responses.seen`), не разбирается. Метод без
  хука `open` не виден: `/message` без `groupId` и `/vault/albums/media` принимаются как ответы `POST` — других запросов
  на эти адреса страница не делает. Очередь отложенного разбора — ≤ 8 ответов и ≤ 1 Mi знаков, `requestIdleCallback`
  с тайм-аутом 1 с и запасом 2 мс, без него — таймер (ответ за ход).
- **Поток:** начинается с первого `fx.state` — изолированный мир спрашивает его, когда слушает; до него события ждут в
  очереди под тем же пределом. Ответ `fx.state` несёт состояния целиком, а продолжение потока уходит следующим ходом
  (разовый таймер), поэтому пачка не обгоняет ответ с номером `lastBatch`. Одна пачка на вызов слушателя: устаревший
  `fx.ack` ничего не освобождает, но его вызов может отправить ждущую пачку. `fx.state` кредитов не освобождает — их
  освобождают подтверждения. Пределы откалиброваны: очередь ≤ 256 КиБ и ≤ 2048 событий, в пути ≤ 256 КиБ — поток
  держит ≤ 512 КиБ из 4 МиБ (§5.5); переполнение — очередь сброшена, одно `fx.gap {overflow}`; `fx.gap {memory}` —
  для общего учёта памяти P7b (`emitter.gap`).
- **`fx.health`** — новый запрос (`contract-change:`, `contracts-changelog.md` «P7a»): счёт кадров и ответов, поток,
  гистограммы `frameParseMs` и `xhrParseMs` по границам HF-13 — по запросу, без таймеров; «Статус» и `client_health`
  его прочтут с P7c.
- `fx.focus`, `fx.generationSnapshot`, `fx.windowMeta` до P7b отвечали `not-ready` (с P7b — §5.12).
- **Бюджет:** `fansly-main.js` — 5,92 КиБ gzip из 16 (строка бюджета не менялась); синхронный старт ≤ 1 мс меряет
  `suite-fansly-site`; разбор кадра — микросекунды (юнит), в Firefox — `frameParseMs` в `suite-fansly-tap`.
- Гейт `main-world-guard` знает `listenOn(target, type, callback)` — слушатель на экземпляре страницы через захваченный
  `addEventListener`; ESLint разрешает `.WebSocket` только в `ws-tap.ts`, `.XMLHttpRequest` — только в `xhr-tap.ts`.
- **Проверки:** юнит — `packages/host-fansly/src/main/*.test.ts` (Proxy на подделках с формой натива, разбор, таблица,
  эмиттер с проверкой каждого кадра схемами Fansly, весь MAIN через клиент host-kit); e2e — `suite-fansly-tap` на
  стенде: `fansly-main.js` тестовой сборки — preload-скриптом WebDriver BiDi в мир страницы (как `document_start`),
  потребитель — стартер Fansly в песочнице BiDi; соседи `off`, `after` (и с хуком после первого ответа), `reinject`,
  `legacy`, `+guard`, `before` (поздняя установка), сторонние Proxy и подкласс над конструкторами.

### 5.12 Сделано в P7b

Код — `packages/host-fansly/src/main/{observation,certificate,memory,identity,snapshot,automation}.ts`, проводка —
`main/index.ts`. Что сделано иначе или уточнено против §5.5–§5.8 и §6:

**Правило полноты** (после четырёх кругов ревью P7b; оно заменяет «перекрытие» и «порядок слияния» §5.6). Одно правило
на всё, что говорит о сообщениях чата; код — `main/certificate.ts` и `history`/`answer`/`hint`/`live`/`sent` в
`main/observation.ts`.

- **Отрезок** — жизнь одного сокета страницы после его `t:1` без потери для чата (новый или закрытый сокет, кадр, не
  прочитанный целиком, кадр позади сертификата — ниже, ответ сверх предела разбора, «непросмотренное» после ожидания,
  вытеснение, участники, bfcache, `fx.gap`). **Сертификат** — ответ свежего конца на запрос страницы, начатый внутри
  отрезка; его **охват** — от его самого старого сообщения вверх, у короткого (меньше `limit` страницы) — весь разговор.
- **Правит сертификат самого позднего запроса.** Интервал чата — его охват; там чат держит ровно его сообщения,
  сообщения, чей кадр `5/1` пришёл после начала его запроса, и удалённые (флагом, для `deletedIds`). Ответ на более
  ранний запрос, сколь угодно поздний, ничего не правит.
- **Добавляет** запись внутри интервала только кадр `5/1` и правящий сертификат. **Убирает** — `5/10` (навсегда:
  сообщение на Fansly не воскресает) и правящий сертификат (запись, известная до начала его запроса и в нём
  отсутствующая, — без надгробия: следующий кадр или сертификат вернёт). Никакой другой ответ — старая страница,
  сообщения по id, свежий конец, который не сертификат, **ответ нашей отправки** — внутри интервала ничего не
  добавляет и не убирает: ответ HTTP может прийти раньше кадров того, что было до него, а кадр нашей отправки (эхо)
  приходит по порядку, после них.
- **Кадр позади ответа — конфликт.** Сертификат помнит своё самое новое сообщение. Сообщение старше него (меньший
  snowflake — сделано раньше), которого в ответе нет, удалено до того, как сервер собрал ответ; если его `5/1` приходит
  после начала запроса, сокет отстаёт от ответа: чат `unknown` до сертификата запроса, начатого после этого кадра.
- **Знание об удалениях не забывается молча.** Надгробий — 2048, удалённых родителей рассылок — 256; когда старое
  уходит, ответ, ещё идущий, мог бы вернуть удалённое. Поэтому вытесненное надгробие делает `unknown` свой чат (не
  назван — все), вытесненный родитель рассылки — все чаты (копии бывают в любом), до сертификата запроса, начатого
  после (`evicted`).
- **Когда ещё `unknown`.** До первого сертификата отрезка; после потери — до сертификата запроса, начатого после неё (и
  интервал тогда начинается с него: удаление в разрыве не сообщается никогда). Пока источник, чей запрос начат внутри
  отрезка позже запроса правящего сертификата (в том числе ответ нашей отправки), называет сообщение, которого в
  интервале нет и которое не удалено, — чат ждёт его кадр (`unseen`, 3 с); не пришёл — потеря.
- **Безопасность без допущения о порядке.** Внутри отрезка сокет приносит все создания и удаления по порядку. Сервер
  собрал сертификат в момент `t` после начала запроса. Правимое = ответ + кадры после начала запроса − удаления. Кадр
  события после `t` — новое: дописывает состояние вперёд. Кадр события до `t` — повтор: `5/1` сообщения из ответа и
  `5/10` отсутствующего ничего не меняют; `5/1` отсутствующего сообщения старше самого нового в ответе пойман как
  конфликт. Ответы HTTP, кроме правящего, ничего не добавляют, поэтому HTTP, опередивший сокет, не смешивает моменты.
  Окно лежит в одном охвате — правящего сертификата, поэтому части разных моментов не стыкуются. После потери интервал
  начинается заново. Доказательство начала — короткий правящий сертификат, удержанный кольцом целиком.
- **Что остаётся (ровно одно).** Сообщение, сделанное **после** самого нового сообщения сертификата и удалённое **до**
  того, как сервер его собрал, чьи оба кадра пришли после ответа: между этими двумя кадрами оно в окне. Его `5/1` от
  нового сообщения не отличить ничем (snowflake больше, ответ его не содержит в обоих случаях), а считать каждое новое
  сообщение конфликтом значит не быть полным никогда. Модель считает такие состояния отдельно (ниже): 25 снимков на
  20 000 случаев.
- **Живучесть.** Тихий чат, сокет с `t:1` и один свежий запрос страницы (она делает его сама — при заходе в чат, после
  `t:1`, после скрытия дольше 30 с) дают сертификат, который правит, снимает все ожидания, поднятые до начала его запроса,
  и делает чат `complete`. Тупика «граница удалена — `unknown` до перезагрузки» нет (§5.6 и FS-TAIL-4 заменены здесь).
- **Цена.** Окно — охват последнего сертификата и новое после него (не меньше страницы, 25); доказательство начала даёт
  только короткий правящий сертификат: новый полный свежий конец (чат больше страницы) его снимает, потеря — тоже.
- **Проверка — модель сервера** (`main/observation.model.test.ts`): эталонная история чата (создания, удаления, рассылки
  с несколькими копиями и их каскад), сокет с кадрами по порядку и с задержкой (часть — далеко позади ответов), его
  разрывы (кадры в пути теряются, новый сокет и его `t:1`), запросы свежего конца, инбокса (`lastMessageId`), старых
  страниц, сообщений по id и наши отправки (их ответы — и через разрывы), нечитаемые кадры; сервер собирает каждый ответ
  в случайный момент между началом запроса и приходом, ответы приходят в любом порядке, пятая часть — раньше кадров
  того, что было до них. Оракул — эталонный наблюдатель: «полный» только там, где у эталона есть сертификат текущего
  отрезка (запрос начат после `t:1` и последней потери, ответ прочитан); тогда окно — самые новые живые сообщения
  **одного** момента, не раньше сборки правящего сертификата и не раньше события последнего прочитанного кадра (не
  старее съеденного), доказательство начала — ровно живые того момента. Проверки — после каждого шага и между
  отдельными доставками. Живучесть — в конце каждого случая. Мутант, который держит последний полный снимок до
  следующего свежего ответа, падает на первом же случае (тест). 3000 случаев в юнит-наборе (≈ 2 с): 67 552 снимка,
  27 628 полных, 20 849 с доказательством начала, 1 — в названном остатке, 3963 разрыва, 5220 отправок; 20 000 случаев
  прогнаны отдельно — 454 531 снимок, ни одного нарушения, 25 — в остатке. Упавший случай печатает семя и трассу,
  `CG_MODEL_SEED=<n>` гоняет его один; повторы четырёх кругов ревью — его постоянные случаи, на прежнем коде модель
  падает (семя 31531).

- **Раскладка колец.** На чат — массив строк id в порядке snowflake и типизированные массивы ёмкостью 8 → 32 → 120: время
  `createdAt` в секундах, номер наблюдения, хеш свёрнутого текста (правило приветствий, ниже) и флаги — фан, медиа,
  удалено, «сделано чем-то» (`type 2` или `correlationId` без `inReplyTo`), есть текст. `correlationId` и тексты — свои
  массивы, только у чата, где они есть. Тексты — последние 60 по порядку id у 20 недавно активных чатов. Кольцо полно —
  самая старая запись уходит, начало интервала сдвигается за неё, доказательство начала гаснет.
- **Учёт памяти — оценки:** запись 40 Б и 16 Б на слот ёмкости, чат 256 Б, `correlationId` 48 Б, текст `64 + 2 × длина`,
  надгробие 64 Б, группа 160 Б и 40 Б на участника, адрес аватара — как текст; очередь отложенного разбора — 2 Б на знак,
  поток моста — его байты. Сверх предела уходят тексты наименее активного чата, затем чаты, адреса аватаров, группы и,
  когда снимать больше нечего, очередь потока (`fx.gap {memory}`); чат в фокусе — последним, группа наблюдаемого чата —
  только когда других не осталось. Вытеснение текстов — тоже `unknown`
  (`evicted`, FS-TAIL-5); если в хвосте нет текста сообщения окна (вытеснен), снимок `truncated`. Калибровка оценок по
  `about:memory` — P16a: ускоренный тест (400 чатов × 130 сообщений по 1,5 тыс. знаков) держит учёт ≤ 4 МиБ и тексты
  ≤ 2 МиБ, а сами оценки консервативнее замера P3a (33 Б на запись).
- **Знание о группе** тоже несёт номер: ответ `/group/<id>/` или инбокса, запрос которого начат раньше кадра участников
  (`4/6`–`4/8`), может показать только групповой чат (его брать безопасно), личный — нет: изменение стоит (или состав
  остаётся неизвестным) до ответа, запрошенного после. Кадр, который не называет участника (`4/8`, участник без id),
  делает состав неизвестным — не оставляет старый; кадр о неизвестной группе её заводит без состава.
- **Сообщение, которое MAIN не прочитал** (нет id, чата, отправителя или типа), из ответа тихо не выпадает: его чат (не
  назван — все) — `unknown` (`parse-limit`) до слияния, и ответ ничего не сертифицирует. Короткий ответ — короче
  `min(limit, 25)` по числу сообщений, которое прислала страница (не по тем, что MAIN прочитал); `limit` — из адреса
  запроса страницы (`ApiCall.limit`), без него начало не доказывается.
- **Креатор неизвестен** — наблюдения нет (направление сообщения не определить); другой креатор в том же документе —
  наблюдение сбрасывается целиком.
- **bfcache** — слушатель `pageshow` на окне (захваченным `addEventListener`, под `guard`): `persisted` → все чаты
  `unknown`. Слушателей `message` на окне по-прежнему нет. **`fx.gap`** — эмиттер сообщает рантайму: все чаты `unknown`
  (`gap`).
- **Снимок.** Слив очереди — до 3 мс (`SNAPSHOT_DRAIN_MS`), не успел — `pending-parse`; ответ начинается, только если
  успеет в оставшееся время по осторожной оценке 64 тыс. знаков в миллисекунду (`DRAIN_CHARS_PER_MS`): начатый
  разбирается до конца, а ответ `/messages` в 987 тыс. знаков и 190 сообщений стоил 7,5–12,9 мс (ревью P7b) — такой ждёт
  простоя страницы. Окно — последние
  `min(60, window)` неудалённых записей не старше начала интервала; `deletedIds` — удалённые в его охвате (окно полное —
  от его первой записи, иначе — от начала интервала). Текст длиннее 5000 знаков режется до предела хаба, как ядро режет
  хвост ChatSpace; сообщение без времени в хвост не идёт — `truncated`. Кадр ≤ 128 КиБ UTF-8 с запасом 512 Б на конверт.
  Шаг MAIN меряется: `snapshotMs` в `fx.health` (`contract-change:` P7b).
- **Доказательство начала вкладки** — по кольцу: все записи с начала разговора в нём, пока оно живо; `coveredCount` —
  неудалённые, свидетель — самая старая из них, `automatedIds` — автоматические, `personalCount` — остальные. Есть только у
  Hi, только при полном наблюдении: при `unknown` доказательства нет, нулевой счёт его не подменяет. Короткий сертификат
  доказывает начало, только если кольцо удержало его целиком (пока он был в пути, новые сообщения могли заполнить кольцо);
  потеря кончает доказательство — его даёт заново только короткий сертификат следующего отрезка.
- **Правило приветствий** — нормализация старого (пробелы свёрнуты, края обрезаны), хеш FNV-1a свёрнутого текста; хеши
  приветствий из `/message/automated` (≤ 256), тексты не хранятся. Тот же признак — в `fx.incoming.automated`.
- **Письменность фана** (`fanScript`) — по его текстам, что держит MAIN; кириллица — явными диапазонами письменности, а
  не `\p{Script=Cyrillic}` ядра (тест сверяет их по каждой кодовой точке): свойство Unicode движок ищет, когда читает
  шаблон, а весь синхронный старт MAIN — ≤ 1 мс (§3.1).
- **`fx.chat`** уходит, когда меняется вид группы в фокусе (сравнение по JSON); `fx.focus` отвечает `null`, `fx.chat` —
  следующим ходом. Группа неизвестна (ни сообщений, ни участников) — `fx.chat` нет, `fx.windowMeta` — `null`.
- **Карты «фан → группа» как отдельной таблицы нет:** запросов по id фана у MAIN нет, группу фана разрешает фон (P9b,
  P10). Группы (≤ 600) и аватары (≤ 300) — в учёте.
- **Проверки:** юнит — `main/observation.model.test.ts` (модель сервера, выше), `main/observation.test.ts` (личность и
  группы, правила ЛС, аватар; сертификаты, восстановление, 64 перестановки, «непросмотренное», порядок слияния, bfcache,
  `fx.gap`; `fx.chat`, `fx.incoming`,
  `fx.deleted`; снимок, кадр 128 КиБ, ≤ 5 мс при четырёх ответах по 115 КБ в очереди и `pending-parse`, доказательство
  начала, сценарий (а) §5.8; ускоренный тест памяти) и `main/protocol.test.ts` (литералы, ручные проверки запросов по
  фикстурам контрактов); поддельная страница тестов — `src/testing/fake-page.ts`. e2e — `suite-fansly-tap`, «наблюдение на
  стенде»: один сертификат по свежему концу страницы после `t:1`, окно снимка равно сообщениям страницы через новое
  сообщение, удаление и новый сокет, аватар из ответов стенда, `snapshotMs` ≤ 5 мс.

### 5.13 Сделано в P7f

Код — `packages/host-fansly/src/main/send-gesture.ts`, проводка — `main/index.ts`. Что сделано иначе или уточнено против
§5.9 и §5.4:

- **Жест.** Слушатели `keydown` и `click` в фазе захвата на `window`, пассивные, стоят с `document_start`: захваченный
  `addEventListener` (`listenOn` получил флаг фазы захвата), колбэки — под `guard` (`sendKey`, `sendClick`). Цель
  проверяется захваченными `Element.prototype.closest` и `matches`: для Enter — `textarea.message-input` под
  `app-messages-conversation-route > app-group-message-container > app-group-message-input` (без Shift, не
  `isComposing`; `key === 'Enter'` исключает и `Process`), для клика — `.send-button` того же поля (цель — и значок внутри
  кнопки). Недоверенное событие, мини-чат, модалка, редакторы — не жест. Событие отпускает таймер загрузчика через 1 с.
  В окне без `Element` (в браузере такого нет) жеста нет, остальной MAIN работает.
- **Метка.** На `loadstart` — только пока доставка события идёт (`eventPhase` не `NONE`, `currentTarget` не `null`) и
  адрес (`location.pathname`) тот же, что при жесте; группа жеста — из адреса `/messages/<id>`.
- **Кандидаты** считаются на `loadend` помеченных запросов: путь ровно `/api/v1/message` (вид `receipt` таблицы ответов,
  `/message/ack`, `/typing`, `/broadcast` — нет). Число окончательно, когда закончились все помеченные запросы жеста;
  запрос, который закончился ещё во время доставки (синхронный), подводит итог ходом позже (таймер 0) — второй
  запрос той же доставки ещё успевает стать вторым кандидатом.
- **Квитанция** — ответ 2xx с `success: true`, `id`, `groupId` группы жеста и `senderId` креатора. Читается сразу на
  `loadend`, какой бы длины ни был (в пределе 1 МиБ), не через очередь отложенного разбора. Читается сама, а не как
  сообщение кадра: `type` ей не нужен — есть ли он в ответе `POST /message` настоящего Fansly, бандл не говорит.
  Непустые `attachments` — отправка с медиа: не атрибутируется (правило), счёт `media`.
- **Эхо** — `5/1` креатора с id квитанции и той же группой. Эхо, пришедшее, пока помеченный запрос в пути, ждёт свою
  квитанцию; квитанция ждёт эхо; по ≤ 16 и ≤ 60 с. Срок проверяется **до** того, как ожидание берут (ревью P7f): поздняя
  пара уже ничего не подтверждает. Эхо, пришедшее, когда ничего не в пути, не хранится (креатор пишет с другого
  устройства).
- **`fx.sent {groupId, msgId, contentDigest, gestureAt}`**: отпечаток — `digest(normalize(content))` host-kit, та же
  нормализация, что у отпечатка поля в изолированном мире; текст через мост не идёт. `gestureAt` — `timeStamp` события
  жеста (`contract-change:` после ревью P7f): оба мира читают его у одного и того же события, поэтому он называет жест и
  тут, и там — изолированный мир связывает отправку только с черновиком, прочитанным на этом самом жесте.
- **Имя жеста не уникально:** Firefox огрубляет точность `timeStamp`, два жеста могут его делить. MAIN помнит имена
  жестов за `GESTURE_SEND_MS` (120 с): имя, которое делят два жеста, не говорится ни для одного; отправка, доказанная
  позже 120 с после жеста, не говорится; переполнение таблицы имён (> 256) — окно, в котором не говорится ничего. Всё
  это — счёт `ambiguous` (не отличить). Ни DOM, ни событие страницы мы не помечаем: метка-нонс на поле видна странице и
  соседу, а порядок слушателей двух миров не гарантирован.
- **Старое расширение посреди отправки:** перед каждым `fx.sent` MAIN смотрит на метки старого заново — метка могла
  встать между квитанцией и эхом без события страницы; MAIN отступает и молчит. Слушатели жеста снимаются с окна
  страницы, когда MAIN отступает и когда его разбирают (захвачен и `removeEventListener`).
- **Счёт** — `fx.health.sends` (`contract-change:` P7f, `contracts-changelog.md` «P7f»): жесты, квитанции, жесты с двумя
  кандидатами, медиа, `fx.sent` и порядок эха и квитанции — настоящий порядок на Fansly стенд не покажет (спайк п. 3).
- **Старое расширение** (P7g, FS-CO-1): метки старого на старте — слушателей жеста нет вовсе; замеченные позже — MAIN
  отступает, и жест, запрос в пути, его квитанция и эхо ничего не дают.
- **Проверки:** юнит — `main/send-gesture.test.ts`: весь MAIN над страницей-подделкой, чей `deliver` доставляет событие,
  как браузер свои, — захват на окне (MAIN), цель (страница), всплытие, контрольная точка микрозадач после каждого
  слушателя: Enter и клик (по значку), оба порядка эха, отправка в микрозадаче, после трёх `await` и из слушателя на
  всплытии — метка; таймер и `MessageChannel` — нет; недоверенное событие, Shift, IME, другая клавиша, мини-чат, клик
  мимо кнопки — не жест; два `POST /message` — не атрибутировано, `ack` и `typing` рядом — атрибутировано; чужой
  отправитель или чат, отказ, `success: false`, медиа — нет; смена адреса до запроса — нет, после — к группе жеста;
  «проглоченная» соседом — ничего, следующая атрибутирована; два быстрых жеста с ответами не по порядку; без эха — нет,
  позднее эхо — да; синхронный запрос в доставке; до `/account/me` — нет; старое расширение на старте и посреди
  отправки, в том числе между квитанцией и эхом; ожидание сверх срока — нет; слушатели окна сняты после отступления и
  разбора; `gestureAt` — `timeStamp` своего события; два жеста с общим именем — ни одна отправка не сказана; отправка
  позже 120 с после жеста — нет. Мутант без предиката фазы падает. e2e —
  `suite-fansly-send-observe` и блок `+guard` в `suite-fansly-tap` (`fx.sent` — только у чистой отправки после
  проглоченной).

## 6. Мост MAIN ↔ изолированный мир (реестр Fansly)

Загрузчик и протокол моста переносятся в host-kit **байт в байт** (P5): `postMessage` только на время рукопожатия, затем
`MessagePort`; конверт `{v, kind, id, t, documentEpoch, seq, payload}`; склейка состояний ChatSpace
(`main/bridge.ts:176-198`) — без изменений; всё входящее проверяет изолированный мир. После соединения у нас **не остаётся
ни одного** слушателя `message` на `window`: FBuddy постит туда тело каждого ответа API (S5 §2.4).

Перенос сделан в P5 (`packages/host-kit`): загрузчик (`main/bridge.ts`), `guard`, ручные проверки, литералы самого моста
(`main/protocol.ts`), клиент моста, наши закрытые хосты и слои, реестр корней, keep-bottom, щуп клавиш и `sameReport`.
Загрузчик не параметризован: список записей (`WRITE_REQUESTS`), состояния без повтора (`STATE_EVENTS`) и ключ тапа в
`probe` — значения реестра ChatSpace, как были; передача их снаружи стоила бы байтов MAIN ChatSpace (запас 66 Б после P5). Fansly
это не задевает: его запросы этих имён не носят, он ничего не пишет, состояния склеивает сам и шлёт пачки через `post`,
а `probe` у него отвечает `wsTap: false`. Клиент моста — общий и обобщённый по реестру: типы запросов и событий, модуль
схем и список несклеиваемых событий даёт хост (ChatSpace: `host-chatspace/src/isolated/{bridge-client,validate,wire}.ts`).

**Fansly пакует сам.** Эмиттер `host-fansly` копит события одного вызова слушателя и шлёт их одной отправкой `post` в своём
конверте `fx.batch`. Состояния `fx.identity`, `fx.chat` (только последняя активная группа, с эпохой маршрута) и
`fx.contract` склеиваются по типу; поток событий идёт по порядку. **Поток ограничен кредитами:** изолированный мир
подтверждает каждую пачку после разбора (одно короткое сообщение `fx.ack`), а MAIN держит не больше 8 неподтверждённых
пачек и 256 КиБ в пути; ждущие события остаются в его очереди. Очередь и неподтверждённые пачки входят в общий учёт
памяти (§5.5); стартовые пределы калибруются в P7a. Исчерпан бюджет — MAIN перестаёт передавать данные и отправляет
одно уведомление `fx.gap` (все чаты `unknown`), изолированный мир перезапрашивает `fx.state`; потеря события не создаёт
ложного `sent`.

**Запросы в MAIN (`ToMainFansly`):**

| Тип | Данные | Ответ |
|---|---|---|
| `probe` | — | ответ загрузчика host-kit (`MainProbe`, как у ChatSpace: версия, `document_start`, время установки); `socketSeen`, `accountMeSeen` и легаси — в `fx.state` |
| `fx.state` | — | личность, сокет (эпоха, подтверждён ли), открытая группа, контракт, номер последней пачки (старт, перезапуск изолированного мира, после `fx.gap`; возобновляет поток) |
| `fx.focus` | `{groupId \| null, routeEpoch}` | `null` (MAIN шлёт `fx.chat` по этой группе с той же эпохой маршрута) |
| `fx.generationSnapshot` | `{groupId, feature, window, withText}` | `FanslySnapshot` или `null` |
| `fx.windowMeta` | `{groupId}` | сводка окна (для `chatWindow`) или `null` |
| `fx.ack` | `{n}` | `null`; подтверждает все пачки до `n` включительно — и принятые, и отвергнутые |
| `fx.health` | — | `FanslyHealth` (P7a): счёт кадров (`seen`, `parsed`, `lost`) и ответов страницы, поток (пачки, неподтверждённые, очередь, удержанные байты, `fx.gap`), время разбора MAIN по корзинам `frameParseMs`, `xhrParseMs`, шаг снимка `snapshotMs` (P7b) и счёт отправок человека `sends` с порядком эха и квитанции (P7f) — для «Статуса», `client_health` и e2e; по запросу, без таймеров |

**События из MAIN (`FromMainFansly`, внутри `fx.batch`):**

| Тип | Данные | При перегрузке |
|---|---|---|
| `fx.identity` | креатор, `accountMeSeen`, легаси, FBuddy (булевы) | состояние: последнее побеждает |
| `fx.chat` | `{groupId, fanId \| null, kind, dmAllowed, routeEpoch, window: {loaded, newestId, newestAt, completeness, startProven, fanScript}}` | состояние активной группы |
| `fx.incoming` | `{groupId, fanId, msgId, fromFan, automated, tip, createdAt, senderId?, accountId?}` (P14a: автор и креатор при захвате) — каждое `5/1`, свои тоже | поток (свежесть, звук, эхо фоновых отправок) |
| `fx.follow` | `{eventId, accountId, followerId}` | поток |
| `fx.sent` | `{groupId, msgId, contentDigest, gestureAt}` — `gestureAt`: `timeStamp` события жеста (P7f) | поток |
| `fx.coverage` | `{groupIds \| 'all', state, reason}` | поток |
| `fx.deleted` | `{groupId, ids}` (открытая группа) | поток |
| `fx.vaultAdded` | `{seq}` — номер наблюдения; `albumId`/`mediaIds` из ответа не взять (§7.11, P3a) | поток |
| `fx.vaultLoaded` | `{albumId \| null, seq}` — альбом, который страница загрузила (`GET /media/vaultnew`, по адресу; `null` — альбом-тип; P13a, §7.19) | поток |
| `fx.contract` | сетевые якоря: `accountMe`, `socket`, `frames`, `xhr`; сигнал несовместимости тапа | состояние |
| `fx.gap` | причина: `overflow` \| `memory` | вне пачки: одно уведомление, вне кредитов |
| `fault` | место, счёт (X22) | вне пачки: его шлёт сам загрузчик |

- Бюджет — ≤ 1 отправки на вызов слушателя. «На задачу» не обещаем: между слушателями нативного события исполняются
  микрозадачи, сброс в микрозадаче может случиться не один раз.
- Схемы — в чанке `bridge-validation` сборки Fansly; схемы ChatSpace и их фикстуры не меняются. Имя `snapshot` занято
  запросом ChatSpace, поэтому у Fansly — `fx.state` и `fx.generationSnapshot`.
- **Контракт (P4a2):** `contracts/src/bridge-fansly.ts` (списки, кредиты, пределы кадров, конверты) и
  `bridge-messages-fansly.ts` (схемы); только подпути, корень `@cg/contracts` их не реэкспортирует. Пачка
  `{n, events: [{t, p}]}`: `n` растёт на единицу в документе и после `fx.gap` не сбрасывается; пачка ≤ 64 КиБ и ≤ 512
  событий, состояние — не больше одного раза; проверяется целиком — одно плохое событие теряет всю пачку, и
  изолированный мир поступает как после `fx.gap` (подтверждает, всё `unknown`, `fx.state`). Ответ на снимок ≤ 128 КиБ;
  остальные кадры — общие 256 КиБ (`fanslyFrameByteLimit`).

## 7. Изолированный мир Fansly (`packages/host-fansly/src/isolated`)

### 7.1 Старт

Синхронный старт без обёртки WXT (как X23): адаптер Fansly → клиент моста host-kit → поиск якорей и маршрут → проба клавиш.
Остальное — лениво из `lazy/fansly`, в порядке ChatSpace: валидация моста с первым кадром MAIN, протокол вкладки и
приложение — с первым полем или ждущей клавишей, панели — при открытии.

### 7.2 Маршрут

- Источник — `location.pathname` по `^/messages/(\d+)$`. Группа и чат разделены: `RouteState.conversationRef = groupId`,
  а `chat` (с `platformFanId`) появляется, когда фан известен из `fx.chat`.
- Сигналы: наблюдатели §7.3, `popstate`, `pageshow`/`pagehide`, на Firefox ≥ 147 — `navigation.currententrychange`. Каждая
  смена чата пересоздаёт контейнер в той же задаче, что `pushState` (S2 Q4, Q6), поэтому наблюдатель маршрута видит её
  всегда; Navigation API — ранний сигнал, а не основа. Хука `history` нет.
- Счётчик «адрес сменился без сигнала» сверяет путь на событиях нашего UI, `visibilitychange` и `focus` — в
  `client_health`.
- **Галерея** убирает шапку и контейнер без смены адреса: док и слот исчезают, это не ошибка.
- Эпохи маршрута, аккаунта и поля отбрасывают запоздавшие ответы (FS-RTE-4).

### 7.3 Якоря и монтирование

- **Якоря — только через маршрут.** Мини-чат, галерея, модалка новой рассылки и редакторы сообщений повторяют те же классы
  (S2 Q7), поэтому:
  - контейнер — `app-messages-conversation-route > app-group-message-container`;
  - поле — `… > app-group-message-input textarea.message-input`, отправка — `.send-button`;
  - файл — `.collapsable-actions > input[type=file]`;
  - «только копировать» — `> div.no-dm-allowed` или `div.message-composer.hidden`;
  - шапка — `> div.message-content-header .message-content-header-contact .content-header-sub-row`.
- **Наблюдатели — два жизненных цикла:**
  1. **Поиск.** На старте `div.content-wrapper` ещё нет: один `childList + subtree` на `body`, который отключается, как
     только якоря маршрута найдены, и включается снова, ограниченно, только если они пропали.
  2. **Работа.** `childList` без `subtree` на `div.content-wrapper`, `div.messages-content-wrapper`,
     `app-messages-conversation-route` (смена чата, галерея) и два узких — на `app-group-message-input` (его дети — ветки
     поля: `div.no-dm-allowed` при невыполненных правилах ЛС, когда `div.message-composer` скрыт классом `hidden`, и сам
     `div.message-composer`; запись голоса меняет кнопку внутри `.actions`, поле не пересоздаёт, `main:56271`,
     `main:55759-55790`, `fansly-web.md` §3) и на `.message-content-header >
     .flex-col > .flex-row` (тот, где `.back-button`): блок контакта стоит в нём под `ngIf` (`main:74512`, `main:74723`).
     Узкие переставляются при каждой смене маршрута.
  Перепривязка проверяет `isConnected` и эпоху поля и снимает старые слушатели. Поддеревья ленты и шапки целиком не
  наблюдаем: там узлы FBuddy и строка «печатает», которая появляется и исчезает при каждом наборе фана. В простое все
  наблюдатели молчат (S2 Q11); тема — атрибут `class` на `<html>`.
- **Док** — хост `div` без классов (X22) прямо перед `app-group-message-input` внутри контейнера, `flex: 0 0 auto`. При смене
  чата тот же хост с закрытым корнем переносится в новый контейнер: хост вставляется один раз и двигается, чтобы лишний
  раз не будить наблюдатель FBuddy. Нет контейнера при маршруте чата (новая сборка) — фиксированный оверлей над полем
  (FS-PLC-3).
- **Строка «печатает»** (`div.partner-is-typing`: нулевая высота, `z-index: 2`) рисуется поверх верхнего края дока, поэтому у
  хоста дока `position: relative; z-index: 3`.
- **Низ ленты:** keep-bottom host-kit с порогом 350 px (`xdScrollWatcher`); `scrollTop = 0` не пишем никогда.
- **Узкая колонка.** Боковая панель FBuddy (400 px и `flexGrow 3` у инбокса) сужает чат. Док деградирует по ширине
  (`profile.dock.minWidthPx`), а раскладка не зависит от высоты поля: CSS FBuddy делает поле двухстрочным.

### 7.4 Шапка: «Регистрация» и «Заметки»

- Один контроллер слота на обе кнопки. Блок контакта с `.content-header-sub-row` пересоздаётся при смене чата (S2 Q6) и
  при смене числа участников без смены адреса, поэтому слот вставляется заново по колбэку наблюдателя маршрута или узкого
  наблюдателя шапки — идемпотентно (только если нашего узла нет), после `.gallery-hot-icon`.
- Нет блока контакта (групповой чат, галерея) — нет слота. Якорь пропал в новой сборке — сломанный якорь в «Статусе», дата
  — в панели фана (FS-REG-4).
- FBuddy в окне ≤ 1200 px добавляет узел в конец `.message-content-header` при каждой смене чата, но не в
  `.content-header-sub-row` (S5 §2.5). Наш слот это не задевает, а идемпотентная вставка не даёт двум наблюдателям
  раскачивать друг друга.

### 7.5 Вставка

FS-INS-1 на этом механизме:
1. Проверки: адрес — тот же `groupId`; креатор и фан группы — цель черновика; поле — то самое (`composerInstanceId`, под
   маршрутом, не мини-чат), видимо и не отключено; нет IME-композиции (`compositionstart`/`compositionend` на поле: в
   композиции Angular модель не обновляет, S6 Q6).
2. `focus()`, выделение (замена — всё, добавление — конец), **все проверки заново**, отпечаток текущего текста.
3. `document.execCommand('insertText', false, text)` из изолированного мира. Firefox считает это вводом человека: шлёт
   `beforeinput` и `input`, правка попадает в отмену, `ngModel` обновляется (S6 Q6). Страница сообщит фану «печатает» — как
   при ручном наборе.
4. Сверка значения сразу и после задачи страницы. Запасная запись `value` + `input` — только если доказано, что первая
   поле не изменила. Частичный или неясный исход — `uncertain`, повтора нет (FS-INS-2).
5. Запись вставки (ревизия и отпечаток поля) хранится до отправки или смены поля — для связи с `fx.sent` (§5.9).

- Записи FBuddy (шаблоны, эмодзи, перевод, возврат текста фильтром слов) идут нативным сеттером и недоверенными `input`.
  В наш синхронный шаг они попасть не могут, но могут лечь между записью и сверкой — тогда `uncertain` без повтора.
- Новое поле получает кэш черновика страницы через микрозадачу, а высоту — через `setTimeout(0)`. Поэтому «два стабильных
  наблюдения» отложенной вставки охватывают хотя бы одну макрозадачу после появления контейнера.

### 7.6 «Открыть и вставить»

Клик по `a[href="/messages/<groupId>"]` в `.messages-list-wrapper`, если строка загружена и рядом с окном (список
виртуальный, подгружается по 20 групп). Иначе `history.pushState` + `PopStateEvent('popstate', {state: null})` — Angular
читает `state`, объект из нашего мира ему передавать нельзя — с проверкой через 2 с и полной загрузкой по ссылке, если чат
не открылся (SP-036). Дальше — отложенная вставка (§7.5). Если человек отправил карточку «Новых» своей кнопкой Fansly,
фон регистрирует ручную отправку в хабе (`registerNativeSend`, §8.6), как у ChatSpace.

### 7.7 HostPort Fansly

| Член | Реализация |
|---|---|
| `kind`, `platform` | `'fansly-web'`, `'fansly'` |
| `probe`/`onContract` | отчёт ветки `host: 'fansly-web'`: 16 общих возможностей (`previewSend`, `receipt`, `chatList` — off) + обязательный блок `extensions['fansly-web']` (§12) |
| `current`/`subscribe` | личность, маршрут (с `conversationRef`), поле, тема |
| `readDraft` | текст `textarea`; ревизия — счётчик наших наблюдений `input`; отпечаток — `digest` host-kit; `draftRead: on` (иначе у Fix нет замены) |
| `readVisibleTail` | `null`: на Fansly хвост — в снимке `freshness` |
| `chatWindow` | **синхронно** из кэша `fx.chat` (иначе док навсегда «загружается», S1b §2.1); `ChatWindow` добавочно получает `fanScript?` и `newestAt?` — для языкового фильтра и отставания архива без копии текста |
| `fan` | из `fx.chat` и ответов страницы (имя, правила ЛС), только украшение |
| `listCachedChats` | пусто до P17 |
| `insert`, `focusComposer` | §7.5 |
| `navigate` | §7.6 |
| `checkpoint` | `null` (X8 нет) |
| `mounts`/`theme` | §7.3, §7.8 |
| `previewSend` | `null` |
| `freshness` (новое, необязательное) | `snapshot(chat, opts)` → `FanslySnapshot` через мост |
| `fansly` (новое, необязательное) | `FanslyPagePort`: слот шапки, передача файла в поле, vault, relay |

Как построено в P4b1. Общий модуль не называет типов сайта (граф `fansly-code-only-from-fansly` считает и импорт типов):
в `host.ts` — порт `FreshnessPort<S>` (`snapshot(chat, {conversationRef, feature, window, withText})`, `S` — форма
сайта) и члены `HostPort.freshness?: FreshnessPort`, `HostPort.fansly?: unknown`; типизирует их порт сайта
`FanslyHostPort` (модуль `fansly-host`: `freshness` даёт `FanslySnapshot`, `fansly` — `FanslyPagePort`), его и несёт
адаптер Fansly (`HostAdapter<FanslyHostPort>`). Поля `fanScript?` и `newestAt?` — у типа `ChatWindow`, а не у схемы:
схема — ответ MAIN ChatSpace, её байты закреплены, а окно Fansly проверяет своя схема `fx.chat`.

### 7.8 Тема

Переменные страницы читаются через `getComputedStyle(document.documentElement)` лениво — при первом показе и при смене
класса `bright-theme`/`dark-theme` на `<html>` — и переводятся в тройки `--color-om-*` профиля. Синий `--blue-1` — только у
того, что уходит фану (FS-DOCK-1). Шрифт наследуется (Roboto). Как сделано — §7.18, таблица соответствия — `docs/ui-design.md` §2.1.

### 7.9 Клавиши

- Тот же ранний диспетчер; клиент схемы — `'fansly'`: у вендоренной схемы 2 он обслуживает все строки `extension` и `notes`
  (S4 HF-11), хабу менять нечего.
- Поле сайта — `textarea.message-input` основного контейнера. Наши клавиши уступают, пока стоит `body.modal-opened`
  (модалка Fansly, проверка O(1)) или фокус внутри хоста `fb-*-ui` (окно FBuddy). Исключение — фокус в нашем оверлее
  (панель, окно): он стоит над модалками Fansly (X46, §7.27), и клавиши его; док и плавающий вход — под модалкой,
  там уступаем, как прежде. Enter в поле — за Fansly.
- **⌘⇧L на Mac** — это и наш Split, и перевод FBuddy по умолчанию (`keydown` на поле, S5 §2.6); наш диспетчер ловит
  раньше. Решение владельца (§15.1 п. 3, X37): наш Split, а чаттеры с переводом FBuddy переназначают его.

### 7.10 Войс: прикрепление

- Файл передаётся в `input[type=file]` основного поля двумя путями старого — `DataTransfer` в изолированном мире, запасной
  через `wrappedJSObject` + `cloneInto`, с записью, какой сработал (S6 Q7), — и одним событием `change`.
- Fansly открывает свою модалку загрузки и **прикрепляет файл только после клика человека «Upload»** (S2 Q5). Подтверждение
  — новый `app-account-media-create-template.attachment` в `div.message-attachments` основного поля и закрытие модалки
  (`body.modal-opened` снят). Наблюдатели (`childList` на `.message-attachments`, класс `<body>`) живут только пока
  попытка открыта: пока модалка открыта (не дольше 5 мин от передачи) и 20 с после её закрытия.
- Модалка закрыта, и за 20 с нового вложения нет — «не прикреплено» (`dismissed`). Неоднозначно (два новых вложения,
  снова модалка после пустого закрытия, модалка не открылась, другой чат, предел 5 мин) — «неизвестно». Файл сам
  повторно не передаётся; «Прикрепить ещё раз» требует подтверждения. Код — `host-fansly/isolated/voice-attach.ts` (P12c).

### 7.11 Vault

С 2026-11-03 (загрузка набора, `host-fansly/isolated/vault/bulk.ts`): панель отдаёт набор форме страницы одним
`change` — страница грузит файлы параллельно и сама добавляет каждый в открытый альбом; потом фон читает строки
альбома через API (`fansly.vault.album` → `GET /media/vaultnew`, страницами по `before`), находит файлы по имени без
расширения, файл со старым именем Fansly (`IMG_…`, медиа уже было у аккаунта) — по единственной новой строке набора,
которая не называет ни одного файла (две такие строки — эти файлы уходят ещё раз по одному), и переименовывает его
(`fansly.vault.rename`). Затем один `fansly.vault.arrange` (`POST /vault/albums/media`, набор в порядке загрузки,
запросами по 50) выставляет порядок: строки альбома идут от последней добавленной, повторное добавление не дублирует
и поднимает строку с её именем (hub `docs/plans/2026-10-23-wall-posts/fansly-publish-contract.md` §13). Порядок
сверяется новым чтением альбома; карточки страницы покажут его после перезагрузки. Пустой ответ этого чтения —
остановка «карточки альбома не видны», набор не завершён, контрольная точка остаётся. Неопределённости нет: не легший
файл уходит ещё раз (те же байты — то же медиа), после трёх раз — «не загрузился». Все три вызова идут через рамку
вкладки модели (`via: 'tab'`, как чтения PPV): страница грузит байты через прокси своего контейнера, и запросы к тому
же альбому уходят с того же адреса, даже при выключенном «Fansly через вкладку». Ниже — пофайловый путь до
2026-11-03; он остаётся для `uploadToVault` и как запасной без API.

`/creator/vault`, панель загрузки (сборка Fansly). Один файл на `change` в `app-media-upload-input input[type=file]`
открытого альбома. Подтверждение — успешный ответ на `POST /vault/albums/media` (событие `fx.vaultAdded` наблюдателя XHR) и
перезагрузка альбома. Тело этого ответа страница не читает, поэтому `fx.vaultAdded` несёт только порядковый номер
наблюдения, без `albumId` и `mediaIds` (P3a): альбом — тот, что открыт и записан в контрольной точке до передачи файла,
файл — тот, что передан последним; один файл на `change` даёт один `POST` после дебаунса страницы в 1 с
(`main:12828-12834`). Перезагрузку альбома страница делает запросом `GET /media/vaultnew?albumId=<id>…`
(`main:12696-12712`) — сверка адреса с альбомом контрольной точки. Контрольная точка на аккаунт и альбом пишется до
передачи файла. Список наблюдается только пока идёт загрузка (FS-VLT-2). Адрес перезагрузки видит только MAIN: он говорит
его событием `fx.vaultLoaded {albumId, seq}` (P13a, §6); id открытого альбома страница больше нигде не показывает. Как
построено — §7.19.

### 7.12 Контракт хоста и деградация

Якоря Fansly: `conversationRoute`, `container`, `composer`, `textarea`, `sendButton`, `fileInput`, `headerContact`,
`headerSubRow`, `attachments`, `noDmAllowed`, `modalFlag` (`body.modal-opened`), `themeClass`, `vaultUpload` и сетевые
`accountMe`, `socket`, `frames`, `xhr`. Факты контракта, лог, «Статус» и деградация функций читают **ожидаемый** набор
якорей выбранного сайта, а не присланные ключи: отсутствующий якорь — `missing`. Каждая возможность деградирует сама
(FS-CTR-2). `tools/host-contract-check --host fansly` проверяет якоря по свежей копии бандла (как построено — §7.16).

Как построено в F7. Ожидаемый набор — `HostContractShape` (`anchors`, `switchedAnchors`, `switchedCapabilities`;
`contracts/src/host.ts`). Его дают те, кому можно знать сайт: половина приложения адаптера (`HostAppAdapter.contract`,
факты лога вкладки и слово контракта для e2e) и корень композиции страниц расширения (`PageEnv.sites`, «Статус» и
popup; ему импорт модулей Fansly разрешён). Общая схема отчёта (`SiteContractReportSchema`) имён якорей сайта не знает:
она требует блок своего сайта и машинные имена, а полноту держит читатель по набору. Ядро фона набора Fansly не
знает (граф `background-core-graph`) и читает отчёт так, как его приняла схема: в `client_health` попадают якоря,
которые отчёт назвал. Набор Fansly и строгая ветка блока — P4b1, модуль сайта `fansly-host`: `FANSLY_CONTRACT` (все 17
якорей; без поломки не `on` — `vaultUpload`: vault — выключатель владельца и своя страница; общие `previewSend`,
`receipt`, `chatList`, которых у Fansly нет, §7.7) и `FanslyContractBlockSchema` / `FanslyContractReportSchema` — блок с
каждым якорем и каждой своей возможностью; их читают производитель отчёта и проверка контракта (P7c, P7h), общая схема
принимает всё, что принимает строгая ветка. Строка «Статуса» Fansly со своими словами — P14b2.

### 7.13 Сделано в P7c

Код — `packages/host-fansly/src/isolated/{start,route,anchors,identity,generation,stream,contract,host-port,freshness}.ts`;
`starter.ts` (P7a0) зовёт `start.ts`. Что сделано иначе или уточнено против §7.1–§7.7 и §7.12:

- **`adapter.ts` из списка плана не нужен.** Тип адаптера живёт в приложении (F3, §1.3): раннюю половину собирает вход
  `entrypoints/fansly.ts` из `startFanslyTab`, `createKeyboardProbe`, `routeOfLocation` пакета. Половина приложения
  (`FANSLY_APP`, `tab-protocol` и `tab-app` сборки Fansly) приходит с первой нашей поверхностью на странице Fansly — доком
  P7d: пока у дока нет места (`mounts` P7a0 — `none`), приложение на Fansly не стартует, и грузить ему нечего.
- **Маршрут** (`route.ts`): правило FS-RTE-1 строже — `^/messages/([1-9]\d{0,29})$` (id без ведущего нуля, как
  `NATIVE_ID_PATTERN`). Сигналы: колбэки наблюдателей якорей, `popstate`, `pageshow` (из bfcache — новая эпоха и на том
  же адресе), `currententrychange` Navigation API, если она есть; `pagehide` адреса не меняет, его не слушаем. Сверка
  без сигнала — `visibilitychange`, `focus` и каждое действие нашего UI через порт (`readDraft`, `focusComposer`,
  `freshness.snapshot`): найденная там смена — счётчик `unsignalled` и событие лога `route-unsignalled` (вид маршрута
  и счёт, без адреса). Порт отдаёт счётчик в `health()`; в `client_health` он пойдёт вместе с приложением Fansly.
- **Поколение** (`generation.ts`) — один жетон на жизнь страницы, маршрут и креатора; он же эпоха маршрута порта
  (`RouteState.epoch`, `HostIdentity.routeEpoch`, `fx.focus`). Растёт со сменой адреса, с возвратом из bfcache (эпоха
  документа MAIN при нём та же — новая жизнь страницы своя) и со сменой креатора (первый креатор страницы — привязка, не
  смена). Каждый асинхронный ответ берётся только в поколении, в котором его спросили, и отбрасывается целиком, если
  поколение сдвинулось; проверка — в момент, когда ответ берут, а не когда он пришёл (между ними может пройти ход):
  `fx.state` (поток его сразу спрашивает снова; кредиты, которые он называет, освобождаются), снимок `freshness`, ответ
  на `fx.focus` (поздний отказ не отменяет нового «наблюдаю»). `fx.chat` отвечает на фокус, назвавший само поколение
  (`routeEpoch`), чтение и запись называют его в своей личности. Поле принадлежит разговору и креатору, под которыми
  его увидели впервые; поле, увиденное до первой привязки, — первого креатора.
- **Якоря** (`anchors.ts`): наблюдатель поиска стоит на `document` (на `document_start` `body` ещё нет) и ищет только то,
  что ждёт адрес: обёртки страницы, а в чате — маршрут разговора. Эпизод поиска ограничен 30 с (`SEARCH_MS`), после —
  якорь `missing`; новый эпизод — при смене адреса или колбэке рабочих наблюдателей. Рабочие — один `MutationObserver` на
  `div.content-wrapper`, `div.messages-content-wrapper` и маршруте разговора, цели переставляются при каждом разборе.
  Галерея узнаётся по `app-group-media-offers` под маршрутом. Якоря контракта из DOM судятся только там, где страница
  обязана их показать, иначе остаются, какими были (`notYet` до первого суда): `noDmAllowed` и `modalFlag` — `ok` после
  первого появления; поле под маршрутом мимо цепочки контейнера — `container: missing` (FS-PLC-3); прямой чат без
  блока контакта — `headerContact: missing` (FS-REG-4); `vaultUpload` — только на странице vault.
- **Поток** (`stream.ts`): первый `fx.state` подтверждает и номер `lastBatch`; каждая пачка подтверждается (`fx.ack`)
  после разбора. Потеря — `fx.gap`, пачка, отвергнутая схемой (она приходит своим номером `{n, events: []}`:
  `validate.ts`, иначе её кредит не освободить), пропущенный номер — окно чата сразу `unknown`, доказанное начало снято,
  и снова `fx.state`. Таймеров нет: пока состояние «должно» (не взято ни одно, или после последнего взятого была
  потеря или неудачный запрос — MAIN после `fx.gap` молчит, пока его не спросят), его спрашивают на сигнале страницы и
  действии нашего UI — после паузы, которая удваивается с каждой неудачей подряд (250 мс … 4 с), а не на каждое действие. Ответ `fx.state` заменяет то, что держит порт: чат, которого MAIN больше не называет,
  уходит, а сменившееся окно того же чата сказано событием `chatCache`.
- **Личность** (`identity.ts`): креатор — из `fx.identity`; аккаунт вкладки один: `hostAccountId = platformAccountId =
  creatorId`; эпоха входа и поколение растут при каждой смене креатора, а чат и окно прежнего креатора уходят сразу:
  группа маршрута фокусируется снова под новой эпохой, и чат называет только ответ на этот фокус. Чат — из `fx.chat` той же группы и той же эпохи маршрута,
  что и последний `fx.focus`; `fx.focus` уходит после первого `fx.state` и при каждой смене маршрута. Пока MAIN фана
  группы не назвал, чат неизвестен («чат ещё грузится», AI-122). Наблюдает ли MAIN чаты — его собственное слово, ответ на
  `fx.focus`: MAIN без наблюдения (P7a до P7b) отвечает `not-ready` — `chatWindow`, `fan` и `freshness` `off` с
  CG-HOST-NOT-READY и причиной `observation`; пока ответа нет — причина `focus`.
- **`chatWindow`** из `fx.chat`: `loaded`, `hasOlder` (`false` только при `startProven` и полном наблюдении), `newestAt`,
  `fanScript`; счёта по сторонам в сводке Fansly нет — 0, правила Fansly его не читают. **Поле** (`composer`): `textarea`
  под маршрутом, принадлежащая разговору и креатору, под которыми её увидели впервые: Fansly меняет адрес раньше узлов
  (назад и вперёд — `popstate`, перерисовка задачей позже), и поле прежнего чата, ещё стоящее на странице, полем нового
  не становится. Токен экземпляра — изолированного мира (`f<n>`), ревизия — счёт событий `input`; `hidden` — ветка `no-dm-allowed` /
  `message-composer.hidden` или `dmAllowed: false`. `readDraft` и `focusComposer` сверяют документ, вход, маршрут, чат и
  экземпляр поля (как MAIN ChatSpace).
- **Отчёт** (`contract.ts`): чего ещё нет, — `off` с CG-HOST-NOT-READY и своим именем причины: `insert`, `navigate`
  (P7e), `sendObserve` (P7f), `incoming` (P14a), `headerSlot` (P7d, P11a), `fileAttach` (P12c), `vault` (P13b), `relay`
  (P9c); `theme` — `degraded` до P8d; `freshText` — `off` (`snapshot`: свежий текст Fansly — снимок); сборка — имя
  `main.<hash>.js` из DOM. Имена якорей и возможностей повторены литералами (модули контрактов строят схемы при загрузке),
  их сверяет `contract.test.ts`.
- **`FanslyPagePort.headerSlot`** говорится по якорям (`group`, `gallery`, `anchor-missing`, `no-chat`, `ready`);
  монтирование в слот — P7d и P11a. Передача файла, vault и relay до своих PR отказывают, ничего не трогая.
- **Факты потока** (`fx.incoming`, `fx.follow`, `fx.coverage`, `fx.deleted`, `fx.sent`, `fx.vaultAdded`)
  подтверждаются вместе с пачкой и ждут своих PR (P8b1, P14a, P7f, P13b).
- **Бюджет:** `fansly.js` — 26,66 КиБ gzip из 30 (27 310 Б: сверх общей части F3 — ≈ 9,1 КиБ своего кода Fansly из
  12,2); строка бюджета не менялась. Байты ChatSpace — те же (`pnpm gates`): изменён только код Fansly.
- **Проверки:** юнит — `route`, `anchors`, `host-port` (сценарный MAIN, события — через схемы Fansly, фикстуры
  контрактов; и поверх настоящего MAIN), `contract`; e2e — `suite-fansly-tap`, блок P7c (потребитель `port` харнесса —
  старт Fansly, как его запускает расширение) рядом с соседом `off` и `after`: смена чата, галерея, назад (A → B → A),
  тишина наблюдателей, подтверждённый поток. Тест поверх настоящего MAIN и блок e2e читают, наблюдает ли MAIN чаты
  (ответ на `fx.focus`), и проверяют своё в обоих случаях: до P7b — честное «пока нет», с P7b — фан каждого чата своей
  эпохи, поле, слот шапки и снимок цели через порт (проверено на ветке P7b). Тестовая страница DOM —
  `src/testing/fake-dom.ts`.

### 7.14 Сделано в P7d

Код — `packages/host-fansly/src/isolated/{mount,theme,anchors}.ts`, половина приложения адаптера —
`apps/extension/src/composition/tab/hosts/fansly/app.ts` (`FANSLY_APP`) с чанками `lazy/fansly/{tab-app,i18n-ru,i18n-en}.ts`,
срез манифеста — `apps/extension/src/composition/features/fansly.ts`. Что сделано иначе или уточнено против §7.3, §7.8,
§7.12 и §1.5:

- **Место дока решает порт.** На каждом `sync()` порт отдаёт монтированию якоря разговора, «групповой ли чат» (слово MAIN),
  «только копировать» (ветка `no-dm-allowed` / `message-composer.hidden` или `dmAllowed: false` MAIN) и токен поля; место
  пересчитывается до того, как кто-то услышит событие порта. Чистая функция места — `spotOf`: в потоке перед
  `app-group-message-input` (`in-flow`, при правилах ЛС — `copy-only-row` на том же месте, `data-mode="copy-only"`); контейнер
  без якоря поля — поле в нём ведётся фиксированным оверлеем, без поля — док в конце контейнера, поле не названо, только
  копирование (FS-CTR-2); поле под маршрутом мимо цепочки контейнера — фиксированный оверлей над его коробкой (FS-PLC-3).
  Коробка такого поля — сама якорь (`ConversationAnchors.strayBox`), её родителя слушает узкий наблюдатель: коробка,
  сделанная заново без смены адреса, переводит оверлей на новую, от отцепленной позиция не считается (ревью P7d);
  галерея, групповой чат, нет разговора — дока нет. В отцепленный узел ничего не ставится. Хост перемещается только при
  смене места (`stats().moves` — по одному на смену чата), одет в `display: block; position: relative; z-index: 3;
  flex: 0 0 auto; align-self: stretch; min-width: 0; contain: layout style` при первой постановке, не на `document_start`.
- **Узкие наблюдатели — в `anchors.ts`** (в плане — «монтирование»): второй `MutationObserver` (`childList` без `subtree`) на
  `app-group-message-input` и на строке шапки с `.back-button` (`ConversationAnchors.headerRow`); цели переставляются при
  каждом чтении якорей, счёт — `AnchorStats.narrowCallbacks`. Смена чата пересоздаёт поле вместе с контейнером, и
  рабочий наблюдатель маршрута, созданный раньше, отключает узкий до доставки его записей: на 200 сменах чата на стенде
  узкие наблюдатели не будятся ни разу, рабочий — один раз на смену; строка «печатает», сообщения фана, вложения, кнопка
  записи и узлы FBuddy в шапке не будят ни один.
- **Низ ленты.** `createBottomKeeper` получил параметр `nearBottomPx` (у Fansly — 350, `FANSLY_NEAR_BOTTOM_PX`; без него —
  прежние 100 ChatSpace), а лента ищется начиная с братьев самого дока: у Fansly лента стоит прямо перед доком в контейнере,
  у ChatSpace док — первый ребёнок рамки, и для него ничего не меняется. Это изменение общего `host-kit` — байты
  ChatSpace переписаны `pnpm gates:bytes`.
- **Тема** (`theme.ts`): схема — по классу на `<html>` (`bright-theme` — светлая, иначе тёмная), один наблюдатель атрибута
  `class` на `<html>`, заводится при первом чтении; `tokens` пусты — палитра переменных страницы и лист варианта — P8d.
  Возможность `theme` в отчёте остаётся `degraded` до P8d.
- **Узкая колонка.** `profile.dock.minWidthPx` не нужен: общий док сам деградирует по ширине контейнерными запросами
  (`ui-design.md` §3.3), монтирование ставит хост во всю ширину колонки и ничего не задаёт по высоте поля.
- **Вариант дока и профиль.** `FANSLY_UI` — вариант `fansly` и фразы Fansly (`FANSLY_PHRASES`); живёт в половине приложения
  адаптера, а не в `host-fansly` (пакету не нужна зависимость от `core`). Палитра и лист — P8d.
- **Политика AI до P8b1** — без доказательства и своих полей: старт идёт по общим правилам, свежего текста страницы нет;
  P8b1 заменит её слоем `ai-fansly`.
- **Чего у сайта нет, то не открывается.** Палитра и наша навигация по чатам — фичи только ChatSpace, их чанков в
  сборке Fansly нет. Контроллер навигации открывает окно и идёт по чатам (J/K, ⌘U, ⌘1–9) только если фича строки есть в
  срезе сайта (`rowPresent` — та же карта строк, что у справочника); иначе — `noop`, без окна, токена и тоста. Панель не
  печатает клавишу палитры там, где палитры нет. По срезу, а не по имени сайта (ревью P7d).
- **Ленивая сборка Fansly** получила приложение: `tab-protocol`, `dock`, `ai`, `navigation`, `ai-analysis`, `ai-coach`,
  `tab-health`, доски, панели и окна общего кода — те же входы, тот же план слоёв, что у ChatSpace; свои — `tab-app` и
  тексты (общий каталог с текстами кодов Fansly). Только-ChatSpace `palette`, `preview`, `newcomers` в ней нет.
- **Видимость.** Место дока не ждёт MAIN: хост встаёт по якорям, как только они есть. Рисует же док только при
  открытом чате (`DockVM.visible`), а чат на Fansly называет наблюдение MAIN (P7b): без него хост стоит на месте пустым.
  Снимки дока на стенде (обе темы, сосед, узкая колонка, строка «печатает») сняты с P7b и проверены по `ui-design.md`:
  одна карточка над полем, панель со статусом «Нужно войти» во всю ширину колонки, на 381 px — «Ещё».
- **Esc Fansly.** Наш `data-dismissible-open` — правило ChatSpace; Fansly его не читает и наших окон своим Esc не закрывает:
  монтирование ведёт владельцев окон, но атрибута не ставит.
- **Проверки:** юнит — `mount.dom.test.ts` (место, перенос, оверлей, копирование, где дока нет, узкие наблюдатели, 200 смен
  чата, слушатель поля в одном экземпляре), `theme.dom.test.ts`, `keep-bottom.dom.test.ts` (вёрстка Fansly и 350 px);
  e2e — `suite-fansly-dock` (старт Fansly в песочнице страницы — 200 смен чата, сломанная цепочка, поздний старт в открытом чате, групповой чат; сборка
  расширения — место рядом с соседом `off` и `after`, обе темы, перенос, поле и блок контакта заново, правила ЛС,
  галерея, инбокс, мини-чат, низ ленты, строка «печатает», узкая колонка `panel=desktop`, слои оверлеев — с X46 над
  модалками Fansly, док под ними (§7.27); снимки — `.cache/e2e/suite-fansly-dock-*.png`).

### 7.15 Сделано в P7g: сосуществование

- `main/legacy.ts` читает символ старого ChatGoose и четыре DOM-метки FS-CO-1; положительный результат
  остаётся до перезагрузки. Проверки — на установке, `DOMContentLoaded` и следующим ходом (чтобы увидеть
  метки из более поздних слушателей других расширений), затем при запросе состояния и ответах XHR.
  До установки старое не даёт поставить наши Proxy; после — наши колбэки становятся пустыми, очередь
  фактов сбрасывается, `fx.identity.legacy` сообщает причину. Чужая обёртка поверх нашего конструктора
  не снимается. Отложенные разборы также ничего больше не читают.
- FBuddy — отдельная диагностика: четыре булевых признака §5.10 в `fx.state`/`fx.identity`, без тел
  ответов и списка слов. Фильтр активен только при непустом декодированном списке слов; `{"words":[]}`,
  пустой массив и нечитаемые данные дают `false`. `legacy` у соседа P6d — старый **FBuddy**, он не блокирует ChatGoose.
- `isolated/legacy.ts` проверяет DOM и принимает `legacy` от MAIN. Допуск вкладки ждёт первого состояния
  MAIN, конца `DOMContentLoaded` и повторной сверки состояния MAIN после него: до допуска нет регистрации и фоновой работы вкладки. Общий адаптер
  получил необязательный `activation { ready, stopped }`, не называющий сайт. Остановка закрывает RPC,
  клавиши и приложение; порт сдвигает поколение, очищает аккаунты/чат/поле, отключает все возможности и
  снимает наблюдателей. Поздние ответы прежнего поколения не возвращают данные.
  Общий runtime и приложение проверяют отмену перед запуском и после каждого ожидания при старте:
  поздние чанки, настройки и HostPort не возвращают UI или слушателей. DOM-тест держит эти границы
  на обоих хостах, в том числе до появления первого дока.
- Повторная MAIN-копия узнаёт прежнюю по нейтральному `Symbol.for('fxRuntime')`, останавливает её и
  помечает документ `data-fx-reload`; повторная изолированная копия — по `data-fx-instance` или нашим
  осиротевшим хостам. Нового рукопожатия с прежним сокетом нет: нужен новый документ. Атрибуты — только
  сигнал отказа, не допуск и не секрет; постоянный наблюдатель смотрит только `data-fx-reload` на `<html>`.
- Баннер единственный: renderer и тексты P9a (`isolated/notice.ts`, `i18n/notice.ts`, вход
  `fansly-notice.js`). Добавлены причины «выключите старое и перезагрузите» и «обновлён — перезагрузите».
  Исчезновение меток после выключения старого не возобновляет работу. Счёт открытых вкладок после
  обновления и их перезагрузка остаются за P9a; расширенный статус/popup — P14b2.
- Проверки: `[NEW-12]`, `[FS-CO-1]` в unit и `suite-fansly-legacy.e2e.ts`; настоящий Firefox и сборка
  MAIN, старое до/после MAIN, DOM-only, повторная копия, обновление установленного дополнения,
  сосед `off`/`after`/`legacy`, `+guard` и generic Proxy/subclass.
- Ранний isolated-бандл после совмещения с доком P7d — 30,43 КиБ gzip; бюджет поднят с 30 до 31 КиБ
  для допуска, остановки и баннера сосуществования. MAIN и остальные бюджеты не менялись.

### 7.16 Сделано в P7h

Код — `tools/host-contract-check/{anchors-fansly,check,index}.ts`; запись реестра Fansly
(`contractCheck.module`) теперь называет `anchors-fansly.ts` вместо несуществовавшего модуля пакета. Как построено:

- **Набор якорей Fansly** (`fanslyAnchors`) — для каждого из 17 якорей `FANSLY_ANCHOR_IDS` строки, которые копия бандла
  должна показать, чтобы адаптер нашёл якорь на странице. Строки — самого адаптера: селекторы изолированного мира
  (`FANSLY_SELECTORS`), хост сокета и origin API MAIN (`FANSLY_NETWORK`); адреса таблицы ответов и числа конверта сокета
  записаны в наборе и пришиты тестом к `classifyAddress` и `readFrame`, путь маршрута — к `groupIdOfPath`. Опора, как
  велит §5.6 спецификации: определения компонентов `selectors: [["app-…"]]`, классы шаблонов (слово строкового
  литерала, не часть длинного класса), отношения узлов, пути API, числа конверта — ни одного минифицированного имени.
  Отношение «X в компоненте Y» читается по участку файла: от конца определения предыдущего компонента до конца
  определения Y (над определением — функции его шаблона, в нём — consts и тело шаблона; конец — первая строка
  мельче отступом). Так проверяются цепочка «маршрут → контейнер → поле → `textarea.message-input`», кнопка, файл и
  вложения поля, шапка маршрута. Якорь есть, когда есть все его строки.
- **Числа конверта — только в декодере сокета страницы** (ревью P7h: `10001` есть и в чужом коде — статистика
  трафика `main:62520`, `:62908`, декодер сокета чат-комнат `main:91741`, — и правка одного настоящего декодера
  оставляла отчёт зелёным). Та же мысль «внутри X» для кода, который не компонент: блок форматированной копии
  (строки вокруг маркера с отступом не мельче его). Служба сокета страницы — блок её таблицы id служб
  (`MessageService: 5`, `main:27590`); её модуль — блок на уровень выше (там служба самого сокета с адресом и `?v=3`,
  `main:27424`); декодер — блок в службе, который разбирает конверт по опубликованному имени `EventWrapper`
  (`main:27557`). `1e4`/`10001` считаются только в декодере, `?v=3` — только в модуле, `JSON.parse(….event)` — только
  рядом со сравнением id службы сообщений с 5. На снимке: замена одного `10001` → `10002` в `main:27563` (или `1e4` в
  `:27562`, или `?v=3` в `:27424`) — `frames: missing`, код 1.
- **Читается только код приложения** — `main.<hash>.js` и ленивые чанки `<n>.<hash>.js`; глобальные скрипты (чужие
  библиотеки), polyfills, runtime, service worker и стили — нет: `new XMLHttpRequest()` библиотеки ничего не говорит о
  приложении. Сборка копии — правилом самого адаптера (`buildOf`: имя `main.<hash>`, NEW-09, FS-CTR-3).
- **Вердикт — по ожидаемому набору.** Из найденного строится отчёт самого адаптера (`buildFanslyReport`) для страницы
  этой сборки, где каждый якорь такой, как показала копия; якорь без строк в наборе — `missing`. `verdictOf`
  (`check.ts`, общий для сайтов) читает его, как лог вкладки: схемой, которую принимает хаб, затем `contractFactsOf` по
  `FANSLY_CONTRACT` и строгой веткой `FanslyContractReportSchema`. Отчёт без блока Fansly или без одного якоря — не
  зелёный. Зелёный — только когда все 17 `ok`: в копии весь код сайта, поэтому и `vaultUpload` (на странице — только на
  vault, выключатель владельца), и `notYet` здесь не проходят, хотя `ok` лога их бы простил.
- **CLI.** `--host` принимает вид сайта или платформу (`--host fansly`). Без `--dir` берётся самая новая копия под
  `$CG_FANSLY_BUNDLES`: папка, имя которой кончается датой копии, с `pretty/` внутри (или сама переменная указывает на
  копию). Модули загружаются через jiti: контракты, которыми читается отчёт, импортируют без расширений, а голый
  Node их не разрешает; вывод ChatSpace тот же байт в байт (сверено на копиях 0.202.0 и 0.195.0, с `--against` и
  `--json`). `--against` у Fansly нет (это сравнение пути отправки и телеметрии ChatSpace) — проверка гоняется на
  каждой копии. Код возврата: 0 — зелёный, 1 — нет. Печатаются имена, строки и хеши — никогда код Fansly.
- **Снимок 2026-10-12** (`main.2e6b96097a4bb73b`, docs/research/fansly.md): все 17 якорей и все 52 строки на месте,
  отчёт зелёный; места совпадают с `fansly-web.md` (`/account/me` — `main:24685`, `new WebSocket` — `main:37815`).
  Проверка 6 скриптов приложения — меньше секунды.
- **В CI** копии нет (код Fansly в репозиторий не идёт): `anchors-fansly.test.ts` проверяет синтетическую копию,
  написанную так, как пишет сборка 2026-10-12 (только имена), — полную, с потерями (переименованный класс, строка вне
  своего компонента, исчезнувший компонент, адрес, число конверта, XHR только у библиотеки) и отрицательные отчёты (без
  блока, без якоря, `notYet`, `vaultUpload`, отчёт другого сайта, набор, забывший якорь); в копии есть и чужие
  вхождения чисел конверта (декодер другого сокета, посторонний код) — правка одного настоящего декодера даёт
  `frames: missing`. Тест на самом снимке включается, только когда на машине есть `$CG_FANSLY_BUNDLES` с копией
  2026-10-12; в CI он пропущен. CLI проверяется запуском `node tools/host-contract-check/index.ts`: у Fansly — выбор
  самой новой копии, код 0 у зелёной и 1 у сломанной, `--json`, отказ `--against`; у ChatSpace — вывод текстом и
  `--json` на синтетической копии тот же, что у CLI до переписывания (`main` на `adbd0baf`: число строк и sha256).

### 7.17 Сделано в P7e

Код — `packages/host-fansly/src/isolated/{insert,navigate}.ts`, порт — `host-port.ts` (`insert`, `navigate`,
`insertion`, `sentDraft`), вход — `apps/extension/src/entrypoints/fansly.ts` (жетон и срок «Открыть и вставить» из
окружения вкладки, как у ChatSpace). Что сделано иначе или уточнено против §7.5–§7.7, §7.12:

- **Поле — `insert.ts`** (`createComposerField`): порт отдаёт ему поле, которым владеет в текущем поколении (§7.13: чат и
  креатор, под которыми поле увидели впервые), и токен его экземпляра. Ревизия — счёт событий `input`, как в P7c; кроме
  неё поле знает IME-композицию (`compositionstart`/`compositionend`) и **запись вставки**. Свои значения страница пишет без
  событий (восстановленный черновик, очистка после отправки), поэтому поле помнит значение последнего замеченного события
  или своей записи: другое значение на `beforeinput` или при чтении — тихая смена, цепочка нашей вставки обрывается.
  Происхождение черновика — `empty`, `our-insert` (вся строка — наша неизменённая вставка: ревизия та же, тихих смен не
  было) или `human-or-unknown`; второй «Вставить» части того же результата заменяет нашу же вставку без вопроса, как на
  ChatSpace.
- **Вставка** (FS-INS-1…3). Порт: схема намерения (`isInsertIntent` — в ленивом `bridge-validation`, в раннем бандле схем
  нет; сломанное намерение — ошибка программы, исключение), возможность `insert`, дешёвые проверки — устаревшее намерение
  отказывает до `token.redeem`, жетон не тратится, — срок, жетон. Затем один синхронный шаг: проверки (адрес сверен,
  якоря перечитаны; документ, креатор и фан цели; поколение и экземпляр поля открытого намерения; поле под маршрутом, не
  мини-чата, видимо — `checkVisibility`, — включено и не только для чтения; правила ЛС — `CG-GATE-FAN-BLOCKED`; идёт
  композиция — `rejected CG-DRAFT-CHANGED` с `confirm-changed-draft`), `focus()`, все проверки заново, CAS (ревизия и
  отпечаток всего значения), Б2 (непустое поле, не наша неизменённая вставка, — одноразовое согласие на эту ревизию;
  отложенной вставке согласия нет, она пишет только в пустое поле или в нашу вставку), выделение (замена — всё,
  добавление — конец, перевод строки перед частью), `document.execCommand('insertText')` — **только если фокус в этом
  поле**, иначе команда написала бы туда, где фокус.
- **Сверка и запасная запись** (FS-INS-2). Сразу: значение то, что написали, и событие `input` было — иначе модель страницы
  текста не видела, и отправка унесла бы другой (`uncertain`). Значение не изменилось и событий не было — доказано, что
  первая запись поле не тронула: запасная — `value` и наш `input`; поле не приняло и её — `rejected CG-INSERT-FAILED`
  (ER-074, новый клик может попробовать снова). Частичный или неясный исход — `uncertain`, повтора нет. После задачи
  страницы (её микрозадачи — NgModel, восстановленный черновик — и таймеры 0 мс прошли): в том же поле другое значение —
  `uncertain` (сосед или страница написали поверх, §7.5); поле ушло вместе с чатом — `applied`: модель и кэш черновика
  своё уже получили событием.
- **Запись вставки** (§7.5 п. 5, §5.9 п. 7) — `InsertionRecord`: намерение, операция, часть, чат, экземпляр поля, ревизия и
  отпечаток значения после записи, `contentDigest` — отпечаток того же текста с нормализацией `fx.sent`, «вся строка
  наша». Живёт, пока черновик от неё происходит: обрывается сменой поля, опустошением человеком и тихой сменой
  значения. `sentDraft()` — черновик в форме `SentDraft` ChatSpace (ревизия, происхождение, `insertIntentId`,
  `editedSinceInsert`). P7f снимает его в момент жеста, до очистки поля страницей, и сверяет `contentDigest` с `fx.sent`.
- **«Открыть и вставить»** (FS-INS-4, SP-036, NEW-01) — `navigate.ts`. Группа — `target.conversationRef` (или группа
  открытого чата, если цель — его фан); другой аккаунт или фан без группы — `CG-NAV-FAILED` до любого шага; аккаунт без
  фана (Б13) — `navigated`, вкладка Fansly одного креатора. Вход — клик по ссылке строки инбокса, если виртуальный список
  её показывает, иначе `pushState` и `popstate` с `state: null`; цель открыта — без перехода. Проверка через 2 с:
  «открылся» значит прежний контейнер отцеплен или на его месте другой (с пустого маршрута — появился разговор): медленный
  ответ `GET /group/<id>/` полной загрузки не вызывает. Загрузка по адресу — если адрес цели, а чат не открылся, или
  клик адрес не сдвинул; переход человека за эти 2 с не перекрывается; ждущая вставка при загрузке — `CG-INSERT-CANCELED`.
  Отложенная вставка смотрит раз в 25 мс (каждый взгляд — задача): адрес на группе цели в поколении после клика, фан
  группы назван MAIN, поле готово, нет композиции; два одинаковых взгляда (поколение и экземпляр поля) — и запись
  синхронным шагом выше с этим ожиданием. Срок — `expiresAt` с потолком `limits.navInsertTimeoutSec` (`CG-NAV-TIMEOUT`).
  Любая смена маршрута, пока вставка ждёт (порт сообщает её сразу, а не на очередном взгляде: уход и возврат между
  двумя взглядами — тоже), смена поколения после прихода, новая навигация, открытая вставка и сигнал отмены —
  `CG-INSERT-CANCELED`, переход остаётся. Возможность `insert` выключена или отмена уже была — чат открывается, вставка
  отказывает сразу. Живёт только последняя навигация: новая, запись в открытый чат и конец порта останавливают её вместе с
  проверкой через 2 с — проверка прежнего выбора не грузит чат поверх нового (ревью P7e); навигация, которую порт
  застал законченным после схем или жетона, ничего не трогает.
- **Отчёт контракта.** `insert` — как окно чата (нужно наблюдение MAIN), а при сломанной цепочке поля (`container`,
  `composer`, `textarea` — `missing`/`shape`) — `off` с CG-HOST-COMPOSER-MISSING, причина `textarea` (FS-PLC-3: только
  копировать); `navigate` — как `identity`. Строки §7.13 «insert, navigate (P7e) — off» больше нет.
- **Журнал** (LG-017): событие `insert` — исход, путь (`exec`, `fallback`, `none`), режим, мс, `needs`; `navigate` — путь
  (`here`, `link`, `popstate`, `load`), исход, исход вставки. Ни текста, ни имени, ни id фана; смену чата журнал вкладки
  пишет по событию `route` порта.
- **Где «Открыть и вставить» на Fansly.** Порт готов; кнопки, которые его зовут, приходят со своими PR: Spenders — P9e,
  «Новые» — P10*, тост «AI готово» — P8e. e2e зовёт порт так, как зовут их контроллеры.
- **Бюджет:** `fansly.js` — 33,41 КиБ gzip вместе с P7g; строка поднята 31 → 36 КиБ одной строкой (запас — под P7f и P7i) (`hosts/fansly.ts`, правило
  владельца): поле с записью, вставка и навигация стартуют с портом. Байты ChatSpace — те же (`pnpm gates`).
- **Проверки:** юнит — `insert.dom.test.ts` (команда редактора и её отказы, запасная запись, частичный и тихий исход, Б2,
  ввод между чтением и записью, восстановленный черновик, IME, записи соседа до, внутри и после, поле другого чата,
  креатора и мини-чата, правила ЛС, 200 смен, запись вставки, журнал), `navigate.dom.test.ts` (ссылка и `popstate`,
  загрузка через 2 с, отказы, «Открыть и вставить», черновик человека у цели, срок, отмены); стенд — тестовый
  `document.execCommand` (`testing/port-world.ts`) и сценарный MAIN (`testing/scripted-main.ts`). e2e —
  `suite-fansly-insert` (старт Fansly в песочнице страницы рядом с соседом `off` и `after`: вставка командой Firefox,
  Б2, восстановленный черновик, IME, поле чужого чата, 200 смен со сверкой журнала модели стенда `composer-model`,
  ссылка и `popstate` без загрузки, «Открыть и вставить», срок и отмены; записи соседа до, внутри проверки и после —
  в `after`).

### 7.18 Сделано в P8d

Код — `packages/host-fansly/src/isolated/palette.ts` (палитра), `packages/ui/src/hosts/fansly/dock.css.ts` (лист
варианта), профиль — `fanslyUi(theme)` в половине приложения адаптера (`apps/extension/src/composition/tab/hosts/fansly/
app.ts`); таблица соответствия — `docs/ui-design.md` §2.1 «Fansly», варианты дока — §3.1. Что уточнено против §1.5,
§7.8 и плана:

- **Палитра — в половине приложения, а не в чтеце темы.** План называл `theme.ts`, но рисует палитрой только
  приложение (§1.5: что нужно только приложению, в ранний бандл не идёт), а ранний `fansly.js` с переводом в нём
  вышел за свой тогдашний бюджет 30 КиБ (после P7g — 31 КиБ). Поэтому ранний чтец темы (`theme.ts`, P7d) говорит
  только схему (`tokens` пусты), а перевод — модуль `palette.ts` (подпуть `@cg/host-fansly/isolated/palette`), который
  берут чанк `tab-app` Fansly и галереи. Контракты не менялись.
- **Когда палитра читается.** Сигнал профиля `fanslyPaletteSignal(theme, page)` читает переменные страницы при каждом
  монтировании (кэш — по самим значениям: те же значения — тот же объект и один общий лист) и заново, когда чтец темы
  говорит о смене. Чтец темы говорит не только о смене схемы, но и о том, что на `<html>` появился или ушёл класс
  темы Fansly при той же схеме: с ним могли прийти переменные (страница, прочитанная до листа Fansly, иначе так и
  осталась бы на запасных значениях). Каждый слушатель слышит палитру, только если она отличается от последней, что
  он слышал. Лист Fansly, пришедший без смены класса, ничем на странице не слышен: его прочтёт следующее монтирование.
- **Строка шага — своя в каждой теме.** Fansly переопределяет переменные по теме (`:root` — тёмная, `html.bright-theme`
  — светлая), и читается только тема на экране. У шага в каждой теме — переменная той роли, что он играет в этой
  схеме по `ui-design` §2.2. Шаг, которого схема не читает, служит схеме, выбранной наперекор странице (`ui.theme`):
  значение Fansly из другой темы, а где оно не держит контраст kit, — свой тон: `neutral-500` тёмной темы — `#566678`
  (приглушённые чернила светлой схемы на черновике; `#637395` давал 4,34 : 1), `neutral-850` светлой — `#1f2835` (чип
  тёмной схемы, у которой карточка — чернила светлой темы `#141e28`; `#1a1e26` сливался с ней, 1,01 : 1). Тест
  проверяет пороги `tokens.test.ts` kit во всех четырёх сочетаниях темы страницы и нашей схемы, и что чип отличим от
  карточки (≥ 1,05 : 1). Переменной нет — значение fansly.com 2026-10-12; полупрозрачная — поверх карточки темы.
- **Пересмотрено X57 (2026-10-18).** Серые больше не переводятся со страницы: по слову владельца на Fansly стоит
  семейная тёплая шкала старой Fansly-панели (`FAMILY_NEUTRALS`, одна тройка на шаг для обеих схем и обеих тем
  страницы), со страницы читается только синий (`FANSLY_BLUE`), полупрозрачный — поверх нашей карточки. Шрифт — системный
  (лист варианта). Строки по темам из пункта выше остались историей; тест контраста тот же, во всех четырёх сочетаниях.
- **Пересмотрено X60 (2026-10-19).** Шкала семьи и системный шрифт — теперь kit, на всех сайтах (`ui/kit/tokens.ts`
  `FAMILY_TRIPLETS`, `--cg-font`): профиль Fansly отдаёт только синий (`fanslyPalette` — шаги `brand-*`), лист варианта
  `fansly` — только место дока. Контраст семьи проверяет `tokens.test.ts` kit; что kit читает со страницы только
  синий, — `fansly-profile.test.tsx`.
- **Синий — только `brand-*`** (`--blue-1`, его наведение и полупрозрачная подложка для исходящего пузыря), зелёный и
  красный не переводятся: тона значков Fansly как текст не читаются (зелёный на белом — 1,95 : 1), деньги и точка
  ошибки — свои значения kit.
- **Возможность `theme`** в отчёте контракта — `on`, когда на `<html>` есть класс темы Fansly (якорь `themeClass`),
  иначе `degraded('themeClass')`: до первого прогона контроллера темы Fansly схема — тёмная по умолчанию, палитра —
  значения fansly.com.
- **Лист варианта — только место.** Цвета дают тройки, ширины — общие контейнерные запросы (§7.14). Хост дока стоит во
  всю колонку, как поставило монтирование P7d; лист отводит карточку на 4 px от краёв колонки (линия кнопок поля
  Fansly, его `0.25em`) и на 4 px выше волосяной линии над полем: `padding: 0 4px 4px` у корня дока. Оверлеям в
  листе нечего: правило привязано к поверхности `dock`.
- **Галереи** рисуют профиль Fansly по `?host=fansly` на странице, которая играет fansly.com (`packages/testing/src/kit/
  fansly-page.ts`: переменные обеих тем, класс темы, Roboto, ни одной тройки ChatSpace); палитру читает тот же модуль,
  тексты — каталог Fansly (свои коды и свои формулировки поверх общего). Стенд Fansly (`fixture-fansly/src/styles.css`)
  получил переменные, которые читает палитра.
- **«Только копировать» на Fansly — своими словами** (решение координатора по итогам ревью): «фан не принимает
  сообщения — можно только копировать» (`dock.reason.fanBlocked`), заголовок баннера — «Фан не принимает сообщения»
  (`cg.gateFanBlocked.title`); en — «the fan doesn’t accept messages — copy only». На Fansly фан не заблокирован, а не
  принимает ЛС по своим правилам (`no-dm-allowed`, `dmPermissionFlags`). Тексты — в пакете текстов Fansly
  (`core/src/domain/hosts/fansly/i18n/texts.ts`, `FANSLY_TEXTS`), каталог сборки Fansly (`lazy/fansly/i18n-*.ts`)
  кладёт их поверх общего; у ChatSpace текст прежний, его байты не двигаются.
- **Проверки:** юнит — `palette.dom.test.ts` (палитра обеих тем со страницы и без неё, полупрозрачные, каждому шагу —
  тройка в обеих темах, кэш по значениям, каждый слушатель слышит смену один раз, переменные, пришедшие после
  первого чтения с классом темы), `theme.dom.test.ts` (класс темы Fansly при той же схеме — тоже смена),
  `contract.test.ts` (возможность `theme` по якорю `themeClass`), `fansly-profile.test.tsx` (профиль на хостах, смена
  темы без перемонтирования, каждый читаемый шаг — переменная своей темы, контраст в четырёх сочетаниях),
  `fansly-site.test.ts` (профиль вкладки и галерей — одни части; «только копировать» на Fansly своими словами, у
  ChatSpace — прежними, через тот же порт I18n, что у вкладки); e2e — `dock-gallery-fansly` (все состояния дока на
  622/489/381 px в обеих темах, «только копировать» словами Fansly, оверлеи, тост «Настройки хаба обновляются»,
  карточка сбоя, смена темы на месте, доски и kit; снимки `.cache/e2e/{dock,overlay,boards,kit}-fansly-*.png`),
  `suite-fansly-dock` (палитра страницы на нашем хосте в обеих темах стенда).

### 7.19 Сделано в P13a

Код — `packages/host-fansly/src/isolated/vault/{dom,handoff,upload,run}.ts`, свой вход пакета
`@cg/host-fansly/isolated/vault`; MAIN — строка `/media/vaultnew` таблицы ответов (§5.4) и событие `fx.vaultLoaded`
(`contract-change:`, `contracts-changelog.md` «P13a»). Что сделано иначе или уточнено против §7.11:

- **Загрузчик — не в раннем бандле.** `fansly.js` — 33,59 КиБ gzip из 36 (после P8d): места там мало, и до первого
  файла загрузчик не нужен. Модуль приходит с панелью vault (P13b) её ленивым чанком. В раннем бандле — только факты
  для него (`FanslyPort.vault`): порт раздаёт `fx.vaultAdded` и `fx.vaultLoaded` слушателям, говорит о потере фактов MAIN
  (`onLost`: `fx.gap`, отвергнутая или пропущенная пачка) и держит альбом загрузки, которую страница НАЧАЛА последней
  (по номеру наблюдения: поздний ответ более ранней загрузки — не она), — до смены адреса или потери. Член `FanslyPagePort.uploadToVault` и возможность `vault` в отчёте
  остаются «нет» до P13b: их включает тот, кто ставит панель (§7.13).
- **Id альбома — из адреса загрузки, который видит MAIN.** Открытый альбом страница не называет ни адресом
  (`/creator/vault` один на все), ни DOM (выбор — состояние компонента); контрольная точка же — на id (P4a3). MAIN читает
  `albumId=` адреса `GET /media/vaultnew` (тело — медиа страницы — не читается, достаточно 2xx; альбом-тип «Posts»,
  «Messages» — `null`) и шлёт `fx.vaultLoaded` потоком. Открыт ли альбом сейчас — заголовок `.vault-header` вида маршрута
  (`app-media-vault-route > app-media-vault`; тот же вид в модалке «From Vault» чата не считается).
- **Альбом привязан к загрузке, которую показывает страница (ревью P13a).** Файл страница кладёт в
  `selectedVaultAlbum` — альбом загрузки, начатой последней; адрес загрузки MAIN видит только по её ответу. Поэтому
  загрузчик связывает альбом загрузки, начатой последней, со списком, который эта загрузка нарисовала (`.vault-wrapper >
  .vault-content` — новый элемент на каждый ответ, `main:12443`), и с названием в заголовке на тот момент. Альбом
  известен, только пока страница показывает ровно это: её спиннер (`loadingVault`, `main:12370`, `:12703` — загрузка в
  пути), список, нарисованный после (ответ, о котором слово MAIN ещё не дошло), или другое название — «альбом
  загружается» (`album-loading`), ничего не передаётся. Альбом, открытый на странице, пока его загрузка в пути, так
  не может получить файл чужой цели. Потеря фактов MAIN и новая жизнь адреса (поколение порта) снимают привязку до
  следующей загрузки. Что остаётся: Fansly держит один флаг `loadingVault` на все загрузки, и ответ более ранней
  загрузки, пришедший, пока новая ещё в пути, гасит спиннер; запуск, НАЧАТЫЙ в эти доли секунды, мог бы взять старый
  альбом — цель запуска несёт название альбома, и переключение после старта ловит сверка названия, а подтверждение
  такого файла всё равно не случится (перезагрузка другого альбома — «неизвестно»).
- **Билет до записи точки (ревью P13a).** Запуск берёт `ticket()` — поколение порта (P7c: ответ берётся только в
  поколении, в котором его спросили) и привязанную загрузку — до записи контрольной точки; передача после записи
  сверяет его: страница, ушедшая и вернувшаяся к тому же альбому, или новая загрузка альбома за время записи — отказ
  (`route-left` / `album-changed`), точка переписывается без `pending`.
- **Подтверждение — три факта по порядку, за забором** (`upload.ts`): всё, что MAIN пронумеровал до передачи (добавление
  или загрузка, начатые раньше и ответившие поздно), — не довод (ревью P13a). Затем: добавление в альбом
  (`fx.vaultAdded`); загрузка ИМЕННО альбома запуска с большим номером наблюдения (`fx.vaultLoaded` — страница
  перезагружает альбом из обработчика `load` того `POST`, его `loadstart` позже); карточка файла в альбоме — по имени
  без расширения (Fansly переписывает `JPG` → `jpeg`), NFC, в нижнем регистре, как у старого, — без «Processing» и
  ошибки на ней, и строка загрузки страницы уже ушла (у старого — «готовая» карточка при свободном загрузчике).
  Загрузка другого альбома после передачи — «неизвестно»: страница добавляет файл в альбом, открытый к концу
  дебаунса. Альбом закрыт, «Upload to Vault» свёрнут, факты MAIN потеряны — «неизвестно» сразу, а не через предел
  (`album-closed`, `uploader-missing`, `lost`). Опросов нет (у старого — три опроса по 1,5 с): наблюдатель `childList`
  на виде альбома ставится при передаче и снимается, когда шаг решён (FS-VLT-2; `stats()`); факты, потери, маршрут и
  аккаунт порта загрузчик слышит всё время — это привязка, не наблюдение страницы; единственный таймер — предел
  файла, 45 мин.
- **«Страница не взяла» — «неизвестно», не «ничего не было».** Принятый файл страница показывает в той же задаче
  (строка «Processing Media», `main:11752`); ни её, ни шаблона загрузки — тип, которого страница не принимает, или чужой
  обработчик. Файл передан, исхода не видно: решает чаттер (`not-taken`). Отказ самого Fansly (его слова ошибки в
  загрузчике до добавления) — «не загрузился»: ничего не легло, новый Start передаёт снова.
- **Передача файла** (`handoff.ts`) — два пути старого (§7.10): `DataTransfer` изолированного мира, при отказе Xray —
  копия для страницы через `wrappedJSObject` + `cloneInto` на единственный вход по селектору; путь возвращается
  (`data-transfer` / `clone-into`). Не правило vault: прикрепление войса (P12c) берёт те же пути.
- **Запуск и контрольная точка** (`run.ts`) — по контракту `VaultCheckpoint`: файлы по порядку (по имени, размеру и
  времени), `confirmed` — подтверждённые с начала, `pending` — переданный и не подтверждённый. Точка пишется ДО передачи
  каждого файла; не записана — файл не передаётся. Порядок файлов — это порядок загрузки: «первый сверху» (у Fansly
  новые сверху) — разворот списка в плане панели (P13b, VA-002). Файл, уже стоящий в альбоме, не передаётся
  (`present`). После подтверждения первая карточка альбома должна быть этим файлом, иначе остановка `order-mismatch`
  (файл остаётся подтверждённым). Конец — точка стирается; не стёрлась — `checkpointLeftBehind`.
- **Неопределённый файл (VA-004).** `pending` остаётся на диске; запуск не стартует, пока чаттер не ответит «Есть» /
  «Нет» (`resolve`); ответ пишется раньше всего остального, незаписанный ничего не меняет. «Нет» передаёт файл снова
  только следующим Start. Остановка, пришедшая во время записи точки, файл не передаёт и точку переписывает; во время
  записи подтверждения — следующий файл не начинается.
- **Сосуществование (P7g).** Порт, отступивший перед старым расширением, забывает загруженный альбом и снимает
  слушателей фактов; его событие `accounts: []` делает файл в пути «неизвестно» (`account-changed`).
- **Продолжение и сброс (VA-005).** `findVaultCheckpoint`: точка тех же файлов — продолжение с `confirmed`; других
  файлов — «другая загрузка» (продолжить с ними или сбросить); старше 14 дней — забытая, стирается и читается как
  «нет». Хранилище — порт `VaultCheckpointStore` поверх `fansly.vault.{resume,checkpoint,clear}` (P4a3). Обработчик этих
  запросов в фоне (`bg/fansly`) и связку с вкладкой ставит P13b вместе с панелью — решение координатора по ревью P13a
  (строка P13b плана); тесты держат каждую запись схемой контракта.
- **Два файла одного ключа** (`cover.jpg` и `cover.mp4`) — запуск отказывает сразу (`vaultDuplicateKeys`): альбом
  различает карточки только по ключу, и второй прочитался бы «уже в альбоме» (у старого — план загрузки).
- **Остановки (VA-006).** От страницы (`VAULT_HALTS`): ушли с `/creator/vault` (или новая жизнь адреса), альбом закрыт
  или без id, альбом ещё загружается, другой альбом (или новая загрузка его), другой креатор, загрузчик свёрнут или
  занят, Fansly отказал, вход не взял файл, передача неопределённа, страница не взяла файл, факты MAIN потеряны, предел
  времени, остановка посреди файла; свои: точка не записана (до передачи или после — тогда файл уже в
  альбоме), порядок альбома не тот, внутренняя ошибка. Коды: нет альбома или формы — `CG-VAULT-NO-ALBUM`, отказ
  Fansly или входа — `CG-VAULT-UPLOAD`, есть неопределённый файл — `CG-VAULT-UNCERTAIN`, прочее — `CG-VAULT-STOPPED`.
  У старого было 13 причин; `file-missing` не нужен (файлы приходят самим запуском), новые — `account-changed`,
  `album-loading`, `not-taken`, `lost`, `stopped`.
- **Идентичность вкладки (AU-036).** Аккаунт запуска — креатор `/account/me` самой страницы (порт), никогда не догадка:
  без него цели нет (`vaultTargetOf` → `null`) и запуска нет; другой креатор между файлами — остановка до передачи,
  во время файла — файл «неизвестно». Точка — на этот аккаунт.
- **Стенд.** `fixture-fansly/src/vault.ts` — маршрут `/creator/vault` поверх поддельного Fansly: альбомы, открытый альбом
  с заголовком, «Upload to Vault» со своим входом страницы, приём файла в той же задаче, загрузка (`POST /account/media`
  поддельного — замена шлюза медиа сайта), добавление через 1 с одним `POST /vault/albums/media`, перезагрузка альбома;
  поддельный Fansly отвечает `GET /media/vaultnew` (медиа альбома с именами файлов, новые сверху).
- **Проверки:** юнит — `vault/upload.dom.test.ts`, `vault/run.dom.test.ts` (страница vault — `testing/fake-vault.ts`;
  VA-004…006, AU-036), `host-port.dom.test.ts` (факты vault), MAIN — `responses.test.ts`, `runtime.test.ts`; стенд —
  `src/fixture-fansly/vault.dom.test.ts`, `src/fake-fansly/api.test.ts`; проверка контракта хоста P7h знает адрес
  `/media/vaultnew?albumId=` (строка `vaultLoad` таблицы ответов, зелёная на копии бандла 2026-10-12); e2e —
  `suite-fansly-vault` (блок P13a: старт
  Fansly и загрузчик в песочнице страницы поверх MAIN тестовой сборки, рядом с соседом `off` и `after`; P13b дополняет
  спек панелью).

### 7.20 Сделано в P7f

Код — `packages/host-fansly/src/isolated/send-observe.ts`, проводка — `host-port.ts` (событие порта `humanSend`). Что
сделано иначе или уточнено против §5.9 п. 7, §7.5 п. 5 и §9.3:

- **Чтение на том же жесте.** Свои слушатели `keydown` и `click` в фазе захвата на окне изолированного мира, пассивные:
  доверенный Enter (без Shift, не в IME-композиции) — только в поле, которым порт владеет в текущем поколении (§7.13);
  клик — по `.send-button` того же `app-group-message-input`. Читается до того, как страница очистит поле (микрозадача
  после отправки, без событий, `fansly-web.md` §3): чат и группа маршрута, черновик в форме `SentDraft` (`sentDraft()`
  P7e: ревизия, происхождение, намерение вставки, «правлено после») и отпечаток текста поля с нормализацией `fx.sent`.
  Пустое поле — не отправка.
- **Связь — по самому жесту** (ревью P7f): чтение помнит `timeStamp` события, `fx.sent` несёт `gestureAt` того же
  события, и отправка связывается **только** с чтением своего жеста; группа и отпечаток текста в момент жеста — проверка:
  не совпали — не связано (`mismatched`).
- **Отравленные имена** (повторная проверка P7f): `timeStamp` огрублён, два жеста могут делить имя. Поэтому отмечается
  каждый жест, который мог засчитать MAIN (его фильтр повторён здесь и закреплён тестом), — с чтением или без, — и имя
  **отравлено** (ни одна отправка с ним не связывается, что бы ни осталось), если его делят два жеста, если его отметка
  ушла за предел (64), если жест отмечен без чтения (пустое поле, чат ещё не назван, поле не порта) или пришла смена
  креатора. Иногда отправка остаётся без атрибуции; к чужому черновику — никогда. Переполнение отравленных (> 256) —
  окно, в котором не связывается ничего. Связь по одному тексту приписывала поздно подтверждённую отправку одной операции
  черновику другой с тем же текстом. Отпечаток — текста поля, а не `contentDigest` записи вставки: правка после вставки —
  тоже отправка нашего черновика, `edited` (D-17); происхождение и «правлено после» даёт запись вставки через
  `sentDraft()`. Связано → `humanSend {chat, pendingId: g<n>, platformMessageId, textDigest, draft}`; дальше путь общий:
  вкладка отчитывается `op.reportSent` (док — воркспейс AI, доски — `host-facts`, по намерению вставки). Чтения этого
  жеста уходят с его `fx.sent` (MAIN говорит не больше одной отправки на жест); два чтения одного жеста — не связано.
- **Срок.** Отметка ждёт свою отправку ≤ 120 с (столько же MAIN готов сказать отправку после жеста), их ≤ 64; срок
  проверяется до сверки. Нажатие, которое страница не отправила (фильтр слов соседа), просто истекает.
- **Совпадение текста без жеста** — отправка с другого устройства, клик скрипта по «Отправить» — `fx.sent` от MAIN не
  получает, а значит, и `humanSend` нет.
- **Отчёт контракта:** `sendObserve` — `on` при MAIN, его креаторе, поле по цепочке и чате, названном MAIN; кадры сокета
  `shape` — `contractBroken` (эха не прочесть). Строки §7.13 «`sendObserve` (P7f) — off» больше нет.
- **Журнал** (LG-017): событие `human-send` — `link` (`linked`, `unmatched`, `mismatched`, `ambiguous`), `ours`, `edited`;
  ни текста, ни id. `health()` — `isolated.sends {gestures, linked, unmatched, mismatched, ambiguous}`; `ambiguous` —
  отправка с отравленным именем.
- **Открыто для фона** (закрыто в P7i, §7.22): `op.reportSent` фон записывал, только если у страницы операции годен
  переключатель `wsTap` (`humanSendObservable` — правило ChatSpace: отправку там говорит сокет ChatSpace). Тап Fansly не
  выключается (FS-WS-4); с P7i правило — запись манифеста `human-send` сайта операции: у Fansly — без выключателя.
- **Проверки:** юнит — `send-observe.dom.test.ts` (порт над сценарным MAIN: наша вставка и Enter — `humanSend` с
  намерением; клик по «Отправить» и правка — `edited`; свой текст человека — без намерения; совпадение без жеста,
  недоверенный Enter, Shift, IME, другая клавиша — ничего; чужой чат и изменённый текст — не связано; проглоченная
  соседом, текст возвращён и нажат снова, исправленный текст связан как правленый; расписания ревью: два одинаковых
  черновика разных операций в пути и третий, нажатый до позднего подтверждения второго, — каждая отправка к своему
  жесту; чтение сверх срока и новый такой же черновик — не связано; одно событие, прочитанное дважды, — не связано;
  повторная проверка: общее имя у жеста без чтения и жеста с черновиком, имя, ушедшее за предел, и новый жест с ним,
  две настоящие отправки с общим именем — ни одна не связана; копия фильтра MAIN закреплена; мини-чат и смена
  креатора), `contract.test.ts` (`sendObserve`). e2e — `suite-fansly-send-observe` рядом с
  соседом `off` и `after`: доверенные Enter и клик, оба порядка эха, без эха, два кандидата, запрос из таймера рядом,
  медиа, клик скрипта, проглоченная фильтром (`after,guard`) и следующая, два быстрых жеста.

### 7.21 Сделано в P13b

Панель vault, вход в неё и контрольные точки в фоне. Код: контроллер панели и план набора —
`packages/host-fansly/src/isolated/vault/{panel,plan,serve}.ts` (рядом с загрузчиком и запуском P13a, тот же вход
`@cg/host-fansly/isolated/vault`); поверхность — `packages/ui/src/hosts/fansly/vault/*`; модель, действия и ключи
текстов — модуль сайта `@cg/contracts/vault-fansly` (только типы и списки); тексты — `core/src/domain/hosts/fansly/
i18n/vault.ts`; хранилище точек в фоне — `core/src/services/hosts/fansly/vault-checkpoints.ts` и `apps/extension/bg/
fansly.ts`; связка во вкладке — `apps/extension/src/composition/tab/hosts/fansly/{app,vault,requests}.ts`, ленивый чанк
`lazy/fansly/vault.js`. Что сделано иначе или уточнено против §7.11, §7.19 и плана:

- **Реестр сайта подключает модуль, через кит.** Первым из семей `fansly.*` ответил vault, и путь до него понадобился
  целиком. Ядро фона схем Fansly не несёт (граф `background-core-graph`), поэтому у кита добавочный порт `site`
  (`host-module.ts` `SitePort`, `HostSiteRegistry`): модуль на старте отдаёт ядру свой реестр — правила отправителей,
  схемы в обе стороны и обработчик, ядро ставит его в `BackgroundRpc.site` под своим сайтом и по-прежнему само
  проверяет отправителя, сессию вкладки, сайт и конверт; на `dispose` реестр снимается. Семьи, которых ещё нет
  (`followers`, `notes`, `voice`, `relay`), отвечают общим CG-RUNTIME-UNREACHABLE. Байты ядра — одна строка `kitOf`.
- **Во вкладке Fansly ответы `fansly.*` проверяет код, который спросил.** Реестр Fansly рядом с общим не влез бы в слой
  `tab-protocol`, который грузит каждая страница Fansly с приложением (≤ 30 КиБ). Поэтому своя запись `tab-protocol`
  сборки Fansly (`lazy/fansly/tab-protocol.ts`) проверяет общие ответы и события общими схемами, а типы `fansly.*`
  пропускает как есть; их ответ проверяет реестром Fansly `fanslyRequest` (`composition/tab/hosts/fansly/requests.ts`)
  в чанке того, кто спросил (сегодня — vault). Фон проверил тот же ответ на выходе.
- **Точки в фоне** (`createVaultCheckpoints`): ключ на аккаунт и альбом в `storage.local`
  (`fansly.vault.<аккаунт>.<альбом>`), строка читается схемой контракта, чужая или испорченная — «нет» и удаляется
  тем же шагом очереди, что и читает (ревью P13b: иначе запись, пришедшая между чтением и удалением, пропадала).
  Одна загрузка на альбом: запись другого `uploadId` поверх живой строки — `recorded: false` (вкладка ничего не
  передаёт), `clear` убирает строку ровно своего `uploadId`; запись одного ключа — по очереди.
- **И одна вкладка на альбом (ревью P13b).** Две вкладки могли держать копии одного остановленного запуска (тот же
  `uploadId`), и каждая передала бы свой следующий файл — один и тот же. Альбом держит сессия вкладки, чью запись
  строка приняла последней, пока она зарегистрирована (`kit.router.tabs()`): запись, сброс и ответ другой вкладки —
  `{recorded: false, held: true}`, её чтение — `held: true`, панель говорит «загружается в другой вкладке» и ничего не
  передаёт. Держатель — в памяти, на жизнь фона: после сна фона все вкладки регистрируются заново, и держит следующий
  пишущий. Тогда копии стережёт сама строка: запись той же загрузки принимается, только если она — шаг запуска от
  строки на диске (`vaultCheckpointFollows`, контракт): не назад и никогда не файл поверх файла в пути. Отставшую
  копию фон не принимает, панель перечитывает строку (`moved`: «загрузку продолжили в другой вкладке»), копия уходит, и
  файл в пути возвращается вопросом. Добавочно в контракте: `held` в ответах `fansly.vault.{checkpoint,resume,clear}`.
- **Выключенный vault останавливает начатое (ревью P13b).** Панель, которую спрятали (владелец снял флаг, ушли со
  страницы), отменяет Start, ждущий чтения точки: после каждого ожидания запуск сверяется, видна ли ещё панель. Идущий
  запуск — без нового файла: файл в пути досматривается (`pause`), до передачи — `stop`, файл не уходит.
  `uploadToVault` порта отказывает, где панели нет. 14 дней — правило вкладки
  (`findVaultCheckpoint` стирает забытую при чтении); то, к чему никто не вернулся, уходит при первом старте модуля и по
  «Очистить локальные данные» (`sweep`). Ключи с переменной частью не входят в `HOST_MODULE_SPECS.pending`: самой фону
  с точкой делать нечего, её читает только вкладка — модуль поднимается её рукопожатием. Точка на диске, поэтому
  переживает и перезагрузку вкладки, и сон фона (тесты: `test/fansly-vault.test.ts` на поддельном браузере, e2e).
- **Вход — одним кликом, приложение — по месту сайта.** Ранний старт Fansly говорит, что на `/creator/vault` у его
  поверхности есть место (`StartedHost.wantsApp`, по маршруту), и среда вкладки (`runtime.ts`) поднимает приложение
  так же, как по месту дока. Половина приложения Fansly (`HostAppAdapter.start`, новый необязательный член) при первом
  заходе на `/creator/vault` грузит чанк `vault` (FS-PERF-3) и держит его до конца жизни приложения. Чанк показывает
  вход только там и только при допуске фичи `vault` манифеста на странице этого креатора (флаг страницы `vault` в
  хабе, возможность хоста `vault`; привязка — контекст страницы досок): «ничего не включается при слиянии». Клик по
  входу открывает панель сразу (VA-001). Общий код ChatSpace получил три небольшие точки: `wantsApp` в среде вкладки,
  вызов `site.start` в приложении и порт `site` кита — дельта реестра байтов в описании PR.
- **Тексты приходят с чанком vault**, а не с каталогом Fansly (иначе `i18n-ru` сборки Fansly — 30,2 КиБ из 30): ключи
  `fansly.vault.*` отвечает обёртка над портом вкладки (`withVaultTexts`), на языке вкладки в момент вызова; всё
  остальное — порт вкладки.
- **Модель панели — своя, а не общий AppClient.** Поверхность сайта читает `VaultPanelVM` у своего клиента
  (`VaultPanelClient`), его отдаёт композиция; `MOUNT_SURFACES` и `UiAction` не менялись (байты ChatSpace), вид
  поверхности — `'vault'` из `FANSLY_SURFACES_AHEAD`.
- **Факты страницы — по событиям, без таймера** (у старого — опрос раз в секунду): маршрут и аккаунты порта, факты
  vault MAIN, указатель или фокус, вернувшиеся в панель, и любое действие. Устаревший факт ничего не портит: запуск
  сверяет страницу перед каждым файлом и останавливается с причиной.
- **Контроллер** (`createVaultPanel`): план набора старого (плоская папка, медиа vault, естественный порядок, «первый
  сверху» — разворот при загрузке; один ключ карточки, больше 500, ничего — проблемы; кириллица, вложенные,
  неподдерживаемые — предупреждения); точка альбома читается при открытии панели и каждым Start; точка тех же файлов —
  запуск строится сразу, и вопрос о неизвестном файле стоит до любого Start (VA-004); точка других файлов — Start ждёт
  тех же файлов или сброса («Сбросить прошлый запуск», дважды); точку, которую не удалось прочитать, не перекрывает
  свежий запуск. Отчёт: загружено сейчас, уже были, из прошлого запуска (с файлами, которые человек подтвердил «Есть»).
- **`uploadToVault` и возможность `vault` включены.** Возможность — `on`, пока MAIN наблюдает запросы страницы (якорь
  `xhr`): его факты подтверждают каждый файл; якорь `vaultUpload` остаётся переключаемым (поле есть только при
  раскрытой форме). Член `FanslyPagePort.uploadToVault` обслуживает загрузчик панели, пока жив её модуль
  (`FanslyPort.vault.serve`), — один файл в открытый альбом без своей точки; без модуля — отказ `anchor-missing`.
- **Проверки:** юнит — `vault/plan.test.ts`, `vault/panel.dom.test.ts` (VA-002…VA-006 на уровне контроллера; ревью:
  отмена Start при выключении, файл в пути при выключении, `held`, `moved`), `test/fansly-vault-tabs.test.ts` (две
  вкладки в двух окнах с настоящими загрузчиками над одним хранилищем фона: ни один файл не передаётся дважды),
  `host-port.dom.test.ts` (`uploadToVault`), `contract.test.ts` (возможность `vault`), `vault-checkpoints.test.ts`,
  `i18n.test.ts` (тексты vault), `test/fansly-vault.test.ts` (реестр через кит, порт вкладки, сон фона, чанк по
  маршруту, тексты), `startup.dom.test.ts` (`wantsApp`); e2e — `suite-fansly-vault`, блок P13b: тестовая сборка на
  стенде, вход только на vault и один клик, набор и порядок, загрузка по одному рядом с соседом `off` и `after`,
  снимки обеих тем (`.cache/e2e/suite-fansly-vault-*.png`), пауза → сон фона → перезагрузка вкладки → продолжение
  с точки.

### 7.22 Сделано в P7i: сайт подключён для выпуска

Код — `packages/host-fansly/src/isolated/keyboard.ts` (ранний щуп клавиш Fansly), `apps/extension/bg/fansly.ts` (срез
манифеста фич в модуле фона), `apps/extension/src/composition/{background,pages,features/index}.ts`,
`composition/background/host-module{,s}.ts`. Что сделано и что уточнено против §1.3–§1.5, §4, §7.9 и плана:

- **Регистрация для выпуска** — синхронизация P9a (`composition/site-access.ts` `scriptSet`) уже регистрирует
  `[fansly-main, fansly]` одним вызовом, MAIN первым, на `https://fansly.com/*` в выпуске и на стенде в тестовой
  сборке; P7i своих изменений здесь не вносит, а проверяет это на сборке выпуска (`apps/extension/test/
  wiring-fansly.test.ts`: «Включить Fansly» из настроек — оба скрипта на fansly.com, вкладка регистрируется как
  `fansly-web`, её модуль поднимается). Устаревшие комментарии «на стенде регистрирует e2e» исправлены.
- **Регистрация вкладки с хостом и допуск.** Вкладка регистрируется общим рантаймом (`tab.register` с `host:
  'fansly-web'`), фон пускает её при активном сайте (P9a). Чего не хватало — допуска: ядро фона не знает среза Fansly
  (§1.4), поэтому генерацию и токен `insert` вкладки Fansly оно отказывало (`CG-FEATURE-DISABLED`). Теперь
  `BackgroundHostHandle.features` — срез сайта, который приносит его модуль; `bg/fansly` режет его так же, как корни
  сайта (`featureSlice(FEATURES_COMMON, FANSLY_FEATURES)`). `featuresOf` фона — свой срез ядра (ChatSpace), иначе срез
  работающего модуля (`HostModules.running`); `op.start`, `token.issue` (вставка) и `op.reportSent` вкладки сайта, чей
  срез приносит модуль, сначала дожидаются модуля (фон, разбуженный этим запросом, мог его ещё не поднять). После
  ожидания вход сверяется заново: другой человек или выход за это время — старт и токен отказывают
  `CG-CONTEXT-CHANGED`, а отчёт об отправке перечитывает операцию и без неё (её забрал выход) ничего не записывает
  (ревью: иначе `sent` прежнего человека уходил под входом следующего). Модуль не поднялся — допуска нет, в хаб ничего
  не уходит. Страницы расширения берут срез Fansly сами (`PAGE_FEATURES`), а не из таблицы ядра.
- **Отправка человеком — правило сайта** (по сообщению координатора из отчёта P7f, #120). Фон берёт `op.reportSent` за
  известное (телеметрия `sent`, регистрация приветствия в хабе) только где сайт отправку видит. Правило было ChatSpace
  (`wsTap` страницы операции) прямо в коде фона (`humanSendObservable`), и `sent` Fansly отбрасывался бы всегда: у
  страницы Fansly `wsTap` нет. Теперь это запись манифеста `human-send` (сервис, `contract-change`): ChatSpace — `wsTap`
  и возможность `sendObserve`, Fansly — только `sendObserve`; фон спрашивает `admission` страницы операции по срезу её
  сайта (возможности сайта — дело вкладки), для Fansly — сначала поднимая модуль. Имени сайта в общем коде нет.
- **Профиль Fansly в общем resolver** — клиент схемы `fansly` (`HostAdapter.hotkeyClient`, F5) уже стоял во входе с
  P7c; P7i проверяет его на настоящем диспетчере: строки `extension` и Coach работают, строка «Заметки» (⌘⇧K) — пока
  зарезервированная буква (команды у диспетчера нет до P11b).
- **Ранний щуп Fansly** (`createKeyboardProbe`, §7.9, FS-HK-1). Поле сайта — `textarea.message-input` под
  `app-messages-conversation-route` (и в цепочке контейнера, и поле мимо неё под оверлеем, FS-PLC-3); поле мини-чата —
  «другое поле сайта» (AI-клавиша там отказывает с причиной). «Окно сайта» (`nativeModalOpen`) — `body.modal-opened`
  (O(1)) или фокус внутри хоста `fb-<…>-ui` соседа: `document.activeElement` называет самый внешний хост, в открытые
  корни FBuddy мы не заглядываем. Уступка — общим правилом диспетчера для окна сайта: Esc и буквы — окну, наше
  сочетание забирается и ничего не запускает, тост «сначала закройте открытое окно». Enter нашим не бывает: в поле
  Fansly он отправляет сам, на нашей части — «Вставить», повтор зажатого Enter из нашего UI в поле не доходит (общее
  правило `tab/keys.ts`). ⌘⇧L на Mac — наш Split раньше слушателя перевода FBuddy на поле (X37).
- **Стенд.** Панель соседа `panel=desktop` получила поле заметок (у FBuddy в панели — «FBuddy Notes»): окно соседа с
  полем, куда человек печатает.
- **Байты ChatSpace.** Сдвинулись `background.js` (`featuresOf` через модуль и ожидание модуля, правило `human-send`) и
  ленивые файлы ChatSpace, что несут его срез манифеста (`tab-app` и общие чанки, новая запись `human-send`); ранний
  изолированный, MAIN, тап и `bg/chatspace.js` — те же. Закрепы переписаны `pnpm gates:bytes`, числа — в PR.
- **Проверки:** юнит — `host-fansly/isolated/keyboard.dom.test.ts` (поле, мини-чат, поле под маршрутом, модалка, фокус в
  хосте соседа), `composition/tab/hosts/fansly/keys.test.ts` (диспетчер вкладки с адаптером Fansly: клавиши в поле до
  слушателей Fansly и FBuddy, Enter за страницей, ⌘⇧L и Ctrl+Alt+L — Split, Ctrl+Shift+L — FBuddy, модалка, окно
  соседа, мини-чат, клавиша до приложения, повтор Enter), `test/wiring-fansly.test.ts` (выпуск: регистрация, вкладка,
  Reply Fansly допущен и стримится, токен `insert`, флаг страницы `drafts`; ручная отправка части Fansly взята за
  известную на странице без `wsTap`, ChatSpace без `wsTap` — нет; модуль не поднялся — ничего),
  `test/account-switch.test.ts` (`humanSendObservable` по срезам обоих сайтов), `contracts/test/features.test.ts`,
  `test/host-modules.test.ts` (`running`); e2e — `suite-fansly-host` (стенд, сосед `after`, вход в хаб, персона и флаги
  страницы Fansly: клавиша до приложения на инбоксе, клавиши в поле и Help, Hi и Ping по клавишам, Enter на части и в поле, Split и перевод
  FBuddy, ⌘⇧L при платформе Mac, Esc по очереди, модалка Fansly и заметки соседа, вкладки Fansly и ChatSpace рядом) и
  `suite-fansly-neighbor` (FS-CO-4, последний PR цепочки «тап → док → вставка → отправка»: в десяти режимах соседа —
  `off`, `after`, крючок после первого ответа, `before`, `reinject`, `legacy`, панель в шапке и сбоку, чужой Proxy и
  подкласс — наш MAIN, док перед полем, Reply по клавише и вставка части Enter, модель страницы с текстом, Enter человека
  отправляет её — хаб слышит `sent` операции (правило `human-send` Fansly), сосед видит ответы страницы как без нас,
  ни одного нашего запроса к Fansly; с фильтром слов соседа отправка после нашей вставки проглочена — ни запроса, ни
  `sent`, — текст вернулся, следующая уходит). Как MAIN распознаёт отправку человека и связывает её с вставкой —
  `suite-fansly-send-observe` P7f (§7.20).

### 7.23 Сделано в P8a: `groupId` на каждой поверхности

Код — `core/src/application/{preview,ai,fanpanel,spenders}`, `core/src/domain/spenders/{rows,queue}.ts`, причина
`conversation-unknown` (контракты, `contract-change`), отчёт тостов тестовой сборки — `apps/extension/src/composition/
tab/app.ts`. F6a и F6b провели разговор туда, где он известен: маршрут (док, панель фана), список, который разрешил фана
(превью), цель операции (тост, «Открыть и вставить»). P8a закрывает вторую половину FS-IDN-6: где разговор не известен,
общий код больше не подставляет на его место id фана.

- **Правило одно.** Разговор — тот, что назван (маршрутом, списком, целью); не назван — это фан, только где чат и есть
  фан (`CHAT_IS_FAN` платформы: OnlyFans, как прежде); иначе (Fansly) разговора нет, и ничего разговорного не
  спрашивается. Проверка написана на месте в каждом контроллере: помощник, общий двум ленивым слоям, перетягивает слой (§1.9).
- **Превью.** Разговор читается у списка в момент, когда нужен (открытие, чтение ленты, клик). Нет его на Fansly — лента
  не читается (карточка `CG-DATA-NOT-READY` «Данные ещё собираются» с «Повторить»), все действия полосы выключены с
  причиной `conversation-unknown` («переписка с этим фаном ещё не найдена»), «Открыть чат» выключен, Generate отказывает
  до любого запроса. Деньги фана читаются как прежде: карточка — фана. Список назвал группу позже — следующий клик или
  «Повторить» её берут. До P8a превью ставило id фана (`info.conversationRef ?? fanRef`), и хаб получал разговор,
  которого нет (по HF-9 — непроверенная пара, сгенерированная по пустому архиву).
  Кэш ленты хранит разговор вместе с сообщениями и курсором: при повторном открытии он пригоден только для той же
  группы. Потеря или смена группы при обновлении сбрасывает старую ленту; без известной группы «Старее» не читает
  архив. Поздний ответ предыдущего чтения не восстанавливает сброшенную ленту.
- **Док.** Маршрут сайта, где чат — не фан, без разговора не даёт AI открытого чата (нет цели). Защитно: адаптер Fansly
  называет группу всегда (§7.2).
- **Панель фана.** Деньги и досье — фана (`fan.card`; `fan.dossier` фон читает `pageFanProfile`, F6b), архив — группы
  маршрута; без группы архив не читается, его состояние — «неизвестно». Recap вкладки — рекап цели дока (группа и фан),
  сохранение досье из генерации — та же пара.
- **Тост.** Группу цели в `BackgroundToast.conversationRef` фон кладёт с F6a, ручка «Открыть чат» —
  `nav.chat.<креатор>.<фан>.<группа>`. Тестовая сборка теперь пишет тосты в отчёт вкладки (`toasts`: вид, код, ручки
  чатов «Открыть чат» — только id), и e2e видит группу в ручке. Сам переход по этому клику на Fansly — P8e (FS-OPS-1):
  контроллер навигации спрашивает выключатель `navigation`, которого у страницы Fansly нет (`platform_unsupported`).
- **Spenders — первый список, который называет группу:** строка хаба (`conversation.platformConversationId`, §8.11) —
  `SpenderRow.conversationRef`. Где чат — не фан, `PreviewTargetInfo.conversationRef` берётся из строки, «Открыть чат»
  строки открывает группу, строка без группы отказывает `CG-DATA-NOT-READY` до любого шага. На ChatSpace поле строки не
  читается. Остальные источники группы (кэш групп страницы, поиск в инбоксе, `POST /group`), имена и SP-054 — P9e.
- **Поддельный хаб.** Строки Spenders страницы Fansly называют группу треда фана из захвата страницы или `null`;
  `scope.platform` — платформа страницы; карточка фана (`spenderDetail`, `spenderBatch`) — по платформе страницы, а не
  только OnlyFans.
- **Найдено по пути.** Тест F6a «фан без группы стартует на фане» на деле открывал превью с группой: значение параметра
  по умолчанию проглатывало явный `undefined`. Переписан на правило P8a — ничего не стартует. Генерация из превью на
  Fansly сейчас отказывает до любого запроса к хабу (`CG-RUNTIME-UNREACHABLE`): превью сначала спрашивает журнал
  отправок фана (`send.list`), а это запрос модуля фона ChatSpace (опека X8, F1). Цель такой генерации уже несёт группу
  (юнит F6a и P8a); журнал отправок сайта — P9d/P9e.
- **Проверки:** юнит — `packages/core/test/application-fansly-ids.test.ts` (превью без группы, Spenders по строке хаба и
  ChatSpace без изменений, док и панель фана без группы маршрута), `application-conversation.test.ts` (правило F6a
  поправлено), поддельный хаб — `fake-hub/fansly.test.ts`; e2e — `suite-fansly-ids` (док — Reply двух чатов; панель фана
  — деньги и досье фана, архив, Recap и его сохранение — группы, CS-031; тост — ручка с группой операции; превью — лента
  и «Открыть чат» группы из строки хаба, незнакомый фан — ни одного запроса по нему).

### 7.24 Сделано в P8b1: старт AI на Fansly через порты политики

Код — `core/src/application/hosts/fansly/ai/{policy,proof}.ts` в ленивом чанке `ai-fansly` сборки Fansly
(`apps/extension/lazy/fansly/ai-fansly.ts`; его грузит половина приложения Fansly вместе с доком,
`composition/tab/hosts/fansly/app.ts`), запрос фона — общий `core/src/domain/ops/request.ts`. Порты F10 дополнены
необязательным `AiProofAsk.messageCount`: общий контроллер передаёт итоговый счёт старта. Это локальная поправка к
ограничению строки P8b1 плана «слой ai ChatSpace не меняется»: без счёта порт не может учесть разовое окно. Общая
проводка меняет байты `ai`, но запросы и поведение ChatSpace остаются прежними (проверяются записями byte-for-byte).

- **Доказательство.** Политика Fansly (`createFanslyAi`) на каждый старт открытого чата спрашивает порт `freshness`
  хоста (§7.13): снимок MAIN группы маршрута того самого чата, в котором сделан старт (эпоха маршрута и чат — те же, что
  у личности старта; иначе доказательства нет, а контроллер после токена всё равно откажет CG-CONTEXT-CHANGED). Снимок
  берётся для каждой функции (FS-TAIL-1: Recap, Review и Coach проверяются тоже), текст — только когда старт может нести
  свежий текст (`AiProofAsk.fresh`, D-14; FS-TAIL-10). `readVisibleTail` на Fansly не зовётся.
- **Окно** — min(60, N), N — итоговый messageCount старта: общий контроллер считает его тем же `windowFor`, что и
  план, из того же снимка настроек и bootstrap, с учётом `UserOptions.window` и `limits.deepMax`. Политика получает
  N в `AiProofAsk.messageCount`, отдельной копии настроек и `followWindows` больше нет. После reconnect используются
  настройки, перечитанные `TabEnvironment`. Старый вызывающий без `messageCount` не даёт доказательства.
- **Поля старта** — `proof` (`CoverageProof` вида `tab-snapshot`, P4b1): группа, полнота, `takenAt` (часы вкладки),
  окно и удалённые — в порядке MAIN, известные id фана — новые первыми (так их берёт тело хаба; MAIN отдаёт старые
  первыми), хвост — по пределам bootstrap, как хвост ChatSpace (`trimFreshTail`: новейшие тексты, каждый в пределе),
  `truncated` — слово MAIN. Удалённых больше 60 (предел хаба; кольцо MAIN держит 120) — уходят новейшие 60, а полнота
  становится `unknown`: проверить все удаления вкладка не может, и тихой потери нет.
- **Запрос фона** (`buildStreamRequest`): старт с доказательством даёт `coverageCheck` (окно и удалённые) под
  `coverage-check-v1` вместе с `context-v1` и токен в `x-kernel-ai-capabilities`; `knownFanMessageIds` — из чекпойнта
  превью (как прежде) или из доказательства под `freshText` (их не бывает вместе); хвост доказательства — `liveTextContext` под тем же `freshText`
  страницы, что у хвоста ChatSpace; `messageCount` не меньше окна проверки (HF-8г) — поднимается до окна, если план дал
  меньше (защита от старого вызывающего с более широким доказательством). Без `clientContext`,
  без полей Hi. Окно доказательства — «известные» id операции: сообщение фана, которое вкладка видела до клика, не
  «новое после генерации». Auto-Recap сохраняет доказательство Coach в своём шаге: оба запроса проверяют окно,
  свежий текст страницы ни в один из них не идёт.
- **Нет снимка** — мост не ответил, ответ `null`, счёт старта неизвестен, маршрут сменился, у порта нет `freshness`: старт
  идёт без доказательства (FS-TAIL-7), проверки окна в запросе нет.
- **Не здесь:** вердикт и его отпечаток — P8b2 (до него результат на Fansly без пометки); доказательство начала Hi,
  аватар, предпроверки Hi и Ping — P8c; метрика `snapshotRoundTripMs` (HF-13) — у половины приложения сайта нет порта
  телеметрии вкладки, метрика ждёт своего PR.
- **Байты после ревью.** Общий `ai` передаёт счёт, фон сохраняет доказательство авто-Recap и ограничивает известные
  id из proof флагом `freshText`. Пины пересчитываются после сборки; дельты перечислены в PR. Политика Fansly остаётся
  в собственном `ai-fansly`, её импорта в сборку ChatSpace нет. Гейт полноты манифеста (§1.8) знает чанки приложения,
  которые есть только в сборке своего сайта (`SITE_APPLICATION_CHUNKS`).
- **Проверки:** юнит — `packages/core/test/hosts/fansly/ai-start.test.ts` (весь путь: док, рабочая область, план и схема
  `StartOp`, планировщик с драйверами и зеркалом запроса хаба; окно каждой функции; страница без свежего текста; хаб без
  `coverage-check-v1`; нет снимка; маршрут сменился; известные id прогона; удалённых больше 60; счёт не меньше окна;
  auto-Recap, разовое окно вверх и вниз, ограничение хаба, reconnect), `packages/testing/src/fake-hub/fansly-start.test.ts` (тело каждой функции — по схеме тела
  вендоренного SDK, правилам обработчика хаба и нашему зеркалу; поддельный хаб отвечает по каждому id: сообщение,
  которого у хаба ещё нет, — `absent`, вердикт окна `miss`; дошло — `fresh`). Журнал поддельного хаба держит id и
  стороны проверки окна (тексты — по-прежнему только длиной). e2e — `suite-fansly-ids`, последний тест: Reply дока на
  стенде после нового сообщения фана и удаления — окно равно сообщениям страницы, удалённое, известные id фана новыми
  первыми, хвост, счёт не меньше окна, хаб принял.

### 7.25 Сделано в P8b2: вердикт и пометка над результатом

Код — `core/src/application/hosts/fansly/ai/verdict.ts` в чанке `ai-fansly` (политика Fansly: `fingerprint` и `verdict`),
общий `packages/ui/src/dock/Result.tsx` (готовая модель пометки), слова — `core/src/domain/hosts/fansly/i18n/marks.ts` в
каталогах вкладки Fansly (`lazy/fansly/i18n-*`).

- **Отпечаток** (`fingerprintOf`, порт `AiHostPolicy.fingerprint`): из доказательства старта вкладка хранит при операции
  id окна со сторонами, известные id фана, удалённые, полноту, `truncated` и флаг «у черновика ушёл непустой хвост» —
  ни одного текста (F8). Операция, которую вкладка не начинала (результат принят из фона, страница перезагружена), отпечатка
  не имеет.
- **Вердикт** (`freshnessVerdict`) — одна чистая функция таблицы спецификации §3.5, первое сработавшее условие:
  1) нет кадра `context_v1`, нет отпечатка, полнота `unknown`, снимок `truncated`, хоть один id не проверен → `unverified`;
  2) пропуск окна, непустой хвост черновика не обслужен (`live.status` не `served` или `rejected > 0`) → `window-miss`;
  3) удалённое вкладкой сообщение в контексте → `deleted-served`; 4) иначе `fresh` (пустое окно — только при полной
  полноте: `unknown` отсекает условие 1). Ответы окна и удалённых читаются общей с хабом таблицей (`coverageCheckVerdict`
  P4b1, матрица HF-8в): ровно один ответ на каждый id, ответ на неспрошенный id, два ответа, незнакомое состояние — «не
  проверен». Известные id фана — id окна, на каждый из них отвечает проверка окна; второй ответ хаба
  (`knownFanMessages`, только когда фон их спросил под `freshText`) может лишь добавить условие (`unknown`, повтор,
  неспрошенный id — условие 1; `absent` — условие 2) и никогда не заменяет ответ окна.
- **Пометка** (`verdictMark`, порт `verdict`): только над завершённым результатом; причина вердикта, а при свежем
  вердикте — пометка фона «фан написал новое» (`OpView.stale`), если фан написал после генерации. Общий `Result` выбирает
  слова по причине (`ResultMarkKey`, контракты 1.15.0): у `fan-wrote` — общий каталог, у трёх причин проверки окна —
  каталог вкладки Fansly; ChatSpace таких причин не даёт, и в его бандлах этих слов нет. Плашка — §4.7 `ui-design.md`,
  с «Ещё раз»; вставка не блокируется (FS-TAIL-8).
- **Отправка** (`freshForSend`): правило свежего вердикта остаётся для превью. В «Новых» (FS-NEW-6, X69)
  исходный вердикт сохраняется в данных без плашки: неизменённый AI-текст можно отправить своим кликом. Фон проверяет
  принадлежность текста генерации и перечитывает историю; правка символа для отправки не требуется.
- **Не здесь:** ключ запроса с отпечатком доказательства и вердикт повторно открытого результата — P8b3 (до него
  повторно открытый результат со старым отпечатком читается `unverified`, если его окно не совпало: ответы хаба о
  других id ничего не доказывают); доли пометок в `client_health` по хосту (FS-TAIL-9) по-прежнему считает
  `services/telemetry/freshness-day.ts` своим приближением, без кадра и без отпечатка вкладки.
- **Байты.** Общий `Result` выбирает слова по причине: первый чанк дока ChatSpace растёт (закрепы — `pnpm gates:bytes`,
  дельты — в PR); слой `ai` ChatSpace, `tab-app`, каталоги и фон ChatSpace — без изменений. Политика, вердикт и слова
  пометок — только в чанках сборки Fansly (`ai-fansly`, `i18n-ru`, `i18n-en`).
- **Проверки:** юнит — `packages/core/test/hosts/fansly/verdict.test.ts` (каждый случай матрицы HF-8в; каждое условие
  таблицы над каждым случаем; каждая пара условий в обоих порядках — пересечения; именованные пересечения; отпечаток без
  текста; пометка и правило отправки), `packages/core/test/hosts/fansly/ai-start.test.ts` (весь путь дока: ответ хаба
  по id → пометка в `ResultVM.stale`, вставка доступна), `packages/testing/src/dock/result.test.tsx` (слова каждой
  причины из каталога Fansly, точка, «Ещё раз»), каталоги — `core/src/domain/hosts/fansly/i18n/i18n.test.ts`,
  `apps/extension/test/fansly-site.test.ts`; e2e — `dock-gallery-fansly` (состояния `x-stale-*` только в галерее Fansly,
  обе темы) и `suite-fansly-ids` (настоящая сборка на стенде: пропуск → пометка, хаб с окном страницы → без пометки,
  удалённое в контексте → «Контекст устарел»; снимки в обеих темах Fansly).

### 7.26 Сделано в P11a: регистрация в шапке и панели

- `host-fansly/isolated/header-slot.ts` держит упорядоченные закрытые корни в `content-header-sub-row`.
  Его `sync` вызывается из уже существующего цикла маршрута и узкого наблюдателя P7d; собственных
  таймеров и наблюдателей нет. Пересозданный контакт получает тот же корень. Смена строки уведомляет
  контроллер даже без нового `fx.chat` (фан ещё неизвестен). Узлы соседа не меняются.
  Регистрация занимает порядок 10; следующий слот может занять 20 (P11b). Нейтральный
  `data-host="header-slot"` отличает строчный корень от фиксированных overlays; общий уборщик
  `host-kit/removeStaleHosts` удаляет и такие пустые снаружи корни умершего экземпляра.
- Fansly-чанк `registration` связывает слот, допуск `registration` страницы и контроллер
  `core/application/hosts/fansly/registration`. Только явный клик раскрывает дату. Известный `platformFanId`
  декодируется локально (`snowflake.ts`); id группы никогда не декодируется. Ответы хранятся по группе
  до перезагрузки или смены аккаунта/эпохи входа; поздний ответ не рисуется в другом чате.
- Неизвестный фан: дополнительный запрос `fansly.registration.read` передаёт `pageId`, `hostAccountId`
  и `groupId` фону. Фон проверяет доступ к странице, её флаг и владельца сессии, вызывает
  `fansly-api.prepare({ purpose: 'registration', route: 'group.detail' })` и ровно один `start()`;
  автоматических повторов нет. Новый явный клик после ошибки проходит тот же пейсер (§8.14), включая
  cooldown после 429. Принимается только группа типа 1 с двумя различными `users[].userId`, одним из
  которых является текущий создатель. Ответ не учит архив хаба и не загружает историю.
- Общая панель принимает необязательное поле `registration` в `FanPanelVM`; вычисление и подпись
  передаются адаптером Fansly. Общий код не знает имён сайтов. При утрате якоря `headerSlot` сообщает
  `contractBroken` в «Статусе», дата остаётся в панели. Контракт — добавление к 1.15.0.
- Проверки: `suite-fansly-registration.e2e.ts` на Firefox MV3, включая `panel=mobile`, пересоздание
  контакта без изменения URL, известный/неизвестный фан, 500/429 и обе темы; unit/DOM-проверки
  декодирования, кэша, поздних ответов, допусков фона и порядка слотов. Снимки шапки —
  `.cache/e2e/suite-fansly-registration-{bright,dark}.png`.

### 7.27 Сделано по X46: плавающий вход и наши окна над модалками Fansly

Решение владельца 2026-10-17 (`docs/decisions.md` X46). Контракты не менялись; ChatSpace — байт в байт (`pnpm gates`).

- **Слои.** У Fansly своя таблица `FANSLY_OVERLAY_Z` (`host-fansly/isolated/mount.ts`): панели 1900, окна 1950, тосты
  1960 — над модалками Fansly (998), его меню и карточками (999–1000), под его уведомлениями (9999, слева сверху) и слоем
  FBuddy (1 000 000). Порядок и хосты те же, что у `host-kit` (`OVERLAY_Z` 900/950/960 остаётся у ChatSpace). Не top
  layer (`popover`, `<dialog>`): верхний слой встал бы и над FBuddy, и над полноэкранным видео, а его порядок — порядок
  открытия; обычного `z-index` хватает. Пока открыта модалка или боковое меню, Fansly закрепляет `body`
  (`position: fixed; top: -<scroll>px`, бандл 2026-10-30 `main:61993-61998`, `:61840-61844`): `body` становится своим
  контекстом наложения, и любой хост в `<html>` с `z-index` выше нуля стоит над всем `body`, модалкой тоже. Поэтому наши
  окна (1900+) остаются в `<html>`, а то, что должно уходить под модалку, стоит в `<body>`: док в потоке (`z-index: 3`
  в контейнере), док над «чужим» полем, плавающий вход и полоса «Отчёта» с подсветкой строки (900). Свёрнутый вход
  волта стоит в слое панелей и прячется, пока `body` закреплён (2026-11-20).
- **Клавиши.** `focusInOurWindow` (`isolated/keyboard.ts`): фокус в нашем оверлее (не во входе) — модалка Fansly под
  ним клавиши не забирает: Esc закрывает наше окно, его клавиши работают. Чтение O(1) — `document.activeElement` и
  `rootOf` реестра.
- **Плавающий вход** (`isolated/launcher.ts`, `launcher-view.ts`; ui-design §3.13). Ранняя половина несёт только
  состояние клика (`FanslyLauncher`): клик до приложения запоминается (последний побеждает) и делает приложение
  нужным — `wantsApp` стартера; каждый клик говорит это заново, так что сорвавшаяся загрузка повторяется следующим
  кликом (UP-016). Кнопки — свой ленивый чанк сборки Fansly `launcher` (простой DOM, без Preact и kit, 1,7 КиБ gzip),
  его грузит стартер после допуска вкладки (`activation.ready`): при старом расширении на странице новое уходит, и
  вход не рисуется. Хост — `overlay` в `<body>` с `data-layer="launcher"`, `position: fixed`, 16 px от левого
  нижнего угла, слой 900 (под модалками и боковым меню); закрытый корень зарегистрирован для клавиш и шлюза действий; уходит с
  монтированием и при отступлении вкладки. Цвета — собственные переменные страницы Fansly по теме на экране (те же
  шаги, что `palette.ts`), схема — `data-scheme` от чтеца темы. Половина приложения Fansly (`startFanslySurfaces`)
  обслуживает вход: запомненный клик — сразу после старта приложения, следующие — в своём клике (шлюз видит
  доверенный клик через наш корень); окно открывает `Navigate` к поверхности, как команда popup.
- **Цена.** Ранний `fansly.js` — +0,32 КиБ gzip (37,18 из 38 на `ed642327`). Приложение на странице без чата по-прежнему не грузится
  до клика (`suite-fansly-launcher`: `report.app` пуст до клика).
- **Проверки:** юнит — `launcher.dom.test.ts` (клик до и после приложения, кнопки, тема, ожидание, слои, старт вкладки),
  `keyboard.dom.test.ts` (фокус в нашем окне над модалкой), `testing/src/kit/fansly-launcher.test.ts` (клавиша в
  подсказке = строка схемы); e2e — `suite-fansly-launcher` (страница без чата, сосед с тостами, один клик до Spenders
  и «Новых», вход под модалкой Fansly, Spenders над модалкой загрузки и его Esc; снимки
  `.cache/e2e/suite-fansly-launcher-*.png`), `suite-fansly-dock` (слои 1900/1950/1960, док под модалкой),
  `suite-fansly-notes` («Окно по центру» над модалкой, снимок `suite-fansly-notes-center-over-modal.png`).

## 8. Фон: службы Fansly

### 8.1 Состав

Ядро — §3.3. Чанк `bg/fansly` реализует `BackgroundHostModule`: всё из §8.2–8.12 поверх портов `BackgroundKit`. Логика — в
`core/src/{domain,services}/hosts/fansly/*`; `fetch` — только в `packages/fansly-api` (и `hub`). Порт `FanslyApiPort`
объявлен в контрактах, реализован `fansly-api`, связан в чанке.

### 8.2 Сессия и слушатели `webRequest`

- **Слушатели ядра**, без блокировки, фильтр `urls: ['https://apiv3.fansly.com/*']`, на верхнем уровне при каждом старте
  фона, если права выданы:
  - `onBeforeSendHeaders` (`['requestHeaders']`; `extraHeaders` в Firefox — ошибка схемы, S6 Q3) — шаблон заголовков;
  - `onCompleted` — только статус и `requestId`, без тела: факты 429 для пейсера (§8.4).
- **Два предиката** (уточнены спайком P3a, `spike.md` п. 5).
  - Шаблон заголовков обновляет запрос, похожий на запрос страницы: `tabId ≥ 0`, `frameId === 0`, `documentUrl` —
    `https://fansly.com/…`, не наш relay. «Не скрипт другого расширения» `webRequest` не различает: `fetch` и XHR
    контент-скрипта соседа на MV3 (и `content.fetch` на MV2) приходят с той же вкладкой, кадром 0, `originUrl`,
    `documentUrl` и `Origin` страницы — отличаются только значения заголовков. FBuddy шлёт свои запросы из той же вкладки
    с повторёнными, возможно устаревшими заголовками (S5 §3.9). Поэтому заголовки попадают в шаблон **только после ответа
    2xx на этот же запрос** (`onBeforeSendHeaders` и `onCompleted` по `requestId`): повтор, который сервер отверг, шаблон
    не портит, принятый сервером — законный шаблон сессии этой вкладки. `fetch` и XHR контент-скрипта MV2 приходят с
    `tabId −1`, без `originUrl`, `documentUrl` и `Origin` — шаблон не обновляют. Запросы фона другого расширения
    `webRequest` не показывает вовсе.
  - Статус 429 принимается от любого видимого запроса к API — страницы, соседа, нашего relay. С `tabId ≥ 0` — привязывается
    к креатору вкладки (§8.4). С `tabId −1`: свой запрос узнаётся по `originUrl` своей страницы
    (`moz-extension://<наш UUID>/…`), остальной — охлаждение на всех креаторов профиля, как у незарегистрированной
    вкладки.
- **Шаблон** — на аккаунт (legacy id из `authorization` → canonical из `/account/me`, алиасы AU-031…033):
  `authorization`, `fansly-client-id`, `fansly-session-id`, последний `fansly-client-check` по семейству маршрутов. Хранится
  в памяти и `storage.session` (переживает сон фона, теряется при перезапуске браузера и обновлении); в логи не попадает
  никогда.
- **Запись наблюдений (P9a после ревью).** Порядок привязки хранится отдельно на каждую вкладку:
  запрос другой вкладки обновляет общий шаблон, но не блокирует смену аккаунта первой.
  `storage.session` получает только изменённые подтверждённые шаблоны, привязки/алиасы,
  регистрацию вкладок и факты 429; пачка изменений объединяется в одну запись. Время
  наблюдения, `fansly-client-ts` и смена значения check внутри уже известного семейства
  сами по себе записи не вызывают: последние образцы обновляются в памяти и попадают в
  следующий снимок при значимом изменении. Новое семейство check, смена `authorization`,
  `fansly-client-id` или `fansly-session-id`, восстановление соединения вызывают запись;
  смена этих стабильных заголовков также сбрасывает старые checks. Незавершённые запросы
  живут только в памяти: после выгрузки фона ответ без захваченных в этом реалме заголовков
  не создаёт шаблон; следующий успешный запрос восстанавливает захват. Подтверждённый
  шаблон и охлаждение по-прежнему переживают сон фона.
- **Первая выдача прав.** На `onAdded` слушатели ставятся сразу — для немедленного захвата. Но разбудить фон после сна может
  только слушатель, поставленный синхронно на старте (правило Firefox о сохранении слушателей событий; стенд P3a на
  временном дополнении: слушатель из `onAdded` спящий фон не будит, слушатель с верхнего уровня следующего старта — будит и
  получает запрос). Поэтому после выдачи и перезагрузки вкладки модуль восстанавливается по рукопожатию вкладки
  (`runtime.onConnect`), а функции ждут готовности сессии. Без шаблона — `session-unavailable`: ни старых заголовков, ни прямого запасного пути. Цепочки «выдача →
  перезагрузка → захват», «сон → запрос → пробуждение → захват», «старт с правами», «отзыв и повторная выдача», «смена
  аккаунта» проверяют P3b и P9a.

### 8.3 `fansly-api`

- Только `https://apiv3.fansly.com/api/v1/` и только пути FS-NET-1 (таблица-допуск — гейт). К каждому URL —
  `ngsw-bypass=true`, заголовки шаблона, `credentials: 'omit'`, без `Origin`.
  P9b перед каждой отправкой (после ожидания пейсера §8.4, также для relay) заново ставит
  `fansly-client-ts = String(Date.now())`, а `fansly-client-check` берёт из `checks` нужного
  семейства, не из общего образца `headers`. Check — принятый сервером образец, его алгоритм
  не воспроизводится; после сна доступен последний сохранённый образец. Сохранённые
  per-request заголовки нельзя повторять вслепую.
- Конверт `{success, response}`; `success: false` при 200 — ошибка; 401/403 — сессия истекла; 429 — в пейсер.
- Записи — одной попыткой, без повтора при неясном исходе.

### 8.4 Пейсер

Правила E130–E135 — данными, режим задаётся **на каждый вызов** (S3 G5):

| Вызов | Режим |
|---|---|
| проход «Новых»: `followersnew`, начало инбокса, `/account?ids=`, `GET /group`, история, `message/automated`; чтения заметок | разрешение очереди (FIFO, интервалы, медленная семья `/account*`) |
| `POST /group` | разрешение; во время охлаждения — отказ сразу |
| «Регистрация» `GET /group/<id>`, имена Spenders, поиск в инбоксе | только проверка охлаждения |
| `POST /message` (приветствие), записи заметок | без ожидания после опеки; во время охлаждения — отказ до опеки |

Охлаждение — общее на креатора, его вызывает **любой** 429: наш (`fansly-api`, relay) или со страницы модели — FBuddy
опрашивает `/message/unread` раз в 10 с из каждой вкладки (S5 §3.10). Чужой 429 — факт `onCompleted`; креатор — по
регистрации вкладки (`tabId`). Вкладка без регистрации (открыта до выдачи прав) — охлаждение на всех креаторов профиля:
лишняя пауза безопаснее лишнего запроса. Один ответ дедуплицируется между клиентом и слушателем. Охлаждение хранится в
памяти и `storage.session`; после пробуждения фона исходящий вызов ждёт загрузки этого состояния. Источник 429 считается в
`client_health` (наш / страница / неизвестный).

### 8.5 Транспорт и relay

- Два пути: прямой `fetch` из фона (запрос идёт без прокси контейнера) или «Fansly через вкладку» (E149): скрытый
  `moz-extension`-кадр в закрытом корне вкладки этой модели. Его запросы Firefox относит к вкладке, и прокси контейнера их
  берёт. Кадр `about:blank` нельзя: им управляет service worker Fansly, и запросы уходят без вкладки и без прокси (S6 Q11).
- Кадр поднимается лениво на пачку работы и живёт ещё 60 с. Маршрут выбирается до опеки хаба; кадр обязан подняться и
  ответить до неё. Смена документа, аккаунта или вкладки — отказ до опеки. Прямого запасного пути при включённом режиме нет.
- Порт `cg-relay`, свой вид отправителя: страница relay расширения, `frameId ≠ 0`, внутри зарегистрированной вкладки Fansly.
  Правило `frameId === 0` для `cg-tab` не ослабляется. Как построено — §8.15 (P9c).

### 8.6 Отправка приветствия с опекой (HTTP)

Своя машина состояний и журнал `fansly.send.journal` (только id, без текста); X8 и `send.journal` не меняются. Контракт —
`contracts/src/send-fansly.ts` (P4c): состояния и переходы данными (`FANSLY_SEND_TRANSITIONS`), доказательства каждого
конца, `isFanslySendStep`, запись журнала, восстановление, отчёты опеке, последняя сверка.
```
ready → claimed (бронь фана, продление раз в 40 с) → routed (слот пейсера и кадр relay готовы; первая запись журнала)
      → dispatched (опека хаба HF-3: группа AI или ручная; билет до expiresAt)
      → intentWritten (надёжная запись намерения) ⟶ последняя сверка (синхронно)
      → requestStarted (fetch начат) → receipted (ответ с id, groupId, senderId) → sent (эхо 5/1 или история с тем же id)
отказы: refused — доказанный отказ: до dispatch, без запроса (сверка, запись, билет, потерянный ответ опеки, перезапуск
        до намерения, отказ relay) или 4xx, кроме 401; uncertain — всё остальное после надёжной записи
uncertain → sent: только поздние эхо или история с id своей квитанции либо решение хаба (resolve); → refused: только
        решение хаба «не отправлено». В ready не ведёт ничто: новый клик — новая попытка
```
- Всё, что может ждать (пейсер, relay), идёт **до** `dispatch`. После ответа опеки порядок такой:
  1. **надёжная запись намерения** «отправка может начаться» (`await` записи в хранилище — единственная пауза);
  2. **последняя сверка — синхронно, по памяти:** кортеж (креатор, группа, фан, документ, транспорт, `historyRevision`,
     ревизия черновика) и остаток билета по его `expiresAt`;
  3. сразу `fetch` — без единого `await` между сверкой и передачей запроса. При «Fansly через вкладку» кадр relay
     повторяет свою часть сверки (документ, аккаунт, вкладка) синхронно у себя, прямо перед своим `fetch`.
  Сверка не прошла — `refused`: в этом же процессе доказано, что `fetch` не вызывался.
- **Окна сбоя:** до записи намерения — ничего не ушло, опеку можно отпустить (`failed: not_enqueued`); чтобы это было
  можно и после перезапуска, запись журнала появляется уже в `routed`, до `dispatch` (иначе опека, чей ответ не дошёл или
  чей процесс умер, ждала бы решения хаба в `uncertain-held`). После записи намерения восстановление не знает, был ли
  `fetch`, поэтому `uncertain`: автоповтора нет, освобождать фана под новую отправку нельзя, пока отсутствие отправки не
  доказано; после квитанции до подтверждения хабу — повтор идемпотентного `sent` с сохранённым id (`reportPending`).
  Таблица перезапуска — `FANSLY_SEND_RECOVERY`: `routed`, `dispatched` → `refused` (`not-enqueued`, CG-OP-INTERRUPTED);
  `intentWritten`, `requestStarted` → `uncertain` (`restart`); квитанция и концы остаются. Отчёт `failed` после конца
  билета хаб отвергает (`uncertain-held` не становится `failed`) — фан там держится до решения хаба, хотя клиент знает,
  что не отправлено. Завершение и сверка начатой попытки работают и после выключения флага (HF-3).

| Окно сбоя | Результат расширения | Повтор отправки |
|---|---|---|
| До надёжной записи намерения | `refused`, опеке — `not_enqueued`; журнал есть до `dispatch` | Автоповтора нет |
| После намерения, неизвестно, начат ли `fetch` | `uncertain` при восстановлении | Нет; фан удерживается до доказательства |
| Ответ начатого `fetch` потерян | `uncertain`; один вызов и его `requestId` | Расширение не повторяет, в том числе по следующему клику (NF-022) |
| Сброс keep-alive до первых байтов ответа; браузер сам повторил POST | Тот же `requestId`, без второго `fetch` расширения; видимый поздний/повторный ответ — `browserResend: true` в журнале | Браузерный транспорт вне нашего контроля; поздний статус не снимает `uncertain` (X41) |
| Квитанция сохранена, подтверждение хабу не дошло | Ждём эхо/историю со своим id; `reportPending` | Только идемпотентный отчёт `sent`, без POST сообщения |

- **Граница гарантии (X41).** NF-022 считает вызовы расширения по одному `requestId`, не сырые попадания стенда:
  новый id — дефект. Браузерный повтор после сброса до ответа был и у старого Fansly-клиента. Обычно это закрытие
  простаивавшего соединения сервером до чтения запроса; реальный дубль требует более редкого случая «сервер обработал,
  ответ потерян». Остаточный риск принят координатором для пилота; журнал даёт наблюдаемые свидетельства, не гарантию
  отсутствия невидимого повтора. Подробности — [X41](../decisions.md#x41-r20-p9d-один-fetch-расширения-и-самостоятельный-повтор-post-браузером-2026-10-16).
- Ручная группа: `{kind: 'manual', textFingerprint: sha256(точный текст)}`; неизменённый AI-текст идёт группой генерации
  (FS-NEW-6).
- `200 {success:false}` — `uncertain`, пока не доказано, какие коды значат «не доставлено» (S4 HF-3 #5); такие ответы
  копятся в `client_health` по коду.
- Эхо: сокет вкладки модели получает и сообщения, отправленные через API (S2 Q1.8), — фон ждёт `fx.incoming` с этим id от
  любой вкладки этого креатора. Нет вкладки — сверка по `GET /message?groupId` при следующем проходе.
- **Ручная отправка карточки** (§7.6): человек отправил текст карточки «Новых» своей кнопкой Fansly — атрибутированный
  `fx.sent` → `registerNativeSend` (`purpose: greeting`) из журнала долгов, как у ChatSpace (`core/src/services/native-send.ts`):
  фан считается поприветствованным для всех.

### 8.7 «Новые» (Б17)

- Источник — проход фона через `fansly-api` по правилам старого: `followersnew` ≤ 20 страниц, начало инбокса, профили
  пачками по 100, проверка строк, история до пустой страницы ≤ 30 страниц, `POST /group` одной попыткой (S3 §2.7). Не
  `audience-new` хаба.
- Модель вида общая с ChatSpace (`NewcomersVM` добавочно получает «Нельзя написать», состояние очереди, исключение);
  контроллер выбирает источник через порт.
- Окно получает **изменения строк** по порту вкладки, а не опрашивает снимок раз в 700 мс, как старое.
- Журнал прохода — IndexedDB (`openBoundedStore` из `platform/idb.ts`) с ротацией; в памяти — хвост.
- Черновики — общий механизм «Новых» (5000 символов, до отправки или сброса, не дольше 7 дней — X47; 100 на хранилище), запись с задержкой, а не на каждую клавишу.
- Доказательство для генерации и отправки даёт проход: id проверенной истории (оба направления, до 60 последних),
  `groupId`, `StartProofV1` с `source: 'pass-empty-page'`, `historyRevision` (FS-NEW-7).

### 8.8 Операции сайта и войсы

- `voice-script` и `notes-fill` — **операции среза Fansly** со своим драйвером, схемой и типом результата, через общий допуск
  планировщика: одна операция на чат и три на вкладку вместе с Reply и остальными, тайм-аут, отмена, учёт расхода,
  дедупликация, хранение результата. Закрытый `FeatureId` (`contracts/src/features.ts:7`) и драйверы планировщика по нему
  (`core/src/services/scheduler.ts:117`) расширяются объединением общих операций и операций сайта на уровне типов;
  рантайм-таблицы — срезы.
- Оплаченная озвучка — не операция генерации, а отдельная сохранённая попытка: `storage.session`, CAS по ревизии, тот же
  `clientRequestId` при восстановлении, без автоповторов (как у старого, S3 §2.6). Поток: `voice-script`
  (`conversationRef = groupId`, `fanRef`) → `voiceNoteCreate` (`conversationRef`, `fanRef`, HF-4а) → статус → аудио через
  `fetchVoiceNoteAudio` SDK.

**Сделано в P12a.** Порт приложения без UI — `core/src/application/hosts/fansly/voice`:
`createVoiceScript` проверяет старт, `voiceScriptResult` отдаёт скрипт и источник только после `done`.
Драйверы сайта (`core/src/services/hosts/fansly/voice-operations.ts`) подключает `bg/fansly` через
`BackgroundHostHandle.operations`; ядро планировщика не импортирует файлы сайта. `fansly.ops.start/read/list/cancel`
и `fansly.ops.done` — реестр сайта, для будущей панели P12b3. Общие `op.update` несут только фазу и текст превью;
`op.done`, `op.list` и путь вставки по-прежнему принимают только общие результаты. Отказ общего допуска показывает
безопасное имя любой занятой операции; схемы исполняемых стартов и результатов остаются своими.

Все операции занимают одну карту слотов и один журнал: перезапуск отмечает незавершённые как `interrupted`,
готовый результат возвращается без нового запроса. Парсер `ResultsStore` тоже получает схему из чанка сайта — иначе
сам планировщик сохранил бы скрипт, а настоящее хранилище его отвергло бы. Расходы операций сайта попадают в общий
локальный журнал по имени операции и переживают его восстановление. В запросе скрипта — черновик, тон,
быстрое окно, `conversationRef = groupId` и отдельный `fanRef`. С X70 скрипт и заполнение анкеты получают
свежий текст открытого чата через `liveTextContext` на хабе с `live-text-fansly-tools-v1`; без `clientContext`.
Значения полей анкеты передаются только операции заполнения (X43). Пустой, оборванный и завершённый по `max_tokens`/`length` скрипт не становится источником оплаты.

Проверки P12a: `core/test/hosts/fansly/voice-script.test.ts` с настоящим поддельным хабом и схемой SDK;
`extension/test/fansly-op-storage.test.ts` с настоящим адаптером результатов; браузерный `suite-fansly-ops` через
тестовый порт на loopback. Ленивые сборки получают тот же флаг test/release, что и фон: probe загружается только в тестовой сборке, его маркер запрещён гейтом выпуска. Оплата, CAS попыток, аудио, панель и прикрепление — P12b1–P12c.

### 8.9 Заметки и «Заполнить из чата»

- Чтения и записи — по FS-NOTE-*. Заметку FBuddy «FBuddy Notes» (12000, может нести `[FBUDDY_SYNC]`) показываем как чужую:
  только чтение с предупреждением, никогда не правим и не «чистим» (S5 §3.11).
- «✨ Заполнить из чата» (старое 2.10.x, E159–E161) — операция `notes-fill` (функция хаба `fan-notes-fill`). В хаб уходят
  только названия полей анкеты; глубина — по допуску HF-6 для этой функции, не меньше 3000, как у старого (§11.2);
  `conversationRef = groupId`, `fanRef`.
  Ответ сливается в пустые поля, заполненные показываются как «было → станет».

### 8.10 «Регистрация»

Дата — из snowflake id фана. Id фана — из `fx.chat`: страница сама запрашивает `/group/<id>/` при каждом заходе в чат.
Запрос фона `GET /group/<id>` — только если фан не известен, одна попытка, ничего во время охлаждения.

### 8.11 Spenders на Fansly

`groupId` фана — из строк Spenders хаба (`platformConversationId`, S4), из ответов страницы (кэш групп), иначе один поиск в
инбоксе по клику или `POST /group` (FS-SPD-2). Имена — из хаба; запрос к Fansly — только если хаб их не дал. Строки хаба — с P8a
(§7.23), остальные источники — P9e.

### 8.12 Звук

Факты `fx.incoming` и `fx.follow` идут пачкой в общий арбитр (дедупликация по платформе, аккаунту и id события). Правило
«чат открыт в окне в фокусе» — по фокусу и видимости, о которых сообщают вкладки, без права `tabs`. «Своё» — креатор
вкладки, его алиасы и все модели, чьи вкладки видел этот браузер (сохраняемый набор, S3 G19). Подписчики Fansly — из сокета
(`3/2`), а не из опроса хаба.

**P14a:** собственный транспорт Fansly использует `kit.site`; до 32 пачек ожидают доставку через очередь RPC
при reconnect, фон ждёт первого presence (не более 3 с). До подписки транспорта порт также хранит не более
32 пачек; переполнение отбрасывает старые пачки и отмечается диагностикой. `sound.accounts` — до 500 моделей ×
16 id, бюджет 320 KiB. Алиасы только из доказанной канонической привязки сессии; presence не ждёт очередь арбитра.
Настройки перечитываются при изменении и повторно через 1 с после ошибки.

**Факты P14a:** `fx.incoming.senderId` — добавочный автор факта, `accountId` — креатор при захвате (без них от старого
MAIN звук не выводится; накопленный факт старого креатора не переходит к следующему).
`consumeStream` закрывает доставку пачки одним `FanslyPort.onSoundBatch`; ранний рантайм вкладки передаёт её как
`fansly.sound.batch`, даже на инбоксе, до загрузки приложения. В фон идут только ids, признаки и время, без текста.
`tab.presence.conversationRef` позволяет заглушить открытую группу, даже пока её фан неизвестен. Фон сверяет
сайт регистрации и текущий аккаунт вкладки, повторно после пробуждения аудио. Решает тот же `SoundArbiter`:
цепочка, дедупликация и паузы общие с ChatSpace (сообщения 2 с, подписчики 10 с; подписчик не отнимает сообщение).
Тоны и алиасы приносит `bg/fansly.sound` через порт модуля: тоны берутся из своего `settings.ext`, независимо от
выбора v1. Сохраняемый набор `sound.accounts` дополняет `presence` алиасами при отчёте вкладки и старте её модуля,
даже без звуковых событий, без заголовков сессии; атрибуция
legacy → canonical для набора звука опирается на сессию вкладки и её `account/me`; привязки API-сессий звук не меняет. Опрос и подача списка «Новые» из хаба для звука
остаются только у ChatSpace. Проверки — `services-sound-fansly.test.ts` и `suite-fansly-sound.e2e.ts`.

### 8.13 Телеметрия

Окно `HealthWindow` — на пару (хост, сборка); в id отчёта `client_health` входит хост (иначе хаб отбрасывает второй отчёт
окна как дубль). Как построено в F7: фон держит период и в нём окно на пару; сайт вкладки — из её регистрации, сборка — из
её отчёта контракта; отчёт без сборки (первый отчёт каждой вкладки, мост ещё не поднят) — не контракт известной сборки:
его числа идут в окно сборки, на которой вкладки сайта, а сам он стоит за сайт, только пока ни одной сборки сайта не
известно. Что считает фоновый чанк сайта, идёт в окно сайта (кит модуля — на сайт). Отчёт уходит, пока открыта вкладка
сайта; id — из вида, версии, сайта, сборки и окна. Метрики времени Fansly — новые имена в реестре хаба (HF-13, только дополнение; незнакомое имя хаб сейчас
отбрасывает, `routes-client.ts:1840-1850, 1889-1915`): `frameParseMs`, `xhrParseMs`, `snapshotMs` (шаг MAIN),
`snapshotRoundTripMs` (клик → готовый запрос); у клиента и хаба одинаковые границы корзин, различающие 0,1 / 2 / 5 мс и
превышения. Счётчики:
- доли FS-TAIL-9 с числителем и знаменателем;
- «адрес без сигнала»;
- источники 429;
- вставки `uncertain`, атрибутированные и потерянные отправки, `fx.gap`;
- булевы FBuddy и фильтра слов;
- какой путь передачи файла сработал.

Без согласия на телеметрию — только локально; у пилотных чаттеров согласие включено (§15.1 п. 6, X37).

### 8.14 Сделано в P9b: `fansly-api`, допуск FS-NET-1 и пейсер

Код — `packages/fansly-api/src/{allowlist,errors,client,index}.ts` и `pacer/{rules,lane,pacer}.ts`,
`apps/extension/bg/fansly.ts` (и `bg/fansly/api-probe.ts` — только тестовая сборка), `tools/gates/checks.ts`. Что
сделано и что уточнено против §8.3–§8.4:

- **Допуск FS-NET-1 — данными** (`allowlist.ts`): 12 маршрутов (имена — как в журнале поддельного Fansly;
  `testing/src/fake-fansly/fs-net-1.test.ts` держит оба списка равными) и таблица «цель × маршрут → режим, попытки».
  Цели — строки таблицы FS-NET-1: `newcomers`, `greeting`, `spenders`, `registration`, `notes`, `identity`. Режим — у
  пары, а не у маршрута: `GET /group/<id>` в проходе ждёт очереди, у «Регистрации» — только проверка охлаждения. Пара
  вне таблицы, id не из цифр, ключ запроса не маршрута — отказ `not-admitted` до запроса. Адрес — база, путь, запрос
  и `ngsw-bypass=true`; `credentials: 'omit'`, `redirect: 'error'`, `referrerPolicy: 'no-referrer'`.
- **Заголовки** берутся из шаблона в момент запроса: `authorization`, `fansly-client-id`, `fansly-session-id`;
  `fansly-client-ts` — заново; `fansly-client-check` — из `checks` семейства маршрута (`account`, `messagingGroups`,
  `group`, `message` — ключи захвата P9a), общий образец `headers` не повторяется никогда. У заметок семейства нет
  (P9a его не захватывает) — check не отправляется; если Fansly его потребует, семейство добавит P11b.
- **Ошибки** (`errors.ts`): `FanslyApiError` — вид, код `CG-FAN-*`, статус, код отказа Fansly (число или короткий
  токен, не текст), `retryAt` и `sent` (false — запрос доказанно не ушёл). 2xx с `success: false` — `refused`
  (CG-FAN-REQUEST, ER-051); 401/403 — `expired`, `disconnect` выполняется в очереди ядра только при совпадении
  `observedAt` и заголовков использованного шаблона: поздний ответ не отключает заново захваченную сессию (ER-050).
  Статус классифицируется до чтения тела: 429 даже с оборванным телом — `rate-limited` с концом охлаждения; не конверт — `malformed`; нет ответа — `network`,
  `timeout` (30 с).
- **Повторы (RB-023).** Чтение прохода — до четырёх попыток: после 5xx через 1, 2 и 4 с, после 429 — следующая очередь
  ждёт конца охлаждения. Чтение по клику и любая запись — одна попытка; обрыв и тайм-аут не повторяются.
- **Запись под опекой (§8.6).** `prepare()` делает всё, что может ждать или отказать: допуск, сессию, пейсер
  (охлаждение отказывает до опеки). `start()` синхронен до `fetch` и читает шаблон в этот момент: последняя сверка P9d
  встаёт между ними без `await`; `pass.start()` прямо перед `fetch` снова применяет факты и проверяет охлаждение.
  Незавершённое наблюдение в композиции также отказывает до отправки; повторный `prepare()` ждёт его. Старт и интервалы
  записываются при dispatch, не при подготовке; отменённая подготовка интервалов не расходует. `pacer.coolingUntil()`
  для P9d тоже синхронен. `served()` учитывает только успешно прочитанные GET, никогда записи.
- **Пейсер.** Правила E130–E135 — `pacer/rules.ts`: полоса креатора 400 мс и 0–100 мс на том сроке, что связывает;
  ключ 500 мс; `/account*` — 5 с, изолирован до второго лимита; охлаждение = max(Retry-After ≤ 6 ч, лестница
  30/60/120/240/300 с по уровню, 1,25 с за отвеченное чтение); уровень прощается после 5 минут тишины и 20 чтений;
  простой 15 минут — полоса заново, память лимита ключа — сутки, на четверть выше. Режимы: `queue` (FIFO, одна попытка
  в пути), `queue-or-refuse` (`POST /group`), `check`, `dispatch`; старты двух последних не ждут, но двигают интервалы
  очереди.
  После слияния полос `start()` повторно проверяет число активных попыток очереди в общей полосе: ранее выданный
  второй допуск отказывает до сети (`aborted`, `sent: false`), пока первая попытка не освобождена; нужен новый `prepare()`.
- **Охлаждение от любого 429.** Перед вызовом пейсер ждёт `networkSession.idle()` — и очередь
  композиции за `siteAccess.idle()`, и очередь самого ядра — и применяет новые факты ядра
  (`rateLimits()`; применённые запоминаются по `requestId`) **на время самого 429**: факт, записанный, пока чанк не был
  загружен, охлаждает от своего момента, а старые штрафы между фактами гаснут по правилу простоя. Факт без креатора
  охлаждает «профиль» — поверх каждой полосы, и тех, что появятся позже. Полоса находится по любому id креатора
  (legacy и canonical); две полосы одного креатора сливаются.
- **Один ответ — один лимит.** Клиент создаёт случайный UUID и передаёт его в `x-cg-request-id`; ядро переносит его
  из `onBeforeSendHeaders` в факт 429 по браузерному `requestId`, только для собственного origin расширения.
  Пейсер связывает оба наблюдения по этому UUID, без временного окна. Запись UUID → креатор, ключ, время и уже
  применённый лимит сохраняется в `storage.session` (до 512 записей, до суток). Поэтому порядок клиента/слушателя,
  изолированный `/account*`, задержка второго наблюдения и сон фона не меняют число уровней. Чужой заголовок не
  позволяет странице выдать свой запрос за наш. UUID не содержит данных аккаунта или сообщения.
- **Хранение** — `storage.session['fansly.pacer']`, версия 2: полосы со штрафом, охлаждением или памятью лимита
  (не больше 64), «профиль», применённые факты и собственные ID запросов. Чтение защитное: охлаждение не дальше 6 ч,
  уровни в пределах. Отсутствующий ключ — чистое состояние. Ошибка чтения, rejected promise, неверная версия или
  повреждённая запись закрывают **весь профиль на 6 часов** и пишут предупреждение без содержимого storage.
  `ready` пейсера при этом завершается: модуль Fansly и реестр vault запускаются. Отказ восстановления самого
  владельца сессии тоже не мешает реестру; API без читаемой сессии отказывает до сети.
  Неудачная запись не заменяет память старым снимком: пейсер сохраняет весь снимок (включая Retry-After и применённые
  факты) также в `fansly.pacer.recovery` и сразу повторяет основную запись. При восстановлении выбирается снимок
  с наибольшим `revision` (у старой версии 2 без этого поля — 0). После двух неудачных попыток основной ключ остаётся
  грязным, `sync()`/`flush()` повторяют запись; без успешной записи хотя бы одного ключа сохранение через сон невозможно.
- **Чанк.** `bg/fansly` при старте создаёт API над `kit.networkSession` и `kit.storage.session`, при `dispose`
  дожидается записей пейсера. Службы P9c–P9e, P10*, P11* берут его оттуда. Порт `FanslyApiPort` в контрактах не
  объявлен: его объявит первая служба ядра, которой он нужен.
- **Не сделано здесь:** счёт источников 429 в `client_health` (§8.4, §8.13). У `TelemetryPort` чанка — только
  `countCode` общих кодов; именованный счётчик — это порт ядра (байты фона ChatSpace) и имя метрики в хабе (HF-13).
  Источник каждого факта уже записан (P9a); счёт — вместе со «Статусом» (P14b2).
- **Гейты** (`tools/gates/checks.ts`): `fetch-scope` — глобальный `fetch` только в `packages/hub`,
  `packages/fansly-api`, входе relay и стенде, исключения — со счётом ссылок (`composition/background.ts` — `fetch`
  хаба; `egress-probe.ts` — только тестовая сборка); `fansly-addresses` — в коде, который ходит в Fansly, каждый
  абсолютный адрес начинается с `https://apiv3.fansly.com/api/v1/`; `message-ack` — строки `/message/ack` нет вне
  `packages/testing`; гейт очереди отправки на `fansly-api` и `bg/fansly` не срабатывает (тест). ESLint: блок
  `packages/fansly-api` — `fetch` разрешён, прочий браузер, хаб, страница и UI — нет.
- **Проверки.** Юнит — `fansly-api/src/{allowlist,errors,client}.test.ts`, `pacer/pacer.test.ts`,
  `testing/src/fake-fansly/fs-net-1.test.ts`, `tools/gates/checks.test.ts`, `tests/lint-boundaries.test.ts`. e2e —
  `suite-fansly-network`: пробник тестовой сборки (`bg/fansly/api-probe.ts`, ключи `dev.fanslyApi.*` в
  `storage.local`; гейт `release-bundle` держит их вне выпуска) делает один вызов через настоящий клиент. Сам по себе
  — ни одного нашего запроса; каждое чтение FS-NET-1 проходит и чисто по журналу сервера; пара вне списка и
  `/message/ack` не уходят; `success: false` при 200 — ошибка без повтора; 429 соседа закрывает следующий вызов (и
  приветствие) до запроса и после сна фона; после охлаждения вызовы снова идут; свой 429 — один уровень.
- **После ревью P9b:** изменены общий владелец сессии и очередь наблюдений композиции; закрепы байтов ChatSpace
  пересозданы после сборки. `suite-fansly-network` действительно запускает Reply через хаб и проверяет отсутствие
  наших запросов к Fansly во время генерации (AI-120). Простое `{ send: fetch }` гейт уже ловил; исправлен обход
  через локальную переменную `fetch` в другой области видимости того же файла.

### 8.15 Сделано в P9c: relay — Fansly через вкладку

Код — `packages/fansly-api/src/transport.ts` (маршрут и relay как транспорт), `client.ts` (маршрут в `prepare`),
`apps/extension/bg/fansly/relay.ts` (служба модуля над китом), `apps/extension/src/entrypoints/fansly-relay/{index.html,
main.ts,relay.ts}` (кадр), `packages/platform/src/rpc-relay.ts` (клиент порта `cg-relay` в кадре),
`packages/host-fansly/src/isolated/relay-frame.ts` (кадр во вкладке, член `fansly.relay`),
`apps/extension/src/composition/tab/hosts/fansly/relay.ts` (аренда кадра во вкладке). Что сделано и что уточнено против
§8.5–§8.6:

- **Два маршрута, выбор — в `prepare`, после очереди пейсера и до опеки.** Выключено (по умолчанию, X33) — свой `fetch`
  фона. Включено — кадр вкладки этой сессии: вкладка, чьи собственные запросы ядро привязало к сессии запроса (P9a,
  `networkSession.forTab`). Фон шлёт вкладке `fansly.relay.open` (контракт P9c), вкладка поднимает кадр, кадр говорит
  `fansly.relay.hello` (аккаунт, для которого его подняли, и свой `relayId`), и только тогда маршрут готов; ждём до 5 с.
  Нет вкладки сессии, вкладка не взяла просьбу, кадр не поднялся, кадр другого аккаунта, чем известный канонический,
  настройки ещё не прочитаны — `tab` (CG-FAN-TAB), `sent: false`, ход пейсера возвращён. Прямого запроса вместо этого нет
  никогда: и переключатель, включённый после выбора прямого маршрута, отказывает ему.
- **Последняя сверка маршрута** — `holds()`, синхронно: тот же кадр жив (ушедший документ унёс его, смена аккаунта
  вкладки сняла его — ядро говорит об уходе порта кадра, `relayGone`), его вкладка зарегистрирована, страница вкладки на
  той же сессии. Клиент спрашивает её в `start` прямо перед отправкой, P9d — в своей последней сверке
  (`PreparedFanslyCall.holds`, `transport`: `direct` или `tab:<tabSessionId>` — поле кортежа `FanslySendTuple`).
- **Отправка — до первой паузы.** `send` в той же задаче кладёт `fansly.relay.fetch` кадру и продлевает аренду
  (`fansly.relay.open`). Кадр, не взявший сообщение, и собственный отказ кадра — `FanslyRouteRefused`, клиент даёт
  `tab` с `sent: false`. Кадр перед своим `fetch` синхронно повторяет свою часть сверки: запрос для него
  (`expect.relayId`, контракт P9c; чужой кадр той же сессии молчит), аккаунт запроса — его, адрес — API Fansly; иначе
  `failure: refused`. Ответ — как у `fetch`: статус и три заголовка сразу (`head`: 429 и 401 считаются и без тела),
  потом тело; ответ берётся только от того кадра, которого спросили. Кадр ушёл после отправки — обрыв (`sent: true`,
  запись — `uncertain`, причина `relay`). Отмена вызывающего доходит до кадра (`abort`).
- **Ленивый кадр.** Вкладка (ранний транспорт Fansly рядом со звуком P14a) поднимает кадр по `fansly.relay.open` и
  держит его 60 с после последней просьбы — пачка работы и 60 с, а не кадр на всю смену, как у старого. Кадр — в
  закрытом корне нашего оверлейного хоста в `<html>`, `position: fixed`, скрыт: страница не видит ни `iframe`, ни
  адреса `moz-extension:`. Адрес кадра несёт аккаунт вкладки (`#a=<id>`); смена аккаунта вкладки снимает кадр сразу
  (`changeCreator`), следующий поднимается для нового. Адрес страницы relay берётся при первом подъёме, не на
  `document_start`. Возможность отчёта `relay` включена вместе с личностью вкладки.
- **Байты.** `background.js` +170 Б (`relayPages`, `site.emit`, `relayGone`), закреп
  пересоздан; остальные файлы ChatSpace байт в байт. `fansly.js` 36,04 КиБ gzip — строка поднята 36 → 38 КиБ
  одной строкой (кадр и аренда — в раннем бандле: работа фона может идти через вкладку без открытого чата).
- **Ядро** (байты фона ChatSpace сдвинуты, закрепы пересозданы): `relayPages` — страница relay сайта из его строки
  таблицы хостов (`FANSLY_RELAY_PAGE`); порт кита `site` получил `emit` (событие реестра сайта одной сессии вкладки или её
  кадрам; вкладки сайта модуль берёт из порта `siteTabs` P14b1), реестр сайта — `relayGone` (платформа зовёт его один раз
  на порт: кадр закрыл порт или ядро закрыло его вместе с документом вкладки).
- **Манифест.** `fansly-relay.html` — в записи `web_accessible_resources` Fansly, только для его страниц (в тестовой
  сборке и стенда); `build/manifest.ts` проверяет, что страница relay сайта есть в его записи и ни в чьей другой.
- **Стенд и тестовая сборка.** Провод relay всегда называет адрес Fansly (`FANSLY_RELAY_TARGET` + путь), контракт не
  расширен; кадр тестовой сборки отдаёт его со стенда, на который его направил e2e (`dev.fanslyApi.origin`, только под
  `__CG_TEST_HOSTS__`). Пробник P9b ходит через транспорт модуля и умеет «подготовить и держать» вызов до
  `dev.fanslyApi.go` — так e2e меняет документ между маршрутом и отправкой.
- **Как Firefox направляет вкладку в прокси стенда** (`packages/testing/e2e/support/fansly-proxy.ts`) — копия решения
  Multi-Account Containers через фильтр прокси Firefox в chrome-контексте WebDriver: запросы, чей верхний документ —
  страница стенда (вкладка и любой её кадр, relay тоже), к API поддельного Fansly идут через прокси, остальной loopback —
  напрямую. Firefox не проксирует loopback даже для фильтра, пока не включён `network.proxy.allow_hijacking_localhost`:
  фильтр ставится первым, переключатель — после, и снимаются в обратном порядке.
- **Проверки.** Юнит — `fansly-api/src/transport.test.ts`, `platform/src/rpc-relay.test.ts` (уход кадра, события вкладке и
  кадру, клиент порта кадра), `host-fansly/src/isolated/relay-frame.dom.test.ts`,
  `apps/extension/test/fansly-relay-frame.test.ts` (кадр), `apps/extension/test/fansly-relay.test.ts` (вся цепочка на
  поддельном браузере: ядро, модуль, вкладка, кадр), `manifest.test.ts`. e2e — `suite-fansly-relay`: выключено — наш
  вызов прямой, мимо прокси вкладки, кадра нет; включено — кадр поднимается для работы, вызов приходит через прокси
  вкладки как наш и чистый по FS-NET-1; вызов, подготовленный через вкладку и задержанный, после смены документа
  отказан до запроса; без вкладки сессии — ничего напрямую. Смена аккаунта — юнит: стенд держит один аккаунт.

### 8.16 Сделано в P9d и P9e: отправка приветствия и Spenders на Fansly

#### P9d: отправка приветствия с опекой

Код — `core/src/services/hosts/fansly/send.ts` (машина §8.6 над портами: журнал, опека, `prepare` клиента, кортеж
«сейчас», sha256), `apps/extension/bg/fansly.ts` (служба модуля над китом), `hub/src/facade.ts`. Что уточнено против §8.6:

- **Один `fetch`, браузерный повтор отдельно (X41).** Клиент выдаёт `requestId` подготовленного вызова и передаёт его
  в `x-cg-request-id`; журнал сохраняет id до запроса. Пассивный наблюдатель ядра отдаёт модулю только id собственного
  запроса, фазу и статус. Ответ с тем же id после наблюдаемой потери/повторных заголовков либо уже сетевого `uncertain`
  ставит `browserResend: true` (сохраняется при восстановлении) и служебную запись, без текста и сессии. Состояние,
  удержание фана и отчёты опеке не меняются; невидимый наблюдателю повтор отсутствие флага не исключает. NF-022
  проверяет один id расширения в журнале стенда, `uncertain` после потери ответа, отсутствие нового запроса после
  ожидания и следующего клика. Сырой второй POST с тем же id — самостоятельный повтор браузера, новый id — дефект.
- **Порядок.** Замок (одна открытая попытка на хаб, страницу и фана), отпечаток текста, бронь фана (продление, пока
  попытка ждёт), маршрут (`prepare`: сессия, ход пейсера, кадр relay), первая запись журнала (`routed`), сверка
  кортежа с кликом — всё до `dispatch`; изменившееся за это время отказывает до опеки (`before-dispatch`). После
  билета — запись намерения (`await`), синхронная сверка `fanslyFinalCheck`, сразу `start()`; клиент ещё раз спрашивает
  `holds()` маршрута, кадр relay — свою часть. Бронь снимается в конце попытки (`release`, один вызов).
- **Фасад.** `claim(op: HubClaimOp, check?)`: строгая проверка тела до отправки — схемой сайта, если он её принёс
  (модуль Fansly передаёт `FanslyGreetingClaimOpSchema`; в общих бандлах её нет), иначе `ClaimOpSchema` реестра —
  ручная группа без схемы сайта не уходит. `dispatch` приветствия требует переключателей по платформе страницы
  (`GREETING_DISPATCH_FLAGS`: Fansly — только `newcomers`).
- **Эхо** приходит фактами сокета вкладки (`fansly.sound.batch`, свои сообщения): модуль отдаёт их службе; эхо раньше
  квитанции запоминается на 10 минут. `send` отвечает после эха или через 10 с после квитанции; попытка ждёт эха и
  дальше, и после перезапуска. Сверка по истории следующего прохода — метод `history` (зовёт P10).
- **Решение хаба** (`resolved-sent` / `resolved-not-sent`) читается безопасным `GET …/claim`, когда клик упирается в свою
  неопределённую попытку; иначе такой фан держится локально до доказательства.
- **Отчёты опеке** повторяются с тем же `attemptId` по `REPORT_RETRY_DELAYS_MS`, пока хаб не ответит, и после
  перезапуска (`reportPending`); отказ хаба (например, `failed` после конца билета) снимает долг — фан там держится
  `uncertain-held` до решения владельца.
- **`fansly.followers.send`** пока не обслуживается: «сейчас» кортежа (ревизии истории и черновика) знают проход и окно
  «Новых» (P10c); без них ни одна попытка не прошла бы сверку. До P10c службу ведёт пробник тестовой сборки
  (`bg/fansly/send-probe.ts`, ключи `dev.fanslySend.*`, гейт `release-bundle`).
- **Не сделано здесь:** счётчик `200 {success:false}` по коду Fansly в `client_health` (в v1 нет поля; код пишется в
  журнал, неопределённые концы считаются `CG-SEND-UNCERTAIN`).
- **Проверки.** Юнит — `send.test.ts` (порядок записей и вызовов, окна сбоя, восстановление, таблица исходов),
  `hub/test/client-routes.test.ts`; e2e — `suite-fansly-send` (матрица §8.6 на стенде, обрыв фона на каждой границе).

#### P9e: Spenders на Fansly

- Общая доска остаётся контроллером `core/application/spenders`; необязательный `SpendersSource` разрешает только
  отсутствующие данные. Свою запись `lazy/fansly/boards` Fansly собирает с источником над `fansly.*`, без статистики.
  Строка хаба имеет приоритет; имена известного фана никогда не запрашиваются у сайта. Alias, displayName и username
  хранятся отдельно: inbox ищет по displayName либо username, сохранённый alias не становится поисковой строкой.
- `fx.groupForFan` читает ограниченный кэш групп MAIN: точный креатор, ровно он и фан, не массовая группа. Порт
  принимает ответ только в своём поколении. Открытие превью читает этот кэш пассивно; архив и AI — только хаб.
  Неизвестная группа оставляет AI выключенным; «Открыть чат» разрешает её по явному клику.
- `fansly.spenders.resolve` — один поиск (offset 0, ≤ 100) с общим бюджетом 15 с. Совпадение — id партнёра и состав
  группы, не имя. Успешный пустой поиск либо отсутствие имени допускают одну попытку `POST /group` по двум id.
  Ошибка чтения не запускает POST; неясная запись не повторяется. Все вызовы — `purpose: spenders`, клиент P9b,
  allowlist FS-NET-1 и пейсер без обходов. Фон сверяет аккаунт запроса с подтверждённой сессией вкладки.
- `fansly-api/spenders` держит имена 6 ч, до 2000 на креатора и 10000 на профиль, включая отсутствие аккаунта;
  `storage.local['fansly.spenders.names']` переживает сон фона. Пачки ≤ 100, параллельные открытия делят очередь.
  Нативный 12002 — имя только при отсутствии имени в хабе. Выход/смена пользователя и очистка сбрасывают кэш.
- Превью Fansly (`lazy/fansly/boards-preview`) не читает `send.list` ChatSpace, не предлагает «Отправить» и отвергает
  `SendPart`. Части содержат только «Открыть и вставить» и копирование. Кнопка и Enter идут в общий путь P7e с группой
  цели; принятую часть получает док. Ручные отправки учитываются в памяти превью по `humanSend` P7f: намерение
  вставки связывает подтверждённую квитанцией и эхом отправку с частью, даже если ответ навигации ещё не пришёл.
  Отправленная часть свёрнута, помечена «Отправлено» и больше не вставляется; следующая часть доступна. Док передаёт
  подтверждения своих вставок тому же учёту через `BoardResults.manualSent`. Отправляет только человек в самом Fansly.
- Статистика SP-044…049 отложена владельцем до после пилота: нет панели, S, запросов stats и очереди. Общий
  `SpendersBoardVM.statistics` добавочен; у ChatSpace по умолчанию прежний вид. Закрепы ChatSpace обновлены для
  общих контроллеров и UI; свои записи Fansly остаются только в её сборке.
- Проверки: `fansly-api/src/spenders.test.ts`, `application-fansly-ids.test.ts`, `main/{runtime,protocol}.test.ts`,
  `testing/src/boards/fansly-spenders.test.tsx`; браузер — `suite-fansly-ids` (хаб, пассивный кэш, поиск, POST,
  Reply → открытие и вставка; снимки `.cache/e2e/spenders-fansly-p9e-{bright,dark}.png`).

### 8.17 Сделано в P10a: «Новые» на Fansly — окно прохода

Код: порт источника и контроллер прохода — `core/src/application/newcomers/{source,pass}.ts`, правила прохода —
`core/src/domain/newcomers/pass.ts` (общие, сайта не называют); источник Fansly — `core/src/application/hosts/fansly/
newcomers.ts`, правила Fansly — `core/src/domain/hosts/fansly/newcomers/rows.ts`, тексты окна — `core/src/domain/
hosts/fansly/i18n/newcomers.ts`; окно — `packages/ui/src/hosts/fansly/newcomers/*`; связка — `apps/extension/src/
composition/tab/hosts/fansly/{newcomers,requests}.ts`, чанки `lazy/fansly/{boards,newcomers}.js`. Что сделано и что
уточнено против §8.7, §1.4 и плана:

- **Модель общая, контроллер — по источнику.** Вид — общий `NewcomersVM` с добавочным `pass` (`NewcomersPassVM`:
  стадия, фаза, «Проверено N из M», даты окна, пауза, фильтры по вердикту, отказ, карточка) и `NewcomerRowVM.check`.
  Его строит контроллер прохода над портом `NewcomersPassSource` (открыть проход, читать строки страницами, слышать
  изменения, читать переписку фана, отпустить проход, адрес чата). Контроллер списка хаба (ChatSpace, `controller.ts`)
  не тронут: у него опека, курсор хаба и превью архива, у прохода — ничего из этого. Источник Fansly реализует порт
  над `fansly.followers.*` своего реестра; ответы и событие `fansly.followers.changed` проверяет реестр Fansly в чанке,
  который спросил (`fanslyRequest`, новый `fanslyEvent`, NF-027), — как у vault (§7.21).
- **Вход — как на ChatSpace, чанки — свои под общими именами.** Чип «Новые» дока и popup открывают окно общим
  `Navigate` к `newcomers`; доски вкладки грузят чанк `boards`, оверлей окна — чанк `newcomers` (общие `startBoards` и
  `OVERLAY_MOUNTS`). В сборке Fansly под этими именами — свои файлы: `fansly/boards.ts` (общие доски, где
  `createNewcomersController` — контроллер прохода над источником Fansly; тест держит набор имён и подпись равными
  общему) и `fansly/newcomers.ts` (окно Fansly с его текстами). Список хаба ChatSpace в сборку Fansly не входит; байты
  ChatSpace не двинулись (общий код получил только новые модули, которые ChatSpace не импортирует, и типы).
- **Изменения, а не опрос (NF-004).** Окно открывает проход при открытии (`scan` креатора вкладки на период), читает
  первую страницу (100 строк), следующие — при прокрутке (`LoadMore`, NF-006), и слушает `fansly.followers.changed`:
  строка заменяется на месте, новая встаёт в конец, только если список прочитан до конца. Порядок — по `seq`: снимок
  `read` добавочно называет последнее изменение, которое уже содержит (`seq?`), изменения до него отбрасываются, пропуск
  в последовательности — перечитать показанное; после потери порта к фону — тоже. Таймеров чтения нет.
- **Стражи (NF-026).** Другой вход, хаб, аккаунт или привязка (эпоха контекста), закрытие окна, другой период —
  проход отпускается (`close`), всё в пути отбрасывается; проход чужого креатора — отказ `CG-CONTEXT-CHANGED`.
  «Обновить» (`ReloadView`) просит тот же проход заново, не закрывая его. Ручки строк — `pass:<passId>:<fanRef>`:
  превью и AI их не берут, ручка прошлого прохода ни на что не действует.
- **Статусы (NF-005)** — вердикты прохода: в очереди, проверяем, не писали, ждёт ответа (`fanWrote`), переписка не
  проверена (`ready` без `historyRevision` — как у старого, отказ закрыто), уже писали, нельзя написать, исключён, не
  удалось проверить. «К обработке» — все, кроме «Уже писали» и исключённых; фильтры старого окна со счётчиками
  (`SetNewcomersCheckFilter`, «Уже писали» переключает на «Все»); поиск — имя, @username, своё имя фана, id (NF-006).
- **Карточка (NF-009…NF-011).** Профиль (инициал вместо картинки — у нас удалённых картинок нет, ui-design §1 п. 12),
  «подписался N назад», «проверен в …», био, вердикт словами и причина («только платные сообщения», правила фана,
  код отказа), «Уже писали» свёрнуто с личным сообщением; переписка прохода — `fansly.followers.history` по 250, от
  старых к новым, автоматика помечена, «Более ранние сообщения» до 750, дальше — «в самом чате»; читается только у фана
  с вердиктом и найденным чатом, один раз на проход; во вкладке живут переписки 12 последних просмотренных фанов
  (память вкладки), более раннюю при новом выборе читают заново. Счётчики вкладок и фильтров до первой страницы —
  «неизвестно», не 0. «Открыть в Fansly ↗» — ссылка самого человека на
  `<origin страницы>/messages/<groupId>` в новой вкладке (`target=_blank`, `rel=noopener noreferrer`): окно остаётся,
  ни запроса, ни действия нашего; без группы ссылки нет — id фана на место группы не встаёт (FS-IDN-6).
- **Сбой ≠ пусто (FX-017).** Отказ `scan`, первой страницы или проход, остановленный до первой строки, — «Список не
  загружен — это сбой, а не пустой список» с кодом, его текстом, «Повторить» и подсказкой «Fansly через вкладку»;
  «Новых фоловеров нет» — только у прохода, дошедшего до конца без строк. Пока фон не отвечает на `fansly.followers.*`
  (проход — P10b1), окно на живой вкладке показывает именно это.
- **Что не здесь.** Проход и очередь в фоне, пауза и «Проверить следующим» — P10b1; «Нельзя написать» до запроса и
  «Исключить» — P10b2; журнал — P10b3; черновик, Hi и отправка в карточке — P10c; `suite-fansly-newcomers` — P10d.
- **Проверки.** Юнит — `core/src/application/hosts/fansly/newcomers.test.ts` (контроллер над источником Fansly и
  модулем фона, который держит каждый запрос и ответ реестром: NF-001…NF-011, NF-025, NF-026, FX-017),
  `core/src/domain/hosts/fansly/newcomers/rows.test.ts`, `core/src/domain/hosts/fansly/i18n/i18n.test.ts` (тексты),
  `apps/extension/test/fansly-newcomers.test.ts` (настоящий RPC ядра и модуль Fansly: реестр в обе стороны, только
  верхний кадр вкладки fansly.com, окно на сегодняшнем фоне — «Список не загружен»), `testing/src/boards/
  fansly-newcomers.test.tsx` (окно); e2e — `dock-gallery-fansly` (снимки состояний 13f–13j в обеих темах) и первый
  блок `suite-fansly-newcomers` (его остальное — P10b1…P10d): «Новые» из popup на стенде Fansly открывают окно Fansly,
  фон прохода ещё не обслуживает — «Список не загружен», хабу список «Новых» ChatSpace не нужен, стенду Fansly — ни
  одного нашего запроса. Блок нужен и гейту полноты манифеста: у фичи `newcomers` на Fansly со сделанным владельцем
  строки NF-001 должен быть спек на её стенде (`tools/gates/manifest.ts`).

### 8.18 Сделано в P10b1: проход Б17 в фоне и его очередь

Код: служба прохода — `core/src/services/hosts/fansly/newcomers.ts`, правила чтения ответов Fansly, классификатор
автоматики и доказательство начала — `core/src/domain/hosts/fansly/newcomers/pass-rules.ts`; связка — `bg/fansly.ts`
(`startNewcomers`); кнопки окна — `core/src/application/newcomers/pass.ts`, `ui/src/hosts/fansly/newcomers/*`. Что
сделано и что уточнено против §8.7 и плана:

- **Только по окну (FS-NEW-4).** Ничего не спрашивается, пока окно не открыло проход (`scan`), — ни при старте браузера,
  ни после. Окно закрыто и вкладок, державших проход, нет (`close`, вкладка ушла) — работа встаёт после запроса в пути.
  С 2026-11-04 окно, закрытое человеком (`close` с `background`), оставляет идущую проверку работать, пока жива его
  вкладка (её keepalive держит фон), если проверять ещё есть кого; вкладка получает тост сразу и ещё один в конце
  (`told`). Новый `scan` того же периода продолжает тот же проход: стоящий или оставленный в фоне дочитывает подписки
  с его конца (`refresh`, 2026-10-23); идущий при открытом окне в другой вкладке отдаётся как есть.
- **Проход — как у старого.** Быстрая часть (`scanning`): `message/automated`, `followersnew` ≤ 20 страниц по 100 (время
  подписки — из snowflake id подписки, NF-030; не дочитали период — `partial`), начало инбокса ≤ 10 страниц (только
  положительное), профили пачками по 100 с «Custom Username» 12002 там, где страница подписчиков заметок не дала (NF-031),
  затем проверка фанов, чьи чаты назвал инбокс (NF-032). Очередь (`queue`, NF-039): остальные по одному — `POST /group`
  одной попыткой (может создать пустой технический чат, Б17), затем та же проверка. Проверка: забор участников (ровно
  креатор и фан; тонкая запись инбокса — `GET /group`), история по 25 до пустой страницы, ≤ 30 страниц; личное сообщение
  креатора — «Уже писали» (быстрая часть верит последнему сообщению группы, как старый); пустая первая страница чата с
  последним сообщением — запаздывание, а не пустой чат. Не дочитано — `failed` с `CG-FNEW-HISTORY`, ничего не доказано.
- **Доказательство (FS-NEW-7).** Только у `ready` — история дочитана до пустой страницы: id проверенной истории (обе
  стороны, 60 новейших), `groupId`, `historyRevision` (новая, когда изменился набор id), `StartProofV1` с `source:
  'pass-empty-page'`: `startWitnessId` — самое раннее пройденное, `coveredCount` — все пройденные, `personalCount` —
  личные среди последних 30 (фана — всегда, креатора — `type 1` без признаков автоматики), `automatedIds` ≤ 120.
  P10c берёт его `proof(passId, fanRef)`; в окно оно не уходит.
- **Ручные действия (NF-038).** «Пауза» — после того как список прочитан (как у старого); работа встаёт после запроса в
  пути, ответ `POST /group`, пришедший после паузы, сохраняется (второго `POST` этому фану не будет). «Проверить
  оставшихся» — `resume`: очередь берёт и непроверенных, и со сбоем (автоочередь после быстрой части — только
  непроверенных). «Проверить следующим» — фан первым в идущей очереди; на стоящей — «Проверить чат»: только этот фан,
  сейчас, и очередь снова стоит. Фан уже проверен — `recorded: false`.
- **Охлаждение.** Ждёт пейсер; пока линия креатора остывает, проход говорит `cooldown` с концом паузы (баннер окна) и
  идёт дальше сам. `POST /group` в охлаждение пейсер отклоняет сразу (не ушёл) — проход ждёт конца и повторяет его; чтение,
  исчерпавшее свои попытки на 429, ждёт ещё одно охлаждение. Конец охлаждения проход видит раз в секунду, пока работает.
- **Остановка.** Сессию Fansly отверг (`session`, `expired`) — `stopped` сразу; пять сбоев подряд — `stopped` с кодом
  последнего. Строка со сбоем — `failed` с кодом.
- **Изменения — по порту.** Строки и проход — событием `fansly.followers.changed` по ≤ 100 строк, `seq` растёт; только
  вкладкам, чьё окно держит проход (адресат `SitePort.emit` — `{ tabSessionId }`, как у relay P9c; общий код фона
  не меняется). Вкладка на другом аккаунте — `CG-FNEW-ACCOUNT`; её `read` — `pass: null`. `read` с `query` ищет и
  фильтрует весь проход (P10a), счётчики — после поиска.
- **Тестовая сборка** спрашивает API стенда, который назвал e2e (`dev.fanslyApi.origin`, как пробник P9b), и без него не
  спрашивает ничего (`CG-FAN-REQUEST`); выпуск — Fansly.
- **Что не здесь.** «Нельзя написать» до запроса и «Исключить» — P10b2; журнал прохода — P10b3; приветствие — P10c.
- **Проверки.** Юнит — `core/src/services/hosts/fansly/newcomers.test.ts` (сценарный Fansly: NF-030…NF-033, NF-038,
  NF-039, FS-NEW-4, доказательство), кнопки контроллера — `core/src/application/hosts/fansly/newcomers.test.ts`, окно —
  `testing/src/boards/fansly-newcomers.test.tsx`, настоящий RPC — `apps/extension/test/fansly-newcomers.test.ts`; e2e —
  второй блок `suite-fansly-newcomers` (проход на API стенда, только маршруты `newcomers`, «Пауза» и «Проверить
  оставшихся») и снимок 13k в `dock-gallery-fansly`.

### 8.19 Сделано в P10c: приветствие карточки «Новых»

Код: карточка — `core/src/application/newcomers/greeting.ts` (общий, сайта не называет) над портом `greeting` источника
(`newcomers/source.ts`); фон — `core/src/services/hosts/fansly/greeting.ts` над проходом и отправкой P9d; запросы
`fansly.followers.{proof,draft,send,sent}`; связка — `bg/fansly.ts`, `composition/tab/hosts/fansly/newcomers.ts`; вид —
`ui/src/hosts/fansly/newcomers/NewcomersWindow.tsx` (13m, 13n). Что уточнено против §8.6, §8.7 и FS-NEW-*:

- **Доказательство (FS-NEW-7, NF-034).** «Сгенерировать» спрашивает у фона доказательство строки (`proof`: окно проверки,
  id фана, `StartProofV1` прохода, аватар профиля прохода по правилу `avatarOf` MAIN) и сам запускает Hi с одним
  вариантом, `surface: newcomers`, `proof.kind: 'pass'`; `conversationRef` — группа. С X69 доказательство
  несёт также тексты из уже прочитанного окна (`tail`, до лимитов `freshText` страницы) и момент проверки прохода;
  сборщик запроса передаёт их существующим `liveTextContext`, как свежие тексты открытого чата. Больше 10 личных — отказ без
  запроса (NF-015). Сверка входа, привязки и персоны вокруг генерации (NF-016), непригодный вывод — CG-OUTPUT-UNUSABLE.
- **Черновик (NF-012).** Держит фон в общем `newcomers.drafts` (по хабу, пользователю, странице и фану, до отправки или сброса, не дольше 7 дней — X47), окно пишет
  через 400 мс после клавиши и сразу перед отправкой; ревизия черновика «сейчас» для последней сверки — из памяти фона.
- **Отправка (FS-NEW-3, FS-NEW-6, NF-036).** До попытки: строка `ready` той же группы, допуск (`ai` — по `opId`
  операции: тот же текст и принадлежность этой генерации; её вердикт сохраняется без плашки и запрета отправки, X69),
  ревизия черновика, затем история перечитывается (`recheck`) и другая ревизия — CG-FNEW-HISTORY.
  После `POST /group` очередь уже проверила историю до `ready`. Одна попытка на фана (NF-023). Квитанция или эхо —
  «Уже писали» и черновик очищен. История каждого прохода подтверждает квитанции отправки (`onHistory` → `history`).
- **Своя отправка кнопкой Fansly.** «Открыть и вставить» — навигация с отложенной вставкой текста поля в чат группы
  (окно закрывается); `humanSend`, связанный с этой вставкой, → `fansly.followers.sent` → `registerNativeSend`
  (ручная группа по sha256 текста или группа генерации) с журналом долгов `fansly.send.native` в `send.ts`; фан
  поприветствован для всех. Вставка несёт свой `operationId`: отчёт `op.reportSent` ядра её не регистрирует второй раз.
- **Проверки.** Юнит — `core/src/application/hosts/fansly/newcomers.test.ts` (NF-012…NF-019, NF-023, NF-024, NF-028,
  три допуска, хаб догнал, `groupId ≠ id фана`), `core/src/services/hosts/fansly/{greeting,newcomers,send}.test.ts`
  (NF-034, NF-036, долги регистрации), `testing/src/boards/fansly-newcomers.test.tsx`; e2e — блок P10c
  `suite-fansly-newcomers` (свой текст, один `POST /message` в группу, опека `sent`, «Уже писали»), снимки 13m, 13n.

## 9. Сквозные потоки

### 9.1 Reply со свежестью

1. Клик или клавиша → контроллер дока: `admission('reply', 'generate')` — on, токен действия.
2. Общий контроллер зовёт порт `policy.proof(host, ask)` политики сайта (`HostAppAdapter.ai`, §1.6) →
   `freshness.snapshot(chat, {feature: 'reply', window: 100, withText: true})` → MAIN: ограниченный слив и один
   синхронный шаг → `FanslySnapshot`; затем `policy.preflight(…, snapshot)` до токена.
3. `StartOp {…, target: {conversationRef: groupId, fanRef}, proof: {kind: 'tab-snapshot', …}}` (поля — `policy.fields`)
   → фон: допуск (одна операция на чат, три на вкладку) → запрос к хабу: `conversationRef`, `fanRef`,
   `liveTextContext` (хвост), `coverageCheck` (окно и удалённые) при возможности `coverage-check-v1`, `messageCount` 100.
4. Хаб отвечает кадром `context_v1` с ответом по каждому id окна → `policy.verdict(view, fingerprint)` — чистая функция
   таблицы §3.5 спецификации над тем, что вкладка сохранила от снимка (`policy.fingerprint`) → общий `Result` получает
   готовую модель пометки (`ResultMarkVM`).
5. Ключ операции включает `conversationRef` и отпечаток доказательства; повторно открытый результат показывает свой вердикт.

### 9.2 Hi в чате

Запрос Hi (со `startProof`, если он есть у вкладки, при `hi-start-proof-v1`) → три варианта. Предела по числу
сообщений нет, недоказанное начало не отказ (2026-10-21, §5.8).

### 9.3 Вставка → отправка человеком → `sent`

Вставка (§7.5) пишет запись «наш черновик» (отпечаток, ревизия) → человек жмёт Enter или кнопку → MAIN: доверенный жест,
`loadstart` во время доставки, квитанция ровно `/api/v1/message`, эхо → `fx.sent` → изолированный мир сверяет запись
вставки и `contentDigest` → `op.reportSent` и `ai_acceptance` `sent`.

### 9.4 Приветствие из «Новых»

Проход → строка «можно писать» с доказательством → генерация по доказательству прохода или свой текст → клик «Отправить» →
фон: бронь → маршрут (пейсер, relay) → запись журнала → `dispatch` (AI или ручная группа, без `previewSend`) → надёжная
запись намерения → последняя сверка (синхронно) → `POST /message` → квитанция → эхо из вкладки → `sent` в хаб (§8.6).

### 9.5 Войс

`voice-script` (операция сайта) → варианты → оплата (`voiceNoteCreate`; попытка записана в `storage.session` до запроса) →
статус → MP3 → «Прикрепить» → файл в поле → модалка Fansly → человек «Upload» → вложение → подтверждение.

### 9.6 Обрыв сокета

Новая эпоха → все чаты `unknown` → `t:1` → страница перезапрашивает свежий конец открытого чата → ответ, начатый после `t:1`,
перекрывает наблюдение → `complete`. Остальные чаты восстанавливаются, когда их откроют: их свежий конец страница запросит
заново.

### 9.7 Обновление расширения и первая выдача прав

Регистрации стёрты → фон стартует → синхронизация возвращает их → `executeScript` баннера в открытые вкладки Fansly →
чаттер перезагружает вкладки (или кнопка в popup) → новые документы получают новые скрипты. Старая MAIN-копия до
перезагрузки живёт без партнёра; полнота её вкладки — `unknown`.

## 10. Производительность

### 10.1 Бюджеты и чем они держатся

| Что | Бюджет | Как держим | Где мерим |
|---|---|---|---|
| ChatSpace (все строки §3.2) | не растут | раздельные сборки, срезы, реестр байтов, гейт | size, `archive-check`, гейт байтов |
| MAIN Fansly | ≤ 16 КиБ gzip, ≤ 1 мс | один бандл без зависимостей, без zod; прототип в P3a | size, bundle-timing |
| ранний изолированный Fansly | ≤ 30 КиБ (число — по F3), ≤ 3 мс | адаптер и маршрут, остальное лениво | size, bundle-timing |
| кадр сокета | ≤ 0,1 мс в среднем | три `JSON.parse` кадра ≤ 2 КиБ; печатание и квитанции не идут в мост | `frameParseMs` (HF-13) |
| ответ XHR | ≤ 2 мс на задачу | разбор только путей таблицы; > 64 КиБ — в простое, с пределом | `xhrParseMs` (HF-13) |
| мост | ≤ 1 отправки на вызов слушателя; очередь — предел | `fx.batch`, склейка состояний, `fx.gap` | счётчик |
| снимок | шаг MAIN ≤ 5 мс; клик → готовый запрос — отдельная метрика | ограниченный слив очереди | `snapshotMs`, `snapshotRoundTripMs` (HF-13) |
| память MAIN | ≤ 4 МиБ, тексты ≤ 2 | единый учёт, пределы, калибровка | ускоренный тест, долгий прогон |
| `routeToDockMs` / `insertMs` | p95 ≤ 50 / 100 мс | хост дока переносится, а не создаётся; ленивые слои грузятся один раз | perf-проба |
| вкладка | **+≤ 15 МБ** (FS-PERF-1): рост памяти процесса вкладки после GC, окно 10 минут, та же база, FBuddy включён; 25 МБ — только аварийный порог пробы, а не зелёный результат | без копий текстов в изолированном мире | perf-проба |
| фон | ≤ 30 МБ на профиль (бодрствует, пока Fansly активен) | чанк Fansly только при Fansly; журналы в IndexedDB | `about:memory`, 10 вкладок |
| простой | наблюдение DOM и маршрута — без таймеров и опросов; общий keepalive вкладки 10 с, склейка присутствия и тайм-ауты relay учтены отдельно | молчащие наблюдатели, слушатели на экземплярах и поле | Firefox Profiler |

При превышении бюджета сначала меняется механизм, а не предел.

### 10.2 Наш код на открытом чате в простое

- MAIN: слушатели на экземплярах сокета и XHR срабатывают только на события страницы; захват `keydown`/`click` — дешёвая
  проверка цели.
- Изолированный мир: пять наблюдателей `childList` и наблюдатель класса `<html>` молчат; захват клавиш диспетчером;
  слушатели `input` и композиции — на привязанном поле, а не на документе.
- Таймеров подсистемы наблюдения нет; keepalive вкладки (10 с, `apps/extension/src/composition/tab/runtime.ts:42`) — общий
  с ChatSpace.
- Для сравнения — старое на открытом чате: ≈ 5,5 вызова таймеров в секунду (два опроса адреса по 500 мс, два «пробуждения»
  шапки по 2 с), три наблюдателя на всё дерево разговора, ≈ 14 слушателей документа и окна, сообщение в фон на каждый пинг
  сокета, чтение всего `storage.local` раз в 5 минут (S3 §2.18).

### 10.3 Фон и много вкладок

- Каждое событие `webRequest` сбрасывает таймер сна фона: пока Fansly активен, фон бодрствует, и бюджет 30 МБ считается для
  этого режима.
- Присутствие вкладок: сейчас каждая вкладка шлёт отметку раз в 10 с, при 10 вкладках Fansly это одна отметка в секунду.
  Общий keepalive от одной вкладки-хранителя (видимой или последней) и отчёты здоровья только при изменении — отдельный PR
  P16f после пилота (или до него — с повторным perf и длительным прогоном на итоговом артефакте). Индивидуальные обновления
  присутствия и переподключение каждой вкладки сохраняются.
- Факты звука идут пачкой, а не RPC на каждый факт.

### 10.4 С соседом

Каждый замер и бюджет — в двух условиях: сосед (FBuddy) выключен и включён; база старого — в тех же условиях (S5 §3.8).
Реальная страница чаттера всегда с FBuddy: его наблюдатель документа, пересканирование при фокусе, запись заголовка раз в
10 с, клонирование и разбор каждого ответа API.

## 11. Хаб

### 11.1 Допуски Fansly и ключи чтений

| Платформа | Функция или действие | Флаг страницы | Возможность |
|---|---|---|---|
| Fansly | Reply, Fix, Hi, Ping (генерация) | `drafts` (новый, только Fansly) | Hi: `hi-start-proof-v1` |
| OnlyFans | Reply, Fix, Hi, Ping | без изменений: мастер-выключатель и версия | — |
| Fansly | `voice-script`, `voiceNote*` | `voice` | `voice-notes-v1` |
| Fansly | `fan-notes-fill` | `notesFill` | — |
| Fansly | опека приветствия: `claim`, `renew` | `newcomers` (требования Fansly: `manual-greeting-v1`, без `audience-new-v1`) | `manual-greeting-v1` |
| Fansly | опека: `dispatch` | `newcomers`, **без** `previewSend`; `purpose` только `greeting` | `manual-greeting-v1` |
| Fansly | чтение статуса опеки | разрешено на Fansly (сейчас — только там, где есть отправка из превью) | — |
| Fansly | `release`, `sent`, `failed`, resolve | только право на страницу (как сейчас) | — |
| Fansly | `registerNativeSend` | право на страницу и платформа с опекой (HF-3 добавляет Fansly), `purpose: greeting` | — |
| Fansly | `preview-reply` | нет — 409 | — |
| Fansly | `notes`, `vault`, `registration` | одноимённые флаги | — |

Строку `"*"` Fansly не наследует. Клиент читает флаги страницы (`docs/protocols/hub.md`); новые имена флагов и возможностей
— в `contracts/src/hub/wire.ts` (`CLIENT_FEATURE_FLAG_NAMES`, `CLIENT_HUB_CAPABILITY_NAMES`, `AI_STREAM_CAPABILITIES`);
`CLIENT_FLAG_REQUIREMENTS` (`contracts/src/hub/routes.ts`) — только нужды транспорта клиента (§1.4; с F4 — `{freshText: ['context-v1']}`).

**Ключи чтений по разговору** (F6b, HF-10):

| Маршрут | Ключ |
|---|---|
| рекап, лента архива, транскрипт | `conversationRef` + `fanRef` (проверенная пара) |
| карточка фана, деньги, цель досье, бронь и опека | `fanRef` |
| сохранение досье из генерации | `fanRef` + проверка, что генерация — этой пары (сейчас `generationIsOfFan` требует равенства ссылок, `client-profile-from-generation.ts:113-120`) |

### 11.2 PR хаба

Порядок — по графу схем, обработчиков, SDK и тестовых правил; независимые PR не ждут друг друга. Рекомендуемая очередь: HF-8а,
HF-8д, HF-9, HF-8в, HF-8б, HF-5, HF-4а, HF-3, HF-6, HF-7д0, HF-7а…д, HF-4б, HF-10, HF-12, HF-2, HF-13. У каждого PR вместо
«почему инертен» — **предикат нового поведения**: платформа, вид клиента (узкий токен, ядро без `clientContext`),
возможность, флаг. Реальные формы запросов старого 2.10.1 (обе формы ссылок: `group/fan` и `fan/fan`,
`OLD/src/background/operations.ts:375-395`) заморожены в регрессионных тестах: ответы и промпты до и после каждого PR
совпадают.

| PR | Что | Предикат нового поведения |
|---|---|---|
| HF-8а | точные строковые id на всём пути (≈ 8 мест `Number(ref)`) | рефакторинг; байты промптов OnlyFans не меняются, дайджесты закреплены |
| HF-8д | уровень покрытия Fansly из цепочки движка | Fansly, `context-v1` |
| HF-9 | проверка пары `groupId ↔ fanRef` по `(platform_account_id, platform_conversation_id)`; 409 `conversation_fan_mismatch`; новая пара — `pair: unverified` | Fansly, ядро без `clientContext` (старое с `clientContext` не трогает) |
| HF-8в | поле `coverageCheck` (≤ 60 id обоих направлений + удалённые) и ответ по каждому id; предел поиска поднять с 100 | возможность `coverage-check-v1` |
| HF-8б | свежий текст Fansly; ветка `dm_live_messages` в поиске свежего текста (удаления и чужие группы, которые знает только сокет) | Fansly, флаг `freshText` |
| HF-5 | Hi: `startProof` v1, `personalMessageCount` и `fanAvatarUrl` верхнего уровня (FX-018; та же `fanslyAvatarUrlSchema`, что у `clientContext.fanAvatarUrl`; до провайдера идёт как изображение, хаб её никогда не скачивает); проверка id окна, начала (противоречие со свидетелем начала и известной историей; удалённая историческая строка противоречием не считается) и порога; отказ `history_unproven` / `too_many_personal` | `hi-greeting`, Fansly, возможность `hi-start-proof-v1`, ядро без `clientContext` |
| HF-4а | личность войса: `conversationRef = groupId`, `fanRef`, проверка пары; старый формат работает (проверено на старой форме) | новое поле `fanRef` в создании озвучки |
| HF-3 | ручная группа (`manual:<sha256>` без миграции); допуски §11.1 — матрица `(платформа, purpose, действие)`; лимит приветствий по назначению (`greeting` ≥ 30 в минуту; у старого пик 29); доказательство отказа HTTP. Пока Fansly отказан проверкой платформы, HF-3 проверяет схемы и переходы; полный сценарий на Fansly — в HF-2 | Fansly, `manual-greeting-v1` |
| HF-6 | глубина 5000 одной настройкой на обе платформы: значение `5000` в перечне `aiTranscriptDeepMaxRows` (сейчас `1500`, `3000`; `config-registry.ts:307`), Fansly в `mayReadDeepTranscript`, путь `live_union` передаёт `maxRows`, тело `messageCount ≤ 5000`, глубина `fan-notes-fill` — явным правилом, не меньше 3000 (сейчас глубоко читает только полный `fan-summary`, `ai-transcript-depth.ts:75`); старый путь `clientContext` (старое шлёт свою историю до 3000) не меняется. Паритет в день перехода: настройка на проде поднята до 3000 (2026-10-13, X37), Fansly читает её после HF-6. X34: 5000 сообщений помещаются в окно модели Recap (подсчёт токенов на фикстуре из 5000 сообщений с системной частью и запасом на ответ) и цена названа | настройка (на проде 3000 с 2026-10-13 — переопределение, X37; до этого действовало 1500 по умолчанию) и `context-v1` |
| HF-7д0 | признаки автоматики в архиве: `type`, `correlationId` с признаком присутствия в материальной голове (`sync-pull.ts:906-936` их не сохраняет), протянуть до `ArchiveMessageRow` (`message-archive.ts:1455-1488`); миграция вперёд, если нужна; старые строки — «неизвестно» или ограниченный replay сохранённых наблюдений. Живой слой их уже хранит (`schema.ts:2051-2052`) | только данные |
| HF-7а…д | паритет контекста: подписи медиа из `media_metadata`, профиль (имя по правилу старого, сохранённое имя из `page_alias`, username, био при гидрации; аватар — не из хаба: клиент берёт его из данных страницы, §15.1 п. 4), PPV из `media_orders`, траты и подписка, пометки автоматики по карте происхождения (архив и `live_union`), `transcriptCoverage` из цепочки; эталон — через настоящий canonicalizer и чтение из БД | Fansly, ядро без `clientContext` |
| HF-4б | войсы в узком токене, флаг `voice`, возможность `voice-notes-v1`, доступность в bootstrap | флаг выключен |
| HF-10 | рекап и лента — `conversationRef` + `fanRef` (§11.1); сохранение досье из генерации проверяет принадлежность паре | возможность `conversation-recaps-v1` |
| HF-12 | узкий токен: Reply, Fix, Hi, Ping на Fansly — под флагом `drafts`; `voice-script` → `voice`; `fan-notes-fill` → `notesFill`; OnlyFans без изменений | Fansly, узкий токен |
| HF-2 | Fansly в требованиях по платформам; флаги Fansly (`drafts`, `voice`, `notes`, `notesFill`, `vault`, `registration`); полный сценарий опеки приветствия на Fansly (claim → dispatch → sent при `previewSend = false`) через штатный допуск | Fansly читает `flag_off`, пока владелец не поставит строки |
| HF-13 | метрики Fansly в реестре `client_health`: имена и границы корзин (только дополнение) | новые имена |

Затем: выкладка; «SDK для тестов» после каждой схемы; «SDK для выпуска» — из выложенного коммита; регистрация SDK
расширения в реестре замороженных SDK хаба (строки расширения там нет, S4); флаги владельца на страницах пилота. HF-1
(личность страниц) проверен, кода нет. HF-11 (клавиша заметок) не нужен: на Fansly клиент схемы — `fansly`.

Клиент шлёт новые поля только при объявленных возможностях (`coverage-check-v1`, `hi-start-proof-v1`, `manual-greeting-v1`,
`voice-notes-v1`, `conversation-recaps-v1`) и со своими токенами `x-kernel-ai-capabilities`: тело запроса строгое, и
старый хаб ответил бы 400. Без возможности зависимая функция показывает «хаб пока не умеет». Новые поля входят в тест
предела тела.

## 12. Контракты 1.15.0 (добавочно, `contract-change:`)

| Где | Что |
|---|---|
| `hosts.ts` (новый) | `HOST_PLATFORM`, `HOST_KINDS` — рантайм-таблица сайтов (вид → платформа), лёгкая, без zod; адреса и поля сборки — в реестре хостов приложения (§1.2, F2), не в контрактах |
| `ids.ts` | пара хост↔платформа — из `HOST_PLATFORM`, а не `chatspace ⇔ onlyfans` в refine |
| `features/{types,common,chatspace,fansly}.ts` (новые) | манифест фич (§1.4): общее и по файлу на сайт, требования по действиям; срез — графом модулей при сборке; `HotkeyActionId` — строковое объединение |
| `host.ts` | `RouteState.conversationRef?`, `conversationKind?: 'direct' \| 'group'` (проверка `conversationFits`: только маршрут чата, вид — с разговором, у группы `chat` = null, на OnlyFans разговор = фан); `NavigationIntent.target.conversationRef?` (только у цели-чата); `HostContractReport` — разбор по `host`: нет `host` или `'chatspace'` → прежняя полная схема `anchors`; `'fansly-web'` → обязательный блок `extensions['fansly-web']` с полным набором якорей и возможностей Fansly; `HostPort.freshness?`, `HostPort.fansly?`; `ChatWindow.fanScript?`, `newestAt?` |
| `fansly.ts` (новый, P4a2) | `FanslySnapshot` (с `fanAvatarUrl?` для Hi, FX-018), `StartProofV1`, `FanslyPagePort` (тип), `FanslyAnchorId`, `FanslyCapability`, пределы наблюдения, причины полноты, порядок id; только подпуть |
| `hi-start-proof.ts` (новый, P4b4) | общие проводные схемы `StartProofV1Schema`, аватара и пределы доказательства, вынесенные из `fansly.ts`: `ops.ts` и `hub/ai.ts` не импортируют модуль сайта. `fansly.ts` сохраняет прежние экспорты через этот модуль; корень их не реэкспортирует |
| `fansly-host.ts` (новый, P4b1) | `FanslyHostPort` — `HostPort` с типами членов сайта; `FANSLY_CONTRACT` (ожидаемый набор отчёта); строгая ветка блока `FanslyContractBlockSchema`, `FanslyContractReportSchema`; только подпуть (§7.7, §7.12) |
| `bridge-fansly.ts`, `bridge-messages-fansly.ts` (новые, P4a2) | реестр моста Fansly (§6), конверт `fx.batch`, `fx.ack`, `fx.gap`, кредиты и пределы кадров; только подпути: корень `@cg/contracts` модули сайта не реэкспортирует |
| `ops.ts` | `StartOp.startProof?: StartProofV1`, `personalMessageCount?`, `fanAvatarUrl?` и те же поля в `AiStartFields` политики сайта (P4b4): только Hi на Fansly; `groupId` равен разговору цели, счёт при доказательстве равен `personalCount`; отсутствие доказательства не подменяется нулём. `StartOp.proof?: CoverageProof` (снимок вкладки или доказательство прохода; хвост внутри); `checkpoint` не трогаем; `ServedContext.coverageCheck?`; новые причины `stale`; операции сайта — объединение на уровне типов. P4b1: доказательство — общая форма без имени сайта (`tab-snapshot` / `pass`; разговор цели, полнота, окно ≤ 60, известные id фана, удалённые ≤ 60, хвост, `truncated`), рядом с `fresh` и `checkpoint` не ходит; ответы читаются по таблице, общей с хабом (`COVERAGE_CHECK_CLASSES`, фикстура — копия матрицы хаба байт в байт), `narrowCoverageCheck`, `coverageCheckVerdict`; причины `unverified`, `window-miss`, `deleted-served`; ключ запроса — с `proofDigest` (`core/src/domain/ops/identity.ts`); P4b3: операции сайта — объединение типов `SiteStartOp`, `SiteOpResult` (`AnyStartOp`, `AnyOpResult`) рядом с `SiteOpId`, `OpFeature` в `features.ts`, без значений: общие схемы (`StartOpSchema`, `OpViewSchema`) остаются закрытыми |
| `send-fansly.ts` (новый, P4c) | машина состояний HTTP-отправки (§8.6) данными и `isFanslySendStep`; журнал `fansly.send.journal` (только id; свой ключ рядом с `send.journal`), перезапуск и отчёты опеке; запрос приветствия «Новых» (`fansly.followers.send`: текст поля, его ревизия, `historyRevision`, вид допуска, действие человека) и вид попытки; ручная группа и тело брони Fansly — подмножество тела хаба HF-3; последняя сверка `fanslyFinalCheck`, квитанция `POST /message`; только подпуть |
| `hub/claim-body.ts` (новый, P4c) | только типы: тело брони хаба после HF-3 (`HubClaimBody`, `HubClaimOp`, `ManualClaimGroup`) — общему коду (фасаду) есть чем его назвать. Отдельно от `hub/newcomers.ts`: любая правка там, даже тип или комментарий, переименовывает идентификаторы в минифицированной пробе реестра запросов вкладки, и её gzip сдвигается на байты |
| `tab-protocol.ts` | `TypeSchema` — до двух точек; `RequestSpec.hosts?` и `senderAllowed` (правила `from`, `pages`, `hosts` для любого реестра); вид отправителя `relay`, порт `cg-relay`. В общем реестре `hosts: ['chatspace']` — у X8 и «Новых» хаба (P4a3) |
| `tab-messages-fansly.ts` (новый) | `fansly.followers.*`, `fansly.voice.*`, `fansly.vault.*`, `fansly.notes.*`, `fansly.relay.*` — разбираются в чанке `bg/fansly`; ядро фона проверяет отправителя, сессию, сайт и конверт и отдаёт тело подключённому реестру сайта (`BackgroundRpc.site`, `platform/rpc-background.ts`; подключает модуль через порт кита `site`, P13b, §7.21). Своя ошибка сайта — в теле ответа (`CgAnyErrorWire`), в конверте — только общие коды |
| `vault-fansly.ts` (P13b) | модель панели vault (`VaultPanelVM`), её действия и клиент, ключи текстов `fansly.vault.*` — только типы и списки, ничего не пересекает границу миров (§7.21) |
| `settings.ts`, `settings-ext.ts` (новый, P4a3) | v1 **не меняется** (`deep` ≤ 3000, фикстура `deep: 3001` по-прежнему недопустима, `contracts/test/fixtures/schemas.ts:315`). Новый ключ `STORAGE_KEYS.settingsExt = 'settings.ext'` со своей версией — всё, чего v1 выразить не может: `{v: 1, hosts: {'fansly-web'?: {enabled, viaTab, notesView, sound: {messagesTone, subscribersTone}}}, windows: {deep?: 3001…5000}}`. Схема ключа — в отдельном модуле `settings-ext.ts` (только подпуть; P4a3): в `settings.ts` она легла бы в пробу реестра запросов вкладки и в бандлы ChatSpace. Хранится только выбранное человеком, запись меняет лишь названные патчем поля. Глубина берётся `windows.deep` из него, если есть, иначе из v1, и не выше `limits.deepMax`. У каждого поля один владелец; импорт идемпотентный, значение по умолчанию не затирает сохранённое. Старые сборки ключ не знают и не трогают: их ремонт v1 выбрасывает неизвестные поля только внутри `settings` (`core/src/domain/settings/repair.ts`) |
| `limits.ts` | три предела: на проводе — `window` в `StartOp` и `messageCount` в теле хаба ≤ 5000 (недопустимые фикстуры — 5001 вместо нынешних 3001, `schemas.ts:648`, `hub.ts:594`); настройка — v1 ≤ 3000 и `windows.deep` ≤ 5000 в `settings.ext`; допуск — по `limits.deepMax` из bootstrap. Тест: 3001 не уходит, пока `deepMax < 5000` (значения HF-6 — 1500/3000/5000). P4b2: `planStart.extendedWindows?` принимает окно из `settings.ext`, разовый `options.window` приоритетнее; ограничение в планировщике и повторно в фоне. Передача из приложения Fansly — P8c, интерфейс — P14b1 |
| `hub/ai.ts`, `hub/wire.ts`, `hub/routes.ts` | `HUB_AI_FEATURES` += `voice-script`, `fan-notes-fill`; новые флаги и возможности (§11); новые поля тела — под возможностями; в `CLIENT_FLAG_REQUIREMENTS` — только нужды транспорта клиента (§1.4). P4b3: флаги Fansly — в `CLIENT_FEATURE_FLAG_NAMES`, `manual-greeting-v1` и `voice-notes-v1` — в `CLIENT_HUB_CAPABILITY_NAMES` (не в заголовке AI), причина `lane_off` (последняя в порядке хаба); тело — `noteFields` (только метки анкеты; с 1.16.0 `noteValues` — только пустые, по строке на метку, X43); зеркало запроса повторяет правила обработчика хаба для двух функций (страница Fansly и фан, черновик у скрипта, метки у заполнения) |
| `ops-fansly.ts` (новый, P4b3) | операции среза Fansly: `FANSLY_OPS`, схемы старта (`VoiceScriptStartSchema`, `NotesFillStartSchema`) и результата (`voice-script` — текст скрипта, `note-fields` — метки и значения), данные драйвера `FANSLY_OP_DRIVERS` (функция хаба, запись манифеста, тип результата, тайм-ауты); дают ровно типы общего `ops.ts`; только подпуть |
| `hub/ai.ts`, `hub/wire.ts` (P4b4, HF-5) | тело `hi-greeting`: `startProof?: StartProofV1`, `personalMessageCount?` и `fanAvatarUrl?`; только Fansly, без `clientContext`, под `hi-start-proof-v1` (bootstrap и заголовок). `groupId` = `conversationRef`, необязательный счёт = `personalCount`; аватар — `^https://[a-z0-9-]+\.fansly\.com/`, ≤ 4096, как у старого `clientContext.fanAvatarUrl`, до провайдера идёт как изображение, хаб её никогда не скачивает (FX-018). Поля учтены в тесте предела тела. Матрица HF-5 скопирована байт в байт, sha256 закреплён; все доказательства сверяются с SDK. ChatSpace полей и заголовка не шлёт |
| `telemetry.ts` | окно на (хост, сборка), хост в id отчёта; метрики HF-13 |
| `errors-fansly.ts` (новый) + приложение А `docs/architecture.md` | `CG-FAN-*`, `CG-NOTE-*`, `CG-VOICE-*`, `CG-VAULT-*`, `CG-FNEW-*` (34, P4a3), тексты — каталоги Fansly `core/src/domain/hosts/fansly/i18n`; ответы хаба о войсах → коды Fansly. `conversation_fan_mismatch` (HF-9) — общий CG-CONTEXT-CHANGED в `hub/error-map.ts`: путь AI и вид операции общие, код Fansly по ним не прошёл бы |
| `vm/dock.ts` | `DockVM.chips`; строковые объединения `DockChipGroup`, `DockIconId` (их отображение и полноту держит `ui/kit`) |
| `vm/selectors.ts` | поверхность `header-slot`, панели Fansly |

Схемы ChatSpace и их фикстуры не меняются, кроме решённого выше: нынешние недопустимые фикстуры 3001 на проводе становятся
5001. Отрицательные фикстуры отчёта контракта: ChatSpace без одного и без всех якорей — отказ; Fansly без блока или без
обязательного якоря — не зелёный; прежний полный отчёт без `host` — принят. Приёмка отката настроек: новая сборка пишет →
старая читает и правит свои настройки (смена темы) → новая читает: настройки Fansly, глубина и регистрация скриптов
сохранились (на настоящем владельце хранилища, а не только разбором).

## 13. Тестовая инфраструктура

- **`TestHostConfig`** (в реестре хостов, только тестовая сборка): адреса страницы, API и сокета, фильтры `webRequest`,
  relay, поддельный хаб, манифест, автоматическая выдача и отзыв прав (механизм доказывает P6a). Сборка выпуска проверяет,
  что подмен и обходов loopback в ней нет. **Сделано в P6a:** у каждого стенда своё loopback-имя (`CHATSPACE_STAND_MATCHES`
  — `127.0.0.1`, `FANSLY_STAND_MATCHES` — `localhost`, `hosts/runtime/index.ts`); стенд опционального сайта и в тестовой
  сборке опционален — до записи Fansly (P7a0) тестовая сборка несла его права отдельно (`FANSLY_STAND_PERMISSIONS`,
  `pendingStandsOf`); с P7a0 их несёт запись Fansly: `optional_host_permissions` — адреса Fansly и `http://localhost/*`,
  `optional_permissions: ["webRequest"]`, при установке не выдано ничего. Скрипты Fansly на стенде — §4 (их регистрирует
  e2e до P9a); первый спек с расширением на стенде — `suite-fansly-site.e2e.ts` (P7a0: оба скрипта на `document_start`,
  рукопожатие host-kit через схемы `lazy/fansly`, рядом с соседом в `off` и `after`, WAR по сайту, тайминги §3.1). Выдача и отзыв без человека — `packages/testing/e2e/support/permissions.ts`: хранилище прав
  Firefox (`ExtensionPermissions` через chrome-контекст WebDriver, как переключатель менеджера дополнений; `onAdded`/
  `onRemoved` приходят) и путь человека — `permissions.request` в доверенном клике с отвеченным вопросом
  (`extensions.webextOptionalPermissionPrompts`), `permissions.remove` со страницы (`fansly-stand-permissions.e2e.ts`).
- **Стенд Fansly** — `packages/testing/fixture-fansly/`: наше Angular-подобное приложение по структуре живого DOM, без кода
  Fansly, + `fixture-fansly.vite.config.ts` → `.cache/fixture-fansly`. У стенда **свой loopback-хост** (`localhost`; у
  ChatSpace — `127.0.0.1`): адрес, который подходит двум хостам, фон отвергает (S1b G-10); сервер стенда отвечает только под
  этим именем (421). Стенд повторяет: пересоздание контейнера, поля и блока контакта при смене чата; блок контакта по числу
  участников и ветки поля (правила ЛС, запись голоса) без смены адреса, плюс пересоздание поля по команде; галерею; модалку
  загрузки и `app-account-media-create-template`; `body.modal-opened`; строку «печатает»; правила низа 1 и 350 px и
  `scrollTop = 0`; виртуальный инбокс; мини-чат; тему; метки старого. Список с источником каждого поведения — шапка
  `fixture-fansly/src/main.ts`; управление тестами — `window.__fanslyStand` (`src/protocol.ts`). Свои запросы стенд делает
  через интерфейс `backend.ts`: без сервера (DOM-тесты) отвечает сама из своего мира, со стендом — настоящими XHR и
  сокетом к поддельному Fansly (P6b, `http.ts`, `xhr-backend.ts`, `socket.ts`, `live.ts`).
- **Поддельный Fansly** — `src/fake-fansly/{api,socket,data,proxy,journal}.ts`. Его API — на loopback-адресе
  (`localhost`, `127.0.0.1`) или с TLS: CSP фона MV3 по умолчанию несёт `upgrade-insecure-requests`, и `fetch` фона на
  `http://` другого имени уходит на `https` и падает (P3a). Состав:
  - XHR-API: `ngsw-bypass`, `responseType: 'text'`, конверт, 429, `success: false`;
  - сокет `{t, d}`: эпохи, `t:1`, пинг `"p"`, события всех чатов (5/1, 5/10 с каскадом, 4/2, 5/22, 3/2), пакеты `t:10001`,
    повреждённые кадры;
  - журнал по происхождению вызова: «только список FS-NET-1» и «ни одного `/message/ack` от нас» проверяются **на
    сервере** — ловушка сети не видит запросов фона к loopback.

  **Сделано в P6b.** Три origin на одном loopback-имени `localhost`, как три хоста сайта: страница стенда, API
  (`http://localhost:<порт>/api/v1/…`) и сокет (`ws://localhost:<порт>?v=3`); адреса и синтетический токен сессии
  сервер стенда пишет в `<meta>` отдаваемой страницы (`fixture-fansly/src/server-protocol.ts`). Мир сервера — тот же
  синтетический мир страницы (те же id; id сообщения — snowflake своего времени), плюс подписчики, заметки,
  автоматические тексты и альбомы (`data.ts`). Формы ответов и кадров с источником каждой — `fixture-fansly/src/wire.ts`.
  Происхождение вызова сервер видит так: страница — по `Origin` страницы стенда; **наш** — без `Origin` (так спрашивает
  страница расширения с правом на хост: фон и кадр relay), соседу P6d выдаётся свой токен (`session.issue`), управление —
  по своему заголовку. Нарушения нашего вызова: путь вне FS-NET-1, `POST /message/ack`, адрес без `ngsw-bypass=true`,
  cookie (`credentials` не `omit`), свой сокет. Прокси (`proxy.ts`) — HTTP-прокси на `127.0.0.1`, который пересылает
  только на имена поддельного Fansly (и страницу стенда) через отдельную «дверь за прокси»: вызов через него журнал
  помечает `via: 'proxy'`; как Firefox направляет в него одну вкладку (копия решения Multi-Account Containers) — дело
  `suite-fansly-relay` (P9c). Управление тестов — команды `FakeFanslyCommand` (сообщение, рассылка, удаление,
  квитанция, печатание, подписчик, участники, сырые кадры и пакеты, закрытие и «зависание» сокета, исходы API: 429 с
  `Retry-After`, `success: false`, задержка, обрыв, не-JSON — вместо запроса или после его эффекта), в процессе и по
  HTTP (`fake-fansly/client.ts`; в e2e — `fakeFansly()` в `e2e/support/fansly-stand.ts`). Сокет подтверждает сессию
  через 100 мс после запроса страницы: при загрузке первый свежий конец открытого чата начинается до `t:1`, второй —
  после, как на сайте (S2 Q1.7).
- **Сосед** — `src/fake-fansly/neighbor/`: эмуляция FBuddy по S5 §6. Режимы `off`, `after` (по умолчанию), `before`,
  `reinject`, `legacy`; флаги `+guard`, `panel=desktop|mobile|off`, `generic` (чужой Proxy над XHR и WebSocket — проверка
  устойчивости); 11 утверждений e2e; чужие запросы с 429.

  **Сделано в P6d.** Сосед — один классический скрипт `neighbor.js` (сборка `fansly-neighbor.vite.config.ts` →
  `.cache/fansly-neighbor`, входит в `build:stand`). Сервер стенда ставит его первым в `<head>` страницы, если тест
  попросил: `?stand-neighbor=<режим>[,флаги]` в адресе или умолчание стенда (`POST /__stand/neighbor` с заголовком
  управления; в e2e — `setFanslyNeighbor`, `openWithNeighbor`, `callNeighbor` из `e2e/support/fansly-neighbor.ts`). Этот
  загрузочный скрипт играет MAIN-скрипт FBuddy (`Map.prototype` до реестра видов Angular — стенд регистрирует корневой
  вид, `ng.ts registerView`) и его изолированный мир; части для страницы — мост (`script#fbuddy-window-bridge-script`
  остаётся), хук сети и фильтр слов — он вставляет `<script src>` того же файла, как FBuddy. Время хуков: `load` — сразу,
  двумя загрузками (гонка с первым запросом страницы, как в поле), `first-xhr` — после первого ответа API страницы,
  `before` — в первый момент страницы (позднюю установку нашего MAIN делает обвязка P7a). Свои запросы сосед делает
  нетронутым `fetch` с токеном, выданным ему (`session.issue`): журнал поддельного Fansly пишет их `neighbour`, 429
  можно назначить только ему (`{route, caller: 'neighbour', outcome}`); для `webRequest` они неотличимы от страницы, как
  у настоящего соседа MV3 (P3a). Управление тестов — `window.__fanslyNeighbor` (`neighbor/protocol.ts`): состояние, журнал
  ответов, которые видел хук (без тел — свёртка), свои запросы, тосты, `reinject`, `pollNow`, `writeNote`. Без нашего
  расширения на странице `fansly-stand-neighbor.e2e.ts` фиксирует эталон: в `after` запросы и результаты страницы те же,
  что в `off`, а хук видел каждый запрос страницы. Сравнение журналов — только между моментами покоя страницы:
  `window.__fanslyStand.idle()` (сокет подтверждён, ни одного запроса в пути, чтение непрочитанных окончено, ни одна
  отметка не ждёт и не уходит; в e2e — `waitForFanslyStandIdle`). Страница шлёт отметки позже и пачками по 25 через
  200 мс — на старте одних отметок доставки 60, три вызова, — поэтому окно журнала, отрезанное паузой, каждый раз
  режет эту серию в другом месте. Отметки сравниваются по тому, ЧТО отмечено: журнал поддельного Fansly хранит у
  `message.ack` вид отметки и id сообщений (`detail.ackType`, `detail.messageIds`), число вызовов — не поведение. Не воспроизведено: сокеты FBuddy (wsv3 с авточтением, чат стримов —
  в его изолированном мире, нашему тапу их не видно), запросы к fbuddy.net (слова организации — из настроек соседа,
  журнал сообщений только считается), значок кошелька (на стенде нет `app-wallet-balance`), меню инбокса (по умолчанию
  выключено), выбор панели по ширине окна (её задаёт флаг `panel`), опрос баланса раз в 60 с.
- **Поддельный хаб** — страницы Fansly с 18-значными id (> 2^53), `groupId ≠ fanId`, флаги и требования по платформам
  (HF-2), правила по возможностям: HF-8, HF-9 (P6c1), HF-5 (P6c2), опека HF-3 (P6c3), HF-4а и операции сайта (P6c4);
  `aiNameFan` метит черновик по `conversationRef`; тела проверяются схемой вендоренного SDK (`fake-hub/ai-rules.ts`).

  **Сделано в P6c1** (по хабу `bd3eec06`). Страница Fansly поддельного хаба — создатель стенда Fansly, её чаты — чаты
  стенда (`WORLD.fansly` в `scenarios/hub/world.ts`; тест держит их равными `fixture-fansly/src/data.ts`): id — строки
  из 18 цифр больше 2^53, группа никогда не равна фану; старый аккаунт (17 цифр) — страница, перепривязанная командой
  `pageAccount`. Таблица хаба «что нужно флагу на платформе» — `HUB_FEATURE_REQUIREMENTS` (`scenarios/hub/http.ts`,
  копия `client-features.ts`); это единственный источник требований: `HUB_FEATURE_CAPABILITIES` и `existsOnOnlyFans`
  выводятся из его столбца OnlyFans. После P4b3/P4b4 имена всех флагов и возможностей берутся из контрактов
  (`CLIENT_FEATURE_FLAG_NAMES`, `CLIENT_HUB_CAPABILITY_NAMES`); отдельные словари fake hub удалены, сверка с SDK
  сохранена. Каждая страница перечисляет
  все флаги (`listedFlagsOn` удалён). После HF-15 (хаб PR #617, выложенный `29708c44d010`, 2026-10-15) главный
  выключатель проверяется **перед** платформой: при master off каждая фича каждой страницы — `disabled`.
  Тот же порядок у маршрутов страницы, AI узкого токена и допуска новой отправки; повтор принятой отправки
  остаётся перед выключателями, регистрация доказанной нативной отправки не зависит от них. `pageBlanketReason`
  уже читает новый ответ и сохраняет совместимость с прежним порядком (P4b3). Страница Fansly включается только своей строкой
  (`fanslyPageFlags`): строка `"*"` до неё не
  доходит, без строки каждый её флаг — `flag_off`, как на проде; флаги, которых у Fansly нет, — `platform_unsupported`.
  `voice` идёт по полосе войсов: `lane_off` на страницах из `voiceLaneOff`. Привязка хоста OnlyMonster страницу Fansly не
  связывает. Маршруты: чтения Fansly ждут её строку, список «Новых» хаба и статистика на Fansly —
  `platform_unsupported`. Переключатель AI узкого токена — по платформе тела: на Fansly Reply, Fix, Hi, Ping — за `drafts`,
  Help — `platform_unsupported`; тело с чужой платформой — 404; Coach и короткий Recap на Fansly без `fanRef` — 400. Пара
  HF-9: захват страницы (`thread`; по умолчанию три чата мира) решает и для генерации, и для чтений по разговору: группа
  другого фана — 409 `conversation_fan_mismatch` до любых затрат, незахваченная — `pair: unverified` в кадре. Транскрипт
  генерации Fansly — архив группы, а не фана. Проверка окна HF-8в: `resolveCoverageCheck` — построчный перенос функции
  хаба; разговор задаётся целиком (`archiveConversation`: прочитанное окно, `held` рядом с ним, `deleted`,
  `lookupFails`); тест прогоняет все `hubCases` общей матрицы через SDK (ответ и вердикт клиента) и все
  `invalidRequests` (400); хаб без `coverage-check-v1` отвечает на поле 400. Опека Fansly (HF-3) — P6c3 ниже, правила Hi
  (HF-5) — P6c2, войсы, заметки и глубина — P6c4 ниже.

  **Сделано в P6c2** (HF-5, хаб `bd3eec065`, #600; §11.2, FS-AI-2). `ai-rules.ts` повторяет проверки полей
  `startProof`, `personalMessageCount`, `fanAvatarUrl` с причинами `start_proof_not_allowed`, `capability_required`,
  `start_proof_mismatch`. На Fansly Hi с заголовком `hi-start-proof-v1` решает доказательство: без него —
  `gate_hi_greeting_limit / history_unproven` до чтения контекста; противоречие с окном запроса или живой историей
  хаба — та же причина; затем > 10 личных — `too_many_personal`. Архив вне окна (`held` и сообщения за `messageCount`)
  тоже проверяется, удалённые и чужие разговоры/страницы не мешают. Ошибка чтения (`lookupFails`) — 500 до затрат.
  В fake проверка всех живых ref архива эквивалентна проверке самого старого ref у хаба. Без заголовка остаётся
  прежний порог по сообщениям; хаб без возможности отвергает новые поля и игнорирует будущий токен заголовка.
  Аватар попадает в `images` debug-кадра, доказательство — в `contextManifest.hiStartProof` только счётчиками;
  URL не скачивается. `hi-start-proof.test.ts` прогоняет через SDK все 57 случаев матрицы P4b4
  (`proofs`, `shapeCases`, `gateCases`), включая три сценария §5.8. Клиентский сценарий Hi на Fansly — P8c,
  в текущем P7a0 ещё нет этой поверхности. Контракты и закрепы ChatSpace не меняются; порядок HF-15 не переносится.

  **Сделано в P6c3.** Опека HF-3 (#582) с допусками после HF-2 (#606), по выложенному `bd3eec065`:
  таблица в `fake-hub/claims.ts` допускает на Fansly только приветствие (AI или ручное), `dispatch` — под
  `newcomers`, без `previewSend`. Статус доступен без флагов функций; `registerNativeSend` — без выключателей,
  `release`/`sent`/`failed` завершаются и после выключения. `preview-reply` на Fansly — 409, ручная группа на
  OnlyFans — 409. Ручная группа из P4c хранится и возвращается как `manual:<sha256>`, вариант 0, одна часть;
  проверка `routing.ts` расширяет только поддельный сервер, общая схема ChatSpace не меняется. HTTP-обвязка
  по-прежнему проверяет тела настоящей схемой SDK. Лимит Fansly — 30 приветствий в минуту на человека, отдельно
  от шести отправок OnlyFans (приветствия и ответы вместе); повторы и нативные регистрации не занимают место.
  Bootstrap объявляет `greetingSendPerMinute`, клиент это поле не потребляет (P4c). `fansly-claims.test.ts`
  проверяет через SDK ручной и AI-пути, гонки, повтор только на той же странице и для того же фана,
  позднее доказательство, отказ без доказательства HTTP,
  лимиты, точные id и матрицу допусков. Прежние тесты ChatSpace сохранены; устаревший тест общего запрета
  Fansly заменён этой матрицей. Порядок платформы и мастер-выключателя оставлен выложенным, HF-15 не перенесён.
  UI приветствий Fansly ещё не подключён (P9d/P10c); браузерная проверка этой границы пока — существующие
  сценарии опеки ChatSpace.

  **Сделано в P6c4** (тот же выложенный `bd3eec065`, хаб #592, #603, #583; FS-VOI-1/3, FS-NOTE-6, FS-AI-1).
  `voice-script` требует черновик и фана, проверяет пару группы и фана до расхода квоты. `voiceNoteCreate` проверяет
  завершённый и не усечённый скрипт того же пользователя, страницы, группы и фана, затем заново пару: захват мог
  измениться после генерации. Без `fanRef` сохраняется старое правило fan/fan без повторной проверки пары. Повтор с тем
  же `clientRequestId` и каноническим запросом возвращает ту же попытку; `fanRef` не входит в замороженный хеш хаба.
  Три маршрута войсов проверяют флаг `voice`, возможность `voice-notes-v1`, доступ и версию узкого токена, включая
  повторы; полный токен проходит без клиентского флага. `voiceLaneOff` моделирует выключатель расходов линии: bootstrap
  показывает `lane_off`, новый скрипт/рендер отказывает своим кодом, уже принятый рендер остаётся читаемым и повторяемым.
  Войс синтетический: создание отвечает `202 queued`, статус остаётся `queued`, аудио ещё не готово (`404`); провайдера,
  бюджета озвучки и синтеза здесь нет. Маршруты пока только в тестовом хабе (`voice.ts`), перед клиентской службой P12b2;
  требуют внедрённых `routeSchemas` SDK, проверяют ими вход и ответ. Общие контракты/фасад не расширялись.
  `fan-notes-fill` требует названия полей и фана, повторяет изоляцию полей обработчика, проверяет `notesFill`, пару и
  наличие истории; ответ — синтетические строки `Label: value`. Значения заметок клиент по-прежнему не отправляет.
  Глубина задаётся существующей командой `config`, например `patch: { limits: { deepMax: 5000 } }`: допустимы только
  1500/3000/5000. Хаб **не отказывает** запросу выше настройки: схема принимает `messageCount ≤ 5000`, читатель сокращает
  окно. С `context-v1` полный Recap читает до `deepMax` на обеих платформах, notes fill — до `max(3000, deepMax)`;
  остальные функции/клиент без `context-v1` — до 1500, короткий Recap — до 300. Меньшее окно клиента сохраняется.
  `context_v1`, проверка покрытия и сохранённая глубина рекапа отражают реально прочитанное окно. Маркер `aiNameFan`
  ставится по `conversationRef` у каждой части/варианта черновика, в том числе войса: две группы одного фана различимы.
  Проверки проходят через SDK; Fansly-поверхностей операций пока нет (P8c/P11c/P12 впереди). После выкладки HF-15
  fake hub повторяет его порядок: master перед `platform_unsupported` (см. P6c1 выше).
- **Проверка жеста** — на geckodriver (драйвер нашего e2e) с доверенными кликом и Enter; синтетический Enter из JS прячет
  проблему микрозадач.
- **База старого** (P3d) — тестовая сборка старого с адресами стенда (подмена при сборке), в том же headless Firefox, со
  звуками включёнными, с заметками в обоих видах, с соседом и без.
- **Perf** — `e2e/perf/fansly-perf-probe.e2e.ts`: 10 вкладок Fansly + ChatSpace, 100 переключений, 20 циклов оверлея,
  несколько ответов по 115 КБ перед снимком, медленный потребитель моста, 300+ чатов, сосед включён и выключен.
- **e2e и платный CI** — сюиты помечены сайтом для быстрого локального цикла и учёта цены; перед Ready — полный `pnpm e2e`
  (`AGENTS.md`), дымовой набор его не заменяет.

## 14. Приватность и безопасность

- Копии текста — по таблице FS-PRIV-1, плюс: `StartMemo.start` удаляется на обоих сайтах (держал весь `StartOp` с хвостом
  30 минут, а читается только `split`, S1b §2.1). Язык фана и отставание архива на Fansly считаются по метаданным (MAIN
  отдаёт `fanScript`), копии хвоста в изолированном мире нет.
- На диск — никаких текстов переписки: журналы отправок и прохода — только id; доказательство прохода — id; черновик
  приветствия — общий механизм «Новых»: живёт до отправки или сброса, не дольше 7 дней (решение X47; было 24 ч). Это
  текст самого чаттера, не копия переписки; пределы 100 черновиков и 1 МиБ.
- Заголовки сессии — в памяти и `storage.session`; в логи и `client_health` не попадают (LG-026).
- Факты о FBuddy для владельца (S5 §2.8):
  - при организации FBuddy с журналом сообщений текст каждой исходящей ЛС уходит на `apiv2.fbuddy.net`;
  - FBuddy постит тела всех ответов API в `window` страницы;
  - пишет свою заметку фана.

  Наши фоновые приветствия идут мимо его фильтра слов и журнала.

## 15. Открытые вопросы

### 15.1 Решения владельца

Владелец ответил 2026-10-13 (X37); открытых вопросов по R20 у него нет.

| # | Вопрос | Решение |
|---|---|---|
| 1 | **Состав пилота**: старое расширение выключается на весь профиль Firefox, а 6 из 8 чаттеров `model-two-fansly`/`model-three-fansly` ведут ещё `model-two-fansly-2`, `model-two-fansly-3`, `model-four-fansly`, `model-four-fansly-2`; все 11 чаттеров Fansly связаны общими страницами (прод, проверено) | **все 6 страниц Fansly и все 11 чаттеров сразу**: пилот и есть переход по X34, инструменты нигде не пропадают, опека приветствий общая; запасной путь — чаттер снова включает старое. Отдельных профилей Firefox нет. Смешивать старое и новое на одной странице нельзя: X34 принимал риск двойных приветствий только при переводе страницы целиком |
| 2 | Hi на Fansly: кто доказывает начало разговора | вкладка по ответам страницы и проход «Новых»; хаб проверяет id и порог. Следствие: при **первом** открытии чата длиннее 24 сообщений Hi отказывает, как у старого; если вкладка видела переписку с начала — допускает; длинные — через «Новые». Правило хаба «пустая страница» отказывало бы почти всем новым чатам (0 из 593) |
| 3 | ⌘⇧L на Mac: наш Split или перевод FBuddy | наш Split; чаттеры с переводом FBuddy переназначают его |
| 4 | Аватар фана для Hi | из данных, которые страница уже загрузила (как у старого), только для Hi |
| 5 | Организация FBuddy (фильтр слов, журнал сообщений) | принято: наши фоновые приветствия идут мимо фильтра и журнала FBuddy |
| 6 | Согласие на телеметрию у пилотных чаттеров | включить на их профилях, иначе наблюдение пилота слепо |

**Глубина Recap — сделано.** По просьбе владельца агент поднял `aiTranscriptDeepMaxRows` на проде до 3000
(2026-10-13, аудитируемый CLI хаба `config set`, переопределение версии 1; до этого действовало 1500 по умолчанию). Старое
шлёт свою историю до 3000 сообщений (`fansly-chat/src/shared/constants.ts:176-178`); архивный путь хаба читает Fansly
глубоко после HF-6, а до тех пор настройка углубляет только полный Recap OnlyFans (вход модели до двух раз дороже —
предупреждение реестра). 5000 — после HF-6 и подсчёта токенов и цены. Откат — `config clear aiTranscriptDeepMaxRows`.

Решено без владельца (технически, X36): флаг черновиков `drafts` — только для Fansly, OnlyFans не меняется; имя расширения
в манифесте — «ChatGoose» с описанием «для ChatSpace и Fansly» (выпускной PR P16g; после обновления Firefox покажет новое
имя).

### 15.2 Спайк (P3a, P3b)

1. Ленивые чанки фона: `import()` из классического event page Firefox или `background.type: "module"` с WXT 0.21.4.
2. Регистрация изолированного скрипта рядом с MAIN: порядок, `persistAcrossSessions`, поведение после обновления; WAR Fansly
   при невыданных правах; `executeScript` баннера в открытые вкладки с правом на адрес.
3. Предикат жеста на geckodriver: доверенные клик и Enter, «проглоченная» отправка, поздний XHR из таймера и
   `MessageChannel`, микрозадачи между слушателями, смена маршрута, два быстрых жеста, `ack` рядом с POST, неоднозначные
   кандидаты, отправка с медиа; поля ответа `POST /message`; порядок квитанции и эха.
4. Прототип полного MAIN: размер gzip, установка; стоимость разбора кадра и ответа 115 КБ на ПК чаттеров; калибровка учёта
   памяти.
5. Как запросы скрипта другого расширения из той же вкладки выглядят в `webRequest` (`originUrl`, `documentUrl`, `tabId`);
   `onCompleted` для чужого 429.
6. Доставка `navigation.currententrychange` в изолированный мир.
7. Ответы `POST /vault/albums/media` и `POST /group/<id>/`.
8. Подписанные сборки (P3b): обновление без задержки, один запрос прав, появление `browser.webRequest` после выдачи,
   цепочки пробуждения фона §8.2. Если независимое пробуждение не даёт рабочего захвата сессии на целевом Firefox, §8.2
   возвращается на проектирование до P9b.

Пункты 1–7 закрыты спайком P3a 2026-10-13 — `spike.md`: результаты, числа и правки этого документа (§3.1, §3.3, §4,
§5.3–§5.5, §5.9, §6, §7.11, §8.2). Что P3b проверяет с их учётом — там же, в конце.

## 16. Где что строится

| Раздел | PR (`plan.md`) |
|---|---|
| §1 два сайта | F2–F10 |
| §3 сборка и фон | F1, F2, F3, P16a |
| §4 права и открытые вкладки | P9a, P14c |
| §5–§6 MAIN и мост | P4a2, P5, P7a0, P7a, P7b, P7f, P7g |
| §7 изолированный мир | P7c–P7e, P7h, P7i, P8d, P11a, P11b, P12c, P13a |
| §8 фон | F1, P9a–P9e, P10a–P10d, P11b, P11c, P12a–P12b2, P13b, P14a |
| §9 потоки | e2e каталога (`plan.md` §3) |
| §10 производительность | P3d, P16a, P16b, P16f, реестр байтов |
| §11 хаб | этап 2 |
| §12 контракты | F7, P4a1–P4c |
| §13 стенд | P6a–P6d, P7a0 |
