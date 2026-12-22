export declare const FORBIDDEN_WORD_MATCH_KINDS: readonly ["word", "hashtag_prefix"];
export type ForbiddenWordMatchKind = (typeof FORBIDDEN_WORD_MATCH_KINDS)[number];
export declare const FORBIDDEN_WORD_SEVERITIES: readonly ["blocking", "warning"];
export type ForbiddenWordSeverity = (typeof FORBIDDEN_WORD_SEVERITIES)[number];
/** The longest term the dictionary keeps (the table's CHECK). */
export declare const FORBIDDEN_WORD_TERM_MAX = 64;
export interface ForbiddenWordRule {
    id: number;
    term: string;
    matchKind: ForbiddenWordMatchKind;
    severity: ForbiddenWordSeverity;
}
export interface ForbiddenWordHit {
    rule: ForbiddenWordRule;
    /** The words as the normalised text has them (with `#` for a hashtag): what the person reads back. */
    found: string;
}
/** Text as the check compares it. Lower case Latin wherever a look-alike stood in a word of Latin letters. */
export declare function normalizeForbiddenText(text: string): string;
/**
 * A term as the dictionary keeps it: normalised, without a leading `#`, single spaces. `#step*` (a trailing `*`)
 * asks for `hashtag_prefix`. Null: nothing of letters or digits in it, or longer than the table keeps.
 */
export declare function parseForbiddenTerm(input: string): {
    term: string;
    matchKind: ForbiddenWordMatchKind | null;
} | null;
/**
 * Every rule `text` breaks, once per rule, with the first place it was found. Blocking rules come first. A rule whose
 * term has no word (a stored term should always have one) never matches.
 */
export declare function findForbiddenWords(text: string, rules: readonly ForbiddenWordRule[]): ForbiddenWordHit[];
