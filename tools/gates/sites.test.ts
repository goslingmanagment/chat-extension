// The site literals of the gate between the sites (sites.ts): any one found is a violation, with no list of tolerated ones.

import { describe, expect, it } from 'vitest';

import { checkSiteLiterals } from './sites.ts';

const messages = (path: string, text: string): string[] => checkSiteLiterals([{ path, text }]).map((violation) => `${violation.gate}: ${violation.path}:${violation.line} — ${violation.message}`);

const SHARED = 'shared code names no site: take it from the binding, the site profile or the feature manifest (docs/project-unite/architecture.md §1.8).';

describe('gate: site literals', () => {
  it.each(['packages/core/src/application/preview/controller.ts', 'packages/ui/src/dock/Strip.tsx', 'packages/hub/src/facade.ts', 'packages/host-kit/src/main/bridge.ts'])('one literal in shared code is red at its line: %s', (path) => {
    expect(messages(path, "const ok = 1;\nconst chat = { host: 'chatspace' };")).toEqual([`site-literal: ${path}:2 — 'chatspace' as a value — ${SHARED}`]);
  });

  it('every literal is its own violation: a value twice, a comparison, a type, a key', () => {
    const path = 'packages/core/src/application/x.ts';
    const text = ["const a = 'chatspace';", "const b = 'chatspace';", "if (platform === 'fansly') skip();", "type Kind = 'fansly-web';", 'const tones = { onlyfans: 1 };'].join('\n');
    expect(messages(path, text)).toEqual([
      `site-literal: ${path}:1 — 'chatspace' as a value — ${SHARED}`,
      `site-literal: ${path}:2 — 'chatspace' as a value — ${SHARED}`,
      `site-literal: ${path}:3 — 'fansly' as a comparison — ${SHARED}`,
      `site-literal: ${path}:4 — 'fansly-web' as a type — ${SHARED}`,
      `site-literal: ${path}:5 — 'onlyfans' as a key — ${SHARED}`,
    ]);
  });

  it("a site's own code may name its site and no other", () => {
    const path = 'packages/host-fansly/src/isolated/route.ts';
    expect(messages(path, "const own = 'fansly-web';\nconst other = 'chatspace';")).toEqual([
      `site-literal: ${path}:2 — 'chatspace' as a value — fansly-web's own code names no other site (docs/project-unite/architecture.md §1.8).`,
    ]);
  });

  it('only a value counts: not another platform, a comment, a longer text or a module path; the contracts name the sites', () => {
    expect(messages('packages/ui/src/pages/x.tsx', "// 'chatspace'\nif (os.platform === 'mac') skip();\nconst key = msg('row.chatspace');\nimport { x } from 'fansly';")).toEqual([]);
    expect(messages('packages/contracts/src/hosts.ts', "export const KINDS = ['chatspace', 'fansly-web'];")).toEqual([]);
  });
});
