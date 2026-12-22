/**
 * Agent Read Plane — the closed capability matrix.
 *
 * WHY A SEPARATE CONST (and why it is closed): a key's grant is the only thing
 * standing between a machine principal and the agency's verbatim transcripts and
 * money. An unknown capability at issuance is REJECTED, never ignored — silently
 * dropping a typo would mint a key the owner believes is narrower than it is, and
 * silently accepting one would mint a grant nothing in the code can check.
 *
 * The list is normative in the contract appendix (§17.0.5). It is declared here
 * once so that key issuance, the per-operation requirement table, the `agent_keys`
 * CHECK constraint and the capabilities response all derive from the same literal.
 * Sibling of `agent-read-registry.ts`, which owns the claim/plane vocabulary only.
 *
 * Design reference: `investigations/agent-read-api-design-2026-07-31.md` §8.
 */
/**
 * Adding one is a contract change: it widens what a key can be granted, so it
 * travels with a migration for the `agent_keys` CHECK, an entry in the
 * per-operation requirement table, and regression coverage.
 */
export declare const AGENT_CAPABILITIES: readonly ["read:messages", "read:money", "read:observations_envelope", "read:datasets", "request:hydration", "write:publication_drafts", "approve:publications", "approve:vault_albums", "write:fan_queues", "read:content", "read:team", "read:work_status", "withdraw:publications", "delete:posts", "look:media", "write:matters", "read:pay_terms", "propose:people", "signin:contentops", "signin:taskindex", "signin:monitor", "write:reports", "write:system_state", "introspect:agent_keys", "write:customs", "write:shift_reports", "review:shift_reports", "write:page_changes", "approve:page_changes"];
export type AgentCapability = (typeof AGENT_CAPABILITIES)[number];
/**
 * The owner's agent door (payouts plan 2026-11-24, §1.8; 0442): a key that acts AS the owner, on the owner's word with
 * a reason on every call, through its own routes (`/api/v1/owner-agent/*`) alone. NOT a capability of the agent plane:
 * a key holding it is no agent principal (every `agentKey` route refuses it), holds nothing else, names the owner's
 * login it acts as (`agent_keys.acts_as_user_id`), and is issued and rotated only by the server's CLI
 * (`owner-agent-keys:issue`). The dashboard lists it and may revoke it; it never issues, changes or replaces one.
 */
export declare const OWNER_AGENT_CAPABILITY = "act:owner";
/** Every value `agent_keys.capabilities` may hold: the agent plane's matrix and the owner's agent door. */
export declare const AGENT_KEY_CAPABILITIES: readonly ["read:messages", "read:money", "read:observations_envelope", "read:datasets", "request:hydration", "write:publication_drafts", "approve:publications", "approve:vault_albums", "write:fan_queues", "read:content", "read:team", "read:work_status", "withdraw:publications", "delete:posts", "look:media", "write:matters", "read:pay_terms", "propose:people", "signin:contentops", "signin:taskindex", "signin:monitor", "write:reports", "write:system_state", "introspect:agent_keys", "write:customs", "write:shift_reports", "review:shift_reports", "write:page_changes", "approve:page_changes", "act:owner"];
export type AgentKeyCapability = (typeof AGENT_KEY_CAPABILITIES)[number];
/**
 * Boundary check for an UNVALIDATED capability name (it arrives from an issuance
 * request or from a stored row). Typed callers keep the literal union; only this
 * seam widens to `string`.
 */
export declare function isAgentCapability(value: string): value is AgentCapability;
