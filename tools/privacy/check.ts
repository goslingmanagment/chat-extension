// `pnpm privacy` (and the CI job `privacy`, on every PR, documents alone included): no real name, nickname, numeric
// id or server address of the agency in this public repository. Every tracked file (`git ls-files`) is read — its
// path, its text, a symlink's target; binary files and pnpm-lock.yaml are skipped (pictures: below), and
// each token is normalized (NFKC, lower case, «ё» → «е») and its SHA-256 looked up in denylist.json. Tokens: Unicode
// words, their camelCase and letter/digit parts (digit runs of 5+ are ids), consecutive pairs (bigrams), slugs
// (`a-b_c` and their parts) and IPv4 addresses (loopback and the RFC 5737 documentation ranges never). Two shapes
// fail without a dictionary: a macOS home folder (`/Users/<name>`) and `root@<address>`.
//
// What it prints is only `path:line:col [category #index]`, never the token: the CI log is public. A path that
// itself holds a hit is printed as `git-ls-files#<n>` (`git ls-files | sed -n '<n>p'` finds it). Exit 1 on any hit.
//
// vendor/kernel-sdk and vendor/hub-look come from the hub, whose own cleanup comes later: until then
// vendor-baseline.json pins each of their files' hits, and a new vendored file with a hit, or more hits in a file,
// fails. `pnpm vendor:pin` rewrites the baseline after a re-vendor and refuses a growing one.
//
// Pictures and sounds (every tracked PNG, JPEG, MP3, …: `MEDIA`) have no text to read, so each one passes in one of
// two ways only: a PNG that `pnpm see` shot on the stand or in the showcase (its text chunk `cg-world=synthetic`,
// png.ts), or a file a person looked at whose SHA-256 is in images-reviewed.json (`pnpm privacy --review <file>…`
// writes it). A PNG with `cg-world=live` (`pnpm see --live`, the real fansly.com) never passes, reviewed or not. An
// entry of images-reviewed.json that matches no tracked file as it is now fails too: the list stays exact.
//
// Plain Node, no dependencies: the CI job runs it before (and without) `pnpm install`.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readlinkSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CATEGORIES, type Category, type Denylist, normalizeToken, readDenylist, sha256 } from './denylist.ts';
import { isPng, LIVE, pngWorlds, SYNTHETIC, WORLD_KEY } from './png.ts';

export type HitKind = Category | 'home-path' | 'root-at-ip';

export interface Hit {
  /** 1-based; 0 — the file's path. */
  readonly line: number;
  /** 1-based column of the token in the NFKC form of the line. */
  readonly col: number;
  readonly kind: HitKind;
  /** The index of the hash in its denylist category; -1 for the two shapes. */
  readonly index: number;
}

export interface Lookup {
  find(token: string): { readonly kind: Category; readonly index: number } | null;
}

export function lookupOf(denylist: Denylist): Lookup {
  const byHash = new Map<string, { kind: Category; index: number }>();
  for (const kind of CATEGORIES) {
    denylist.categories[kind].forEach((hash, index) => {
      if (!byHash.has(hash)) byHash.set(hash, { kind, index });
    });
  }
  const seen = new Map<string, { kind: Category; index: number } | null>();
  return {
    find(token) {
      let found = seen.get(token);
      if (found === undefined) {
        found = byHash.get(sha256(token)) ?? null;
        seen.set(token, found);
      }
      return found;
    },
  };
}

// ── tokens ─────────────────────────────────────────────────────────────────

