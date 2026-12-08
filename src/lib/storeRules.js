// Store limits (logic review E2). Both numbers are our own guesses, not a source.

// Litres of water one person can carry home on foot in one trip:
// two 6-packs of 1.5 L bottles, about 18 kg.
export const WATER_CARRY_LIMIT = 18;

// In the last hour before the storm the shelves that empty first are gone.
export const SOLD_OUT_MINUTES = 60;
export const SOLD_OUT_ITEMS = ['water', 'batteries'];

export const isLateTrip = (vars) =>
  (vars?.storm_time ?? 0) - (vars?.current_time ?? 0) <= SOLD_OUT_MINUTES;
