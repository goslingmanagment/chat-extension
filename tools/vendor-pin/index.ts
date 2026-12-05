// `pnpm vendor:pin`: writes tests/vendor-pins.json from the vendored manifests (vendor/kernel-sdk, vendor/chatgoose-hotkeys)
// after a re-vendor with the hub's scripts. `pnpm gates` fails while the pins and the manifests differ.
//
// It also rewrites tools/privacy/vendor-baseline.json: the hub-made vendored files (vendor/kernel-sdk, vendor/hub-look)
// still name real people until the hub is cleaned, and the baseline pins each file's hits. A re-vendor may lower them,
// never raise them: a new file with a hit or a higher count stops here, before anything is written (clean the hub first).

import { readFileSync, writeFileSync } from 'node:fs';

import { REPO_ROOT } from '../lib/paths.ts';
import { currentVendorBaseline, lookupOf, readVendorBaseline, VENDOR_BASELINE_FILE, vendorBaselineGrowth, vendorBaselineJson } from '../privacy/check.ts';
import { readDenylist } from '../privacy/denylist.ts';
import { pinsOf } from './pins.ts';

const baseline = currentVendorBaseline(REPO_ROOT, lookupOf(readDenylist()));
const growth = vendorBaselineGrowth(readVendorBaseline(), baseline);
if (growth.length > 0) {
  for (const file of growth) console.error(`  ${file.path}: ${file.before} → ${file.after} hit(s)`);
  console.error('vendor:pin: the re-vendored hub files name more real people than tools/privacy/vendor-baseline.json allows (above; `pnpm privacy` shows where) — clean the hub first. Nothing written.');
  process.exit(1);
}

const json = (path: string): Record<string, unknown> => JSON.parse(readFileSync(`${REPO_ROOT}${path}`, 'utf8')) as Record<string, unknown>;
const pins = pinsOf(json('vendor/kernel-sdk/kernel-sdk.vendor.json'), json('vendor/chatgoose-hotkeys/chatgoose-hotkeys.vendor.json'));
writeFileSync(`${REPO_ROOT}tests/vendor-pins.json`, `${JSON.stringify(pins, null, 2)}\n`);
writeFileSync(VENDOR_BASELINE_FILE, vendorBaselineJson(baseline));
console.log(`vendor:pin: SDK ${String(pins.kernelSdk.contractHash).slice(0, 12)}… from hub ${String(pins.kernelSdk.sourceCommit).slice(0, 12)}, hotkeys ${String(pins.chatgooseHotkeys.sha256).slice(0, 12)}…, privacy baseline ${Object.keys(baseline).length} vendored file(s)`);
