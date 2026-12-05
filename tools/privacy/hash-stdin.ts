// Builds denylist.json from the plain dictionary on stdin; the plain dictionary never enters the repository (it lives
// on the owner's machine, outside every repo). One line per entry group, `#` starts a comment:
//
//   <category> <token> [<token> …]      category: model | team | fan | id | ip
//
// A token is one word as the gate tokenizes it (a name and each of its word forms, a nickname, a handle, a slug such
// as `name_surname`, an id of 5+ digits, an IPv4 address); `first+second` is a pair of consecutive words (a bigram).
// Each token is normalized as the gate does (NFKC, lower case, «ё» → «е») and only its SHA-256 is written.
//
//   node tools/privacy/hash-stdin.ts < <plain dictionary> > tools/privacy/denylist.json
//
// It prints counts to stderr, never a token.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { CATEGORIES, type Category, type Denylist, normalizeToken, sha256 } from './denylist.ts';

export function denylistOf(source: string): Denylist {
  const sets = Object.fromEntries(CATEGORIES.map((category) => [category, new Set<string>()])) as Record<Category, Set<string>>;
  source.split('\n').forEach((raw, i) => {
    const line = raw.replace(/#.*$/, '').trim();
    if (line === '') return;
    const [category, ...tokens] = line.split(/\s+/);
    if (!(CATEGORIES as readonly string[]).includes(category ?? '')) throw new Error(`privacy: line ${i + 1}: unknown category (expected ${CATEGORIES.join(' | ')})`);
    for (const token of tokens) sets[category as Category].add(sha256(normalizeToken(token.split('+').join(' '))));
  });
  const categories = Object.fromEntries(CATEGORIES.map((category) => [category, [...sets[category]].sort()])) as unknown as Record<Category, readonly string[]>;
  return { version: 1, categories };
}

export const denylistJson = (denylist: Denylist): string => `${JSON.stringify(denylist, null, 2)}\n`;

function main(): void {
  const denylist = denylistOf(readFileSync(0, 'utf8'));
  process.stdout.write(denylistJson(denylist));
  console.error(`privacy: ${CATEGORIES.map((category) => `${category} ${denylist.categories[category].length}`).join(', ')} hashes`);
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) main();
