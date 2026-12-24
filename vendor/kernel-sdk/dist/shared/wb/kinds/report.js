/**
 * A shift's report as `GET /api/v1/shift-reports/:shiftId` answers it. The contract is routes-shift-handins.ts of
 * packages/contracts, which stands on this package and so cannot be asked for its types: these are their shape, and Hub
 * takes one for the other in both directions, so a field added there and not here does not compile.
 */
export {};
