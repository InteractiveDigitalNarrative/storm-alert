// Player-data rules in one place. Screens never read this directly — they call
// the data layer (./index.js), which enforces everything here. See
// PLAYBOOK-user-data.md for the reasoning behind each value.

export const DATA_CONFIG = {
  // Master switch. false = nothing is sent to any backend; the local adapter
  // (device only) is used regardless of `adapter`. Stays false until ethics
  // approval: the build only turns it on if VITE_COLLECTION_ENABLED is the
  // string 'true', which is set nowhere but a developer's own .env.local.
  collectionEnabled: import.meta.env?.VITE_COLLECTION_ENABLED === 'true',

  // Which backend adapter to use once collection is enabled: 'local' | 'supabase'.
  adapter: import.meta.env?.VITE_DATA_ADAPTER === 'supabase' ? 'supabase' : 'local',

  // Bump when the consent text changes → players are asked again; answers given
  // under older versions stay valid for the data collected under them.
  consentVersion: 'consent-v0.1-draft',

  // Full privacy notice (docs/data/privacy-notice.md, once published). null =
  // link hidden on the consent screen — never point players at a dead page.
  privacyNoticeUrl: null,

  login: {
    allowGuests: true,          // play + share data without an account
    accountMinAge: 18,          // under this: guest only, no email
    methods: ['magic_link'],    // emailed one-click login link
  },

  retention: {
    maxDays: 730,               // hard cap (2 years); study end date may be sooner
  },

  // Allow-lists: only these fields ever leave a screen. Anything else (e.g. the
  // relative's free-text name) is dropped by the data layer.
  fields: {
    profile: ['age', 'gender', 'prep_before', 'feel_prepared_before'],
    session: [
      'playthrough', 'language', 'device_class', 'game_version',
      'started_at', 'ended_at', 'completed',
    ],
    household: [
      'family_size', 'has_elderly', 'has_children', 'children_count',
      'home_building', 'home_heating',
    ],
    result: [
      'prep_water', 'prep_food', 'prep_heat', 'prep_light', 'prep_info',
      'prep_medication', 'total_prep', 'call_score', 'dialed_correct',
      'call_outcome', 'ending_type', 'feel_prepared_after',
    ],
  },

  // Event types the logger accepts:
  //   screen_view — player now sees `screen` (overlay name or Ink knot)
  //   choice      — picked choice `index` at Ink knot `screen`
  //   resume      — saved game continued; the gap before it is time away,
  //                 not time on the previous screen
  events: ['screen_view', 'choice', 'resume'],

  // Build id (git commit), set in vite.config.js; 'dev' when unknown.
  gameVersion: import.meta.env?.VITE_GAME_VERSION || 'dev',

  // Longest string value accepted in any saved field — categories only, never
  // free text.
  maxValueLength: 32,
};
