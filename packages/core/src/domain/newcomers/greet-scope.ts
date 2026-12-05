// The toast scope of a greeting reminder (2026-12-05): a fan of OnlyFans has one id on every page of a creator (a free
// page and its VIP page alike), and one ChatSpace tab shows both pages' reminders, so the scope names the page too —
// the next reminder of the same fan of the same page takes the place of the one on screen, never another page's.

/** `greet.<pageId>.<fanRef>`: the scope of the reminders, cards and «уже поприветствовали» of one page's fan. */
export function greetToastScope(pageId: number, fanRef: string): string {
  return `greet.${pageId}.${fanRef}`;
}
