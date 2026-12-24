// Workboard's rows for the frames over the site (hub `workboardRows`, `workboardStream`, both with `scope=narrow`): the
// person's own shifts and reports, what waits for them, their pages' customs and the one fan whose chat is open. The
// background alone reads them (core services/workboard-rows.ts) and hands them to the frame as the hub said them.
//
// Only what the background itself needs is named here: the rows' own shapes are the hub's and its frame's, so every
// object is open and nothing the hub adds is lost on the way. A hub that does not serve them answers 404, which is an
// ordinary answer: the frame reads as before.

import * as z from 'zod/mini';

import { NativeIdSchema } from '../primitives';
import { PageLabelSchema } from './wire';

/** The longest wait of the stream's JSON form (hub WORKBOARD_STREAM_MAX_WAIT_SECONDS). */
export const WORKBOARD_STREAM_MAX_WAIT_SEC = 25;

/** Whose chat is open: with a page and a fan the rows hold that fan's too. */
const scope = { scope: z.literal('narrow'), page: z.optional(PageLabelSchema), fan: z.optional(NativeIdSchema) };

export const WorkboardRowsQuerySchema = z.strictObject({
  ...scope,
  /** The rest of an answer, by its own word. */
  more: z.optional(z.string().check(z.maxLength(8_000))),
});
export type WorkboardRowsQuery = z.infer<typeof WorkboardRowsQuerySchema>;

export const WorkboardStreamQuerySchema = z.strictObject({
  ...scope,
  /** Where to go on from, and what the rows held are: another epoch, rights or schema now, and the hub says so first. */
  cursor: z.string().check(z.maxLength(64)),
  epoch: z.string().check(z.maxLength(100)),
  rights: z.string().check(z.maxLength(64)),
  schema: z.int(),
  build: z.string().check(z.maxLength(64)),
  /** The JSON form alone: seconds to wait for something to say. */
  wait: z.optional(z.int().check(z.gte(0), z.lte(WORKBOARD_STREAM_MAX_WAIT_SEC))),
});
export type WorkboardStreamQuery = z.infer<typeof WorkboardStreamQuerySchema>;

const WorkboardRowSchema = z.looseObject({ k: z.string(), i: z.string(), r: z.int() });
export type WorkboardRow = z.infer<typeof WorkboardRowSchema>;

/** The hub's answer of rows, of one moment; `more` — its next portion. */
export const WorkboardRowsSchema = z.looseObject({
  schema: z.int(),
  build: z.string(),
  epoch: z.string(),
  cursor: z.string(),
  /** The hub's clock. */
  now: z.string(),
  rights: z.string(),
  rows: z.array(WorkboardRowSchema),
  sets: z.array(z.unknown()),
  absent: z.array(z.unknown()),
  health: z.unknown(),
  more: z.nullable(z.string()),
});
export type WorkboardRows = z.infer<typeof WorkboardRowsSchema>;

/** A frame of the stream the background reads; one it does not know goes to the frame as it came. */
export const WorkboardEventSchema = z.discriminatedUnion('t', [
  z.looseObject({ t: z.literal('hello'), epoch: z.string(), cursor: z.string(), build: z.string(), schema: z.int(), now: z.string(), health: z.unknown() }),
  /** `del` on a change: the row is gone. */
  z.looseObject({ t: z.literal('rows'), prev: z.string(), cursor: z.string(), changes: z.array(WorkboardRowSchema) }),
  z.looseObject({ t: z.literal('state'), health: z.unknown() }),
  z.looseObject({ t: z.literal('beat'), now: z.string() }),
  z.looseObject({ t: z.literal('revoke') }),
  z.looseObject({ t: z.literal('resync') }),
  z.looseObject({ t: z.literal('upgrade'), build: z.string(), compatible: z.boolean() }),
  z.looseObject({ t: z.literal('bye'), retryMs: z.int() }),
]);
export type WorkboardEvent = z.infer<typeof WorkboardEventSchema>;

export const WorkboardEventsSchema = z.looseObject({ events: z.array(z.looseObject({ t: z.string() })) });

/** The open chat the rows are asked for: a page of the person's and the fan as the site names them. */
export interface WorkboardRowsScope {
  readonly page: string;
  readonly fan: string;
}

/** What the background keeps of them in storage.session (the browser's memory): whose they are first of all. */
export const WorkboardRowsKeptSchema = z.strictObject({
  v: z.literal(1),
  /** The hub and the person of the sign-in. */
  owner: z.string(),
  scope: z.nullable(z.strictObject({ page: PageLabelSchema, fan: NativeIdSchema })),
  /** The hub's clock less this machine's, ms. */
  ahead: z.number(),
  /** When the hub was last heard (epoch ms). */
  heardAt: z.number(),
  /** null — the hub does not serve them. */
  state: z.nullable(WorkboardRowsSchema),
  /** Not asked for again before this moment (epoch ms). */
  offUntil: z.number(),
});
export type WorkboardRowsKept = z.infer<typeof WorkboardRowsKeptSchema>;
