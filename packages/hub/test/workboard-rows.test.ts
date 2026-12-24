// Workboard's rows and their stream through the facade (hub `workboardRows`, `workboardStream`): asked for only where the
// hub has the one frame of a tab, with the device's token and nothing of the page's; the events as they came; a refusal
// said as it is, with the wait the hub asked for, and never taken for the person's sign-in gone.

import { isHubCallError, isHubCheckError, type WorkboardStreamQuery } from '@cg/contracts';
import { WORKBOARD_HOST_FRAME_CAPABILITY } from '@cg/contracts/report-board';
import { BOOTSTRAP_PILOT_ON, HTTP_SCENARIOS, HUB_ROUTE_PATHS, WORLD } from '@cg/testing/hub';
import { afterEach, describe, expect, it } from 'vitest';

import { hubError, json, sse } from './support/fake-hub';
import { makeHarness, signIn, until, type Harness } from './support/harness';
import { scenarioNamed, signInWorld } from './support/world';

const SIGN_IN = scenarioNamed(HTTP_SCENARIOS, 'sign-in-and-bootstrap-all-off');
const SCOPE = { scope: 'narrow', page: 'model-one', fan: '101' } as const;
const QUERY: WorkboardStreamQuery = { ...SCOPE, cursor: 'c:4.w:10', epoch: 'e1', rights: 'r1', schema: 3, build: 'b1' };
const ROWS = { schema: 3, build: 'b1', epoch: 'e1', cursor: 'c:4.w:10', now: '2026-12-24T10:00:00.000Z', viewer: null, rights: 'r1', rows: [], sets: [], absent: [], health: { unverified: [], rebuilding: [], ledger: { ok: true, asOf: null } }, more: null };
const never = new AbortController().signal;

let h: Harness;
const signedIn = async (capabilities: readonly string[]): Promise<void> => {
  h = makeHarness({ paths: HUB_ROUTE_PATHS });
  await signIn(h, signInWorld(SIGN_IN, { ...BOOTSTRAP_PILOT_ON, capabilities: [...BOOTSTRAP_PILOT_ON.capabilities, ...capabilities] }, WORLD.user.username));
};
const failureOf = async (call: Promise<unknown>): Promise<unknown> => {
  const error = await call.then(() => null, (thrown: unknown) => thrown);
  return isHubCallError(error) ? error.failure : error;
};

afterEach(() => h.facade.dispose());

describe('Workboard’s rows through the facade', () => {
  it('a hub without the one frame is asked for neither', async () => {
    await signedIn([]);
    expect(isHubCheckError(await failureOf(h.facade.workboardRows(SCOPE, never)))).toBe(true);
    expect(isHubCheckError(await failureOf(h.facade.workboardStream(QUERY, () => undefined, never)))).toBe(true);
    expect([...h.hub.of('workboardRows'), ...h.hub.of('workboardStream')]).toEqual([]);
  });

  it('the rows and their stream: the narrow part, by the device’s token; every event as it came, and a cut ends it quietly', async () => {
    await signedIn([WORKBOARD_HOST_FRAME_CAPABILITY]);
    const events = [{ t: 'beat', cursor: 'c:4.w:10', now: '2026-12-24T10:00:05.000Z', dirtyMs: { chat: 0, work: 0 } }, { t: 'of-a-later-hub', words: 1 }];
    h.hub
      .on('workboardRows', () => json(200, ROWS))
      .on('workboardStream', ({ signal }) => sse(events.map((event) => `event: ${event.t}\ndata: ${JSON.stringify(event)}\n\n`).join(''), { open: true, signal }));
    expect(await h.facade.workboardRows(SCOPE, never)).toMatchObject({ epoch: 'e1', cursor: 'c:4.w:10', viewer: null });
    const heard: unknown[] = [];
    const cut = new AbortController();
    const stream = h.facade.workboardStream(QUERY, (event) => heard.push(event), cut.signal);
    await until(() => heard.length === events.length);
    cut.abort();
    await stream;
    expect(heard).toEqual(events);
    const [rows] = h.hub.of('workboardRows');
    const [asked] = h.hub.of('workboardStream');
    expect(rows?.query).toEqual(SCOPE);
    expect(asked?.query).toEqual({ ...QUERY, schema: '3' });
    expect(asked?.headers['accept']).toBe('text/event-stream');
    for (const request of [rows, asked]) expect(request?.headers['authorization']).toMatch(/^Bearer \S+$/);
    expect(h.hub.unexpected).toEqual([]);
  });

  it('refused: the status and the wait the hub asked for; the person stays signed in, and nothing is asked again', async () => {
    await signedIn([WORKBOARD_HOST_FRAME_CAPABILITY]);
    h.hub.on('workboardRows', () => hubError(404, 'not_found')).on('workboardStream', () => json(503, { error: 'unavailable', message: 'no room', statusCode: 503 }, { 'retry-after': '40' }));
    expect(await failureOf(h.facade.workboardRows(SCOPE, never))).toMatchObject({ kind: 'http', status: 404 });
    expect(await failureOf(h.facade.workboardStream(QUERY, () => undefined, never))).toMatchObject({ kind: 'http', status: 503, retryAfterMs: 40_000 });
    expect([h.hub.of('workboardRows').length, h.hub.of('workboardStream').length]).toEqual([1, 1]);
    expect(h.facade.session()).not.toBeNull();
  });
});
