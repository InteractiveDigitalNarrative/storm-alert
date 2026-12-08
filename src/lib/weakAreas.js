// The six supply areas, ranked for "what to work on". Shared by the results
// screen and the printable checklist so both always agree.

export const CATEGORY_KEYS = [
  { key: 'prep_water',      icon: '💧' },
  { key: 'prep_food',       icon: '🍞' },
  { key: 'prep_heat',       icon: '🔥' },
  { key: 'prep_light',      icon: '🔦' },
  { key: 'prep_info',       icon: '📻' },
  { key: 'prep_medication', icon: '💊' },
];

// Some levels can be reached in more than one way; the result text must match
// the way the player got there (no stove, no radio, card only, flashlight not
// found in the dark). These vars carry that, and travel with the saved checklist.
export const RESULT_FLAGS = ['light_flashlight', 'phone_drained', 'heat_stove', 'info_radio', 'med_organized', 'water_bathtub', 'water_tub_late'];

const levelOf = (key, v) => Math.min(2, Math.max(0, v?.[key] || 0));

// The key of the result text: "0", "1", "2" or a variant
export function resultKey(key, v) {
  const level = levelOf(key, v);
  if (key === 'prep_light' && level > 0 && v?.light_flashlight && v?.phone_drained) return 'drained';
  if (key === 'prep_heat' && level === 2 && !v?.heat_stove) return '2_nostove';
  // Bathtub: started too late to fill on its own, or never filled at all
  if (key === 'prep_water' && level > 0 && v?.water_tub_late) return `${level}_late`;
  if (key === 'prep_water' && level === 2 && !v?.water_bathtub) return '2_notub';
  if (key === 'prep_info' && level === 1 && !v?.info_radio) return '1_noradio';
  if (key === 'prep_medication' && level === 2 && !v?.med_organized) return '2_card';
  return String(level);
}

// The level shown to the player: a flashlight that stayed lost in the dark
// helped only half
export const displayLevel = (key, v) => (resultKey(key, v) === 'drained' ? 1 : levelOf(key, v));

// Weakest first. Ties go to the more urgent supply; medication leads when
// someone depends on it. The first three are "fix these first", the other
// weak ones "also work on", and areas with no tip were handled well.
export function rankAreas(t, gameVars, household) {
  const urgency = household?.hasElderly
    ? ['prep_medication', 'prep_water', 'prep_heat', 'prep_food', 'prep_light', 'prep_info']
    : ['prep_water', 'prep_heat', 'prep_food', 'prep_light', 'prep_info', 'prep_medication'];
  const areas = CATEGORY_KEYS.map(cat => {
    const level = displayLevel(cat.key, gameVars);
    return { ...cat, level, tip: t(`endingScreen.categoryResults.${cat.key}.${resultKey(cat.key, gameVars)}`)?.feedback };
  });
  const weak = areas
    .filter(area => area.tip)
    .sort((a, b) => a.level - b.level || urgency.indexOf(a.key) - urgency.indexOf(b.key));
  return {
    fixFirst: weak.slice(0, 3),
    alsoWorkOn: weak.slice(3),
    covered: areas.filter(area => !area.tip),
  };
}
