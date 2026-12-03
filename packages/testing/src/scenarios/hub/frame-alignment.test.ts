// Workboard's frame screens against the extension's allow-lists (core domain/report-board.ts), as far as this repo
// sees them. The vendored @kernel/sdk (test-only import) writes each request the way a screen's own client does
// (`createClient({ baseUrl: "", fetch: transport.fetch })`: each path parameter by `encodeURIComponent`, the query by
// `URLSearchParams`, a space is `+`), and the frame's transport hands on `pathname + search` of it (hub
// apps/workboard/src/screens/report/transport.ts `pathOf`). So:
//
// - every operation a screen calls passes its screen's list, whatever the values: a page «Mia Free» is `Mia+Free` (it
//   was refused), «Принял» of «Кастомы» reads `custom-orders/takers` (it was not on the list);
// - every row of a list is an operation a screen calls (no row nobody uses);
// - what the frame must never run from a screen stays refused.
//
// The screens live in Hub (hub main cbe2fc0da): report/data.ts (`report`, the board), customs/index.tsx
// RecordFromSaleModal with the page fixed (`custom`, «Записать кастом»), waiting/Questions.tsx AskModal with the fan given
// (`ask`, «Спросить»), customs/data.ts (`customs`, «Кастомы»), shared/useMe.ts. Their operations are listed here by
// hand; the SDK gives each one's method and path. An operation the vendored SDK does not have yet is written out in
// LATER, as Hub's SDK has it, until a re-vendor brings it: then this fails and it moves over.

import { ReportFetchRequestSchema, WORKBOARD_FRAME_SCREENS, type WorkboardFrameScreen } from '@cg/contracts/report-board';
import { FRAME_ALLOW_LISTS, frameRequestAllowed } from '@cg/core/domain/report-board';
import { createKernelClient, kernelOperations, type KernelOperationDef, type KernelOperationKey } from '@kernel/sdk';
import { describe, expect, it } from 'vitest';

/** The frame screens' operations Hub has and the vendored SDK does not yet (hub packages/sdk/src/operations.ts). */
const LATER: Readonly<Record<string, KernelOperationDef>> = {
  shiftReportReportSale: { method: 'POST', path: '/api/v1/shift-reports/:shiftId/report-sale' },
  shiftReportMove: { method: 'POST', path: '/api/v1/shift-reports/:shiftId/moves' },
  shiftReportMoveWithdraw: { method: 'DELETE', path: '/api/v1/shift-reports/:shiftId/moves/:transactionId' },
  shiftReportDispute: { method: 'POST', path: '/api/v1/shift-reports/:shiftId/disputes' },
  shiftReportAppeal: { method: 'POST', path: '/api/v1/shift-reports/:shiftId/appeals' },
  customOrdersDone: { method: 'GET', path: '/api/v1/custom-orders/done' },
  customFindingsList: { method: 'GET', path: '/api/v1/custom-orders/findings' },
  customOrderChanges: { method: 'GET', path: '/api/v1/custom-orders/changes' },
  customOrderTakers: { method: 'GET', path: '/api/v1/custom-orders/takers' },
  customFindingAct: { method: 'POST', path: '/api/v1/custom-orders/findings/:findingId' },
};
const OPERATIONS: Readonly<Record<string, KernelOperationDef>> = { ...kernelOperations, ...LATER };

interface Call {
  readonly op: string;
  readonly params?: Readonly<Record<string, string | number>>;
  readonly query?: Readonly<Record<string, unknown>>;
}

const SHIFT = { shiftId: 812 };
/** A page whose name has a space: the SDK writes it `Mia+Free`. */
const PAGE = 'Mia Free';
const CODE = { code: 'K-123' };

/** A screen may ask who the person is (Workboard shared/useMe.ts: «Кастомы» and the question window do). */
const EVERY_SCREEN: readonly Call[] = [{ op: 'me' }];

/** What each screen calls through the frame, with values of the kind its client passes. */
const CALLS: Readonly<Record<WorkboardFrameScreen, readonly Call[]>> = {
  report: [
    { op: 'shiftReportCurrent' },
    { op: 'shiftReport', params: SHIFT },
    { op: 'shiftReportClaimable', params: SHIFT },
    { op: 'shiftReportLineSet', params: { ...SHIFT, transactionId: 77 } },
    { op: 'shiftReportCommentSet', params: SHIFT },
    { op: 'shiftReportAsk', params: SHIFT },
    { op: 'shiftReportAskWithdraw', params: { ...SHIFT, transactionId: 77 } },
    { op: 'shiftReportSubmit', params: SHIFT },
    { op: 'shiftReportConfirm', params: SHIFT },
    { op: 'shiftReportReopen', params: SHIFT },
    { op: 'shiftReportMove', params: SHIFT },
    { op: 'shiftReportMoveWithdraw', params: { ...SHIFT, transactionId: 77 } },
    { op: 'shiftReportDispute', params: SHIFT },
    { op: 'shiftReportAppeal', params: SHIFT },
    { op: 'shiftReportProposalAnswer', params: { ...SHIFT, proposalId: 5 } },
    { op: 'shiftReportSightingAdd', params: { ...SHIFT, sightingId: 9 } },
    { op: 'saleClaimAnswer', params: { claimId: 31 } },
    { op: 'shiftReportOffPlatformAdd', params: SHIFT },
    { op: 'shiftReportOffPlatformWithdraw', params: { ...SHIFT, offPlatformId: 4 } },
    { op: 'shiftReportReportSale', params: SHIFT },
    { op: 'shiftReportPostCopied', params: SHIFT, query: { model: 'Lora Vie' } },
  ],
  custom: [{ op: 'customOrderCreate' }, { op: 'customOrderTakers', query: { pageLabel: PAGE } }],
  ask: [{ op: 'teamQuestionAsk' }],
  customs: [
    { op: 'customOrdersBoard', query: { pageLabel: PAGE } },
    { op: 'customOrder', params: CODE },
    { op: 'customOrdersDone', query: { days: 30 } },
    { op: 'customFindingsList' },
    { op: 'customOrderChanges' },
    { op: 'customOrderTakers', query: { pageLabel: PAGE, transactionRef: '981337562090745305' } },
    { op: 'customOrderAct', params: CODE },
  ],
};

