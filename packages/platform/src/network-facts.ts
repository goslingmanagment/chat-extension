// What a connection report says of this browser (wave E2): Firefox's full version, the system and the processor from
// `runtime`, and through which pool of addresses OnlyMonster's preview server is reached. The addresses themselves stay
// in this file: only the class of the pool and «DNS over HTTPS or not» leave it, so an address of the person's own
// network (a router answering for the name) reads as `other` and nothing more.
//
// `browser.dns` needs the `dns` permission. The manifest does not ask for it (an update that asked would show Firefox's
// prompt), so today the API is absent and the answer is `unknown`; the wrapper is ready for the day it is granted.

import type { PreviewPoolClass } from '@cg/contracts/hub';

import { defaultBrowser, type BrowserApi } from './browser-api';
import { clientOsOf, type ClientOs } from './env';

export interface FirefoxRuntime {
  /** `157.0.1`; null — the browser did not say. */
  readonly version: string | null;
  readonly os: ClientOs;
  /** `x86-64`, `aarch64`…; null — the browser did not say. */
  readonly arch: string | null;
}

const VERSION = /^\d{1,4}(?:\.\d{1,6}){0,3}[a-z0-9.]{0,8}$/;
const ARCH = /^[a-z0-9_-]{1,20}$/;

export async function readFirefoxRuntime(api: BrowserApi = defaultBrowser()): Promise<FirefoxRuntime> {
  const [info, platform] = await Promise.all([
    (async () => api.runtime.getBrowserInfo?.())().catch(() => undefined),
    (async () => api.runtime.getPlatformInfo())().catch(() => undefined),
  ]);
  const version = info?.version ?? '';
  const arch = platform?.arch ?? '';
  return { version: VERSION.test(version) ? version : null, os: clientOsOf(platform?.os), arch: ARCH.test(arch) ? arch : null };
}

/** [first address, prefix length] of Cloudflare's IPv4 blocks, by pool. */
const V4_POOLS: readonly (readonly [string, number, PreviewPoolClass])[] = [
  ['104.16.0.0', 13, 'cf_classic'],
  ['104.24.0.0', 14, 'cf_classic'],
  ['172.64.0.0', 13, 'cf_classic'],
  ['8.47.69.0', 24, 'cf_8x'],
  ['8.6.112.0', 24, 'cf_8x'],
];

function ipv4Of(address: string): number | null {
  const parts = address.split('.');
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    const byte = Number(part);
    if (!/^\d{1,3}$/.test(part) || byte > 255) return null;
    value = value * 256 + byte;
  }
  return value;
}

/** The pool one address belongs to. */
export function poolClassOf(address: string): PreviewPoolClass {
  const v4 = ipv4Of(address);
  if (v4 !== null) {
    const found = V4_POOLS.find(([base, prefix]) => {
      const size = 2 ** (32 - prefix);
      return Math.floor(v4 / size) === Math.floor((ipv4Of(base) ?? -1) / size);
    });
    return found?.[2] ?? 'other';
  }
  // Cloudflare's IPv6: 2606:4700::/32 and 2a06:98c0::/29.
  const [first, second] = address.toLowerCase().split(':', 2).map((part) => Number.parseInt(part, 16));
  if (first === 0x2606 && second === 0x4700) return 'cf_v6';
  if (first === 0x2a06 && second !== undefined && (second & 0xfff8) === 0x98c0) return 'cf_v6';
  return 'other';
}

export interface ResolvedPool {
  readonly pool: PreviewPoolClass;
  /** DNS over HTTPS answered; null — not known. */
  readonly isTrr: boolean | null;
}

const UNKNOWN_POOL: ResolvedPool = { pool: 'unknown', isTrr: null };

/** The pool of a host's first address (the one Firefox tries first); `unknown` without the API or an answer. */
export async function readPoolOf(hostname: string, api: BrowserApi = defaultBrowser()): Promise<ResolvedPool> {
  try {
    const record = await api.dns?.resolve(hostname);
    const address = record?.addresses[0];
    if (record === undefined || address === undefined) return UNKNOWN_POOL;
    return { pool: poolClassOf(address), isTrr: typeof record.isTRR === 'boolean' ? record.isTRR : null };
  } catch {
    return UNKNOWN_POOL;
  }
}
