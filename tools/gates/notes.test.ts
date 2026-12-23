// The rules of notes and the version in a PR (notes.ts), and where the PR's title and description come from.

import { afterEach, describe, expect, it, vi } from 'vitest';

import { pullRequestText, pullRequestViolations, versionOf } from './notes.ts';

type PullRequest = Parameters<typeof pullRequestViolations>[0];

const pr = (over: Partial<PullRequest>): PullRequest => ({ title: 'fix: Spenders opens', body: '', changed: [], version: { base: '0.5.7', head: '0.5.7' }, ...over });
const paths = (over: Partial<PullRequest>): string[] => pullRequestViolations(pr(over)).map((violation) => violation.path);

describe('a PR a chatter notices brings its note', () => {
  it('feat and fix need a note or a reason; an empty reason and a deleted note are neither', () => {
    expect(paths({})).toEqual(['changes/']);
    expect(paths({ title: 'feat(ai): a new tone' })).toEqual(['changes/']);
    expect(paths({ body: 'No chatter note:' })).toEqual(['changes/']);
    expect(paths({ changed: [{ status: 'D', path: 'changes/spenders.md' }] })).toEqual(['changes/']);
    expect(paths({ changed: [{ status: 'A', path: 'changes/spenders.md' }] })).toEqual([]);
    expect(paths({ body: 'What it does.\r\n\r\nNo chatter note: only the diagnostics change.' })).toEqual([]);
    expect(paths({ title: 'chore: tidy the gates' })).toEqual([]);
  });
});

describe('the version of the extension stays in the tags', () => {
  it('a changed version is red, with both versions named', () => {
    const [violation, ...rest] = pullRequestViolations(pr({ title: 'chore: tidy', version: { base: '0.5.7', head: '0.5.8' } }));
    expect(rest).toEqual([]);
    expect(violation).toMatchObject({ gate: 'notes', path: 'apps/extension/package.json' });
    expect(violation?.message).toContain('0.5.7 → 0.5.8');
  });

  it.each(['chore: support library v2.4.0', 'chore(deps): bump foo v1.2.3', 'chore(deps): bump foo (1.2.3)'])('a version of something else in the title is fine: %s', (title) => {
    expect(paths({ title })).toEqual([]);
  });

  it('reads the field itself, however the file is written — not a dependency or a nested field of that name', () => {
    expect(versionOf('{"name":"@cg/extension","version":"0.5.7"}')).toBe('0.5.7');
    expect(versionOf('{\n\t"version" : "0.5.7"\n}')).toBe('0.5.7');
    expect(versionOf('{\n  "dependencies": { "version": "1.0.0" },\n  "volta": { "version": "2.0.0" }\n}')).toBeNull();
    expect(versionOf(null)).toBeNull();
  });
});

describe("the PR's title and description", () => {
  const event = { pull_request: { number: 7, title: 'fix: old title', body: 'old' } };
  const env = { GITHUB_TOKEN: 'tok-7f3a', GITHUB_REPOSITORY: 'owner/repo', GITHUB_API_URL: 'https://api.example.test' };
  const answer = (body: unknown, status = 200) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }));

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('are the current ones on GitHub, not those of the event a re-run gets again', async () => {
    const fetched = answer({ title: 'fix: new title', body: 'No chatter note: internal.' });
    const text = await pullRequestText(event, env, fetched);
    expect(text).toEqual({ title: 'fix: new title', body: 'No chatter note: internal.' });
    expect(paths({})).toEqual(['changes/']);
    expect(paths(text)).toEqual([]);
    expect(fetched).toHaveBeenCalledTimes(1);
    expect(fetched.mock.calls[0]?.[0]).toBe('https://api.example.test/repos/owner/repo/pulls/7');
  });

  it('a description emptied since is empty, not the one of the event', async () => {
    expect(await pullRequestText({ pull_request: { number: 7, title: 'fix: x', body: 'No chatter note: old.' } }, env, answer({ title: 'fix: x', body: null }))).toEqual({ title: 'fix: x', body: '' });
  });

  it("are the event's without a token, a repository or a number, and GitHub is not asked", async () => {
    const fetched = answer({ title: 'never', body: 'never' });
    const old = { title: 'fix: old title', body: 'old' };
    expect(await pullRequestText(event, { ...env, GITHUB_TOKEN: '' }, fetched)).toEqual(old);
    expect(await pullRequestText(event, { ...env, GITHUB_REPOSITORY: undefined }, fetched)).toEqual(old);
    expect(await pullRequestText({ pull_request: { title: 'fix: old title', body: 'old' } }, env, fetched)).toEqual(old);
    expect(fetched).not.toHaveBeenCalled();
  });

  it("are the event's when GitHub does not answer, and the log says so without the token", async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const old = { title: 'fix: old title', body: 'old' };
    expect(await pullRequestText(event, env, answer({ message: 'rate limited' }, 403))).toEqual(old);
    expect(await pullRequestText(event, env, vi.fn<typeof fetch>(async () => Promise.reject(new Error('offline'))))).toEqual(old);
    expect(warn.mock.calls.map(([line]) => String(line))).toEqual([expect.stringContaining('GitHub answered 403'), expect.stringContaining('offline')]);
    expect(warn.mock.calls.join('\n')).not.toContain(env.GITHUB_TOKEN);
  });
});
