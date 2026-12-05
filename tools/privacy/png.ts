// The world a picture shows, as `pnpm see` writes it into every shot (packages/testing/e2e/see/kit.ts
// `markPictureWorld`): a PNG text chunk `cg-world`: `synthetic` (the stand, the showcase) or `live` (--live, the
// real fansly.com). The privacy gate (check.ts) reads it: a tracked PNG with `synthetic` needs no review, one with
// `live` never passes.
//
// A tool that resizes or crops a shot (`sips -Z 1600`, an editor) drops text chunks. `carry` puts the shot's world
// back on its copy:
//
//   node tools/privacy/png.ts carry .cache/see/latest/02-spenders.png changes/spenders-all-payers.png
//
// Plain Node, no dependencies: the CI job `privacy` runs before (and without) `pnpm install`.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';

export const WORLD_KEY = 'cg-world';
export const SYNTHETIC = 'synthetic';
export const LIVE = 'live';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export const isPng = (bytes: Buffer): boolean => bytes.length >= 8 && bytes.subarray(0, 8).equals(SIGNATURE);

interface Chunk {
  readonly type: string;
  readonly start: number;
  readonly end: number;
  readonly data: Buffer;
}

/** The chunks up to IEND; null if not a PNG, or a chunk runs past the end, or there is no IEND. */
function chunksOf(bytes: Buffer): Chunk[] | null {
  if (!isPng(bytes)) return null;
  const out: Chunk[] = [];
  for (let at = 8; at + 12 <= bytes.length; ) {
    const length = bytes.readUInt32BE(at);
    const end = at + 12 + length;
    if (end > bytes.length) return null;
    const type = bytes.toString('latin1', at + 4, at + 8);
    out.push({ type, start: at, end, data: bytes.subarray(at + 8, at + 8 + length) });
    if (type === 'IEND') return out;
    at = end;
  }
  return null;
}

/** Every `cg-world` value of a PNG's text chunks ([] if none, or not a readable PNG). */
export function pngWorlds(bytes: Buffer): string[] {
  return (chunksOf(bytes) ?? []).flatMap((chunk) => {
    if (chunk.type !== 'tEXt') return [];
    const zero = chunk.data.indexOf(0);
    return zero > 0 && chunk.data.toString('latin1', 0, zero) === WORLD_KEY ? [chunk.data.toString('latin1', zero + 1)] : [];
  });
}

/** The PNG with `cg-world=<world>` right after IHDR, and no other `cg-world`. */
export function withWorld(bytes: Buffer, world: string): Buffer {
  const chunks = chunksOf(bytes);
  if (chunks === null || chunks[0]?.type !== 'IHDR') throw new Error('not a PNG');
  const body = Buffer.from(`tEXt${WORLD_KEY}\0${world}`, 'latin1');
  const chunk = Buffer.alloc(body.length + 8);
  chunk.writeUInt32BE(body.length - 4, 0);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), body.length + 4);
  const keep = chunks.filter((each) => !(each.type === 'tEXt' && each.data.toString('latin1', 0, WORLD_KEY.length + 1) === `${WORLD_KEY}\0`));
  return Buffer.concat([SIGNATURE, ...keep.flatMap((each, i) => (i === 0 ? [bytes.subarray(each.start, each.end), chunk] : [bytes.subarray(each.start, each.end)]))]);
}

function main(): void {
  const [command, from, to] = process.argv.slice(2);
  if (command !== 'carry' || from === undefined || to === undefined) {
    console.error('usage: node tools/privacy/png.ts carry <the shot of pnpm see> <its resized or cropped copy>');
    process.exit(2);
  }
  const worlds = [...new Set(pngWorlds(readFileSync(from)))];
  if (worlds.length !== 1) {
    console.error(`privacy: ${from} says ${worlds.length === 0 ? 'no world' : `several worlds (${worlds.join(', ')})`}: nothing to carry (only a shot of pnpm see has one)`);
    process.exit(1);
  }
  writeFileSync(to, withWorld(readFileSync(to), worlds[0] as string));
  console.log(`privacy: ${to} now says ${WORLD_KEY}=${worlds[0] as string}`);
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) main();
