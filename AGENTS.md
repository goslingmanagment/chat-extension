# ChatGoose (`chat-extension`)

The agency's one client for chatters: a Firefox extension (MV3) over ChatSpace (`chat.onlymonster.ai`, OnlyFans),
fansly.com and Telegram Web: AI (Reply, Fix, Hi, Ping, Recap, Review, Coach, voice), Spenders, «Новые», the fan's panel.
It is the home of nothing: people, sales, shifts, reports, custom orders, AI keys and prompts live in Agency Hub
(`~/code/1-platform/hub`), reached only through the vendored `@kernel/sdk`. The map of the system is `~/code/SYSTEM.md`.

## Run it and see a change

```sh
pnpm install --frozen-lockfile    # Node 26, pnpm 10.33.1
pnpm see <scenario>               # headless Firefox with the extension on the stand, screenshots in ~15 s
```

- Scenarios, your own one, a session held open, `--showcase` (pictures for chatters), `--live` (the real fansly.com),
  `pnpm see:session --bare` (fansly.com alone, every request with its body): `tools/see/README.md`.
- `pnpm dev` is the test build in its own Firefox profile, rebuilt on change; the owner's profile is
  `CG_DEV_PROFILE=~/Documents/ChatGoose/firefox-dev-profile pnpm dev --debugger-port 6111`. On macOS never start a
  windowed Firefox yourself (the binary, `web-ext run`): `pnpm dev` opens it through `open`.

## Check and merge

- Only what you touched: `pnpm typecheck`, `NODE_OPTIONS=--max-old-space-size=8192 pnpm exec eslint <paths>`,
  `pnpm vitest run <paths>`. A PR runs `pnpm check`; e2e runs on `main`. One spec, after `pnpm build && pnpm build:test`,
  from `packages/testing`: `npx wdio run e2e/wdio.conf.ts --spec e2e/specs/<name>.e2e.ts`.
- What a chatter notices (`feat`, `fix`) brings its note in the same PR, `changes/<slug>.md` (`changes/README.md`; preview:
  `pnpm release notes`), or the PR description says `No chatter note: <why>`. CI refuses one with neither.

## Release

In a clean, up-to-date `main` with green CI:

```sh
pnpm release --dry-run
pnpm release            # picks the version, signs at AMO, publishes the feed and the pages, tags, posts the notes
```

- The last step posts the notes to the chatters' Telegram channel (`--no-announce` skips it). Any other post there is the
  owner's call, and one that ended `UNKNOWN` is not repeated before a look at the channel.
- It stopped: run it again. Rollback: `pnpm release rollback --to <version> --confirm <version>`. A major or an exact
  version is the owner's word. The tags hold the version: never write it into `package.json`, never move a tag.
- The rest is in `docs/release.md`.

## Dangerous

- **The fans are real.** A message, a publication, money: only after the owner's «да». Sends are allowed in two test chats
  (numbers in `~/.config/agency/secrets.env`): Fansly `pnpm see <scenario> --live --chat $FANSLY_TEST_MODEL_CHAT`, with
  texts like the model's own, never a burst; ChatSpace `$CHATSPACE_TEST_CHAT` of `$CHATSPACE_TEST_ACCOUNT`, when the
  owner asked for a live check there.
- **Opening a chat marks it read.** On a live ChatSpace tab open the test chat alone and never press Alt+1–9, J, K, ⌘U.
  On Fansly only the test model (`--live`) is free to click; another model's page is for looking, not for opening chats.
- **The extension sends only on a person's click**, and nothing with an unknown outcome is repeated: a message, a voice
  render (it spends the page's ElevenLabs characters), a fan note.
- **Toward OnlyMonster we only read**, fan notes on a click excepted. A chat the person has not opened is never read, but
  for the read mark (`chatReadState`). The rules: the header of `packages/host-chatspace/src/main/om-api.ts`.
- **Telegram:** never open a model's live Telegram; live checks go by `docs/specs/2026-10-27-telegram-site.md` §10. No key
  pressed in our UI may reach the page: it sends the field on Enter (`packages/host-telegram/src/isolated/keys.ts`).
- **The repository is public:** no real names, ids, chat numbers or server addresses (`pnpm privacy`).

## How it is built

- Packages are in README, «Как устроен репозиторий»; `pnpm lint` holds their borders. `core` has no DOM, `browser.*` or
  `fetch`; a site gets its adapter (`host-*`), never its own copy of a shared window.
- A new thing a chatter does: its door in Hub first, then a row in `packages/contracts/src/hub/routes.ts` with
  `narrowToken: true`. What they do outside the conversation is a Workboard screen, shown here in a frame
  (`packages/contracts/src/report-board.ts`).
- A new block for the chatter (a disabled button, a refusal, a forced wait) needs the owner's «да»; by default it is a
  warning they can pass.

## Saves time

- `vendor/` is never edited: run Hub's `scripts/vendor-{sdk,hotkeys,look}.mjs` in a clean checkout of the commit
  production runs, then `pnpm vendor:pin` (README, «Вендоринг»). Words, money and dates come from `@hub/look`.
- Our UI sits in closed shadow roots, WebDriver and DevTools cannot see inside: the test build reports into
  `<html data-cg-spike>`, e2e reads through `packages/testing/e2e/support/ours.ts`.
- Flags are the page's: `packages/core/src/domain/ops/flags.ts`, never `bootstrap.flags`.
- Hub changed a rule for an AI request body: repeat it in `packages/testing/src/fake-hub/ai-rules.ts`.
- Pages are bound by `platform_account_id`; OnlyMonster's account id, OnlyFans' ids and Hub's `pageId` are different numbers.
