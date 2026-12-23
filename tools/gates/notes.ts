// The notes of changes and the version in a PR (changes/README.md, docs/release.md «Versions»):
//
//   - every note in changes/ parses (changes.ts) — a broken one would stop the next release;
//   - on a pull request (GitHub's merge commit, base = HEAD^1): a `feat`/`fix` PR — a change
//     a chatter notices — adds or edits a note, or its description says «No chatter note: <why>»;
//     apps/extension/package.json keeps its version (the tags hold it, the release gives it).
//
// The check runs on opened, reopened and new pushes — after an edit of the title or the
// description alone, re-run the job. A re-run gets the event of the first run, so the title
// and the description are read from GitHub as they are now (GITHUB_TOKEN, ci.yml); without a
// token or an answer they are the event's.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

import { NOTES_DIR, noteSlug } from '../release/changes.ts';
import { realExec } from '../release/exec.ts';
import { Checkout } from '../release/local.ts';
import { needsNote } from '../release/notes.ts';
import { REPO_ROOT } from '../lib/paths.ts';
import type { Violation } from './checks.ts';

const VERSION_FILE = 'apps/extension/package.json';
const OPT_OUT_RE = /^No chatter note:\s*\S/im;

interface PullRequestText {
  readonly title: string;
  readonly body: string;
}

interface PullRequest extends PullRequestText {
  /** Status letter and path of every file the PR changes (git diff --name-status). */
  readonly changed: ReadonlyArray<{ readonly status: string; readonly path: string }>;
  /** The version in VERSION_FILE on the base and with the PR; null — no such file or field. */
  readonly version: { readonly base: string | null; readonly head: string | null };
}

/** What a PR breaks of the rules above; pure. */
export function pullRequestViolations(pr: PullRequest): Violation[] {
  const out: Violation[] = [];
  const say = (path: string, message: string): void => {
    out.push({ gate: 'notes', path, line: 1, message });
  };
  if (pr.version.base !== pr.version.head) say(VERSION_FILE, `the PR changes the version (${pr.version.base ?? 'none'} → ${pr.version.head ?? 'none'}): it lives in the tags, \`pnpm release\` sets it — leave it as it is.`);
  const notes = pr.changed.filter((file) => file.status !== 'D' && file.path.startsWith(`${NOTES_DIR}/`) && noteSlug(file.path.slice(NOTES_DIR.length + 1)) !== null);
  if (needsNote(pr.title) && notes.length === 0 && !OPT_OUT_RE.test(pr.body)) {
    say(`${NOTES_DIR}/`, `a feat/fix PR changes what a chatter sees: add ${NOTES_DIR}/<slug>.md (${NOTES_DIR}/README.md) — or, when a chatter notices nothing, a line «No chatter note: <why>» in the description (then re-run the job), or another type than feat/fix.`);
  }
  return out;
}

function git(...args: string[]): string {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

/** The version a package.json names; null — no file or no such field. */
export function versionOf(packageJson: string | null): string | null {
  if (packageJson === null) return null;
  const { version } = JSON.parse(packageJson) as { version?: unknown };
  return typeof version === 'string' ? version : null;
}

function fileAt(commit: string, path: string): string | null {
  try {
    return git('show', `${commit}:${path}`);
  } catch {
    return null;
  }
}

const textOf = (pr: { readonly title?: unknown; readonly body?: unknown } | undefined): PullRequestText => ({
  title: typeof pr?.title === 'string' ? pr.title : '',
  body: typeof pr?.body === 'string' ? pr.body : '',
});

interface PullRequestEvent {
  readonly pull_request?: { readonly number?: unknown; readonly title?: unknown; readonly body?: unknown };
}

/** The PR's title and description as they are on GitHub now; the event's — without a token, the PR's name or an answer. */
export async function pullRequestText(event: PullRequestEvent, env: NodeJS.ProcessEnv, fetchImpl: typeof fetch = fetch): Promise<PullRequestText> {
  const frozen = textOf(event.pull_request);
  const token = env['GITHUB_TOKEN'] ?? '';
  const repo = env['GITHUB_REPOSITORY'] ?? '';
  const number = event.pull_request?.number;
  if (token === '' || repo === '' || typeof number !== 'number') return frozen;
  try {
    const response = await fetchImpl(`${env['GITHUB_API_URL'] || 'https://api.github.com'}/repos/${repo}/pulls/${number}`, {
      headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'user-agent': 'chat-extension-ci', 'x-github-api-version': '2022-11-28' },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const now = (await response.json()) as { title?: unknown; body?: unknown };
    if (typeof now.title !== 'string') throw new Error('GitHub answered without a title');
    return textOf(now);
  } catch (error) {
    console.warn(`gates: PR #${number} was not read from GitHub (${error instanceof Error ? error.message : String(error)}); its title and description are those of the event, as they were when the run was created.`);
    return frozen;
  }
}

/** The PR this job checks; null — not a pull request run, or its merge commit is not here. */
async function currentPullRequest(): Promise<PullRequest | null> {
  if (process.env['GITHUB_EVENT_NAME'] !== 'pull_request') return null;
  const eventPath = process.env['GITHUB_EVENT_PATH'];
  if (eventPath === undefined) return null;
  try {
    git('rev-parse', '-q', '--verify', 'HEAD^2');
  } catch {
    return null;
  }
  const event = JSON.parse(readFileSync(eventPath, 'utf8')) as PullRequestEvent;
  const changed = git('diff', '--name-status', '--no-renames', 'HEAD^1', 'HEAD')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const [status = '', path = ''] = line.split('\t');
      return { status: status.charAt(0), path };
    });
  return {
    ...(await pullRequestText(event, process.env)),
    changed,
    version: { base: versionOf(fileAt('HEAD^1', VERSION_FILE)), head: versionOf(fileAt('HEAD', VERSION_FILE)) },
  };
}

export async function notesViolations(): Promise<Violation[]> {
  const problems = new Checkout(REPO_ROOT, realExec).noteProblems().map((message): Violation => ({ gate: 'notes', path: /^(\S+?\.md)/.exec(message)?.[1] ?? NOTES_DIR, line: 1, message }));
  const pr = await currentPullRequest();
  return [...problems, ...(pr === null ? [] : pullRequestViolations(pr))];
}
