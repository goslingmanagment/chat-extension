import { z } from "zod";
export declare const CONNECTIVITY_REPORT_SCHEMA_VERSION = 1;
export declare const CONNECTIVITY_CLOCK_STATUSES: readonly ["ok", "gap", "skew", "unknown"];
export declare const CONNECTIVITY_PHASES: readonly ["open", "closed", "manual"];
export declare const CONNECTIVITY_PLATFORMS: readonly ["windows", "macos", "linux", "other"];
export declare const CONNECTIVITY_VERDICT_STATUSES: readonly ["ok", "warn", "fail", "unknown"];
export declare const connectivityFieldSchema: z.ZodObject<{
    key: z.ZodString;
    label: z.ZodString;
    value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
    unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodString;
    tone: z.ZodEnum<{
        warn: "warn";
        bad: "bad";
        neutral: "neutral";
        good: "good";
        muted: "muted";
    }>;
}, z.core.$strict>;
export declare const connectivityCheckSchema: z.ZodObject<{
    type: z.ZodString;
    v: z.ZodNumber;
    group: z.ZodString;
    title: z.ZodString;
    target: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    snapshot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodEnum<{
        unknown: "unknown";
        info: "info";
        warn: "warn";
        ok: "ok";
        fail: "fail";
        skip: "skip";
    }>;
    summary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    startedAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
    ms: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    fields: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        label: z.ZodString;
        value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
        unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        kind: z.ZodString;
        tone: z.ZodEnum<{
            warn: "warn";
            bad: "bad";
            neutral: "neutral";
            good: "good";
            muted: "muted";
        }>;
    }, z.core.$strict>>;
    error: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        code: z.ZodString;
        message: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export declare const connectivityVerdictSchema: z.ZodObject<{
    code: z.ZodString;
    status: z.ZodEnum<{
        unknown: "unknown";
        warn: "warn";
        ok: "ok";
        fail: "fail";
    }>;
    title: z.ZodString;
    detail: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
}, z.core.$strict>;
/**
 * Why a report's string is refused, or null. A report is shown to its author whole and kept 30 days: no key, ticket or
 * address of a fan's photo may be in it. An IP address is no reason: a report sent through the agency's own VPN carries
 * that node's address, and Hub marks it so instead.
 */
