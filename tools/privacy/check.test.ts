// The privacy gate on an invented dictionary: every word here is made up, none is in denylist.json.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { check, formatHit, lookupOf, scanText, vendorBaselineGrowth, vendorViolations, type FileScan } from './check.ts';
import { parseDenylist } from './denylist.ts';
import { denylistJson, denylistOf } from './hash-stdin.ts';

const SOURCE = ['# invented', 'model zorvathia кветлена', 'team quill_vexor plumtree+wobblesworth', 'fan brindlemoss', 'id 98765412', 'ip 198.18.44.7'].join('\n');
const PLAIN = ['zorvathia', 'кветлена', 'кветлёна', 'quill_vexor', 'plumtree', 'wobblesworth', 'brindlemoss', '98765412', '198.18.44.7'];
const denylist = parseDenylist(JSON.parse(denylistJson(denylistOf(SOURCE))));
const lookup = lookupOf(denylist);

/** The two shapes the gate fails without a dictionary, put together here so this file does not hold them. */
const ROOT_AT = ['root', '@'].join('');
const HOME = ['/Users', '/'].join('');

const kinds = (text: string): string[] => scanText(text, lookup).map((hit) => `${hit.line}:${hit.col}:${hit.kind}`);

describe('privacy gate: tokens', () => {
  it('finds words, their forms, camelCase parts, slugs, bigrams, ids, addresses and the two shapes', () => {
    expect(kinds('Hi Zorvathia!')).toEqual(['1:4:model']);
    expect(kinds('Кветлёна пишет')).toEqual(['1:1:model']);
    expect(kinds('const zorvathiaVipPage = 1;')).toEqual(['1:7:model']);
    expect(kinds('ask @quill_vexor-old')).toEqual(['1:6:team']);
    expect(kinds('Plumtree Wobblesworth wrote')).toEqual(['1:1:team']);
    expect(kinds('fan u98765412 and 98765412')).toEqual(['1:6:id', '1:19:id']);
    expect(kinds(`ssh ${ROOT_AT}198.18.44.7`)).toEqual(['1:5:root-at-ip', '1:10:ip']);
    expect(kinds(`open ${HOME}someone/code`)).toEqual(['1:6:home-path']);
    expect(kinds('line one\nbrindlemoss')).toEqual(['2:1:fan']);
  });

  it('leaves alone what only looks alike: other words, hashes, loopback and documentation addresses', () => {
    expect(kinds('Zorvathian plumtree brindle moss 9876541')).toEqual([]);
    expect(kinds('sha 0a98765412f00d0a98765412f00d · commit 98765412abcdef1234')).toEqual([]);
    expect(kinds(`${ROOT_AT}203.0.113.10 127.0.0.1 ~/code /home/x`)).toEqual([]);
  });

  it('prints where and which entry, never the word', () => {
    const hits = scanText(PLAIN.join(' '), lookup);
    expect(hits.length).toBeGreaterThan(5);
    const lines = hits.map((hit) => formatHit('notes/a.md', hit)).join('\n');
    expect(lines).toMatch(/^notes\/a\.md:1:1 \[model #\d+\]$/m);
    for (const word of PLAIN) expect(lines.toLowerCase()).not.toContain(word);
  });
});

describe('privacy gate: vendored files', () => {
  const scan = (path: string, hits: number): FileScan => ({ path, blobSha256: '0'.repeat(64), hits: Array.from({ length: hits }, (_, i) => ({ line: i + 1, col: 1, kind: 'team' as const, index: 0 })) });

  it('a new file with a hit or more hits than pinned fail; as many or fewer pass', () => {
    const baseline = { 'vendor/kernel-sdk/a.js': { blobSha256: 'x', hits: 2 }, 'vendor/hub-look/b.js': { blobSha256: 'x', hits: 1 } };
    const out = vendorViolations([scan('vendor/kernel-sdk/a.js', 2), scan('vendor/hub-look/b.js', 2), scan('vendor/kernel-sdk/new.js', 1), scan('vendor/kernel-sdk/clean.js', 0)], baseline);
    expect(out.map((v) => [v.scan.path, v.pinned])).toEqual([
      ['vendor/hub-look/b.js', 1],
      ['vendor/kernel-sdk/new.js', null],
    ]);
    expect(vendorBaselineGrowth(baseline, { 'vendor/kernel-sdk/a.js': { blobSha256: 'y', hits: 1 }, 'vendor/kernel-sdk/new.js': { blobSha256: 'y', hits: 1 } })).toEqual([{ path: 'vendor/kernel-sdk/new.js', before: 0, after: 1 }]);
  });
});

describe('privacy gate: a repository', () => {
  let root: string | null = null;
  afterEach(() => {
    if (root !== null) rmSync(root, { recursive: true, force: true });
    root = null;
  });

  it('reads tracked paths and texts, skips binaries, and hides a path that holds a word', () => {
    root = mkdtempSync(join(tmpdir(), 'cg-privacy-'));
    const put = (path: string, data: string | Buffer): void => {
      mkdirSync(dirname(join(root as string, path)), { recursive: true });
      writeFileSync(join(root as string, path), data);
    };
    put('a.txt', 'nothing here\nask brindlemoss\n');
    put('notes/zorvathia.md', 'clean text\n');
    put('shot.png', Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0]), Buffer.from('zorvathia')]));
    put('vendor/kernel-sdk/x.js', 'export const who = "quill_vexor";\n');
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', '.'], { cwd: root });

    const result = check(`${root}/`, lookup, {});
    expect(result.firstParty).toBe(2);
    expect(result.vendor).toBe(1);
    expect(result.lines).toContain('a.txt:2:5 [fan #0]');
    expect(result.lines.some((line) => /^git-ls-files#\d+:0:7 \[model #\d+\] \(in the path\)$/.test(line))).toBe(true);
    expect(result.lines.some((line) => line.startsWith('vendor/kernel-sdk/x.js: vendored from the hub, 1 hit(s)'))).toBe(true);
    for (const word of PLAIN) expect(result.lines.join('\n').toLowerCase()).not.toContain(word);
    expect(check(`${root}/`, lookup, { 'vendor/kernel-sdk/x.js': { blobSha256: 'x', hits: 1 } }).vendor).toBe(0);
  });
});
