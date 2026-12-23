import { z } from "zod";
/**
 * Workboard's live door and its menu read (the lean plan of 2026-12-23).
 *
 * **Live** (`workboardLive`, and `shiftReportLive` for the extension's «Отчёт»: one answer, two addresses). A tab asks
 * with the cursor it has and waits up to `wait` seconds; it is answered as soon as something the READER sees changed,
 * with the topics to read again. No event carries data: the tab reads the screens it has open as it always did. The
 * cursor is a keyed hash of what the reader sees, topic by topic: it says nothing about anyone else's activity, and one of
 * another process (a restarted Hub) simply reads as «everything changed».
 *
 * **Menu** (`workboardNav`): what Workboard's frame needs to draw the menu, in one small read.
 */
/**
 * What a screen is made of, as the live door names it. `sales` — the pages' sales, whose they are, what is said and
 * decided about them, their reversals; `shifts` — who works now; `sent` — messages written by the team (at most once in
 * 15 seconds); `pulse` — tasks, held chats, holds; `customs` — the customs and their findings; `report` — shift reports;
 * `matters` — what waits for the reader; `people` — the registry and the schedule.
 */
export declare const WORKBOARD_LIVE_TOPICS: readonly ["sales", "shifts", "sent", "pulse", "customs", "report", "matters", "people"];
/** The longest wait, seconds. A hidden tab's; a visible one waits 10, the extension's frame does not wait (0). */
export declare const WORKBOARD_LIVE_MAX_WAIT_SECONDS = 25;
export declare const workboardLiveQuerySchema: z.ZodObject<{
    since: z.ZodOptional<z.ZodString>;
    wait: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    open: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const workboardLiveResponseSchema: z.ZodObject<{
    cursor: z.ZodString;
    changed: z.ZodArray<z.ZodEnum<{
        customs: "customs";
        people: "people";
        sent: "sent";
        matters: "matters";
        report: "report";
        shifts: "shifts";
        sales: "sales";
        pulse: "pulse";
    }>>;
    build: z.ZodString;
}, z.core.$strip>;
export declare const workboardNavResponseSchema: z.ZodObject<{
    ownName: z.ZodString;
    newcomer: z.ZodBoolean;
    learn: z.ZodBoolean;
    sources: z.ZodNullable<z.ZodNumber>;
    pulsePages: z.ZodNullable<z.ZodNumber>;
    waitingCount: z.ZodObject<{
        value: z.ZodNumber;
        unknown: z.ZodBoolean;
    }, z.core.$strip>;
    ruleFrom: z.ZodNullable<z.ZodString>;
    ofapiEnabled: z.ZodNullable<z.ZodBoolean>;
    hasOwnShifts: z.ZodBoolean;
}, z.core.$strip>;
export type WorkboardLiveTopic = (typeof WORKBOARD_LIVE_TOPICS)[number];
export type WorkboardLiveQuery = z.infer<typeof workboardLiveQuerySchema>;
export type WorkboardLiveResponse = z.infer<typeof workboardLiveResponseSchema>;
export type WorkboardNavResponse = z.infer<typeof workboardNavResponseSchema>;
export declare const workboardLiveRouteSchemas: {
    readonly workboardLive: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["client"];
        readonly summary: "Which of the reader's Workboard topics changed: a long poll";
        readonly description: string;
        readonly querystring: z.ZodObject<{
            since: z.ZodOptional<z.ZodString>;
            wait: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
            open: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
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
            readonly 404: z.ZodObject<{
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
                cursor: z.ZodString;
                changed: z.ZodArray<z.ZodEnum<{
                    customs: "customs";
                    people: "people";
                    sent: "sent";
                    matters: "matters";
                    report: "report";
                    shifts: "shifts";
                    sales: "sales";
                    pulse: "pulse";
                }>>;
                build: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly shiftReportLive: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["client"];
        readonly summary: "Which of the reader's Workboard topics changed: the extension's «Отчёт» and «Кастомы»";
        readonly description: string;
        readonly querystring: z.ZodObject<{
            since: z.ZodOptional<z.ZodString>;
            wait: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
            open: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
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
            readonly 404: z.ZodObject<{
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
                cursor: z.ZodString;
                changed: z.ZodArray<z.ZodEnum<{
                    customs: "customs";
                    people: "people";
                    sent: "sent";
                    matters: "matters";
                    report: "report";
                    shifts: "shifts";
                    sales: "sales";
                    pulse: "pulse";
                }>>;
                build: z.ZodString;
            }, z.core.$strip>;
        };
    };
    readonly workboardNav: {
        readonly auth: {
            readonly kind: "any-session";
        };
        readonly tags: readonly ["client"];
        readonly summary: "What Workboard's menu shows for the reader: their name, «Начало», «Обучение», «Ждут вас» and the rest, in one read";
        readonly description: "Any session; read-only, database only. No money, no names but the reader's own.";
        readonly response: {
            readonly 200: z.ZodObject<{
                ownName: z.ZodString;
                newcomer: z.ZodBoolean;
                learn: z.ZodBoolean;
                sources: z.ZodNullable<z.ZodNumber>;
                pulsePages: z.ZodNullable<z.ZodNumber>;
                waitingCount: z.ZodObject<{
                    value: z.ZodNumber;
                    unknown: z.ZodBoolean;
                }, z.core.$strip>;
                ruleFrom: z.ZodNullable<z.ZodString>;
                ofapiEnabled: z.ZodNullable<z.ZodBoolean>;
                hasOwnShifts: z.ZodBoolean;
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
        };
    };
};
