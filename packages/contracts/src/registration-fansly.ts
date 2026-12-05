// 1.15.0, R20 P11a: the header's own client, like the vault's; no DOM or network. Its view, client and format are the
// shared ones of both sites (./registration.ts, since 2026-12-05): only Fansly's target of a read is here.

export interface RegistrationTarget {
  readonly accountId: string;
  readonly loginEpoch: string;
  readonly groupId: string;
  readonly fanId: string | null;
}