const RUN = /[\p{L}\p{M}\p{N}]+/gu;
/** camelCase and letter/digit parts of a run: «MiaVIPPage2024» → Mia, VIP, Page, 2024. */
const PART = /\p{Lu}+(?=\p{Lu}[\p{Ll}\p{M}])|\p{Lu}?[\p{Ll}\p{M}]+|\p{Lu}+\p{M}*|\p{N}+|[\p{Lo}\p{Lt}\p{Lm}\p{M}]+/gu;
/** A hash or a commit id: one opaque token, never split into digit runs (they are no ids). */
const HEX_RUN = /^(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{12,}$/i;
const SLUG = /[\p{L}\p{M}\p{N}]+(?:[-_][\p{L}\p{M}\p{N}]+)+/gu;
const IPV4 = /(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?!\.?\d)/g;
const HOME_PATH = /\/Users\/[A-Za-z0-9._-]+/g;
const ROOT_AT = /\broot@(\d{1,3}(?:\.\d{1,3}){3})(?!\.?\d)/g;
const MAX_SLUG_PARTS = 8;

/** Loopback, «this host» and the documentation ranges (RFC 5737) are no one's server. */
export function publicIpv4(octets: readonly number[]): boolean {
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) return false;
  const [a, b, c] = octets as [number, number, number, number];
  if (a === 127 || a === 0) return false;
  if (a === 192 && b === 0 && c === 2) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

export interface Token {
  readonly text: string;
  readonly col: number;
}

/** Every token of one line, normalized, with its 1-based column in the line's NFKC form. */
export function tokensOf(line: string): Token[] {
  const text = line.normalize('NFKC');
  const out: Token[] = [];
  const push = (raw: string, at: number): void => {
    out.push({ text: normalizeToken(raw), col: at + 1 });
  };
  const words: Token[] = [];
  for (const run of text.matchAll(RUN)) {
    const at = run.index;
    push(run[0], at);
    if (HEX_RUN.test(run[0])) {
      words.push({ text: normalizeToken(run[0]), col: at + 1 });
      continue;
    }
    const parts = [...run[0].matchAll(PART)];
    if (parts.length <= 1) {
      words.push({ text: normalizeToken(run[0]), col: at + 1 });
      continue;
    }
    for (const part of parts) {
      push(part[0], at + part.index);
      words.push({ text: normalizeToken(part[0]), col: at + part.index + 1 });
    }
  }
  for (let i = 1; i < words.length; i += 1) {
    const first = words[i - 1] as Token;
    out.push({ text: `${first.text} ${(words[i] as Token).text}`, col: first.col });
  }
  for (const slug of text.matchAll(SLUG)) {
    const pieces = [...slug[0].matchAll(/[\p{L}\p{M}\p{N}]+/gu)].slice(0, MAX_SLUG_PARTS);
    for (let from = 0; from < pieces.length; from += 1) {
      for (let to = from + 1; to < pieces.length; to += 1) {
        const start = (pieces[from] as RegExpExecArray).index;
        const last = pieces[to] as RegExpExecArray;
        push(slug[0].slice(start, last.index + last[0].length), slug.index + start);
      }
    }
  }
  for (const ip of text.matchAll(IPV4)) {
    if (publicIpv4(ip.slice(1, 5).map(Number))) push(ip[0], ip.index);
  }
  return out;
}

/** The hits of one text; `pathLike`: the text is a file's path (line 0). */
export function scanText(text: string, lookup: Lookup, pathLike = false): Hit[] {
  const hits: Hit[] = [];
  const lines = pathLike ? [text] : text.split('\n');
  lines.forEach((line, i) => {
    const lineNo = pathLike ? 0 : i + 1;
    const seen = new Set<string>();
    for (const token of tokensOf(line)) {
      const found = lookup.find(token.text);
      if (found === null) continue;
      const key = `${token.col}:${found.kind}:${found.index}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({ line: lineNo, col: token.col, kind: found.kind, index: found.index });
    }
    const normalized = line.normalize('NFKC');
    for (const home of normalized.matchAll(HOME_PATH)) hits.push({ line: lineNo, col: home.index + 1, kind: 'home-path', index: -1 });
    for (const root of normalized.matchAll(ROOT_AT)) {
      if (publicIpv4((root[1] ?? '').split('.').map(Number))) hits.push({ line: lineNo, col: root.index + 1, kind: 'root-at-ip', index: -1 });
    }
  });
  return hits.sort((a, b) => a.line - b.line || a.col - b.col);
}

/** `path:line:col [category #index]`: where, and which entry — never the text. */
export function formatHit(display: string, hit: Hit): string {
  const label = hit.index < 0 ? hit.kind : `${hit.kind} #${hit.index}`;
  return `${display}:${hit.line}:${hit.col} [${label}]${hit.line === 0 ? ' (in the path)' : ''}`;
}

// ── files ──────────────────────────────────────────────────────────────────

export const VENDOR_BASELINE_DIRS: readonly string[] = ['vendor/kernel-sdk/', 'vendor/hub-look/'];
const SKIPPED_FILES = new Set(['pnpm-lock.yaml']);
const BINARY_EXTENSIONS = /\.(?:png|jpe?g|gif|webp|avif|ico|bmp|tiff?|mp3|mp4|webm|ogg|wav|m4a|woff2?|ttf|otf|eot|zip|xpi|gz|tgz|pdf|wasm)$/i;
const sha256Bytes = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

export interface FileScan {
  readonly path: string;
  readonly hits: readonly Hit[];
  /** SHA-256 of the file's bytes (a symlink: of its target), for the vendor baseline. */
  readonly blobSha256: string;
}

/** One tracked file: its path, its text (unless binary or skipped), a symlink's target. */
export function scanFile(root: string, path: string, lookup: Lookup): FileScan | null {
  const full = join(root, path);
  let stat;
  try {
    stat = lstatSync(full);
  } catch {
    return null; // Deleted in the working tree: nothing of it will be committed.
  }
  const pathHits = scanText(path, lookup, true);
  let bytes: Buffer;
  if (stat.isSymbolicLink()) bytes = Buffer.from(readlinkSync(full), 'utf8');
  else if (stat.isFile()) bytes = readFileSync(full);
  else return null;
  const blobSha256 = sha256Bytes(bytes);
  const binary = !stat.isSymbolicLink() && (BINARY_EXTENSIONS.test(path) || bytes.subarray(0, 8000).includes(0));
  if (binary || SKIPPED_FILES.has(path)) return { path, hits: pathHits, blobSha256 };
  return { path, hits: [...pathHits, ...scanText(bytes.toString('utf8'), lookup)], blobSha256 };
}

export function trackedFiles(root: string): string[] {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return out.split('\0').filter((path) => path !== '');
}

// ── vendor baseline ────────────────────────────────────────────────────────

export interface VendorEntry {
  readonly blobSha256: string;
  readonly hits: number;
}
export type VendorBaseline = Readonly<Record<string, VendorEntry>>;

export const VENDOR_BASELINE_FILE = new URL('./vendor-baseline.json', import.meta.url);

export const inVendorBaseline = (path: string): boolean => VENDOR_BASELINE_DIRS.some((dir) => path.startsWith(dir));

export function readVendorBaseline(file: URL | string = VENDOR_BASELINE_FILE): VendorBaseline {
  const root = JSON.parse(readFileSync(file, 'utf8')) as { files?: unknown };
  const files = (root.files ?? {}) as Record<string, VendorEntry>;
  for (const [path, entry] of Object.entries(files)) {
    if (!inVendorBaseline(path) || typeof entry.hits !== 'number' || typeof entry.blobSha256 !== 'string') {
      throw new Error(`privacy: vendor-baseline.json: bad entry for ${path}`);
    }
  }
  return files;
}

export function vendorBaselineJson(files: VendorBaseline): string {
  const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
  return `${JSON.stringify(
    {
      $comment:
        'Temporary: the hub-made vendored files (vendor/kernel-sdk, vendor/hub-look) still name real people; each file with a hit is pinned to its count until the hub is cleaned. Written by `pnpm vendor:pin`, which refuses a new file with a hit or a higher count; tools/privacy/check.ts fails on either.',
      files: sorted,
    },
    null,
    2,
  )}\n`;
}

/** The vendored files' scans that the baseline does not cover: a new file with a hit, or more hits than pinned. */
export function vendorViolations(scans: readonly FileScan[], baseline: VendorBaseline): Array<{ scan: FileScan; pinned: number | null }> {
  const out: Array<{ scan: FileScan; pinned: number | null }> = [];
  for (const scan of scans) {
    if (scan.hits.length === 0) continue;
    const entry = baseline[scan.path];
    if (entry === undefined) out.push({ scan, pinned: null });
    else if (scan.hits.length > entry.hits) out.push({ scan, pinned: entry.hits });
  }
  return out;
}

/** The vendored files that would pin more hits than before: a file new to the baseline, or a higher count. */
export function vendorBaselineGrowth(before: VendorBaseline, after: VendorBaseline): Array<{ path: string; before: number; after: number }> {
  return Object.entries(after)
    .filter(([path, entry]) => entry.hits > (before[path]?.hits ?? 0))
    .map(([path, entry]) => ({ path, before: before[path]?.hits ?? 0, after: entry.hits }));
}

/** The baseline of the vendored files as they are on disk now (a re-vendor's files may not be tracked yet). */
export function currentVendorBaseline(root: string, lookup: Lookup): Record<string, VendorEntry> {
  const files: Record<string, VendorEntry> = {};
  for (const dir of VENDOR_BASELINE_DIRS) {
    for (const path of walk(join(root, dir))) {
      const rel = relative(root, path).split('\\').join('/');
      if (rel.includes('/node_modules/')) continue;
      const scan = scanFile(root, rel, lookup);
      if (scan !== null && scan.hits.length > 0) files[rel] = { blobSha256: scan.blobSha256, hits: scan.hits.length };
    }
  }
  return files;
}

function walk(dir: string): string[] {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    if (entry.name === 'node_modules') return [];
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

// ── pictures and sounds ────────────────────────────────────────────────────

/** What has no text to read: a person looks at it, or `pnpm see` vouches for it (a PNG with cg-world=synthetic). */
export const MEDIA = /\.(?:png|apng|jpe?g|gif|webp|avif|ico|bmp|tiff?|heic|mp3|m4a|wav|ogg|oga|opus|flac|mp4|m4v|mov|webm|mkv)$/i;
/** path → SHA-256 of the bytes a person looked at. */
export type ImagesReviewed = Readonly<Record<string, string>>;
export const IMAGES_REVIEWED_FILE = new URL('./images-reviewed.json', import.meta.url);
const HEX64 = /^[0-9a-f]{64}$/;

export function readImagesReviewed(file: URL | string = IMAGES_REVIEWED_FILE): ImagesReviewed {
  const root = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  if (root === null || typeof root !== 'object' || Array.isArray(root)) throw new Error('privacy: images-reviewed.json must be { "<path>": "<sha256>" }');
  for (const [path, hash] of Object.entries(root)) {
    if (typeof hash !== 'string' || !HEX64.test(hash) || !MEDIA.test(path)) throw new Error(`privacy: images-reviewed.json: a bad entry (${MEDIA.test(path) ? 'not a lower-case SHA-256' : 'not a picture or a sound'})`);
  }
  return root as ImagesReviewed;
}

export const imagesReviewedJson = (files: ImagesReviewed): string => `${JSON.stringify(Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))), null, 2)}\n`;

export type MediaProblem = 'live' | 'unknown-world' | 'unreviewed' | 'changed';

/** Why a tracked picture or sound does not pass; null if it does. */
export function mediaProblem(path: string, bytes: Buffer, reviewed: ImagesReviewed): MediaProblem | null {
  const worlds = isPng(bytes) ? pngWorlds(bytes) : [];
  if (worlds.includes(LIVE)) return 'live';
  if (worlds.some((world) => world !== SYNTHETIC)) return 'unknown-world';
  if (worlds.length > 0) return null;
  const hash = reviewed[path];
  if (hash === sha256Bytes(bytes)) return null;
  return hash === undefined ? 'unreviewed' : 'changed';
}

const MEDIA_SAYS: Readonly<Record<MediaProblem, string>> = {
  live: `${WORLD_KEY}=${LIVE}: a shot of the real site (pnpm see --live) never goes into the repository: take it on the stand (pnpm see <scenario>, --showcase)`,
  'unknown-world': `a ${WORLD_KEY} other than ${SYNTHETIC}`,
  unreviewed: `no one has looked at it: a PNG of pnpm see carries ${WORLD_KEY}=${SYNTHETIC} (after a resize: node tools/privacy/png.ts carry <shot> <file>); anything else: look at it for names, ids, faces and addresses, then pnpm privacy --review <file>`,
  changed: 'changed since it was looked at (images-reviewed.json holds another sha256): look at it again, then pnpm privacy --review <file>',
};

// ── the gate ───────────────────────────────────────────────────────────────

export interface CheckResult {
  readonly lines: readonly string[];
  readonly firstParty: number;
  readonly vendor: number;
  /** Pictures and sounds that do not pass, and entries of images-reviewed.json that match nothing. */
  readonly media: number;
  readonly files: number;
}

export function check(root: string, lookup: Lookup, baseline: VendorBaseline, paths: readonly string[] = trackedFiles(root), reviewed: ImagesReviewed = {}): CheckResult {
  const lines: string[] = [];
  let firstParty = 0;
  let vendor = 0;
  let media = 0;
  /** The current sha256 of each tracked picture or sound, for the entries of images-reviewed.json. */
  const mediaNow = new Map<string, string>();
  const changed = new Set<string>();
  const vendorScans: FileScan[] = [];
  const displayOf = (path: string, n: number, scan: FileScan): string => (scan.hits.some((hit) => hit.line === 0) ? `git-ls-files#${n}` : path);
  paths.forEach((path, i) => {
    const scan = scanFile(root, path, lookup);
    if (scan === null) return;
    if (MEDIA.test(path) && lstatSync(join(root, path)).isFile()) {
      const bytes = readFileSync(join(root, path));
      mediaNow.set(path, scan.blobSha256);
      const problem = mediaProblem(path, bytes, reviewed);
      if (problem === 'changed') changed.add(path);
      if (problem !== null) {
        media += 1;
        lines.push(`${displayOf(path, i + 1, scan)}: ${MEDIA_SAYS[problem]}`);
      }
    }
    if (inVendorBaseline(path)) {
      vendorScans.push(scan);
      return;
    }
    if (scan.hits.length === 0) return;
    firstParty += scan.hits.length;
    const display = displayOf(path, i + 1, scan);
    for (const hit of scan.hits) lines.push(formatHit(display, hit));
  });
  for (const { scan, pinned } of vendorViolations(vendorScans, baseline)) {
    vendor += scan.hits.length;
    const display = displayOf(scan.path, paths.indexOf(scan.path) + 1, scan);
    lines.push(`${display}: vendored from the hub, ${scan.hits.length} hit(s) — ${pinned === null ? 'a file the baseline does not know' : `the baseline pins ${pinned}`} (clean the hub, or see tools/privacy/check.ts)`);
    for (const hit of scan.hits) lines.push(`  ${formatHit(display, hit)}`);
  }
  Object.entries(reviewed).forEach(([path, hash], i) => {
    const now = mediaNow.get(path);
    // A file reported above as changed since its review is not reported twice.
    if (now === hash || changed.has(path)) return;
    media += 1;
    const display = scanText(path, lookup, true).length > 0 ? `images-reviewed.json#${i + 1}` : path;
    lines.push(`tools/privacy/images-reviewed.json: ${display}: ${now === undefined ? 'no such tracked picture or sound: remove the entry' : 'its sha256 is not the file\'s any more: remove the entry, or look again and pnpm privacy --review it'}`);
  });
  return { lines, firstParty, vendor, media, files: paths.length };
}

/** `--review <file>…`: a person looked at these pictures or sounds; their sha256 go into images-reviewed.json. */
function review(root: string, files: readonly string[]): void {
  const tracked = new Set(trackedFiles(root));
  const reviewed = { ...readImagesReviewed() };
  for (const file of files) {
    const path = relative(root, join(process.cwd(), file)).split('\\').join('/');
    if (!MEDIA.test(path)) throw new Error(`privacy: --review takes pictures and sounds; ${file} has its text checked instead`);
    if (!tracked.has(path)) throw new Error(`privacy: ${file} is not tracked (git add it first)`);
    const bytes = readFileSync(join(root, path));
    if (isPng(bytes) && pngWorlds(bytes).includes(LIVE)) throw new Error(`privacy: ${file} is a shot of the real site (${WORLD_KEY}=${LIVE}): it never goes into the repository`);
    reviewed[path] = sha256Bytes(bytes);
  }
  writeFileSync(IMAGES_REVIEWED_FILE, imagesReviewedJson(reviewed));
  console.log(`privacy: ${files.length} file(s) marked as looked at in tools/privacy/images-reviewed.json`);
}

function main(): void {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const args = process.argv.slice(2);
  if (args[0] === '--review') {
    review(root, args.slice(1));
    return;
  }
  const result = check(root, lookupOf(readDenylist()), readVendorBaseline(), trackedFiles(root), readImagesReviewed());
  for (const line of result.lines) console.log(line);
  if (result.firstParty + result.vendor > 0) {
    console.error(
      `privacy: ${result.firstParty} hit(s) in our files, ${result.vendor} in vendored files beyond the baseline — a real name, id or address (denylist.json), or a home folder / root@ address. Use the synthetic world (model-one, chatter1, 203.0.113.10, ~).`,
    );
  }
  if (result.media > 0) console.error(`privacy: ${result.media} picture(s) or sound(s) not cleared: a shot of pnpm see on the stand, or one a person looked at (images-reviewed.json).`);
  if (result.firstParty + result.vendor + result.media > 0) process.exit(1);
  console.log(`privacy: clean (${result.files} tracked files; vendored hub files within vendor-baseline.json; pictures and sounds from the stand or looked at)`);
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) main();
