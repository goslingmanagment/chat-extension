// The gates that keep the two sites apart (docs/project-unite/architecture.md
// §1.8; R20 F9a — the early gates; R20 F9b — the final ones, with no
// exceptions). Pure functions over {path, text}; index.ts feeds them the repo
// and the release build.
//
// 1. Site literals, by AST and by meaning. Shared code (core, ui, hub and the
//    shared page mechanics of host-kit) names no site: no string equal to a
//    value of HostKind or Platform, no comparison with one, no table keyed by
//    one, no read of such a key. A site's own code names no OTHER site. A value
//    counts wherever it stands — a comparison, a switch, a literal type, an
//    object key written without quotes — and only a value does:
//    `platform === 'mac'`, `host === null`, a comment, a longer text or an i18n
//    key never trip it. Every literal found is a violation: there is no list
//    of tolerated ones.
// 2. No Fansly data in ChatSpace's bundles: the strings only Fansly's own
//    modules carry (its bridge types, tab requests, error codes, text keys,
//    API address) are derived from the source and searched for in the build.
// 3. No build field of the host registry in any bundle.
//
// The package graph itself is .dependency-cruiser.cjs; whose path is whose is
// one table for both, site-paths.cjs.
//
// Relative imports carry `.ts`: this file runs under plain Node 26.

import { createRequire } from 'node:module';

import ts from 'typescript';

import type { HostDescriptor } from '../../apps/extension/src/hosts/index.ts';
import { HOST_KINDS, HOST_PLATFORM, type HostKind } from '../../packages/contracts/src/hosts.ts';
import { lineOf, parse, walk, type SourceFile, type Violation } from './checks.ts';

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── Whose path is whose ─────────────────────────────────────────────────────

const sitePaths = createRequire(import.meta.url)('./site-paths.cjs') as {
  readonly FANSLY_OWNED: string;
  readonly CHATSPACE_OWNED: string;
  readonly TELEGRAM_OWNED: string;
  readonly NEUTRAL: readonly string[];
};

/** A site's own paths, by its kind: a new host kind does not typecheck until it has its row. */
const OWNED_PATHS = { chatspace: sitePaths.CHATSPACE_OWNED, 'fansly-web': sitePaths.FANSLY_OWNED, 'telegram-web': sitePaths.TELEGRAM_OWNED } as const satisfies Record<HostKind, string>;

export interface Site {
  readonly kind: HostKind;
  /** What names the site in code: its host kind and the platform it serves (contracts hosts.ts). */
  readonly values: readonly string[];
  /** Its own paths (site-paths.cjs). */
  readonly owned: RegExp;
}

export const SITES: readonly Site[] = HOST_KINDS.map((kind) => ({ kind, values: [kind, HOST_PLATFORM[kind]], owned: new RegExp(OWNED_PATHS[kind]) }));

/** Every value that names a site, with the site it names. */
const SITE_OF_VALUE: ReadonlyMap<string, HostKind> = new Map(SITES.flatMap((site) => site.values.map((value) => [value, site.kind] as const)));

const NEUTRAL_PATHS: readonly RegExp[] = sitePaths.NEUTRAL.map((source) => new RegExp(source));

/** The site a path belongs to by its name; null — shared (or nobody's). */
export function siteOfPath(path: string): Site | null {
  return SITES.find((site) => site.owned.test(path)) ?? null;
}

/** Documents, tests, the test package, tools: no bundle is built from the file, and no gate of the sites reads it as code that ships. */
export function isNeutralPath(path: string): boolean {
  return NEUTRAL_PATHS.some((pattern) => pattern.test(path));
}

// ── 1. Site literals ────────────────────────────────────────────────────────

