/**
 * Whose each login is (the people registry, `person_logins`): a share of a sale is the PERSON's, whichever of their
 * logins worked. A login no person holds is a person of its own.
 */
export interface PeopleLogins {
    /** The login's person: `person:<id>`, or `login:<userId>` for a login no person holds. */
    personOf(userId: number): string;
    /** The person's code in the people registry; null — a login no person holds (or code absent). */
    codeOf(userId: number): string | null;
    /** Every login of the login's person, itself first. */
    loginsOf(userId: number): readonly number[];
    /** The person's name: the registry's, else the login's username, else `hub:<id>`. */
    nameOf(userId: number): string;
    /** The login's own username, else `hub:<id>`. */
    usernameOf(userId: number): string;
}
/** `PeopleLogins` of the registry's rows (`listLoginPeople`). Pure. */
export declare function peopleLoginsOf(rows: ReadonlyArray<{
    userId: number;
    username: string;
    personId: number | null;
    personCode?: string | null;
    displayName: string | null;
}>): PeopleLogins;
/** Each login a person of its own, names unknown: for a read with no registry at hand. */
export declare const LOGINS_ALONE: PeopleLogins;