/** What the frame never runs from a screen, whatever it asks. */
const NEVER: Readonly<Record<WorkboardFrameScreen, readonly Call[]>> = {
  // A neighbour of the board's prefix, and a write of another screen.
  report: [{ op: 'shiftReportNotes' }, { op: 'customOrderCreate' }],
  // The page comes from the fan panel; the order's steps are the fan panel's own route, not the form's.
  custom: [{ op: 'pages' }, { op: 'customOrdersBoard' }, { op: 'customOrderAct', params: CODE }],
  ask: [{ op: 'pages' }, { op: 'teamQuestions' }],
  // A finding's resolution needs the password, a new order is the fan panel's, the page list stays off.
  customs: [{ op: 'customFindingAct', params: { findingId: 6 } }, { op: 'customSaleDismiss', params: { transactionRef: '981337562090745305' } }, { op: 'customOrderCreate' }, { op: 'pages' }],
};

/** Hub's longest page label (120 characters), all Cyrillic: 720 characters once the SDK encodes it. */
const LONGEST_PAGE = 'М'.repeat(120);
/** Every printable ASCII character, a Cyrillic word and an emoji: a value the SDK must write in plain characters. */
const ANY_VALUE = `${Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index)).join('')} Миа 😀`;

/** The frame's transport: what it hands on of the SDK's URL (hub screens/report/transport.ts `pathOf`). */
function pathOf(input: RequestInfo | URL): string {
  const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(raw, 'https://frame.invalid');
  return `${url.pathname}${url.search}`;
}

/** The request a screen's client sends for this call, as the background gets it. */
async function asked(call: Call): Promise<{ readonly method: string; readonly path: string }> {
  if (OPERATIONS[call.op] === undefined) throw new Error(`no operation ${call.op}`);
  const sent: { readonly method: string; readonly path: string }[] = [];
  const client = createKernelClient(OPERATIONS as Record<KernelOperationKey, KernelOperationDef>, {
    baseUrl: '',
    fetch: async (input, init) => {
      sent.push({ method: init?.method ?? 'GET', path: pathOf(input) });
      return new Response(null, { status: 204 });
    },
  });
  await client.raw(call.op as KernelOperationKey, { ...(call.params === undefined ? {} : { params: call.params }), ...(call.query === undefined ? {} : { query: call.query }) });
  const [request] = sent;
  if (request === undefined) throw new Error(`${call.op} sent nothing`);
  return request;
}

const callsOf = (screen: WorkboardFrameScreen): readonly Call[] => [...CALLS[screen], ...EVERY_SCREEN];

describe('Workboard frame screens against the allow-lists', () => {
  it('LATER holds only what the vendored SDK lacks', () => {
    expect(Object.keys(LATER).filter((key) => key in kernelOperations)).toEqual([]);
  });

  it.each(WORKBOARD_FRAME_SCREENS)('every call of «%s» passes its list as the SDK writes it', async (screen) => {
    for (const call of callsOf(screen)) {
      const { method, path } = await asked(call);
      expect(frameRequestAllowed(screen, method, path), `${screen}: ${call.op} ${method} ${path}`).toBe(true);
    }
  });

  it.each(WORKBOARD_FRAME_SCREENS)('a query of «%s» passes whatever its values (URLSearchParams), the longest page label too', async (screen) => {
    for (const call of callsOf(screen)) {
      const { method, path } = await asked({ ...call, query: { ...call.query, pageLabel: LONGEST_PAGE, q: ANY_VALUE } });
      expect(path).toContain('q=');
      // The tab's message to the background holds it, and the screen's list lets it through.
      expect(ReportFetchRequestSchema.safeParse({ screen, method, path, body: null }).success, `${screen}: ${call.op} message`).toBe(true);
      expect(frameRequestAllowed(screen, method, path), `${screen}: ${call.op} ${method} ${path}`).toBe(true);
    }
  });

  it.each(WORKBOARD_FRAME_SCREENS)('every row of «%s» is an operation the screen calls', (screen) => {
    const called = callsOf(screen).map((call) => OPERATIONS[call.op] as KernelOperationDef);
    for (const row of FRAME_ALLOW_LISTS[screen]) {
      const used = called.some(
        (def) =>
          (row.methods as readonly string[]).includes(def.method) &&
          (row.prefix !== undefined ? def.path === row.prefix || def.path.startsWith(`${row.prefix}/`) : def.path === row.path),
      );
      expect(used, `${screen}: ${row.prefix ?? row.path ?? ''} ${row.methods.join(',')}`).toBe(true);
    }
  });

  it.each(WORKBOARD_FRAME_SCREENS)('what «%s» must not run stays refused', async (screen) => {
    for (const call of NEVER[screen]) {
      const { method, path } = await asked(call);
      expect(frameRequestAllowed(screen, method, path), `${screen}: ${call.op} ${method} ${path}`).toBe(false);
    }
  });
});
