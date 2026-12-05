// The privacy gate's dictionary (check.ts): real names, nicknames and their word forms, real numeric ids and the
// servers' addresses that must never be in this public repository — as SHA-256 of the normalized token only, so the
// dictionary itself names nobody. The plain list lives outside the repository on the owner's machine; `hash-stdin.ts`
// turns it into denylist.json. tools/archive-check reads the `id` hashes from here too.
//
// Plain Node, no dependencies: the CI job `privacy` runs before (and without) `pnpm install`.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const CATEGORIES = ['model', 'team', 'fan', 'id', 'ip'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Denylist {
  readonly version: 1;
  /** Per category: sorted SHA-256 (hex) of normalized tokens. A hit is reported by its index here, never its text. */
  readonly categories: Readonly<Record<Category, readonly string[]>>;
}

/** The one normalization of the gate and of the dictionary: NFKC, lower case, «ё» as «е». */
export const normalizeToken = (text: string): string => text.normalize('NFKC').toLowerCase().replaceAll('ё', 'е');

export const sha256 = (text: string): string => createHash('sha256').update(text, 'utf8').digest('hex');

const HASH = /^[0-9a-f]{64}$/;

export function parseDenylist(json: unknown): Denylist {
  const root = json as { version?: unknown; categories?: Record<string, unknown> } | null;
  if (root === null || typeof root !== 'object' || root.version !== 1 || typeof root.categories !== 'object' || root.categories === null) {
    throw new Error('privacy: denylist.json must be { "version": 1, "categories": { … } }');
  }
  const categories = {} as Record<Category, readonly string[]>;
  for (const category of CATEGORIES) {
    const hashes = root.categories[category] ?? [];
    if (!Array.isArray(hashes) || !hashes.every((hash) => typeof hash === 'string' && HASH.test(hash))) {
      throw new Error(`privacy: denylist.json category «${category}» must be a list of lower-case SHA-256 hex strings`);
    }
    categories[category] = hashes as string[];
  }
  const unknown = Object.keys(root.categories).filter((name) => !(CATEGORIES as readonly string[]).includes(name));
  if (unknown.length > 0) throw new Error(`privacy: denylist.json has unknown categories: ${unknown.join(', ')}`);
  return { version: 1, categories };
}

export const DENYLIST_FILE = new URL('./denylist.json', import.meta.url);

export function readDenylist(file: URL | string = DENYLIST_FILE): Denylist {
  return parseDenylist(JSON.parse(readFileSync(file, 'utf8')));
}

let realIds: ReadonlySet<string> | null = null;

/** Real ids (OnlyMonster accounts and chats, platform accounts): sha256 of the decimal string — tools/archive-check. */
export function realIdSha256(): ReadonlySet<string> {
  realIds ??= new Set(readDenylist().categories.id);
  return realIds;
}
