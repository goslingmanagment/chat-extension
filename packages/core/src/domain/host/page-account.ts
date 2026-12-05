// The account a site lists for a hub page (2026-12-05): one ChatSpace tab loads every account of the person, so a
// greeting reminder's «Hi» about a fan of another page of the same tab moves the route to that page's own account. Which
// account that is follows the hub's own rule of a binding (hub bootstrap-rules.ts `resolveBinding`, AU-022…AU-025),
// read the other way round: the owner's explicit entry of a host account (`bindingsByHost`) wins, otherwise the one page
// of the same platform with the same platform account. Never by a name (AU-023), never a guess between two.

import { hostBindingKey, type Bootstrap } from '@cg/contracts/hub';
import { narrowPlatform, type HostAccount } from '@cg/contracts/ids';

/** The page a host account binds to, as the hub binds it; null — none, two, or an account the site has not read yet. */
export function pageIdOfAccount(bootstrap: Bootstrap, account: HostAccount): number | null {
  if (account.platformAccountId === null) return null;
  const explicit = bootstrap.bindingsByHost[hostBindingKey(account.host, account.hostAccountId)];
  const candidates = explicit !== undefined ? bootstrap.pages.filter((page) => page.pageId === explicit) : bootstrap.pages.filter((page) => narrowPlatform(page.platform) === account.platform && page.platformAccountId === account.platformAccountId);
  const [only, other] = candidates;
  if (only === undefined || other !== undefined) return null;
  // The page's creator is the account's: an explicit entry naming another creator's page binds nothing.
  return narrowPlatform(only.platform) === account.platform && only.platformAccountId === account.platformAccountId ? only.pageId : null;
}

/** The one account of `accounts` that binds to the page; null — none, or more than one (the page is never guessed). */
export function pageAccountOf(bootstrap: Bootstrap, pageId: number, accounts: readonly HostAccount[]): HostAccount | null {
  const bound = accounts.filter((account) => pageIdOfAccount(bootstrap, account) === pageId);
  return bound.length === 1 ? (bound[0] ?? null) : null;
}
