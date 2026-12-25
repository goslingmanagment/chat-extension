import type { WbBuilder } from "../builder";
import type { WbPersonDoc, WbPersonLogin } from "../kinds/person";
export interface WbTeamPerson extends Omit<WbPersonDoc, "logins" | "own"> {
    id: number;
    logins: (Pick<WbPersonLogin, "userId" | "username" | "role" | "state"> & {
        lastSeenAt: string | null;
    })[];
    telegram: {
        userId: null;
        handle: null;
        reportTag: null;
    };
    agentKeys: never[];
    rights: never[];
    onboarding: never[];
    note: null;
    importNotes: never[];
    openProposals: number;
}
export interface WbTeamPeople {
    people: WbTeamPerson[];
    /** Logins of nobody are the console's. */
    unlinkedLogins: never[];
    serverNow: string;
}
/** The people of the reader's teams (the owner: everyone), who has left too. */
export declare const teamPeopleBuilder: WbBuilder<Record<never, never>, WbTeamPeople>;
/** The database's order of names (`en_US.utf8`): it passes over spaces and signs, and Latin letters stand before Cyrillic. */
export declare const nameOrder: (a: string, b: string) => number;
