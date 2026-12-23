// The pins of the vendored packages (tests/vendor-pins.json), as their manifests say them: `pnpm vendor:pin` writes
// them after a re-vendor; `pnpm gates` and the release gate (tools/release/gate.ts) both ask `vendorProblems`, so a merged
// PR never leaves main unreleasable for its vendored packages. Never written by hand.

export interface SdkManifest {
  readonly contractHash?: unknown;
  readonly sourceCommit?: unknown;
}
export interface HotkeysManifest {
  readonly sha256?: unknown;
  readonly sourceCommit?: unknown;
}
export interface VendorPins {
  readonly kernelSdk: { readonly contractHash: unknown; readonly sourceCommit: unknown; readonly note: string };
  readonly chatgooseHotkeys: { readonly sha256: unknown; readonly sourceCommit: unknown; readonly note: string };
}

const short = (commit: unknown): string => (typeof commit === 'string' ? commit.slice(0, 12) : String(commit));

export function pinsOf(sdk: SdkManifest, hotkeys: HotkeysManifest): VendorPins {
  return {
    kernelSdk: {
      contractHash: sdk.contractHash,
      sourceCommit: sdk.sourceCommit,
      note: `Vendored from hub ${short(sdk.sourceCommit)} with the hub's scripts/vendor-sdk.mjs; written by pnpm vendor:pin. A release is vendored only from a hub commit on main that production runs.`,
    },
    chatgooseHotkeys: {
      sha256: hotkeys.sha256,
      sourceCommit: hotkeys.sourceCommit,
      note: `Vendored from hub ${short(hotkeys.sourceCommit)} with the hub's scripts/vendor-hotkeys.mjs; written by pnpm vendor:pin.`,
    },
  };
}

export interface VendorObservation {
  readonly sdk: SdkManifest;
  readonly hotkeys: HotkeysManifest;
  /** tests/vendor-pins.json as it is: any part may be missing. */
  readonly pins: { readonly kernelSdk?: SdkManifest; readonly chatgooseHotkeys?: HotkeysManifest };
}

/** What is wrong with the vendored packages; [] — they come from exact clean hub commits and are the pinned ones (HB-005, HK-033). */
export function vendorProblems({ sdk, hotkeys, pins }: VendorObservation): string[] {
  const problems: string[] = [];
  if (typeof sdk.contractHash !== 'string' || !/^[0-9a-f]{64}$/.test(sdk.contractHash)) problems.push('the SDK manifest has no contract hash');
  // A `-dirty` suffix means the SDK was generated from an uncommitted hub tree: it cannot be tied to a commit.
  if (typeof sdk.sourceCommit !== 'string' || !/^[0-9a-f]{40}$/.test(sdk.sourceCommit)) problems.push(`the SDK's sourceCommit ${JSON.stringify(sdk.sourceCommit)} is not an exact clean hub commit`);
  if (typeof hotkeys.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(hotkeys.sha256)) problems.push('the hotkeys manifest has no sha256');
  if (sdk.contractHash !== pins.kernelSdk?.contractHash || sdk.sourceCommit !== pins.kernelSdk?.sourceCommit) problems.push('the SDK differs from tests/vendor-pins.json: run pnpm vendor:pin after a re-vendor');
  if (hotkeys.sha256 !== pins.chatgooseHotkeys?.sha256) problems.push('the hotkeys differ from tests/vendor-pins.json: run pnpm vendor:pin after a re-vendor');
  return problems;
}
