// What a connection report says of this browser: the class of the previews' server, never an address of it.

import { describe, expect, it } from 'vitest';

import { type BrowserApi } from './browser-api';
import { poolClassOf, readFirefoxRuntime, readPoolOf } from './network-facts';
import { createFakeBrowser } from './test-support/fake-browser';

const api = (over: object): BrowserApi => Object.assign(Object.create(createFakeBrowser().startBackground().api) as BrowserApi, over);

describe('the pool of the previews’ server', () => {
  it('names Cloudflare’s blocks to their edges; anything else is «other», a router of the person’s own network too', () => {
    const pools = { '104.16.0.0': 'cf_classic', '104.27.255.255': 'cf_classic', '104.28.0.1': 'other', '172.64.0.1': 'cf_classic', '172.71.255.255': 'cf_classic', '172.72.0.1': 'other', '8.47.69.7': 'cf_8x', '8.6.112.7': 'cf_8x', '8.8.8.8': 'other', '192.168.0.1': 'other', '2606:4700::6810:1': 'cf_v6', '2A06:98C1::1': 'cf_v6', 'fe80::1': 'other', '1.2.3': 'other', '1.2.3.999': 'other', '': 'other' };
    for (const [address, pool] of Object.entries(pools)) expect([address, poolClassOf(address)]).toEqual([address, pool]);
  });

  it('is «unknown» without the `dns` permission, and says no address with it', async () => {
    expect(await readPoolOf('previews.example.test', api({}))).toEqual({ pool: 'unknown', isTrr: null });
    expect(await readPoolOf('previews.example.test', api({ dns: { resolve: () => Promise.resolve({ addresses: ['10.0.0.1', '104.16.0.1'], isTRR: true }) } }))).toEqual({ pool: 'other', isTrr: true });
    expect(await readPoolOf('previews.example.test', api({ dns: { resolve: () => Promise.reject(new Error('NS_ERROR_UNKNOWN_HOST 10.0.0.1')) } }))).toEqual({ pool: 'unknown', isTrr: null });
  });
});

describe('Firefox and the system', () => {
  it('are read from `runtime`; what does not look like a version is not repeated', async () => {
    const runtime = (version: string, arch: string) => ({ runtime: { getBrowserInfo: () => Promise.resolve({ name: 'Firefox', vendor: 'Mozilla', version, buildID: '1' }), getPlatformInfo: () => Promise.resolve({ os: 'win', arch }) } });
    expect(await readFirefoxRuntime(api(runtime('146.0.1', 'x86-64')))).toEqual({ version: '146.0.1', os: 'windows', arch: 'x86-64' });
    expect(await readFirefoxRuntime(api(runtime('http://a.example.test', 'X 86')))).toEqual({ version: null, os: 'windows', arch: null });
  });
});