export declare function connectivityTextProblem(value: string): string | null;
/** One report, shared by ChatGoose Doctor and the extension. `test.future` in `checks[].type` is as good as `net.dns`. */
export declare const connectivityReportV1Schema: z.ZodObject<{
    schemaVersion: z.ZodLiteral<1>;
    suite: z.ZodString;
    preset: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    trigger: z.ZodEnum<{
        auto: "auto";
        preset: "preset";
        button: "button";
        fault_now: "fault_now";
    }>;
    run: z.ZodObject<{
        episodeId: z.ZodUUID;
        phase: z.ZodEnum<{
            closed: "closed";
            open: "open";
            manual: "manual";
        }>;
        startedAt: z.ZodISODateTime;
        endedAt: z.ZodNullable<z.ZodISODateTime>;
    }, z.core.$strict>;
    app: z.ZodObject<{
        name: z.ZodString;
        version: z.ZodString;
        ui: z.ZodString;
        platform: z.ZodEnum<{
            other: "other";
            windows: "windows";
            macos: "macos";
            linux: "linux";
        }>;
        os: z.ZodString;
        arch: z.ZodString;
    }, z.core.$strict>;
    clock: z.ZodObject<{
        status: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            gap: "gap";
            skew: "skew";
        }>;
        offsetMs: z.ZodNullable<z.ZodNumber>;
        utcOffsetMin: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strict>;
    verdicts: z.ZodArray<z.ZodObject<{
        code: z.ZodString;
        status: z.ZodEnum<{
            unknown: "unknown";
            warn: "warn";
            ok: "ok";
            fail: "fail";
        }>;
        title: z.ZodString;
        detail: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
    }, z.core.$strict>>;
    checks: z.ZodArray<z.ZodObject<{
        type: z.ZodString;
        v: z.ZodNumber;
        group: z.ZodString;
        title: z.ZodString;
        target: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        snapshot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        status: z.ZodEnum<{
            unknown: "unknown";
            info: "info";
            warn: "warn";
            ok: "ok";
            fail: "fail";
            skip: "skip";
        }>;
        summary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        startedAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
        ms: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        fields: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            label: z.ZodString;
            value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
            unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodString;
            tone: z.ZodEnum<{
                warn: "warn";
                bad: "bad";
                neutral: "neutral";
                good: "good";
                muted: "muted";
            }>;
        }, z.core.$strict>>;
        error: z.ZodOptional<z.ZodNullable<z.ZodObject<{
            code: z.ZodString;
            message: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>;
    snapshots: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        label: z.ZodString;
        takenAt: z.ZodISODateTime;
        fields: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            label: z.ZodString;
            value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
            unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            kind: z.ZodString;
            tone: z.ZodEnum<{
                warn: "warn";
                bad: "bad";
                neutral: "neutral";
                good: "good";
                muted: "muted";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    diffs: z.ZodArray<z.ZodObject<{
        from: z.ZodString;
        to: z.ZodString;
        changes: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            label: z.ZodString;
            before: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
            after: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
            tone: z.ZodEnum<{
                warn: "warn";
                bad: "bad";
                neutral: "neutral";
                good: "good";
                muted: "muted";
            }>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    events: z.ZodArray<z.ZodObject<{
        at: z.ZodISODateTime;
        type: z.ZodString;
        text: z.ZodString;
        tone: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
            warn: "warn";
            bad: "bad";
            neutral: "neutral";
            good: "good";
            muted: "muted";
        }>>>;
    }, z.core.$strict>>;
    truncated: z.ZodBoolean;
}, z.core.$strict>;
export type ConnectivityReportV1 = z.infer<typeof connectivityReportV1Schema>;
/**
 * What a ticket opens the program for, and the suites of the reports it sends, in order. `session` at the end is the
 * watch, which goes on while the window is open. `vpnprobe` is only offered: it runs after the person's own click.
 * The program has its own copy; `TestPresetsMatchHub` in tools/connection-doctor compares the two.
 */
export declare const DIAG_PRESET_SUITES: {
    readonly outage: readonly ["previews", "network", "session"];
    readonly chatter: readonly ["network", "previews", "stream", "ecosystem", "session"];
    readonly onboarding: readonly ["onboarding"];
    readonly contentops: readonly ["network", "contentops", "ecosystem"];
    readonly vpn: readonly ["ab_vpn", "vpnprobe"];
};
export type DiagPreset = keyof typeof DIAG_PRESET_SUITES;
/** A VPN node by its short name: never an address, never a key. */
export declare const diagVpnNodeSchema: z.ZodString;
/** Nothing to say yet: the ticket names the person and the preset. */
export declare const diagSessionBodySchema: z.ZodObject<{}, z.core.$strict>;
export declare const diagSessionResponseSchema: z.ZodObject<{
    serverTime: z.ZodString;
    subject: z.ZodObject<{
        kind: z.ZodEnum<{
            user: "user";
            guest: "guest";
        }>;
        name: z.ZodString;
    }, z.core.$strip>;
    preset: z.ZodString;
    suites: z.ZodArray<z.ZodString>;
    edgeIPv4: z.ZodNullable<z.ZodString>;
    chatgooseSeen: z.ZodNullable<z.ZodObject<{
        version: z.ZodString;
        lastSeenAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    vpnNodes: z.ZodArray<z.ZodString>;
    vpnProbes: z.ZodArray<z.ZodObject<{
        node: z.ZodString;
        modes: z.ZodArray<z.ZodString>;
    }, z.core.$strip>>;
    vpnAgencyEgress: z.ZodNullable<z.ZodString>;
    reportsLeft: z.ZodNumber;
    expiresAt: z.ZodString;
}, z.core.$strip>;
export type DiagSessionResponse = z.infer<typeof diagSessionResponseSchema>;
export declare const diagReportSubmitResponseSchema: z.ZodObject<{
    receiptId: z.ZodUUID;
    duplicate: z.ZodBoolean;
    receivedAt: z.ZodString;
    reportSha256: z.ZodString;
    vpnAgencyEgress: z.ZodNullable<z.ZodString>;
    reportsLeft: z.ZodNumber;
}, z.core.$strip>;
export type DiagReportSubmitResponse = z.infer<typeof diagReportSubmitResponseSchema>;
export declare const diagVpnProbeBodySchema: z.ZodObject<{
    node: z.ZodString;
    mode: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
/**
 * One WireGuard or AmneziaWG peer of the node's probe responder, good for this hour alone. The program keeps it in
 * memory: no key and no address of it may be in a report.
 */
export declare const diagVpnProbeResponseSchema: z.ZodObject<{
    node: z.ZodString;
    mode: z.ZodString;
    endpoint: z.ZodString;
    port: z.ZodNumber;
    serverPublicKey: z.ZodString;
    clientAddress: z.ZodString;
    clientPrivateKey: z.ZodString;
    presharedKey: z.ZodString;
    tunnelTarget: z.ZodString;
    mtu: z.ZodNumber;
    awgParams: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>>;
    configVersion: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strip>;
export type DiagVpnProbeResponse = z.infer<typeof diagVpnProbeResponseSchema>;
/** The key of a check's field that names the VPN settings a probe ran with (`diagVpnProbe`, `configVersion`). */
export declare const CONNECTIVITY_CONFIG_VERSION_FIELD = "config_version";
export declare const clientConnectivityReportResponseSchema: z.ZodObject<{
    receiptId: z.ZodUUID;
    duplicate: z.ZodBoolean;
    receivedAt: z.ZodString;
    reportSha256: z.ZodString;
}, z.core.$strip>;
export type ClientConnectivityReportResponse = z.infer<typeof clientConnectivityReportResponseSchema>;
/** Nothing to choose: the ticket is the caller's own, for a chatter's check. */
export declare const clientConnectivityTicketBodySchema: z.ZodObject<{}, z.core.$strict>;
export declare const clientConnectivityTicketResponseSchema: z.ZodObject<{
    link: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strip>;
export type ClientConnectivityTicketResponse = z.infer<typeof clientConnectivityTicketResponseSchema>;
export declare const CONNECTIVITY_SOURCES: readonly ["doctor", "chatgoose"];
/** How an outage in the browser and the program's check of the same computer at the same time read together. */
export declare const CONNECTIVITY_CORRELATIONS: readonly ["browser_only", "both", "possible", "no_doctor_data"];
export type ConnectivityCorrelationState = (typeof CONNECTIVITY_CORRELATIONS)[number];
export declare const CONNECTIVITY_LIST_LIMIT = 200;
export declare const adminConnectivityReportsQuerySchema: z.ZodObject<{
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
    subject: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodEnum<{
        owner: "owner";
        team_lead: "team_lead";
        chatter: "chatter";
        content_manager: "content_manager";
        guest: "guest";
    }>>;
    source: z.ZodOptional<z.ZodEnum<{
        doctor: "doctor";
        chatgoose: "chatgoose";
    }>>;
    platform: z.ZodOptional<z.ZodEnum<{
        other: "other";
        windows: "windows";
        macos: "macos";
        linux: "linux";
    }>>;
    suite: z.ZodOptional<z.ZodString>;
    verdict: z.ZodOptional<z.ZodString>;
    problemsOnly: z.ZodOptional<z.ZodPreprocess<z.ZodBoolean, unknown>>;
}, z.core.$strip>;
export type AdminConnectivityReportsQuery = z.infer<typeof adminConnectivityReportsQuerySchema>;
export declare const connectivityReportHeadSchema: z.ZodObject<{
    receiptId: z.ZodUUID;
    subject: z.ZodObject<{
        key: z.ZodString;
        kind: z.ZodEnum<{
            user: "user";
            guest: "guest";
        }>;
        name: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
        role: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    source: z.ZodEnum<{
        doctor: "doctor";
        chatgoose: "chatgoose";
    }>;
    platform: z.ZodEnum<{
        other: "other";
        windows: "windows";
        macos: "macos";
        linux: "linux";
    }>;
    clientVersion: z.ZodString;
    suite: z.ZodString;
    episodeId: z.ZodUUID;
    phase: z.ZodEnum<{
        closed: "closed";
        open: "open";
        manual: "manual";
    }>;
    status: z.ZodEnum<{
        unknown: "unknown";
        warn: "warn";
        ok: "ok";
        fail: "fail";
    }>;
    verdictCode: z.ZodString;
    verdictTitle: z.ZodString;
    startedAt: z.ZodString;
    endedAt: z.ZodNullable<z.ZodString>;
    durationSec: z.ZodNullable<z.ZodNumber>;
    clockStatus: z.ZodEnum<{
        unknown: "unknown";
        ok: "ok";
        gap: "gap";
        skew: "skew";
    }>;
    vpnAgencyEgress: z.ZodNullable<z.ZodString>;
    correlation: z.ZodNullable<z.ZodObject<{
        state: z.ZodEnum<{
            both: "both";
            browser_only: "browser_only";
            possible: "possible";
            no_doctor_data: "no_doctor_data";
        }>;
        receiptIds: z.ZodArray<z.ZodUUID>;
    }, z.core.$strip>>;
    receivedAt: z.ZodString;
}, z.core.$strip>;
export type ConnectivityReportHead = z.infer<typeof connectivityReportHeadSchema>;
export declare const adminConnectivityReportsResponseSchema: z.ZodObject<{
    range: z.ZodObject<{
        from: z.ZodString;
        to: z.ZodString;
        timeZone: z.ZodString;
    }, z.core.$strip>;
    items: z.ZodArray<z.ZodObject<{
        receiptId: z.ZodUUID;
        subject: z.ZodObject<{
            key: z.ZodString;
            kind: z.ZodEnum<{
                user: "user";
                guest: "guest";
            }>;
            name: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
            role: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        source: z.ZodEnum<{
            doctor: "doctor";
            chatgoose: "chatgoose";
        }>;
        platform: z.ZodEnum<{
            other: "other";
            windows: "windows";
            macos: "macos";
            linux: "linux";
        }>;
        clientVersion: z.ZodString;
        suite: z.ZodString;
        episodeId: z.ZodUUID;
        phase: z.ZodEnum<{
            closed: "closed";
            open: "open";
            manual: "manual";
        }>;
        status: z.ZodEnum<{
            unknown: "unknown";
            warn: "warn";
            ok: "ok";
            fail: "fail";
        }>;
        verdictCode: z.ZodString;
        verdictTitle: z.ZodString;
        startedAt: z.ZodString;
        endedAt: z.ZodNullable<z.ZodString>;
        durationSec: z.ZodNullable<z.ZodNumber>;
        clockStatus: z.ZodEnum<{
            unknown: "unknown";
            ok: "ok";
            gap: "gap";
            skew: "skew";
        }>;
        vpnAgencyEgress: z.ZodNullable<z.ZodString>;
        correlation: z.ZodNullable<z.ZodObject<{
            state: z.ZodEnum<{
                both: "both";
                browser_only: "browser_only";
                possible: "possible";
                no_doctor_data: "no_doctor_data";
            }>;
            receiptIds: z.ZodArray<z.ZodUUID>;
        }, z.core.$strip>>;
        receivedAt: z.ZodString;
    }, z.core.$strip>>;
    total: z.ZodNumber;
    facets: z.ZodObject<{
        subjects: z.ZodArray<z.ZodObject<{
            key: z.ZodString;
            kind: z.ZodEnum<{
                user: "user";
                guest: "guest";
            }>;
            name: z.ZodString;
        }, z.core.$strip>>;
        suites: z.ZodArray<z.ZodString>;
        verdicts: z.ZodArray<z.ZodString>;
    }, z.core.$strip>;
    asOf: z.ZodString;
}, z.core.$strip>;
export type AdminConnectivityReportsResponse = z.infer<typeof adminConnectivityReportsResponseSchema>;
export declare const adminConnectivityReportResponseSchema: z.ZodObject<{
    receiptId: z.ZodUUID;
    subject: z.ZodObject<{
        key: z.ZodString;
        kind: z.ZodEnum<{
            user: "user";
            guest: "guest";
        }>;
        name: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
        role: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    source: z.ZodEnum<{
        doctor: "doctor";
        chatgoose: "chatgoose";
    }>;
    platform: z.ZodEnum<{
        other: "other";
        windows: "windows";
        macos: "macos";
        linux: "linux";
    }>;
    clientVersion: z.ZodString;
    suite: z.ZodString;
    episodeId: z.ZodUUID;
    phase: z.ZodEnum<{
        closed: "closed";
        open: "open";
        manual: "manual";
    }>;
    status: z.ZodEnum<{
        unknown: "unknown";
        warn: "warn";
        ok: "ok";
        fail: "fail";
    }>;
    verdictCode: z.ZodString;
    verdictTitle: z.ZodString;
    startedAt: z.ZodString;
    endedAt: z.ZodNullable<z.ZodString>;
    durationSec: z.ZodNullable<z.ZodNumber>;
    clockStatus: z.ZodEnum<{
        unknown: "unknown";
        ok: "ok";
        gap: "gap";
        skew: "skew";
    }>;
    vpnAgencyEgress: z.ZodNullable<z.ZodString>;
    correlation: z.ZodNullable<z.ZodObject<{
        state: z.ZodEnum<{
            both: "both";
            browser_only: "browser_only";
            possible: "possible";
            no_doctor_data: "no_doctor_data";
        }>;
        receiptIds: z.ZodArray<z.ZodUUID>;
    }, z.core.$strip>>;
    receivedAt: z.ZodString;
    report: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    reportSha256: z.ZodString;
    clientIp: z.ZodNullable<z.ZodString>;
    ingressHost: z.ZodNullable<z.ZodString>;
    expiresAt: z.ZodString;
    phases: z.ZodArray<z.ZodObject<{
        receiptId: z.ZodUUID;
        phase: z.ZodEnum<{
            closed: "closed";
            open: "open";
            manual: "manual";
        }>;
        receivedAt: z.ZodString;
    }, z.core.$strip>>;
    nearestVpnProbes: z.ZodArray<z.ZodObject<{
        configVersion: z.ZodString;
        success: z.ZodNullable<z.ZodObject<{
            receiptId: z.ZodUUID;
            subjectName: z.ZodString;
            platform: z.ZodEnum<{
                other: "other";
                windows: "windows";
                macos: "macos";
                linux: "linux";
            }>;
            startedAt: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type AdminConnectivityReportResponse = z.infer<typeof adminConnectivityReportResponseSchema>;
export declare const DIAG_TICKET_DAYS_MAX = 30;
export declare const DIAG_TICKET_REPORTS_MAX = 500;
export declare const adminDiagTicketSchema: z.ZodObject<{
    id: z.ZodNumber;
    codePrefix: z.ZodString;
    subject: z.ZodObject<{
        kind: z.ZodEnum<{
            user: "user";
            guest: "guest";
        }>;
        name: z.ZodString;
        username: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    preset: z.ZodString;
    vpnNodes: z.ZodArray<z.ZodString>;
    origin: z.ZodEnum<{
        console: "console";
        chatgoose: "chatgoose";
        cli: "cli";
    }>;
    usedCount: z.ZodNumber;
    maxReports: z.ZodNumber;
    createdAt: z.ZodString;
    expiresAt: z.ZodString;
    revokedAt: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type AdminDiagTicket = z.infer<typeof adminDiagTicketSchema>;
export declare const adminDiagTicketsQuerySchema: z.ZodObject<{
    all: z.ZodOptional<z.ZodPreprocess<z.ZodBoolean, unknown>>;
}, z.core.$strip>;
export declare const adminDiagTicketsResponseSchema: z.ZodObject<{
    tickets: z.ZodArray<z.ZodObject<{
        id: z.ZodNumber;
        codePrefix: z.ZodString;
        subject: z.ZodObject<{
            kind: z.ZodEnum<{
                user: "user";
                guest: "guest";
            }>;
            name: z.ZodString;
            username: z.ZodNullable<z.ZodString>;
        }, z.core.$strip>;
        preset: z.ZodString;
        vpnNodes: z.ZodArray<z.ZodString>;
        origin: z.ZodEnum<{
            console: "console";
            chatgoose: "chatgoose";
            cli: "cli";
        }>;
        usedCount: z.ZodNumber;
        maxReports: z.ZodNumber;
        createdAt: z.ZodString;
        expiresAt: z.ZodString;
        revokedAt: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>;
    doctorEnabled: z.ZodBoolean;
    vpnProbeEnabled: z.ZodBoolean;
    vpnNodes: z.ZodArray<z.ZodString>;
}, z.core.$strip>;
export type AdminDiagTicketsResponse = z.infer<typeof adminDiagTicketsResponseSchema>;
export declare const adminDiagTicketIssueBodySchema: z.ZodObject<{
    login: z.ZodOptional<z.ZodString>;
    guest: z.ZodOptional<z.ZodString>;
    preset: z.ZodEnum<{
        chatter: "chatter";
        onboarding: "onboarding";
        contentops: "contentops";
        outage: "outage";
        vpn: "vpn";
    }>;
    vpnNodes: z.ZodOptional<z.ZodArray<z.ZodString>>;
    days: z.ZodOptional<z.ZodNumber>;
    maxReports: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type AdminDiagTicketIssueBody = z.infer<typeof adminDiagTicketIssueBodySchema>;
export declare const adminDiagTicketIssueResponseSchema: z.ZodObject<{
    id: z.ZodNumber;
    code: z.ZodString;
    link: z.ZodString;
    expiresAt: z.ZodString;
}, z.core.$strip>;
export type AdminDiagTicketIssueResponse = z.infer<typeof adminDiagTicketIssueResponseSchema>;
export declare const connectivityRouteSchemas: {
    readonly diagSession: {
        readonly auth: {
            readonly kind: "public";
        };
        readonly tags: readonly ["diag"];
        readonly summary: "What a diagnostics ticket opens: whose it is, what to check, what is left of it";
        readonly description: "The ticket travels as `Authorization: DiagTicket CGD-XXXX-XXXX-XXXX`. In this order, before the body is read: 503 while the owner's switch is off; 404 on a name that does not serve diagnostics; 403 with a `Cookie` or an `Origin` (this is a program's door, not a page's); 404 with a query; 401, the same for every ticket that does not open: unknown, expired, revoked, of a login or a person that left. Reads only. 30 requests a minute per address; body cap 1 KiB.";
        readonly body: z.ZodObject<{}, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 413: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                serverTime: z.ZodString;
                subject: z.ZodObject<{
                    kind: z.ZodEnum<{
                        user: "user";
                        guest: "guest";
                    }>;
                    name: z.ZodString;
                }, z.core.$strip>;
                preset: z.ZodString;
                suites: z.ZodArray<z.ZodString>;
                edgeIPv4: z.ZodNullable<z.ZodString>;
                chatgooseSeen: z.ZodNullable<z.ZodObject<{
                    version: z.ZodString;
                    lastSeenAt: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                vpnNodes: z.ZodArray<z.ZodString>;
                vpnProbes: z.ZodArray<z.ZodObject<{
                    node: z.ZodString;
                    modes: z.ZodArray<z.ZodString>;
                }, z.core.$strip>>;
                vpnAgencyEgress: z.ZodNullable<z.ZodString>;
                reportsLeft: z.ZodNumber;
                expiresAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly diagReportSubmit: {
        readonly auth: {
            readonly kind: "public";
        };
        readonly tags: readonly ["diag"];
        readonly summary: "Keep one connection report of ChatGoose Doctor";
        readonly description: string;
        readonly body: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            suite: z.ZodString;
            preset: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trigger: z.ZodEnum<{
                auto: "auto";
                preset: "preset";
                button: "button";
                fault_now: "fault_now";
            }>;
            run: z.ZodObject<{
                episodeId: z.ZodUUID;
                phase: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                    manual: "manual";
                }>;
                startedAt: z.ZodISODateTime;
                endedAt: z.ZodNullable<z.ZodISODateTime>;
            }, z.core.$strict>;
            app: z.ZodObject<{
                name: z.ZodString;
                version: z.ZodString;
                ui: z.ZodString;
                platform: z.ZodEnum<{
                    other: "other";
                    windows: "windows";
                    macos: "macos";
                    linux: "linux";
                }>;
                os: z.ZodString;
                arch: z.ZodString;
            }, z.core.$strict>;
            clock: z.ZodObject<{
                status: z.ZodEnum<{
                    unknown: "unknown";
                    ok: "ok";
                    gap: "gap";
                    skew: "skew";
                }>;
                offsetMs: z.ZodNullable<z.ZodNumber>;
                utcOffsetMin: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            verdicts: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                status: z.ZodEnum<{
                    unknown: "unknown";
                    warn: "warn";
                    ok: "ok";
                    fail: "fail";
                }>;
                title: z.ZodString;
                detail: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            }, z.core.$strict>>;
            checks: z.ZodArray<z.ZodObject<{
                type: z.ZodString;
                v: z.ZodNumber;
                group: z.ZodString;
                title: z.ZodString;
                target: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                snapshot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                status: z.ZodEnum<{
                    unknown: "unknown";
                    info: "info";
                    warn: "warn";
                    ok: "ok";
                    fail: "fail";
                    skip: "skip";
                }>;
                summary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                startedAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
                ms: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                fields: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    label: z.ZodString;
                    value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodString;
                    tone: z.ZodEnum<{
                        warn: "warn";
                        bad: "bad";
                        neutral: "neutral";
                        good: "good";
                        muted: "muted";
                    }>;
                }, z.core.$strict>>;
                error: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    code: z.ZodString;
                    message: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
            snapshots: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                takenAt: z.ZodISODateTime;
                fields: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    label: z.ZodString;
                    value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodString;
                    tone: z.ZodEnum<{
                        warn: "warn";
                        bad: "bad";
                        neutral: "neutral";
                        good: "good";
                        muted: "muted";
                    }>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            diffs: z.ZodArray<z.ZodObject<{
                from: z.ZodString;
                to: z.ZodString;
                changes: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    label: z.ZodString;
                    before: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    after: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    tone: z.ZodEnum<{
                        warn: "warn";
                        bad: "bad";
                        neutral: "neutral";
                        good: "good";
                        muted: "muted";
                    }>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            events: z.ZodArray<z.ZodObject<{
                at: z.ZodISODateTime;
                type: z.ZodString;
                text: z.ZodString;
                tone: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                    warn: "warn";
                    bad: "bad";
                    neutral: "neutral";
                    good: "good";
                    muted: "muted";
                }>>>;
            }, z.core.$strict>>;
            truncated: z.ZodBoolean;
        }, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 413: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                receiptId: z.ZodUUID;
                duplicate: z.ZodBoolean;
                receivedAt: z.ZodString;
                reportSha256: z.ZodString;
                vpnAgencyEgress: z.ZodNullable<z.ZodString>;
                reportsLeft: z.ZodNumber;
            }, z.core.$strip>;
            readonly 201: z.ZodObject<{
                receiptId: z.ZodUUID;
                duplicate: z.ZodBoolean;
                receivedAt: z.ZodString;
                reportSha256: z.ZodString;
                vpnAgencyEgress: z.ZodNullable<z.ZodString>;
                reportsLeft: z.ZodNumber;
            }, z.core.$strip>;
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
    };
    readonly diagVpnProbe: {
        readonly auth: {
            readonly kind: "public";
        };
        readonly tags: readonly ["diag"];
        readonly summary: "Lend a ticket one hourly key of a VPN node's probe responder";
        readonly description: string;
        readonly body: z.ZodObject<{
            node: z.ZodString;
            mode: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 413: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                node: z.ZodString;
                mode: z.ZodString;
                endpoint: z.ZodString;
                port: z.ZodNumber;
                serverPublicKey: z.ZodString;
                clientAddress: z.ZodString;
                clientPrivateKey: z.ZodString;
                presharedKey: z.ZodString;
                tunnelTarget: z.ZodString;
                mtu: z.ZodNumber;
                awgParams: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodNumber, z.ZodString]>>>;
                configVersion: z.ZodString;
                expiresAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly clientConnectivityReport: {
        readonly auth: {
            readonly kind: "apiKey";
        };
        readonly tags: readonly ["client"];
        readonly summary: "Keep one connection report of the chat extension, under its person's name";
        readonly description: string;
        readonly body: z.ZodObject<{
            schemaVersion: z.ZodLiteral<1>;
            suite: z.ZodString;
            preset: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            trigger: z.ZodEnum<{
                auto: "auto";
                preset: "preset";
                button: "button";
                fault_now: "fault_now";
            }>;
            run: z.ZodObject<{
                episodeId: z.ZodUUID;
                phase: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                    manual: "manual";
                }>;
                startedAt: z.ZodISODateTime;
                endedAt: z.ZodNullable<z.ZodISODateTime>;
            }, z.core.$strict>;
            app: z.ZodObject<{
                name: z.ZodString;
                version: z.ZodString;
                ui: z.ZodString;
                platform: z.ZodEnum<{
                    other: "other";
                    windows: "windows";
                    macos: "macos";
                    linux: "linux";
                }>;
                os: z.ZodString;
                arch: z.ZodString;
            }, z.core.$strict>;
            clock: z.ZodObject<{
                status: z.ZodEnum<{
                    unknown: "unknown";
                    ok: "ok";
                    gap: "gap";
                    skew: "skew";
                }>;
                offsetMs: z.ZodNullable<z.ZodNumber>;
                utcOffsetMin: z.ZodNullable<z.ZodNumber>;
            }, z.core.$strict>;
            verdicts: z.ZodArray<z.ZodObject<{
                code: z.ZodString;
                status: z.ZodEnum<{
                    unknown: "unknown";
                    warn: "warn";
                    ok: "ok";
                    fail: "fail";
                }>;
                title: z.ZodString;
                detail: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                checks: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
            }, z.core.$strict>>;
            checks: z.ZodArray<z.ZodObject<{
                type: z.ZodString;
                v: z.ZodNumber;
                group: z.ZodString;
                title: z.ZodString;
                target: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                snapshot: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                status: z.ZodEnum<{
                    unknown: "unknown";
                    info: "info";
                    warn: "warn";
                    ok: "ok";
                    fail: "fail";
                    skip: "skip";
                }>;
                summary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                startedAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
                ms: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                fields: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    label: z.ZodString;
                    value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodString;
                    tone: z.ZodEnum<{
                        warn: "warn";
                        bad: "bad";
                        neutral: "neutral";
                        good: "good";
                        muted: "muted";
                    }>;
                }, z.core.$strict>>;
                error: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    code: z.ZodString;
                    message: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                }, z.core.$strict>>>;
            }, z.core.$strict>>;
            snapshots: z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                label: z.ZodString;
                takenAt: z.ZodISODateTime;
                fields: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    label: z.ZodString;
                    value: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    unit: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodString;
                    tone: z.ZodEnum<{
                        warn: "warn";
                        bad: "bad";
                        neutral: "neutral";
                        good: "good";
                        muted: "muted";
                    }>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            diffs: z.ZodArray<z.ZodObject<{
                from: z.ZodString;
                to: z.ZodString;
                changes: z.ZodArray<z.ZodObject<{
                    key: z.ZodString;
                    label: z.ZodString;
                    before: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    after: z.ZodUnion<readonly [z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean, z.ZodNull]>, z.ZodArray<z.ZodString>]>;
                    tone: z.ZodEnum<{
                        warn: "warn";
                        bad: "bad";
                        neutral: "neutral";
                        good: "good";
                        muted: "muted";
                    }>;
                }, z.core.$strict>>;
            }, z.core.$strict>>;
            events: z.ZodArray<z.ZodObject<{
                at: z.ZodISODateTime;
                type: z.ZodString;
                text: z.ZodString;
                tone: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                    warn: "warn";
                    bad: "bad";
                    neutral: "neutral";
                    good: "good";
                    muted: "muted";
                }>>>;
            }, z.core.$strict>>;
            truncated: z.ZodBoolean;
        }, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 413: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                receiptId: z.ZodUUID;
                duplicate: z.ZodBoolean;
                receivedAt: z.ZodString;
                reportSha256: z.ZodString;
            }, z.core.$strip>;
            readonly 201: z.ZodObject<{
                receiptId: z.ZodUUID;
                duplicate: z.ZodBoolean;
                receivedAt: z.ZodString;
                reportSha256: z.ZodString;
            }, z.core.$strip>;
            readonly 409: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
    };
    readonly clientConnectivityTicket: {
        readonly auth: {
            readonly kind: "apiKey";
        };
        readonly tags: readonly ["client"];
        readonly summary: "A ChatGoose Doctor ticket for the extension's own person";
        readonly description: string;
        readonly body: z.ZodObject<{}, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 413: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 503: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 201: z.ZodObject<{
                link: z.ZodString;
                expiresAt: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly adminConnectivityReports: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Connection reports of the team's computers, one row per episode";
        readonly description: string;
        readonly querystring: z.ZodObject<{
            from: z.ZodOptional<z.ZodString>;
            to: z.ZodOptional<z.ZodString>;
            subject: z.ZodOptional<z.ZodString>;
            role: z.ZodOptional<z.ZodEnum<{
                owner: "owner";
                team_lead: "team_lead";
                chatter: "chatter";
                content_manager: "content_manager";
                guest: "guest";
            }>>;
            source: z.ZodOptional<z.ZodEnum<{
                doctor: "doctor";
                chatgoose: "chatgoose";
            }>>;
            platform: z.ZodOptional<z.ZodEnum<{
                other: "other";
                windows: "windows";
                macos: "macos";
                linux: "linux";
            }>>;
            suite: z.ZodOptional<z.ZodString>;
            verdict: z.ZodOptional<z.ZodString>;
            problemsOnly: z.ZodOptional<z.ZodPreprocess<z.ZodBoolean, unknown>>;
        }, z.core.$strip>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                range: z.ZodObject<{
                    from: z.ZodString;
                    to: z.ZodString;
                    timeZone: z.ZodString;
                }, z.core.$strip>;
                items: z.ZodArray<z.ZodObject<{
                    receiptId: z.ZodUUID;
                    subject: z.ZodObject<{
                        key: z.ZodString;
                        kind: z.ZodEnum<{
                            user: "user";
                            guest: "guest";
                        }>;
                        name: z.ZodString;
                        username: z.ZodNullable<z.ZodString>;
                        role: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                    source: z.ZodEnum<{
                        doctor: "doctor";
                        chatgoose: "chatgoose";
                    }>;
                    platform: z.ZodEnum<{
                        other: "other";
                        windows: "windows";
                        macos: "macos";
                        linux: "linux";
                    }>;
                    clientVersion: z.ZodString;
                    suite: z.ZodString;
                    episodeId: z.ZodUUID;
                    phase: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                        manual: "manual";
                    }>;
                    status: z.ZodEnum<{
                        unknown: "unknown";
                        warn: "warn";
                        ok: "ok";
                        fail: "fail";
                    }>;
                    verdictCode: z.ZodString;
                    verdictTitle: z.ZodString;
                    startedAt: z.ZodString;
                    endedAt: z.ZodNullable<z.ZodString>;
                    durationSec: z.ZodNullable<z.ZodNumber>;
                    clockStatus: z.ZodEnum<{
                        unknown: "unknown";
                        ok: "ok";
                        gap: "gap";
                        skew: "skew";
                    }>;
                    vpnAgencyEgress: z.ZodNullable<z.ZodString>;
                    correlation: z.ZodNullable<z.ZodObject<{
                        state: z.ZodEnum<{
                            both: "both";
                            browser_only: "browser_only";
                            possible: "possible";
                            no_doctor_data: "no_doctor_data";
                        }>;
                        receiptIds: z.ZodArray<z.ZodUUID>;
                    }, z.core.$strip>>;
                    receivedAt: z.ZodString;
                }, z.core.$strip>>;
                total: z.ZodNumber;
                facets: z.ZodObject<{
                    subjects: z.ZodArray<z.ZodObject<{
                        key: z.ZodString;
                        kind: z.ZodEnum<{
                            user: "user";
                            guest: "guest";
                        }>;
                        name: z.ZodString;
                    }, z.core.$strip>>;
                    suites: z.ZodArray<z.ZodString>;
                    verdicts: z.ZodArray<z.ZodString>;
                }, z.core.$strip>;
                asOf: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly adminConnectivityReport: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "One connection report whole, by its receipt";
        readonly description: "The live owner's own console session. Test logins are never in it. `Cache-Control: no-store`. 404 once it is past its 30 days.";
        readonly params: z.ZodObject<{
            receiptId: z.ZodUUID;
        }, z.core.$strip>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                receiptId: z.ZodUUID;
                subject: z.ZodObject<{
                    key: z.ZodString;
                    kind: z.ZodEnum<{
                        user: "user";
                        guest: "guest";
                    }>;
                    name: z.ZodString;
                    username: z.ZodNullable<z.ZodString>;
                    role: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>;
                source: z.ZodEnum<{
                    doctor: "doctor";
                    chatgoose: "chatgoose";
                }>;
                platform: z.ZodEnum<{
                    other: "other";
                    windows: "windows";
                    macos: "macos";
                    linux: "linux";
                }>;
                clientVersion: z.ZodString;
                suite: z.ZodString;
                episodeId: z.ZodUUID;
                phase: z.ZodEnum<{
                    closed: "closed";
                    open: "open";
                    manual: "manual";
                }>;
                status: z.ZodEnum<{
                    unknown: "unknown";
                    warn: "warn";
                    ok: "ok";
                    fail: "fail";
                }>;
                verdictCode: z.ZodString;
                verdictTitle: z.ZodString;
                startedAt: z.ZodString;
                endedAt: z.ZodNullable<z.ZodString>;
                durationSec: z.ZodNullable<z.ZodNumber>;
                clockStatus: z.ZodEnum<{
                    unknown: "unknown";
                    ok: "ok";
                    gap: "gap";
                    skew: "skew";
                }>;
                vpnAgencyEgress: z.ZodNullable<z.ZodString>;
                correlation: z.ZodNullable<z.ZodObject<{
                    state: z.ZodEnum<{
                        both: "both";
                        browser_only: "browser_only";
                        possible: "possible";
                        no_doctor_data: "no_doctor_data";
                    }>;
                    receiptIds: z.ZodArray<z.ZodUUID>;
                }, z.core.$strip>>;
                receivedAt: z.ZodString;
                report: z.ZodRecord<z.ZodString, z.ZodUnknown>;
                reportSha256: z.ZodString;
                clientIp: z.ZodNullable<z.ZodString>;
                ingressHost: z.ZodNullable<z.ZodString>;
                expiresAt: z.ZodString;
                phases: z.ZodArray<z.ZodObject<{
                    receiptId: z.ZodUUID;
                    phase: z.ZodEnum<{
                        closed: "closed";
                        open: "open";
                        manual: "manual";
                    }>;
                    receivedAt: z.ZodString;
                }, z.core.$strip>>;
                nearestVpnProbes: z.ZodArray<z.ZodObject<{
                    configVersion: z.ZodString;
                    success: z.ZodNullable<z.ZodObject<{
                        receiptId: z.ZodUUID;
                        subjectName: z.ZodString;
                        platform: z.ZodEnum<{
                            other: "other";
                            windows: "windows";
                            macos: "macos";
                            linux: "linux";
                        }>;
                        startedAt: z.ZodString;
                    }, z.core.$strip>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
    };
    readonly adminDiagTickets: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "ChatGoose Doctor tickets, newest first";
        readonly description: "The live owner's own console session. Test logins are never in it. `Cache-Control: no-store`. Never a ticket's code: it is not kept.";
        readonly querystring: z.ZodObject<{
            all: z.ZodOptional<z.ZodPreprocess<z.ZodBoolean, unknown>>;
        }, z.core.$strip>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                tickets: z.ZodArray<z.ZodObject<{
                    id: z.ZodNumber;
                    codePrefix: z.ZodString;
                    subject: z.ZodObject<{
                        kind: z.ZodEnum<{
                            user: "user";
                            guest: "guest";
                        }>;
                        name: z.ZodString;
                        username: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                    preset: z.ZodString;
                    vpnNodes: z.ZodArray<z.ZodString>;
                    origin: z.ZodEnum<{
                        console: "console";
                        chatgoose: "chatgoose";
                        cli: "cli";
                    }>;
                    usedCount: z.ZodNumber;
                    maxReports: z.ZodNumber;
                    createdAt: z.ZodString;
                    expiresAt: z.ZodString;
                    revokedAt: z.ZodNullable<z.ZodString>;
                }, z.core.$strip>>;
                doctorEnabled: z.ZodBoolean;
                vpnProbeEnabled: z.ZodBoolean;
                vpnNodes: z.ZodArray<z.ZodString>;
            }, z.core.$strip>;
        };
    };
    readonly adminDiagTicketIssue: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "Issue a ChatGoose Doctor ticket to a login or to a named guest";
        readonly description: string;
        readonly body: z.ZodObject<{
            login: z.ZodOptional<z.ZodString>;
            guest: z.ZodOptional<z.ZodString>;
            preset: z.ZodEnum<{
                chatter: "chatter";
                onboarding: "onboarding";
                contentops: "contentops";
                outage: "outage";
                vpn: "vpn";
            }>;
            vpnNodes: z.ZodOptional<z.ZodArray<z.ZodString>>;
            days: z.ZodOptional<z.ZodNumber>;
            maxReports: z.ZodOptional<z.ZodNumber>;
        }, z.core.$strict>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 201: z.ZodObject<{
                id: z.ZodNumber;
                code: z.ZodString;
                link: z.ZodString;
                expiresAt: z.ZodString;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
    };
    readonly adminDiagTicketRevoke: {
        readonly auth: {
            readonly kind: "owner-session";
        };
        readonly tags: readonly ["admin"];
        readonly summary: "End a ChatGoose Doctor ticket at once; its reports stay";
        readonly description: "The live owner's own console session. Test logins are never in it. `Cache-Control: no-store`. 404 when there is none or it was already revoked.";
        readonly params: z.ZodObject<{
            id: z.ZodCoercedNumber<unknown>;
        }, z.core.$strip>;
        readonly response: {
            readonly 400: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 401: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 403: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 429: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly 200: z.ZodObject<{
                revoked: z.ZodLiteral<true>;
            }, z.core.$strip>;
            readonly 404: z.ZodObject<{
                error: z.ZodString;
                message: z.ZodString;
                statusCode: z.ZodNumber;
                reason: z.ZodOptional<z.ZodString>;
                statusUrl: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
        };
    };
};
