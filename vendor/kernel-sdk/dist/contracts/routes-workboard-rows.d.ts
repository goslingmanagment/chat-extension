import { type WbEvent, type WbRowsAnswer, type WbSnapshot } from "../shared/index";
import { z } from "zod";
import type { WorkboardNavResponse } from "./routes-workboard-live";
import type { WorkboardHomeView } from "./routes-workboard-today";
import type { authStateSchema } from "./routes";
/**
 * Workboard's rows (packages/shared/src/wb) as a tab and ChatGoose get them.
 *
 * **Rows** (`workboardRows`): the parts asked for, of one moment of the database, cut to the reader. **Stream**
 * (`workboardStream`): what changed after a cursor, as it changes; one address, `text/event-stream` for whoever accepts it
 * (`streamWorkboard`, sdk-runtime.ts), otherwise one JSON answer of the same events. The page itself comes with the rows of
 * its first screen inside (`WorkboardSnapshot`).
 *
 * The order that loses nothing: rows (or the snapshot) give a cursor, the stream is asked for from that cursor. Rows kept from
 * a visit before are brought up to date by one answer (`since`) and join the page's as any part asked for beside it.
 */
/** The longest wait of the stream's JSON form, seconds. */
export declare const WORKBOARD_STREAM_MAX_WAIT_SECONDS = 25;
/** The script of the page that holds its `WorkboardSnapshot`, and the one after it with the rest (`WbSnapshotRest`). */
export declare const WORKBOARD_SNAPSHOT_ID = "wb-snapshot";
export declare const WORKBOARD_REST_ID = "wb-rest";
export type WorkboardSnapshot = WbSnapshot<z.infer<typeof authStateSchema>, WorkboardNavResponse, WorkboardHomeView>;
export declare const workboardRowsQuerySchema: z.ZodObject<{
    scope: z.ZodDefault<z.ZodEnum<{
        all: "all";
        narrow: "narrow";
    }>>;
    tier: z.ZodOptional<z.ZodLiteral<"1">>;
    need: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
    more: z.ZodOptional<z.ZodString>;
    since: z.ZodOptional<z.ZodString>;
    epoch: z.ZodOptional<z.ZodString>;
    rights: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** The kinds' own shapes are not here: `schema` in the answer says whether the reader's code knows them. */
export declare const workboardRowsResponseSchema: z.ZodType<WbRowsAnswer>;
export declare const workboardStreamQuerySchema: z.ZodObject<{
    scope: z.ZodDefault<z.ZodEnum<{
        all: "all";
        narrow: "narrow";
    }>>;
    cursor: z.ZodOptional<z.ZodString>;
    epoch: z.ZodOptional<z.ZodString>;
    rights: z.ZodOptional<z.ZodString>;
    schema: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    build: z.ZodOptional<z.ZodString>;
    wait: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
/** One frame of the stream (`WbEvent`). */
export declare const workboardEventSchema: z.ZodType<WbEvent>;
export declare const workboardStreamResponseSchema: z.ZodObject<{
    events: z.ZodArray<z.ZodType<WbEvent, unknown, z.core.$ZodTypeInternals<WbEvent, unknown>>>;
}, z.core.$strip>;
export type WorkboardRowsQuery = z.infer<typeof workboardRowsQuerySchema>;
export type WorkboardRowsResponse = z.infer<typeof workboardRowsResponseSchema>;
export type WorkboardStreamQuery = z.infer<typeof workboardStreamQuerySchema>;
export type WorkboardStreamResponse = z.infer<typeof workboardStreamResponseSchema>;
export declare const workboardRowRouteSchemas: {
    readonly workboardRows: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["client"];
        readonly summary: "Workboard's rows the reader has, by parts, with the cursor the stream goes on from";
        readonly description: "Portions of at most 2 000 rows or 1 MB: `more` asks for the next one. With `since` — what changed after it (`changes`). Any session; ChatGoose's device token with `scope=narrow` alone: what its frame over the site is made of, the person's own reports of the last days and the customs of their pages. Read-only, database only.";
        readonly querystring: z.ZodObject<{
            scope: z.ZodDefault<z.ZodEnum<{
                all: "all";
                narrow: "narrow";
            }>>;
            tier: z.ZodOptional<z.ZodLiteral<"1">>;
            need: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodArray<z.ZodString>]>>;
            more: z.ZodOptional<z.ZodString>;
            since: z.ZodOptional<z.ZodString>;
            epoch: z.ZodOptional<z.ZodString>;
            rights: z.ZodOptional<z.ZodString>;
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
            readonly 200: z.ZodType<WbRowsAnswer, unknown, z.core.$ZodTypeInternals<WbRowsAnswer, unknown>>;
        };
    };
    readonly workboardStream: {
        readonly auth: {
            readonly kind: "any";
        };
        readonly tags: readonly ["client"];
        readonly summary: "What changed in the reader's rows after a cursor: a stream, or one JSON answer";
        readonly description: string;
        readonly querystring: z.ZodObject<{
            scope: z.ZodDefault<z.ZodEnum<{
                all: "all";
                narrow: "narrow";
            }>>;
            cursor: z.ZodOptional<z.ZodString>;
            epoch: z.ZodOptional<z.ZodString>;
            rights: z.ZodOptional<z.ZodString>;
            schema: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
            build: z.ZodOptional<z.ZodString>;
            wait: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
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
                events: z.ZodArray<z.ZodType<WbEvent, unknown, z.core.$ZodTypeInternals<WbEvent, unknown>>>;
            }, z.core.$strip>;
        };
    };
};