/** Shared code that names no site at all: core, ui, the hub layer and the shared mechanics of the page (host-kit, R20 P5). */
export const SITE_FREE_SCOPES: readonly RegExp[] = [/^packages\/core\/src\//, /^packages\/ui\/src\//, /^packages\/hub\/src\//, /^packages\/host-kit\/src\//];
/** The one shared module that decides by site: the admission of a feature on a host (architecture.md §1.4). */
export const SITE_LITERALS_ALLOWED: readonly RegExp[] = [/^packages\/core\/src\/domain\/features\/admission\.ts$/];
/** How a site value stands in the code. */
export type SiteLiteralUse = 'value' | 'comparison' | 'key' | 'type';

export interface SiteLiteral {
  readonly path: string;
  readonly line: number;
  /** The value: a host kind or a platform. */
  readonly value: string;
  readonly use: SiteLiteralUse;
}

/**
 * The site values a file may not name: every site's in shared code, the other sites' in a site's own code; null —
 * the file is not gated (the contracts, the platform, the composition roots, the host registry, tests).
 */
export function forbiddenSiteValues(path: string): ReadonlySet<string> | null {
  // Tests and the test package name both sites freely.
  if (isNeutralPath(path)) return null;
  const owner = siteOfPath(path);
  if (owner !== null) return new Set(SITES.filter((site) => site !== owner).flatMap((site) => site.values));
  if (!SITE_FREE_SCOPES.some((pattern) => pattern.test(path)) || SITE_LITERALS_ALLOWED.some((pattern) => pattern.test(path))) return null;
  return new Set(SITE_OF_VALUE.keys());
}

const NAMED_MEMBERS = new Set([
  ts.SyntaxKind.PropertyAssignment,
  ts.SyntaxKind.ShorthandPropertyAssignment,
  ts.SyntaxKind.PropertySignature,
  ts.SyntaxKind.PropertyDeclaration,
  ts.SyntaxKind.MethodDeclaration,
  ts.SyntaxKind.MethodSignature,
  ts.SyntaxKind.GetAccessor,
  ts.SyntaxKind.SetAccessor,
  ts.SyntaxKind.EnumMember,
]);
const EQUALITY = new Set([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken]);

/** `{ name: … }`, `interface { name: … }`, `enum { name }`: the node is the member's name. */
function isMemberName(node: ts.Node): boolean {
  const parent = node.parent;
  return NAMED_MEMBERS.has(parent.kind) && (parent as ts.NamedDeclaration).name === node;
}

/** A key read by its name: `x.name`, `const { name } = x`, `const { name: y } = x`. */
function isNamedKey(node: ts.Node): boolean {
  const parent = node.parent;
  if (ts.isPropertyAccessExpression(parent)) return parent.name === node;
  if (ts.isBindingElement(parent) && ts.isObjectBindingPattern(parent.parent)) return parent.propertyName === node || (parent.propertyName === undefined && parent.name === node);
  return false;
}

/** A key given as an expression — `x['name']`, `{ ['name']: … }`: a key only when the expression is the string itself. */
function isIndexedKey(node: ts.Node): boolean {
  const parent = node.parent;
  return (ts.isElementAccessExpression(parent) && parent.argumentExpression === node) || ts.isComputedPropertyName(parent);
}

/** A module specifier is a path, not a value: `import … from 'x'`, `export … from 'x'`, `import('x')`, `import('x').T`. */
function isModuleSpecifier(node: ts.Node): boolean {
  const parent = node.parent;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent)) return true;
  if (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword) return true;
  return ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent);
}

function useOf(node: ts.Node): SiteLiteralUse {
  if (isMemberName(node) || isNamedKey(node) || isIndexedKey(node)) return 'key';
  const parent = node.parent;
  if (ts.isLiteralTypeNode(parent)) return 'type';
  if ((ts.isBinaryExpression(parent) && EQUALITY.has(parent.operatorToken.kind)) || ts.isCaseClause(parent)) return 'comparison';
  return 'value';
}

/**
 * Every place a gated file names a site value it may not: a string (or a template without substitutions) equal to
 * one, wherever it stands, and a key equal to one written as a bare name. By AST: comments, longer texts and the
 * names of variables are not values.
 */
export function findSiteLiterals(files: readonly SourceFile[]): SiteLiteral[] {
  const found: SiteLiteral[] = [];
  for (const file of files) {
    const forbidden = forbiddenSiteValues(file.path);
    if (forbidden === null) continue;
    const source = parse(file);
    walk(source, (node) => {
      let use: SiteLiteralUse | null = null;
      let value = '';
      if (ts.isStringLiteralLike(node)) {
        if (isModuleSpecifier(node)) return;
        value = node.text;
        use = useOf(node);
      } else if (ts.isIdentifier(node) && (isMemberName(node) || isNamedKey(node))) {
        value = node.text;
        use = 'key';
      }
      if (use !== null && forbidden.has(value)) found.push({ path: file.path, line: lineOf(source, node), value, use });
    });
  }
  return found;
}

const quote = (value: string): string => `'${value}'`;

/** 1. No site literal where it may not stand: each one found is a violation at its line. */
export function checkSiteLiterals(files: readonly SourceFile[]): Violation[] {
  return findSiteLiterals(files).map((literal) => {
    const owner = siteOfPath(literal.path);
    const why = owner === null ? 'shared code names no site: take it from the binding, the site profile or the feature manifest' : `${owner.kind}'s own code names no other site`;
    return { gate: 'site-literal', path: literal.path, line: literal.line, message: `${quote(literal.value)} as a ${literal.use} — ${why} (docs/project-unite/architecture.md §1.8).` };
  });
}

// ── 2. No Fansly data in ChatSpace's bundles ────────────────────────────────

/** The background core: the event page both sites load. Counted with ChatSpace's files (architecture.md §1.8). */
export const BACKGROUND_CORE_FILE = 'background.js';

/**
 * Whether a built file is the site's own — one of its scripts, a file of its lazy build, its background chunk — or
 * the background core: everything a tab of the site and its background load.
 */
export function isSiteArtifact(host: HostDescriptor, path: string): boolean {
  const scripts = [...(host.scripts.main === undefined ? [] : [host.scripts.main]), host.scripts.isolated, ...(host.scripts.notice === undefined ? [] : [host.scripts.notice]), ...(host.scripts.extra ?? [])];
  return path === BACKGROUND_CORE_FILE || path === host.background?.file || path.startsWith(`${host.lazy.root}/`) || scripts.some((script) => script.file === path);
}

