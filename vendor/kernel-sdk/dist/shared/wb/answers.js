/** Whose rows a door gives: everything the reader has, or what ChatGoose shows beside one chat. */
export const WB_SCOPES = ["all", "narrow"];
/**
 * What a write's answer says: the cursor its rows are in, and whether they are still being computed. `pending` — the cursor
 * is the soonest they can come at, and a write that moves no row never brings it: whoever waits stops as well at a beat
 * whose lanes are less behind (`dirtyMs`) than the write is old.
 */
export const WB_CURSOR_HEADER = "x-wb-cursor";
export const WB_PENDING_HEADER = "x-wb-pending";
