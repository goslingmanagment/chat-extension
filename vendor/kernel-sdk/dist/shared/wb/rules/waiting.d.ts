import { type WaitingGroupId, type WaitingProductId, type WaitingTone } from "../../waiting-groups";
/**
 * «Ждут вас» counted: the one rule of the console's list (services/matters.ts) and of Workboard's rows. What a matter's kind means —
 * its group, its tone — is waiting-groups.ts.
 */
/** Whom a matter waits for: a login, or whoever holds a role. */
export type MatterWaiter = {
    kind: "user";
    userId: number;
} | {
    kind: "role";
    role: "owner" | "team_lead" | "chatter";
};
/**
 * Whether a matter waits for the reader THEMSELF. A team lead's role matter waits for the lead of the model of its pages;
 * nobody leads it (`unled`) — for the owner, who is the acting lead there. The role «chatter» is held by nobody.
 * For anyone but the owner it is also the whole of what they may read, but for the matters with money: those are his alone.
 */
export declare function matterWaitsFor(matter: {
    owner: MatterWaiter;
    pageIds: readonly number[];
    unled: boolean;
}, reader: {
    userId: number;
    owner: boolean;
    ledPages: ReadonlySet<number>;
}): boolean;
/** What the groups need of each kind. */
export interface MatterKindState {
    /** Its source answered lately. */
    checked: boolean;
    /** Shown at all (the OnlyFans history requests only while the OnlyFans API is on). */
    applicable: boolean;
}
export interface WaitingMatter {
    kind: string;
    evidence: Record<string, unknown>;
    title?: string;
    openedAt?: string;
    link?: string | null;
}
export interface WaitingGroupLine {
    id: WaitingGroupId;
    title: string;
    count: number;
    checked: boolean;
    tone: WaitingTone | null;
    to: string;
    product: WaitingProductId;
}
export interface WaitingProductLine {
    id: WaitingProductId;
    title: string;
    count: number;
    checked: boolean;
    tone: WaitingTone | null;
    oldest: {
        title: string;
        since: string;
        link: string | null;
    } | null;
}
/** The answer of `mattersWaiting`. */
export interface WaitingAnswer {
    /** A constant for the tabs opened before the switch was removed (contracts matters.ts): nothing of ours reads it. */
    active: true;
    groups: WaitingGroupLine[];
    products: WaitingProductLine[];
    total: number;
    failed: WaitingGroupId[];
    customOrders: number;
    serverNow: string;
}
/**
 * «Ждут вас» by the list's groups (waiting-groups.ts, the one table): a group per kind of the viewer's own
 * open matters, in the list's order, never «Для сведения»; counted as the list counts — one per matter, and the
 * custom orders' number in «Кастомы». A group is `checked: false` when a source of it
 * (a kind the viewer's checks keep, `trackedKinds`, or a kind of its open matters) did not answer lately; such a group
 * is shown with what it has, and a group with nothing and everything answered is left out.
 */
export declare function buildWaitingGroups(input: {
    matters: readonly WaitingMatter[];
    kindState: (kind: string) => MatterKindState;
    trackedKinds: readonly string[];
    customOrders?: number | null;
    /** The list the groups lead to: Workboard's (default), or the owner's combined one in Hub. */
    list?: string;
}): WaitingGroupLine[];
/**
 * The same groups by product (Hub · Workboard · ContentOps): the Home's tiles and Workboard's number. A matter is of the
 * product its kind is decided in (`waitingProductOf`), as the lists cut it, not of its group's: «Кастомы» holds both sides
 * of an order, and its shooting is ContentOps'. The products sum to `total`; the oldest of each is the matter waiting
 * longest since its reason began.
 */
export declare function buildWaitingProducts(input: Parameters<typeof buildWaitingGroups>[0], now: Date): WaitingProductLine[];
/**
 * The whole answer, of what waits for the reader themself, the longest waiting first. `customOrders` — the orders paid and
 * not given that are the reader's line; undefined — they have no such line, null — it could not be read.
 */
export declare function waitingAnswer(input: {
    matters: readonly WaitingMatter[];
    kindState: (kind: string) => MatterKindState;
    trackedKinds: readonly string[];
    customOrders: number | null | undefined;
    owner: boolean;
    now: Date;
}): WaitingAnswer;