/**
 * A marker is a name out of a registry of the site — not a word, a sentence or a token of the web platform (a MIME
 * type, a file name): a dotted name (`fx.batch`, `fansly.voice.start`, a text key), a CG code, an absolute address.
 */
const MARKER_SHAPES: readonly RegExp[] = [/^[A-Za-z][A-Za-z0-9]*(?:\.[A-Za-z][A-Za-z0-9]*)+$/, /^CG-[A-Z0-9]+(?:-[A-Z0-9]+)+$/, /^https?:\/\/\S+$/];
/** Addresses that are tokens of the web platform, not of a site: the W3C's namespaces (`createElementNS` of an SVG). */
const PLATFORM_ADDRESSES: readonly RegExp[] = [/^http:\/\/www\.w3\.org\//];
const MARKER_MIN_LENGTH = 6;

function stringsOf(file: SourceFile): string[] {
  const strings: string[] = [];
  walk(parse(file), (node) => {
    if (ts.isStringLiteralLike(node) && !isModuleSpecifier(node)) strings.push(node.text);
  });
  return strings;
}

/**
 * The strings only a site's own modules carry: every string literal of its files (site-paths.cjs) that has the shape
 * of a registry name and stands in no other file given — the shared source and the vendored packages a bundle is
 * built from. Derived at gate time, so a new registry of the site brings its own markers. What shared code also
 * names — the host kind, the platform, an address the hub's schema knows — is no marker: a ChatSpace bundle carries
 * it by right.
 */
export function deriveSiteMarkers(files: readonly SourceFile[], site: Site): string[] {
  const own = new Set<string>();
  const others = new Set<string>();
  for (const file of files) {
    if (isNeutralPath(file.path)) continue;
    const target = site.owned.test(file.path) ? own : others;
    for (const text of stringsOf(file)) target.add(text);
  }
  return [...own]
    .filter((text) => text.length >= MARKER_MIN_LENGTH && MARKER_SHAPES.some((shape) => shape.test(text)) && !PLATFORM_ADDRESSES.some((token) => token.test(text)) && !others.has(text))
    .sort();
}


/**
 * 2. No built file of `host` carries a marker of another site: a marker counts as a whole string of the bundle (a
 * minifier keeps a string literal verbatim between its quotes), so a longer text that happens to contain one is not
 * a hit.
 */
export function checkSiteMarkers(built: ReadonlyArray<{ readonly path: string; readonly text: string }>, host: HostDescriptor, markers: readonly string[], of: string): Violation[] {
  if (markers.length === 0) throw new Error(`checkSiteMarkers: no markers of ${of} (derive them from its own sources).`);
  const longestFirst = [...markers].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(["'\`])(${longestFirst.map(escapeRegExp).join('|')})\\1`, 'g');
  const violations: Violation[] = [];
  for (const file of built) {
    if (!/\.[cm]?js$/.test(file.path) || !isSiteArtifact(host, file.path)) continue;
    const hits = [...file.text.matchAll(pattern)];
    const first = hits[0];
    if (first === undefined) continue;
    const found = [...new Set(hits.map((hit) => hit[2] ?? ''))];
    const shown = found.slice(0, 3).map((text) => `«${text}»`);
    const more = found.length > 3 ? ` and ${found.length - 3} more` : '';
    violations.push({
      gate: 'site-markers',
      path: file.path,
      line: file.text.slice(0, first.index).split('\n').length,
      message: `a file ${host.kind} loads carries data of ${of}: ${shown.join(', ')}${more} (docs/project-unite/architecture.md §1.8, §3.2).`,
    });
  }
  return violations;
}

// ── 3. No build field in a bundle ───────────────────────────────────────────

/** What of the host registry is build data and must never ship (architecture.md §1.2): the strings its entries carry for the tools alone. */
export function registryBuildFields(hosts: readonly HostDescriptor[]): string[] {
  return hosts.flatMap((host) => [
    ...Object.values(host.lazy.entries),
    host.contractCheck.module,
    host.contractCheck.bundlesRootEnv,
    ...host.mainWorldSources,
    ...[...host.archiveMarkers.code, ...host.archiveMarkers.libraries].map((marker) => marker.source),
  ]);
}

/** 3. No built file carries a build field of the host registry: they are for the tools. */
export function checkBuildData(built: ReadonlyArray<{ readonly path: string; readonly text: string }>, hosts: readonly HostDescriptor[]): Violation[] {
  const fields = registryBuildFields(hosts);
  if (fields.length === 0) throw new Error('checkBuildData: the host registry has no build field to look for.');
  const violations: Violation[] = [];
  for (const file of built) {
    if (!/\.(?:js|html|css|json)$/.test(file.path)) continue;
    for (const field of fields) {
      const at = file.text.indexOf(field);
      if (at >= 0) violations.push({ gate: 'build-data', path: file.path, line: file.text.slice(0, at).split('\n').length, message: `a build field of the host registry is in the bundle: «${field}» (docs/project-unite/architecture.md §1.2).` });
    }
  }
  return violations;
}
