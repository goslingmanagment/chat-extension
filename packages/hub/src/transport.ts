// One request to the hub, end to end, as facts: a checked answer or a
// HubFailure. One path: the vendored SDK (sdk-transport.ts) — its manifest
// method and path, its auth plumbing, its response schema first and our
// contract mirror second. A client/* route arrives from the facade as one
// flat request; its path parameters are taken out by the SDK's own manifest
// path (`sdkInputOf`), the rest is the query or the body. Since the re-vendor
// of hub c8514c5c every contract route is an SDK operation; one that is not
// (a route added to the contract before its hub PR is vendored) is refused
// here as a contract failure and never sent.
// Nothing here retries, wipes a sign-in or shows anything: the facade reads
// the facts (errors, dispositions, the 401 rule).

import { VOICE_LIMITS, type AbortSignalLike, type FailureStage, type HubFailure, type HubRequestCheck, type HubRouteKey, type WorkboardStreamQuery } from '@cg/contracts';
import { type ReportFetchRows } from '@cg/contracts/report-board';
import { KernelApiError, fetchVoiceNoteAudio, streamWorkboard } from '@kernel/sdk';

import { transportFailure } from './errors';
import { type FetchLike, type HubClock } from './ports';
import { checkSdkAnswer, isSdkRoute, sdkInputOf, sdkOptions, sendSdkOperation, type SdkOperation, type SdkRawInput } from './sdk-transport';
import { brokenAt, callScope, errorFacts, httpFailureOf, newTrace, readJson, retryAfterMs, thrownFailure, tracedFetch } from './wire';

export interface WireCall {
  readonly hubOrigin: string;
  /** null: a public route (sign-in, health). */
  readonly token: string | null;
  /** The caller's signal, the sign-in epoch's signal… any of them cancels the call. */
  readonly signals: readonly (AbortSignalLike | undefined)[];
  readonly timeoutMs: number | null;
}

/** Every client/* route of the contract (`clientBootstrap`, `clientConversationRecaps`, `clientFanClaim`…). */
export type ClientFamilyKey = Extract<HubRouteKey, `client${string}`>;

export interface WireFailure {
  readonly ok: false;
  readonly failure: HubFailure;
  readonly body: unknown;
  /** Where the request broke off; null — nothing was handed to the network. */
  readonly stage: FailureStage | null;
}
export type WireResult = { readonly ok: true; readonly value: unknown; readonly status: number } | WireFailure;
export type RelayResult = { readonly ok: true; readonly status: number; readonly text: string; /** Where in Workboard's rows the write landed, when the hub says so. */ readonly rows: ReportFetchRows | null } | { readonly ok: false; readonly failure: HubFailure; readonly stage: FailureStage | null };

export interface WireDeps {
  readonly fetch: FetchLike;
  readonly clock: HubClock;
  readonly headers: () => Readonly<Record<string, string>>;
}

const contractFailure = (stage: FailureStage | null): WireResult => ({ ok: false, failure: transportFailure('contract'), body: null, stage });

export class HubWire {
  constructor(private readonly deps: WireDeps) {}

  async sdk(operation: SdkOperation, call: WireCall, input: SdkRawInput = {}): Promise<WireResult> {
    const scope = callScope(this.deps.clock, call.signals, call.timeoutMs);
    const trace = newTrace();
    try {
      const response = await sendSdkOperation(
        { hubOrigin: call.hubOrigin, token: call.token, headers: this.deps.headers(), fetch: tracedFetch(this.deps.fetch, trace), signal: scope.signal },
        operation,
        input,
      );
      // `health` answers 503 with its own shape: a degraded hub, not an error.
      if (!response.ok && !(operation === 'health' && response.status === 503)) {
        const { failure, body } = await httpFailureOf(response, this.deps.clock.now());
        return { ok: false, failure, body, stage: 'after_headers' };
      }
      const read = await readJson(response);
      const stage: FailureStage = !read.ok && read.cut ? 'body_read' : 'after_headers';
      if (!read.ok) return scope.signal.aborted ? { ok: false, failure: thrownFailure(null, scope), body: null, stage } : contractFailure(stage);
      const checked = checkSdkAnswer(operation, response.status, read.value);
      return checked.ok ? { ok: true, value: checked.value, status: response.status } : contractFailure(stage);
    } catch (error) {
      return { ok: false, failure: thrownFailure(error, scope), body: null, stage: brokenAt(trace) };
    } finally {
      scope.dispose();
    }
  }

