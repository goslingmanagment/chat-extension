/** `PeopleLogins` of the registry's rows (`listLoginPeople`). Pure. */
export function peopleLoginsOf(rows) {
    const byLogin = new Map(rows.map((row) => [row.userId, row]));
    const byPerson = new Map();
    for (const row of rows)
        if (row.personId !== null)
            byPerson.set(row.personId, [...(byPerson.get(row.personId) ?? []), row.userId]);
    return {
        personOf: (userId) => {
            const personId = byLogin.get(userId)?.personId ?? null;
            return personId === null ? `login:${userId}` : `person:${personId}`;
        },
        codeOf: (userId) => byLogin.get(userId)?.personCode ?? null,
        loginsOf: (userId) => {
            const personId = byLogin.get(userId)?.personId ?? null;
            return personId === null ? [userId] : [userId, ...(byPerson.get(personId) ?? []).filter((other) => other !== userId)];
        },
        nameOf: (userId) => {
            const row = byLogin.get(userId);
            return row?.displayName ?? row?.username ?? `hub:${userId}`;
        },
        usernameOf: (userId) => byLogin.get(userId)?.username ?? `hub:${userId}`,
    };
}
/** Each login a person of its own, names unknown: for a read with no registry at hand. */
export const LOGINS_ALONE = peopleLoginsOf([]);
