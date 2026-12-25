/** Spender conversations, shared by the API, client SDK and Workboard's first read.
 * The reader's two local marks live in the browser alone. */
export declare const FAN_PULSE_QUEUES: readonly ["shift", "reconnect", "risk", "answer", "return", "personal", "check", "all", "soon", "whales", "whaleRisk", "afterGoal", "cohort", "reviewed", "important", "written", "planned", "upcoming", "returns", "guard", "sent", "tips", "tasks", "mine", "pause", "other", "archive", "access", "channel"];
/** A subset of the missing profiles. Online presence alone cannot overturn a known result. */
export declare function pulseAccessPending(row: {
    account: string;
    access?: {
        issue?: string;
        signal: string | null;
    } | undefined;
}): boolean;
/** A pending task can be unavailable even while its campaign is listed as active. This does not release it. */
export declare function pulseTaskState(timing: {
    notBefore: string | null;
    endsAt: string | null;
    paused: boolean;
} | undefined, now: number): "ready" | "ended" | "conflict" | "paused" | "deferred";
export declare const SPENDER_RETENTION_STATUSES: readonly ["all", "active", "cooling", "inactive", "needs_reactivation"];
export type SpenderRetentionStatus = (typeof SPENDER_RETENTION_STATUSES)[number];
export declare const SPENDER_RETENTION_ACTIVE_DAYS = 14;
export declare const SPENDER_RETENTION_INACTIVE_DAYS = 45;
export declare const SPENDER_RETENTION_NEEDS_REACTIVATION_LIFETIME_NET_MILLS = 100000;
export declare function classifyRetention(input: {
    lifetimeLastTransactionAt: Date | string | null;
    lifetimeCreatorNetAmountMills: number;
    now: Date;
}): Exclude<SpenderRetentionStatus, "all">;
