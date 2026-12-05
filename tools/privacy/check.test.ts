// The privacy gate on an invented dictionary: every word here is made up, none is in denylist.json.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { createHash } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';

import { check, formatHit, lookupOf, mediaProblem, scanText, vendorBaselineGrowth, vendorViolations, type FileScan } from './check.ts';
import { parseDenylist } from './denylist.ts';
import { denylistJson, denylistOf } from './hash-stdin.ts';
import { pngWorlds, withWorld } from './png.ts';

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

/** A 1×1 grey PNG, valid to the last CRC. */
function tinyPng(): Buffer {
  const chunk = (type: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 0, 0, 0, 0]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from([0, 128]))), chunk('IEND', Buffer.alloc(0))]);
}
const sha = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

describe('privacy gate: pictures and sounds', () => {
  it('reads and writes cg-world, one chunk after IHDR, a valid PNG still', () => {
    const plain = tinyPng();
    expect(pngWorlds(plain)).toEqual([]);
    const synthetic = withWorld(plain, 'synthetic');
    expect(pngWorlds(synthetic)).toEqual(['synthetic']);
    expect(synthetic.toString('latin1', 37, 41)).toBe('tEXt');
    // Written again: replaced, never two.
    expect(pngWorlds(withWorld(synthetic, 'live'))).toEqual(['live']);
    expect(pngWorlds(Buffer.from('not a png'))).toEqual([]);
  });

  it('a plain PNG fails, cg-world=live fails even when reviewed, cg-world=synthetic passes, a reviewed sha256 passes', () => {
    const plain = tinyPng();
    const live = withWorld(plain, 'live');
    expect(mediaProblem('changes/a.png', plain, {})).toBe('unreviewed');
    expect(mediaProblem('changes/a.png', live, { 'changes/a.png': sha(live) })).toBe('live');
    expect(mediaProblem('changes/a.png', withWorld(plain, 'synthetic'), {})).toBeNull();
    expect(mediaProblem('changes/a.png', withWorld(plain, 'stand?'), {})).toBe('unknown-world');
    expect(mediaProblem('changes/a.png', plain, { 'changes/a.png': sha(plain) })).toBeNull();
    expect(mediaProblem('changes/a.png', plain, { 'changes/a.png': '0'.repeat(64) })).toBe('changed');
    expect(mediaProblem('site/a.mp3', Buffer.from('ID3 sound'), {})).toBe('unreviewed');
  });

  let root: string | null = null;
  afterEach(() => {
    if (root !== null) rmSync(root, { recursive: true, force: true });
    root = null;
  });

  it('in a repository: every tracked picture or sound, and no entry of images-reviewed.json without its file', () => {
    root = mkdtempSync(join(tmpdir(), 'cg-privacy-media-'));
    const put = (path: string, data: Buffer): Buffer => {
      mkdirSync(dirname(join(root as string, path)), { recursive: true });
      writeFileSync(join(root as string, path), data);
      return data;
    };
    const plain = tinyPng();
    put('changes/plain.png', plain);
    const live = put('changes/live.png', withWorld(plain, 'live'));
    const shot = put('changes/shot.png', withWorld(plain, 'synthetic'));
    const looked = put('site/looked.png', Buffer.concat([plain, Buffer.from('x')]));
    put('docs/changed.png', plain);
    put('packages/x/sound.mp3', Buffer.from('ID3 sound'));
    execFileSync('git', ['init', '-q'], { cwd: root });
    execFileSync('git', ['add', '.'], { cwd: root });

    const reviewed = {
      'changes/live.png': sha(live),
      'site/looked.png': sha(looked),
      'docs/changed.png': '1'.repeat(64),
      'changes/gone.png': '2'.repeat(64),
      'changes/shot.png': sha(Buffer.concat([shot, Buffer.from('old')])),
    };
    const result = check(`${root}/`, lookup, {}, undefined, reviewed);
    expect(result.firstParty + result.vendor).toBe(0);
    expect(result.media).toBe(6);
    const says = (start: string): string | undefined => result.lines.find((line) => line.startsWith(start));
    expect(says('changes/live.png: cg-world=live')).toBeDefined();
    expect(says('changes/plain.png: no one has looked at it')).toBeDefined();
    expect(says('packages/x/sound.mp3: no one has looked at it')).toBeDefined();
    expect(says('docs/changed.png: changed since it was looked at')).toBeDefined();
    expect(says('tools/privacy/images-reviewed.json: changes/gone.png: no such tracked picture or sound')).toBeDefined();
    expect(says('tools/privacy/images-reviewed.json: changes/shot.png: its sha256 is not the file')).toBeDefined();
    expect(result.lines.some((line) => line.startsWith('site/looked.png') || line.includes('docs/changed.png: its'))).toBe(false);
  });
});
