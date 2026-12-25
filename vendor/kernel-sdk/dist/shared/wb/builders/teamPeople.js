/** Hub «Люди» shows these of a person, no screen of Workboard does: they are not in the rows, and the console reads them the old way. */
const PERSON_NOT_IN_ROWS = {
    telegram: { userId: null, handle: null, reportTag: null },
    agentKeys: [], rights: [], onboarding: [], note: null, importNotes: [], openProposals: 0,
};
/** The people of the reader's teams (the owner: everyone), who has left too. */
export const teamPeopleBuilder = {
    operation: "teamPeople",
    build: (rows, _query, viewer, now) => {
        // The login's name is for whoever leads: a colleague joins shifts by its number.
        const named = viewer.owner || viewer.ledPages.size > 0;
        return {
            people: [...rows.of("person")].sort(byName).map(({ i, x }) => ({
                ...PERSON_NOT_IN_ROWS,
                id: Number(i), code: x.code, displayName: x.displayName, kind: x.kind, role: x.role, state: x.state, leftOn: x.leftOn,
                logins: x.logins.map((login) => ({
                    userId: login.userId, username: named ? login.username : "", role: login.role, state: login.state, lastSeenAt: login.seenAt ?? null,
                })),
                workingPages: x.workingPages, schedule: x.schedule, pageSchedules: x.pageSchedules,
                origin: x.origin, createdAt: x.createdAt, updatedAt: x.updatedAt,
            })),
            unlinkedLogins: [],
            serverNow: now.toISOString(),
        };
    },
};
const names = new Intl.Collator("en", { ignorePunctuation: true });
/** The database's order of names (`en_US.utf8`): it passes over spaces and signs, and Latin letters stand before Cyrillic. */
export const nameOrder = (a, b) => names.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
const byName = (left, right) => nameOrder(left.x.displayName, right.x.displayName) || nameOrder(left.x.code, right.x.code);
