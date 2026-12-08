// Pictures for story scenes, in one place so they are easy to swap.
//
// The drawings in public/Images/scenes/drawn/ are placeholders in the style of
// the opening picture. To go back to the earlier photos everywhere, set
// USE_DRAWN_PICTURES to false. To replace one picture, drop a new file with the
// same name into that folder (or point its entry below at another file).
// The story script (.ink) is not involved: it keeps its own BACKGROUND tags,
// which still apply to scenes not listed here.

export const USE_DRAWN_PICTURES = true;

const MOMENTS = {
  notes:        '02-notes.jpg',
  radio:        '03-radio.jpg',
  livingRoom:   '04-living-room.jpg',
  twoHours:     '05-two-hours.jpg',
  stormArrives: '15-storm-arrives.jpg',
  wakeDark:     '16-wake-dark.jpg',
  coldNight:    '17-cold-night.jpg',
  morningAfter: '18-morning-after.jpg',
  phoneCall:    '19-phone-call.jpg',
  helpArrives:  '20-help-arrives.jpg',
  results:      '21-results.jpg',
};

// A scene that deliberately shows no picture (plain background)
export const NO_PICTURE = 'none';

// story scene (Ink knot) -> moment. Moments come from PHOTOS-scene-list.md.
// Preparation areas and the shop are left out: they show their own screens.
const KNOT_MOMENT = {
  pen_and_paper: 'notes',
  emergency_broadcast: 'radio',
  living_room: 'livingRoom', check_text: 'livingRoom',
  // 20:00 shows no picture: the clock showed 22:00, and the living room belongs to the text alert
  check_time: NO_PICTURE, preparation_intro: NO_PICTURE,
  // the emergency has its own look, with no picture
  emergency_situation: NO_PICTURE,
  preparation_complete: 'stormArrives', blackout: 'stormArrives',
  wake_up: 'wakeDark', check_time_again: 'wakeDark', reach_for_light: 'wakeDark',
  crisis_night: 'coldNight', night_heat: 'coldNight', crisis_culmination: 'coldNight',
  crisis_morning: 'morningAfter', morning_food: 'morningAfter', morning_info: 'morningAfter',
  morning_medication_check: 'morningAfter', morning_medication: 'morningAfter',
  call_elderly_medical: 'phoneCall', call_rescue_scenario: 'phoneCall', call_child_emergency: 'phoneCall',
  call_power_outage: 'phoneCall', call_for_help: 'phoneCall', call_result: 'phoneCall',
  ending_good: 'helpArrives', ending_partial: 'helpArrives', ending_delayed: 'helpArrives', ending_bad: 'helpArrives',
  ending_summary: 'results',
};

// Moments whose picture shows supplies: a second picture without them, shown
// when the player does not have them (so the picture never contradicts the text).
// `has` reads a story variable.
const UNPREPARED = {
  // flashlight and candle on the windowsill
  stormArrives: {
    file: '15-storm-arrives-nolight.jpg',
    prepared: (has) => has('light_flashlight') || has('light_headlamp') || has('light_lantern') || has('light_candles'),
  },
  // flashlight beam: same check as the night text "You never set a flashlight aside"
  coldNight: { file: '17-cold-night-nolight.jpg', prepared: (has) => has('search_found') },
  // water bottles by the sink
  morningAfter: { file: '18-morning-after-nowater.jpg', prepared: (has) => Number(has('prep_water')) > 0 },
};

// The picture for a story position such as "wake_up.0.c-1", or null.
// vars: the story's variablesState (optional; without it the prepared picture shows).
export function pictureForPath(path, vars) {
  if (!USE_DRAWN_PICTURES || !path) return null;
  const moment = KNOT_MOMENT[path.split('.')[0]];
  if (moment === NO_PICTURE) return NO_PICTURE;
  if (!moment) return null;
  const alt = UNPREPARED[moment];
  const has = (name) => vars?.[name];
  const file = alt && vars && !alt.prepared(has) ? alt.file : MOMENTS[moment];
  return `${import.meta.env.BASE_URL}Images/scenes/drawn/${file}`;
}

// For screens outside the story script (storm arrival, rating): the moment's
// picture, or the given photo when drawn pictures are switched off.
export function momentPicture(moment, fallbackPhoto) {
  if (USE_DRAWN_PICTURES && MOMENTS[moment]) return `${import.meta.env.BASE_URL}Images/scenes/drawn/${MOMENTS[moment]}`;
  return `${import.meta.env.BASE_URL}Images/scenes/${fallbackPhoto}`;
}
