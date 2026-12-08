// Device storage key for this copy of the game.
// The redesign compare copy (built under .../new/) shares the browser storage of
// the live game on the same site, so its keys get their own prefix there.
// Everywhere else (local dev, the normal live build) keys stay unchanged.
const NS = import.meta.env.BASE_URL.endsWith('/new/') ? 'new:' : '';

export const storageKey = (key) => NS + key;