  /**
   * 1.47.0: a voice note's MP3 — the SDK's own `fetchVoiceNoteAudio` (the route answers bytes, not JSON). Taken only as
   * `audio/mpeg` and within the hub's own cap, declared and read; anything else is a contract failure, never handed on.
   */
  async audio(call: WireCall & { readonly token: string }, pageLabel: string, id: number): Promise<WireResult> {
    const scope = callScope(this.deps.clock, call.signals, call.timeoutMs);
    const trace = newTrace();
    try {
      const options = sdkOptions({ hubOrigin: call.hubOrigin, token: call.token, headers: this.deps.headers(), fetch: tracedFetch(this.deps.fetch, trace), signal: scope.signal });
      const response = await fetchVoiceNoteAudio(options, { pageLabel, id });
      if (!response.ok) {
        const { failure, body } = await httpFailureOf(response, this.deps.clock.now());
        return { ok: false, failure, body, stage: 'after_headers' };
      }
      const type = (response.headers.get('content-type') ?? '').toLowerCase();
      const declared = Number(response.headers.get('content-length') ?? Number.NaN);
      if (!type.startsWith('audio/mpeg') || (Number.isFinite(declared) && declared > VOICE_LIMITS.audioMaxBytes)) return contractFailure('after_headers');
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength === 0 || bytes.byteLength > VOICE_LIMITS.audioMaxBytes) return contractFailure('body_read');
      return { ok: true, value: bytes, status: response.status };
    } catch (error) {
      return { ok: false, failure: thrownFailure(error, scope), body: null, stage: brokenAt(trace) };
    } finally {
      scope.dispose();
    }
  }

  /**
   * 2026-11-15 (hub package R): one request of a Workboard screen in the extension's frame, or the extension's own
   * sighting report — a route the vendored SDK does not carry yet. The caller checked it against the screen's
   * allow-list (core domain/report-board.ts) and passes the path of the hub's API only; this adds the device token,
   * sends it to the sign-in's own hub origin and hands back the status and the text, whatever they are (the frame reads
   * its own errors). A thrown failure is transport facts.
   */
  async relay(call: WireCall & { readonly token: string }, method: string, path: string, body: string | null): Promise<RelayResult> {
    if (!path.startsWith('/api/v1/')) return { ok: false, failure: transportFailure('contract'), stage: null };
    const scope = callScope(this.deps.clock, call.signals, call.timeoutMs);
    const trace = newTrace();
    try {
      const response = await tracedFetch(this.deps.fetch, trace)(`${call.hubOrigin}${path}`, {
        method,
        headers: { ...this.deps.headers(), authorization: `Bearer ${call.token}`, accept: 'application/json', ...(body === null ? {} : { 'content-type': 'application/json' }) },
        ...(body === null ? {} : { body }),
        signal: scope.signal,
        redirect: 'error',
        credentials: 'omit',
      });
      const cursor = response.headers.get('x-wb-cursor');
      const rows = cursor === null ? null : { cursor, pending: response.headers.get('x-wb-pending') === '1' };
      return { ok: true, status: response.status, text: await response.text(), rows };
    } catch (error) {
      return { ok: false, failure: thrownFailure(error, scope), stage: brokenAt(trace) };
    } finally {
      scope.dispose();
    }
  }

  /**
   * 2026-12-24: the stream of Workboard's rows — the SDK's own `streamWorkboard`, every event as it came. Ends well when
   * the hub closed it or the caller cut it; a refusal is its status, anything else a break of the network.
   */
  async workboardStream(call: WireCall & { readonly token: string }, query: WorkboardStreamQuery, onEvent: (event: unknown) => void): Promise<WireResult> {
    const scope = callScope(this.deps.clock, call.signals, call.timeoutMs);
    const trace = newTrace();
    let retryAfter: number | null = null;
    try {
      const fetch = tracedFetch(async (input, init) => {
        const response = await this.deps.fetch(input, init);
        // The SDK's error does not carry it.
        retryAfter = retryAfterMs(response.headers.get('retry-after'), this.deps.clock.now());
        return response;
      }, trace);
      const options = sdkOptions({ hubOrigin: call.hubOrigin, token: call.token, headers: this.deps.headers(), fetch, signal: scope.signal });
      await streamWorkboard(options, { query, onEvent, signal: scope.signal }).done;
      return { ok: true, value: null, status: 200 };
    } catch (error) {
      if (error instanceof KernelApiError && error.status !== null && error.status >= 400) {
        return { ok: false, failure: { kind: 'http', status: error.status, ...errorFacts(error.body), retryAfterMs: retryAfter }, body: error.body, stage: 'after_headers' };
      }
      return { ok: false, failure: thrownFailure(error, scope), body: null, stage: brokenAt(trace) };
    } finally {
      scope.dispose();
    }
  }

  async client(route: ClientFamilyKey, call: WireCall & { readonly token: string }, request: unknown, check?: HubRequestCheck): Promise<WireResult> {
    // A route of the contract the vendored SDK does not have: nobody can send it.
    if (!isSdkRoute(route)) return contractFailure(null);
    let input: SdkRawInput;
    try {
      input = sdkInputOf(route, request, check);
    } catch {
      return contractFailure(null);
    }
    return this.sdk(route, call, input);
  }
}
