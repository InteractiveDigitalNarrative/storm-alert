// InkStory.jsx - Component that integrates Ink.js story engine with React

import { useState, useEffect, useRef, useCallback } from 'react';
import './InkStory.css';
import '../styles/story.css';
import PhoneKeypad from './PhoneKeypad';
import CallResult from './CallResult';
import AreaTile from './AreaTile';
import waterIcon from '../assets/area-icons/water.svg';
import foodIcon from '../assets/area-icons/food.svg';
import heatIcon from '../assets/area-icons/heat.svg';
import lightIcon from '../assets/area-icons/light.svg';
import infoIcon from '../assets/area-icons/info.svg';
import medsIcon from '../assets/area-icons/meds.svg';
import Snowfall from './ui/Snowfall';
import { Arrow, Back, Chevron, Cart, Thermo, Wind, Tick, Person, Water, Food, Heat, Light, Info, Medicine } from './ui/icons';
import ModalShell from './ui/ModalShell';
import SettingsPanel, { SETTINGS_ID } from './SettingsPanel';
import { pictureForPath, NO_PICTURE } from '../lib/scenePictures';
import NotebookButton from './NotebookButton';
import WriteCue from './WriteCue';
import ShoppingList from './ShoppingList';
import StoreOverlay from './StoreOverlay';
import ShopReceipt from './ShopReceipt';
import WaterCalculation from './WaterCalculation';
import ConsequenceCard from './ConsequenceCard';
import EndingScreen from './EndingScreen';
import StormArrival from './StormArrival';
// import BreakingNews from './BreakingNews'; // Breaking News section disabled
import OutcomeScreen from './OutcomeScreen';
import FamilySetup from './FamilySetup';
import PantryCheck from './PantryCheck';
import { WATER_CARRY_LIMIT, isLateTrip } from '../lib/storeRules';
import GoCheck from './GoCheck';
import HomeSetup from './HomeSetup';
import HeatNote from './HeatNote';
import LightAudit from './LightAudit';
import LightNote from './LightNote';
import FlashlightSearch from './FlashlightSearch';
import RumorSort from './RumorSort';
import CabinetCheck from './CabinetCheck';
import PostRating from './PostRating';
import Account from './Account';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useNotebook } from '../context/NotebookContext';
import { saveHousehold, setLastHousehold, startSession, resumeSession, endSession, logEvent, hasConsent, saveResult, canUseAccount } from '../lib/data';
import { recordProgress } from '../lib/platform';
import { getCorrectNumber } from '../lib/correctNumber';
import { CATEGORY_KEYS, displayLevel } from '../lib/weakAreas';
import { storageKey } from '../lib/storageKey';

// localStorage key for the in-progress save (bump the suffix if the shape changes)
export const SAVE_KEY = storageKey('storm_save_v1');

// DEV-ONLY scene jumps for quick testing of a slice without playing the intro.
// Use ?scene=<key> in the URL (dev build only). Each preset seeds a sensible
// household + ink vars, sets the weather stage, then jumps to an Ink knot.
// Add new slices here as needed.
// Real-time "go and look" actions. `flatCost` is what the player pays if they
// estimate instead of going, and doubles as the cap on the real-time charge, so
// checking honestly is never more expensive than guessing — see GoCheck.jsx.
// `next` is what opens once the time has been charged. `minAway` is how long
// "I'm back" stays locked, set to roughly the fastest anyone could plausibly
// do that particular errand.
const GO_CHECK_TASKS = {
  kitchen:    { flatCost: 10, minAway: 45, next: 'pantry' },
  flashlight: { flatCost: 3,  minAway: 30, next: 'story'  },
  radio:      { flatCost: 3,  minAway: 30, next: 'story'  },
  // Spare batteries: the player says what they found once back
  light_batteries: { flatCost: 3, minAway: 30, next: 'story' },
  radio_batteries: { flatCost: 3, minAway: 30, next: 'story' },
  home:       { flatCost: 5,  minAway: 60, next: 'home'   },
  // Unlike the others this gate comes *after* its mini-game: the drill teaches
  // what to look for (expired / running low / needs cold), then the player
  // applies those criteria to their own medicines.
  medicines:  { flatCost: 3,  minAway: 45, next: 'story' },
  // Driven from inside WaterCalculation rather than by a tag, so it has no
  // `next` — the overlay decides what follows.
  water:      { flatCost: 3,  minAway: 45 },
};

const DEV_SCENES = {
  // Crisis night, solo player who prepared NO light → flashlight search + drained phone
  'crisis-nolight': {
    path: 'wake_up', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, heard_broadcast: true, light_flashlight: false },
  },
  // Crisis night, solo player who DID prepare a flashlight in a known spot
  'crisis-light': {
    path: 'wake_up', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, heard_broadcast: true,
            light_flashlight: true, flashlight_spot: 2, light_batteries: true, light_rationing: true },
  },
  // Straight to the medicine Cabinet Check overlay
  'cabinet-check': {
    path: 'category_medication', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true },
  },
  // Straight to the Pantry Check overlay (Kitchen Report)
  'pantry-check': {
    path: 'food_kitchen_result', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true },
  },
  // "Who's in your household?" screen
  'household-setup': {
    path: 'pen_and_paper', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1 },
  },
  // Preparation hub with a shopping list already written (tap Shop to go in)
  'shop': {
    path: 'preparation_hub', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, shop_water: true, shop_water_amount: 18, shop_batteries: true, shop_flashlight: true, shop_meds: true },
  },
  // Store for a household of 5 needing 45 L, early: water capped at 18 L per trip (logic review E2)
  'shop-big': {
    path: 'preparation_hub', weather: 1,
    household: { size: 5, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 5, in_preparation: true, water_target: 45, shop_water: true, shop_water_amount: 45 },
  },
  // Store 50 minutes before the storm: water and batteries sold out (logic review E2)
  'shop-late': {
    path: 'preparation_hub', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, current_time: 1270, shop_water: true, shop_water_amount: 18, shop_batteries: true },
  },
  // Water area after buying 18 L first, before ever opening Water (logic review E1)
  'water-bought': {
    path: 'preparation_hub', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, water_target: 18, water_collected: 18, prep_water: 2, shop_visited: true },
  },
  // Water containers list (bottles, pots, bathtub) for a household of 2
  'water-containers': {
    path: 'water_containers', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, water_target: 18 },
  },
  // Water list with 8 minutes left: the bathtub is filled straight away (10 min or less)
  'water-late': {
    path: 'water_containers', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, water_target: 18, current_time: 1312 },
  },
  // Hub with the bathtub full and the tap still running (tap icon in the top bar)
  'tub-full': {
    path: 'preparation_hub', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, water_target: 18, prep_water: 1, water_collected: 4, water_bottles: true,
      water_bathtub: true, tub_tap_on: true, tub_full_at: 1220, current_time: 1230 },
  },
  // Hub with the bathtub just full and the home check done: do heat tasks
  // (3 min each) to see the message and the overflow 5 minutes after it
  'tub-heat': {
    path: 'preparation_hub', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true, water_target: 18, prep_water: 1, water_collected: 4, water_bottles: true,
      water_bathtub: true, tub_tap_on: true, tub_full_at: 1230, current_time: 1230, home_setup_done: true },
    homeResult: { building: 'apartment', heating: 'central', weakSpots: ['old_windows'], fixed: [],
      needsPipeInsulation: true, highHeatLoss: false, hasStove: false, tips: [] },
  },
  // Preparation hub — click the Water card to reach the water calculation
  'prep-hub': {
    path: 'preparation_hub', weather: 1,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 2, in_preparation: true },
  },
  // Light task list with a flashlight sorted and a headlamp on the shopping list
  'light-listed': {
    path: 'light_hub', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true, light_flashlight: true, light_batteries: true,
            shop_headlamp: true, owns_powerbank: true },
    // the player's own light answers, so the Light checklist shows
    lightResult: { hasFlashlight: true, hasHeadlamp: false, hasLantern: false, hasPowerBank: true, hasCandles: false },
  },
  // Same hub with two areas already prepared (to see the ready state)
  'prep-hub-progress': {
    path: 'preparation_hub', weather: 1,
    household: { size: 3, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 3, has_elderly: true, elderly_relation: 'Grandma', in_preparation: true, prep_water: 1, prep_food: 2,
      shop_water: true, shop_water_amount: 6, shop_batteries: true, shop_flashlight: true },
  },
  // Food area, nothing done yet (logic review D1)
  'food-area': {
    path: 'category_food', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true },
  },
  // Heat task list, home WITH a wood stove (logic review D2)
  'heat-stove': {
    path: 'heat_hub', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, in_preparation: true, home_has_stove: true },
  },
  // Dark search with only a headlamp, set out by the bed (logic review D3)
  'dark-headlamp': {
    path: 'reach_for_light', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false,
            light_flashlight: false, light_headlamp: true, backup_spot: 2 },
  },
  // Light hub with a headlamp to set out (logic review D3)
  'headlamp-setout': {
    path: 'light_hub', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true, light_audit_done: true, owns_headlamp: true },
  },
  // Light hub with the flashlight fetch available (audit already done)
  'flashlight-fetch': {
    path: 'light_hub', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true, light_audit_done: true, owns_flashlight: true },
  },
  // Straight to the news sorting task (6 random messages from 12)
  'rumor-sort': {
    path: 'info_drill', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true },
  },
  // Info hub with the radio fetch available (rumor drill already done)
  'radio-fetch': {
    path: 'info_hub', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true, info_drill_done: true },
  },
  // Straight to the Light Audit overlay (what light do you have)
  'light-audit': {
    path: 'category_light', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, in_preparation: true },
  },
  // Straight to the Home Setup overlay (building + heating + weak spots)
  'home-setup': {
    path: 'category_heat', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1 },
  },
  // Straight into the flashlight search overlay, NO light prepared (instant)
  'flashlight-nolight': {
    path: 'reach_for_light', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, light_flashlight: false },
  },
  // Straight into the flashlight search overlay, light prepared in a known spot
  'flashlight-light': {
    path: 'reach_for_light', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false,
            light_flashlight: true, flashlight_spot: 2, light_batteries: true },
  },
  // Evening: living room with a child asleep, then the text alert and 20:00
  'evening': {
    path: 'living_room', weather: 0,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: true },
    vars: { family_size: 2, has_elderly: false, has_children: true, children_count: 1 },
  },
  // Opening living-room screen with Grandma and one child (medicine line)
  // Picture pairs: each moment with and without the supplies its picture shows
  'storm-light': {
    path: 'preparation_complete', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, light_candles: true },
  },
  'storm-nolight': {
    path: 'preparation_complete', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1 },
  },
  'night-found': {
    path: 'crisis_night', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, light_flashlight: true, search_found: true, found_flashlight: true, search_seconds: 4 },
  },
  'night-nolight': {
    path: 'crisis_night', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1 },
  },
  'morning-water': {
    path: 'crisis_morning', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, prep_water: 2 },
  },
  'morning-nowater': {
    path: 'crisis_morning', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, prep_water: 0 },
  },
  'heat-quiz': {
    path: 'category_heat', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, home_setup_done: true },
  },
  'ending-elderly': {
    path: 'ending_good', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 2, has_elderly: true, elderly_relation: 'Grandma', has_children: false },
  },
  'evening-elderly': {
    path: 'living_room', weather: 0,
    household: { size: 3, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: true },
    vars: { family_size: 3, has_elderly: true, elderly_relation: 'Grandma', has_children: true, children_count: 1 },
  },
  // Medication area in planning, with Grandma at home
  'medication': {
    path: 'category_medication', weather: 1,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 2, has_elderly: true, elderly_relation: 'Grandma', in_preparation: true },
  },
  // Heat task list (heat plan with the write-down card)
  'heat-plan': {
    path: 'heat_hub', weather: 1,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, in_preparation: true },
    homeResult: { building: 'apartment', heating: 'central', weakSpots: ['old_windows'], fixed: [],
      needsPipeInsulation: true, highHeatLoss: false, hasStove: false, tips: [] },
  },
  // Radio broadcast with the emergency numbers (note prompt plays after closing it)
  'broadcast': {
    path: 'emergency_broadcast', weather: 0,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false },
  },
  // Straight to the power-outage emergency call with a drained phone (1343)
  'call-power': {
    path: 'crisis_culmination', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, heard_broadcast: true, phone_drained: true, phone_battery: 9 },
  },
  // The other emergencies: relative alone (1220) and a child (112)
  'call-relative': {
    path: 'crisis_culmination', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 2, has_elderly: true, has_children: false, heard_broadcast: true },
  },
  'call-child': {
    path: 'crisis_culmination', weather: 2,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: true, childrenCount: 1 },
    vars: { family_size: 2, has_elderly: false, has_children: true, children_count: 1, heard_broadcast: true },
  },
  // Preparing changes what happens (logic review B). Emergency + ending, relative:
  // well prepared (medicines sorted, warm room) vs nothing prepared
  'emerg-ready': {
    path: 'crisis_culmination', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 2, has_elderly: true, has_children: false, heard_broadcast: true,
      prep_water: 2, prep_food: 2, prep_heat: 2, prep_light: 2, prep_info: 2, prep_medication: 2,
      med_card: true, med_organized: true, heat_one_room: true, light_flashlight: true },
  },
  'emerg-unready': {
    path: 'crisis_culmination', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 2, has_elderly: true, has_children: false, heard_broadcast: true },
  },
  // Night to call, living alone: phone charged, pipes wrapped, fridge and contact plans made
  'night-charged': {
    path: 'crisis_night', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, heard_broadcast: true,
      prep_info: 1, prep_heat: 1, prep_medication: 1, info_phone_charged: true,
      home_has_exposed_pipes: true, heat_pipes: true, med_fridge: true, info_contact_plan: true },
  },
  // Night to call, parent and child: nothing done, phone used as light (one call only)
  'night-unready': {
    path: 'crisis_night', weather: 2,
    household: { size: 2, elderlyRelation: null, hasElderly: false, hasChildren: true, childrenCount: 1 },
    vars: { family_size: 2, has_elderly: false, has_children: true, children_count: 1, heard_broadcast: true,
      home_has_exposed_pipes: true },
  },
  // Night to call, living alone: phone used as light, but a charged power bank tops it up
  'night-powerbank': {
    path: 'crisis_night', weather: 2,
    household: { size: 1, elderlyRelation: null, hasElderly: false, hasChildren: false },
    vars: { family_size: 1, has_elderly: false, has_children: false, heard_broadcast: true,
      prep_light: 1, prep_info: 1, light_powerbank: true, info_phone_charged: true },
  },
  // Per-category ConsequenceCard overlay (report panel after each prep phase) — well prepared
  'consequence-light': {
    path: 'crisis_night', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: {
      family_size: 2, has_elderly: true, has_children: false, prep_light: 2,
      light_flashlight: true, search_found: true, search_known_spot: true,
      search_seconds: 2, light_batteries: true, light_rationing: true,
    },
  },
  // Same overlay, underprepared — check the red/level-0 variant too
  'consequence-light-bad': {
    path: 'crisis_night', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: { family_size: 2, has_elderly: true, has_children: false, prep_light: 0 },
  },
  // Final ending/report screen, mixed prep levels
  'ending-screen': {
    path: 'ending_summary', weather: 2,
    household: { size: 2, elderlyRelation: 'Grandma', hasElderly: true, hasChildren: false },
    vars: {
      family_size: 2, has_elderly: true, has_children: false,
      prep_light: 2, prep_heat: 1, prep_water: 2, prep_food: 1, prep_info: 0, prep_medication: 2,
      total_prep: 8, ending_type: 'partial', call_outcome: 'help_partial', dialed_number: '1220',
    },
  },
};

// Top bar: the same area icons as the planning screen tiles
const TOPBAR_ICONS = {
  prep_water: waterIcon, prep_food: foodIcon, prep_heat: heatIcon,
  prep_light: lightIcon, prep_info: infoIcon, prep_medication: medsIcon,
};

// Structural prep-choice data — translatable text comes from t() at render time
const PREP_CHOICE_ICONS = {
  water: '💧', food: '🍞', heat: '🔥', light: '🔦', info: '📻', radio: '📻',
  medication: '💊', meds: '💊', shop: '🛒', store: '🛒', done: '✅', finish: '✅', ready: '✅',
};
const PREP_CHOICE_VARS = {
  water: 'prep_water', food: 'prep_food', heat: 'prep_heat', light: 'prep_light',
  info: 'prep_info', radio: 'prep_info', medication: 'prep_medication', meds: 'prep_medication',
};
// Alias map for t() keys (radio→info, meds→medication, store→shop, finish/ready→done)
const PREP_T_KEY = {
  water: 'water', food: 'food', heat: 'heat', light: 'light', info: 'info', radio: 'info',
  medication: 'medication', meds: 'medication', shop: 'shop', store: 'shop', done: 'done', finish: 'done', ready: 'done',
};


const HUB_KEYWORDS = Object.keys(PREP_CHOICE_ICONS);

// Icons the English and Estonian story share, so the hub works in every language
const PREP_EMOJI_KEYS = [
  ['💧', 'water'], ['🍞', 'food'], ['🔥', 'heat'], ['🔦', 'light'],
  ['📻', 'info'], ['💊', 'medication'], ['🛒', 'shop'],
];

const getPrepChoiceKey = (text) => {
  for (const [emoji, key] of PREP_EMOJI_KEYS) {
    if (text.includes(emoji)) return key;
  }
  const lower = text.toLowerCase();
  for (const key of Object.keys(PREP_CHOICE_ICONS)) {
    if (lower.includes(key)) return key;
  }
  return null;
};

// Emoji inside story text (which may hold simple HTML tags); the tags are kept
const stripEmojiHtml = (html) =>
  html.replace(/\p{Extended_Pictographic}\uFE0F?\s?/gu, '').trim();

// Strip emoji characters from a string (so the Ink choice text label stays clean)
const stripEmoji = (text) =>
  text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE00}-\u{FEFF}]+\s*/gu, '').trim();

function InkStory({ onReturnToMenu, resume = false }) {
  // ============================================
  // AUDIO & TRANSLATION
  // ============================================
  const { muted, toggleMute, playAmbient, playSfx, setWindVolume, switchWindTrack, WIND_VOLS } = useAudioContext();
  const { t, language } = useTranslation();
  const notebook = useNotebook();

  // Build prep choice metadata from translations
  const getPrepChoiceMeta = (text) => {
    const key = getPrepChoiceKey(text);
    if (!key) return { icon: '▶', description: '' };
    const tKey = PREP_T_KEY[key];
    const data = t(`inkStory.prepCategories.${tKey}`);
    return {
      icon: PREP_CHOICE_ICONS[key],
      description: data?.description ?? '',
      timeRange: data?.timeRange,
      gameVar: PREP_CHOICE_VARS[key],
    };
  };

  // ============================================
  // STATE MANAGEMENT
  // ============================================

  // Track the current story text (array of lines)
  const [storyText, setStoryText] = useState([]);

  // Track available choices (array of choice objects)
  const [choices, setChoices] = useState([]);

  // Track if story is loaded and ready
  const [storyLoaded, setStoryLoaded] = useState(false);

  // Track current background image
  const [background, setBackground] = useState(null);

  // Phone keypad state
  const [showKeypad, setShowKeypad] = useState(false);
  const [keypadScenario, setKeypadScenario] = useState(null);
  const [callResult, setCallResult] = useState(null);
  const [dialedNumber, setDialedNumber] = useState('');

  // Radio broadcast state
  const [showRadioBroadcast, setShowRadioBroadcast] = useState(false);

  // SMS overlay state
  const [showSMS, setShowSMS] = useState(false);

  // Consequence card state (shown per crisis knot)
  const [consequenceCard, setConsequenceCard] = useState(null);

  // Water calculation quiz state
  const [showWaterCalc, setShowWaterCalc] = useState(false);
  const [waterCalcPendingIndex, setWaterCalcPendingIndex] = useState(null);

  // Store overlay state
  const [showStore, setShowStore] = useState(false);
  // True when the store was opened via the injected "Go to Shop" button (not from an Ink tag)
  // Live time cost preview while the store is open
  const [liveStoreCost, setLiveStoreCost] = useState(0);

  // Sleep fade overlay
  const [showSleepFade, setShowSleepFade] = useState(false);
  const [sleepFadingOut, setSleepFadingOut] = useState(false);

  // Outcome screen overlay
  const [showOutcomeScreen, setShowOutcomeScreen] = useState(false);

  // Breaking news overlay (disabled — keeping only official SMS)
  // const [showBreakingNews, setShowBreakingNews] = useState(false);

  // Storm arrival overlay
  const [showStormArrival, setShowStormArrival] = useState(false);

  // Ending screen state
  const [showEndingScreen, setShowEndingScreen] = useState(false);

  // Post-game self-rating, shown before the ending (consenting players only)
  const [showPostRating, setShowPostRating] = useState(false);

  // Crisis screen state

  // Family setup state
  const [showFamilySetup, setShowFamilySetup] = useState(false);

  // The top bar grows when the player picks bigger text (and wraps on a phone).
  // Everything under it is placed with --top-bar-height, so keep that at its real height.
  // (a callback ref, so it also works if the bar appears after the first render)
  const gameBarObserver = useRef(null);
  const gameBarRef = useCallback((bar) => {
    gameBarObserver.current?.disconnect();
    gameBarObserver.current = null;
    const root = document.documentElement;
    if (!bar) { root.style.removeProperty('--top-bar-height'); return; }
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => root.style.setProperty('--top-bar-height', `${Math.ceil(bar.offsetHeight)}px`));
    ro.observe(bar);
    root.style.setProperty('--top-bar-height', `${Math.ceil(bar.offsetHeight)}px`);
    gameBarObserver.current = ro;
  }, []);
  const [household, setHousehold] = useState({
    size: 2,
    elderlyRelation: 'Grandmother',
    hasElderly: true,
    hasChildren: false,
  });

  // Pantry check state — populated by PantryCheck overlay, consumed by StoreOverlay
  const [showPantryCheck, setShowPantryCheck] = useState(false);

  // Key into GO_CHECK_TASKS while the real-time "go and look" gate is open,
  // null when it isn't.
  const [goCheckTask, setGoCheckTask] = useState(null);
  // The last real check was skipped: the screen after it asks for a guess
  const [checkSkipped, setCheckSkipped] = useState(false);
  const [pantryResult, setPantryResult] = useState({ gaps: [], useFirst: [] });

  // Home setup state — populated by HomeSetup overlay, consumed by HeatNote widget
  const [showHomeSetup, setShowHomeSetup] = useState(false);
  const [homeResult, setHomeResult] = useState(null);

  // Light audit state — populated by LightAudit overlay, consumed by LightNote widget
  const [showLightAudit, setShowLightAudit] = useState(false);
  const [lightResult, setLightResult] = useState(null);

  // Crisis-night flashlight search mini-game
  const [showFlashlightSearch, setShowFlashlightSearch] = useState(false);

  // Information "Signal vs Noise" rumor-sorting mini-game
  const [showRumorSort, setShowRumorSort] = useState(false);

  // Medication "Medicine cabinet check" triage mini-game
  const [showCabinetCheck, setShowCabinetCheck] = useState(false);

  // Tracks the current Ink scene (set by tags like HEAT_HUB) so widgets can show/hide
  const [currentScene, setCurrentScene] = useState(null);
  // The last shop trip, shown as a receipt on the checkout screen
  const [shopReceipt, setShopReceipt] = useState(null);

  // Ink knot the player is currently choosing in — a short, language-neutral
  // id used for research events (never the displayed text).
  const [knot, setKnot] = useState(null);

  // Text speed: 'slow' (fade-in) or 'instant'
  const [textSpeed, setTextSpeed] = useState(() => {
    return localStorage.getItem(storageKey('textSpeed')) || 'slow';
  });

  const toggleTextSpeed = () => {
    setTextSpeed((prev) => {
      const next = prev === 'slow' ? 'instant' : 'slow';
      localStorage.setItem(storageKey('textSpeed'), next);
      return next;
    });
  };

  const [showSettings, setShowSettings] = useState(false);
  // Account button beside settings: same rules as the menu button
  const [accountAllowed, setAccountAllowed] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  useEffect(() => {
    let live = true;
    canUseAccount().then((yes) => live && setAccountAllowed(yes)).catch(() => {});
    return () => { live = false; };
  }, []);

  // Track game variables from Ink
  const [gameVars, setGameVars] = useState({
    temperature: -8,
    // Preparation categories (0 = not done, 1 = basic, 2 = thorough)
    prep_water: 0,
    prep_food: 0,
    prep_heat: 0,
    prep_light: 0,
    prep_info: 0,
    prep_medication: 0,
    // Time tracking
    current_time: 1200,
    storm_time: 1320,
    start_time: 1200,
    in_preparation: false,
  });

  // ============================================
  // REF - Special React feature
  // ============================================
  // useRef creates a "box" that holds a value that persists between renders
  // but doesn't cause re-renders when changed (unlike useState)
  // We use it to store the Ink story instance
  const storyRef = useRef(null);

  // One research session per playthrough — guards against the story loader
  // running twice (React StrictMode re-runs mount effects in dev).
  const sessionStartedRef = useRef(false);
  const resultSavedRef = useRef(false);

  // History stack for back button
  const historyRef = useRef([]);
  const [historyLength, setHistoryLength] = useState(0);

  // Story layout: 'steps' shows one passage per screen (the default, so text never
  // piles up); 'column' keeps the last few passages above the current one.
  // The old running column can still be seen with ?layout=column.
  const [layout] = useState(() =>
    new URLSearchParams(window.location.search).get('layout') === 'column' ? 'column' : 'steps');
  // Running column only: earlier passages of this scene, each with the answer picked
  const [trail, setTrail] = useState([]);
  const currentPassageRef = useRef(null);
  // Preparation hub option (step 8b): b cards (picked); ?hub=a list or ?hub=c your home for comparison
  const [hubVariant] = useState(() => {
    const v = new URLSearchParams(window.location.search).get('hub');
    return ['a', 'b', 'c'].includes(v) ? v : 'b'; // B (cards) picked 2026-11-19
  });

  // Running column: bring the new passage to the top of the view, earlier ones stay above
  useEffect(() => {
    if (layout !== 'column' || trail.length === 0) return;
    const calm = document.documentElement.dataset.calm === 'on' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    currentPassageRef.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
  }, [storyText, trail.length, layout]);

  // Screen readers and keyboard: the chosen button is gone after a choice, so focus
  // would fall to nothing (or stay on a reused button with a new label) and the new
  // text would not be read. Move focus to the new text then, but never take it from something the player is using (top bar, pop-up).
  useEffect(() => {
    const el = currentPassageRef.current;
    const active = document.activeElement;
    const afterChoice = active?.closest?.('.choices, .sa-story__choices');
    if (!el || (!afterChoice && active && active !== document.body && active.isConnected)) return;
    el.focus({ preventScroll: true });
  }, [storyText]);

  // Weather stage: 0 = default, 1 = prep done (storm arriving), 2 = 3:47 AM (crisis)
  const [weatherStage, setWeatherStage] = useState(0);

  // The preparation area the story is in (from the knot name, e.g. category_water,
  // heat_hub). Sets the accent colour of the story screens to that area's colour.
  const [storyArea, setStoryArea] = useState(null);

  // Night look for the whole page from the 3:47 AM wake-up, so pop-ups that sit
  // outside the story (notebook, settings) turn dark too.
  useEffect(() => {
    const root = document.documentElement;
    if (weatherStage >= 2) root.setAttribute('data-theme', 'night');
    else root.removeAttribute('data-theme');
    return () => root.removeAttribute('data-theme');
  }, [weatherStage]);

  // Tracks wrong dials in the current call (resets per call scenario)
  const [callAttempts, setCallAttempts] = useState(0);
  const [callScore, setCallScore] = useState(0);
  const wasPrepActiveRef = useRef(false);

  // Scroll-down hint — the text/choices column can overflow the screen with
  // no visible scrollbar, so we surface a bouncing chevron whenever there's
  // more content below the fold.
  const storyWrapperRef = useRef(null);
  const [showScrollHint, setShowScrollHint] = useState(false);
  // Buttons taking over half the screen stop sticking to the bottom edge;
  // pinned, a long list climbs over the heading and picture above it
  const [choicesTall, setChoicesTall] = useState(false);

  useEffect(() => {
    const el = storyWrapperRef.current;
    if (!el) return;

    // Once shown, the hint reserves 42px of bottom padding for itself (see
    // .has-scroll-hint in InkStory.css) so it never sits on top of the last
    // button. That reserved space itself counts as "overflow" — left in the
    // measurement, it would keep the hint stuck on forever. Subtract it back
    // out so we're always comparing the *content's* real height.
    const RESERVED_HINT_SPACE = 42;
    let rafId = null;

    const measure = () => {
      // One step per screen: the hint sits on the button bar and adds no space
      const reserved = layout !== 'steps' && el.classList.contains('has-scroll-hint') ? RESERVED_HINT_SPACE : 0;
      const contentHeight = el.scrollHeight - reserved;
      const hasOverflow = contentHeight - el.clientHeight > 8;
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
      setShowScrollHint(hasOverflow && !atBottom);
      const choices = el.querySelector('.sa-story__choices');
      setChoicesTall(!!choices && choices.offsetHeight > el.clientHeight * 0.5);
    };

    // A resize fired mid-layout (e.g. content still streaming in) can catch
    // clientHeight/scrollHeight at a transient, inaccurate moment. Defer two
    // frames so we measure after layout has actually settled.
    const scheduleMeasure = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = requestAnimationFrame(measure);
      });
    };

    scheduleMeasure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(el);
    // Text and cards arrive after the first measure: check again when they change
    const mo = new MutationObserver(scheduleMeasure);
    mo.observe(el, { childList: true, subtree: true });
    return () => {
      el.removeEventListener('scroll', measure);
      ro.disconnect();
      mo.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  // ============================================
  // LOAD INK.JS AND INITIALIZE STORY
  // ============================================
  useEffect(() => {
    // This runs once when component mounts

    // Pick story file and global variable based on language
    const storyFile = language === 'et' ? 'ink/72Hours_et.js' : 'ink/72Hours.js';
    const storyVar  = language === 'et' ? 'storyContentET'    : 'storyContent';

    console.log('Loading Ink.js story...', storyFile);

    // STEP 1: Load the ink.js library
    const inkScript = document.createElement('script');
    inkScript.src = import.meta.env.BASE_URL + 'ink/ink.js';
    inkScript.async = true;

    inkScript.onload = () => {
      console.log('Ink.js loaded!');

      // STEP 2: Load the compiled story.
      // The story is a public/ file pulled in via <script>, which the browser
      // caches and vite does NOT hot-reload. In dev, bust the cache so a
      // recompiled .ink (npm run compile-ink) is always picked up on reload —
      // otherwise you can see stale narrative and think it's a deadend.
      const storyScript = document.createElement('script');
      const bust = import.meta.env.DEV ? `?v=${Date.now()}` : '';
      storyScript.src = import.meta.env.BASE_URL + storyFile + bust;
      storyScript.async = true;

      storyScript.onload = () => {
        console.log('Story file loaded!');

        // STEP 3: Initialize the story
        if (window[storyVar]) {
          const story = new window.inkjs.Story(window[storyVar]);

          storyRef.current = story;

          // Dev: expose the live story so you can jump from the console:
          //   window.story.ChoosePathString('call_power_outage')
          if (import.meta.env.DEV) window.story = story;

          // STEP 4: Either resume a saved game or start from the beginning
          let resumed = false;
          if (resume) {
            try {
              const raw = localStorage.getItem(SAVE_KEY);
              const save = raw ? JSON.parse(raw) : null;
              if (save && save.ink) {
                story.state.LoadJson(save.ink);
                if (save.household) setHousehold(save.household);
                if (typeof save.weatherStage === 'number') setWeatherStage(save.weatherStage);
                if (save.background) {
                  // Saves made before the photo swap point at the removed Room.jpg
                  let bg = save.background;
                  if (bg.endsWith('Images/Room.jpg')) {
                    const scene = save.weatherStage >= 2 ? 'room-dark' : 'home-block';
                    bg = `${import.meta.env.BASE_URL}Images/scenes/${scene}.jpg`;
                  }
                  setBackground(bg);
                }
                // Re-sync choices + game vars at the restored choice point,
                // then restore the text that was on screen (same as the Back button).
                continueStory();
                setStoryText(save.text || []);
                resumed = true;
                if (!sessionStartedRef.current) {
                  sessionStartedRef.current = true;
                  resumeSession({ language }).catch(() => {});
                }
              }
            } catch (e) {
              console.warn('Could not resume saved game:', e);
            }
          }

          if (!resumed) {
            // Dev scene jump: ?scene=<key> skips the intro and lands on a slice.
            const sceneKey = import.meta.env.DEV
              ? new URLSearchParams(window.location.search).get('scene')
              : null;
            const cfg = sceneKey && DEV_SCENES[sceneKey];
            if (cfg) {
              console.log('[dev scene] jumping to', sceneKey, '→', cfg.path);
              if (cfg.household) setHousehold(cfg.household);
              if (typeof cfg.weather === 'number') setWeatherStage(cfg.weather);
              if (cfg.lightResult) setLightResult(cfg.lightResult);
              if (cfg.homeResult) setHomeResult(cfg.homeResult);
              Object.entries(cfg.vars || {}).forEach(([k, v]) => {
                try { story.variablesState[k] = v; } catch (e) { console.warn('[dev scene] var', k, e); }
              });
              try { story.ChoosePathString(cfg.path); }
              catch (e) { console.error('[dev scene] bad path', cfg.path, e); }
            } else if (!sessionStartedRef.current) {
              sessionStartedRef.current = true;
              startSession({ language }).catch(() => {});
            }
            continueStory();
          }

          setStoryLoaded(true);
        } else {
          console.error('Story content not found!');
        }
      };

      storyScript.onerror = () => {
        console.error('Failed to load story file!');
      };

      document.body.appendChild(storyScript);
    };

    inkScript.onerror = () => {
      console.error('Failed to load Ink.js!');
    };

    document.body.appendChild(inkScript);

    return () => {
      if (inkScript.parentNode) {
        inkScript.parentNode.removeChild(inkScript);
      }
    };
  }, []); // Empty array = run once on mount

  // ============================================
  // AUTO-SAVE — checkpoint whenever the story settles on a real choice point.
  // When an overlay is open the story sets choices to [], so guarding on
  // choices.length naturally avoids saving mid-overlay (which couldn't resume).
  useEffect(() => {
    if (!storyLoaded || !storyRef.current) return;
    if (!choices || choices.length === 0) return;
    if (showEndingScreen) return;
    try {
      const save = {
        v: 1,
        lang: language,
        ink: storyRef.current.state.toJson(),
        text: storyText,
        household,
        weatherStage,
        background,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
      recordProgress('save');
    } catch (e) {
      // Storage full / serialisation issue — non-fatal, just skip this save.
      console.warn('Auto-save failed:', e);
    }
  }, [storyText, choices, storyLoaded, showEndingScreen, household, weatherStage, background, language]);

  // RESEARCH — what the player is looking at right now. First open overlay
  // wins; otherwise the Ink knot. Logged on change; time per screen = gap
  // between consecutive screen_view events.
  const overlayScreens = [
    ['post_rating', showPostRating],
    ['ending', showEndingScreen],
    ['outcome', showOutcomeScreen],
    ['family_setup', showFamilySetup],
    ['go_check', goCheckTask],
    ['pantry_check', showPantryCheck],
    ['home_setup', showHomeSetup],
    ['light_audit', showLightAudit],
    ['flashlight_search', showFlashlightSearch],
    ['rumor_sort', showRumorSort],
    ['cabinet_check', showCabinetCheck],
    ['water_calc', showWaterCalc],
    ['store', showStore],
    ['keypad', showKeypad],
    ['call_result', callResult],
    ['radio', showRadioBroadcast],
    ['sms', showSMS],
    ['storm_arrival', showStormArrival],
  ];
  const openOverlay = overlayScreens.find(([, open]) => open)?.[0];
  const activeScreen = openOverlay ?? knot;

  useEffect(() => {
    if (storyLoaded && activeScreen) logEvent('screen_view', activeScreen).catch(() => {});
  }, [storyLoaded, activeScreen]);

  // Clear the save once the game is over, so "Continue" only offers in-progress runs.
  useEffect(() => {
    if (showEndingScreen) {
      try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    }
  }, [showEndingScreen]);

  // ============================================
  // WEATHER STAGE — advances at two narrative moments:
  //   Stage 1: player finishes preparation (in_preparation flips false)
  //   Stage 2: 3:47 AM / WEATHER_STAGE: 2 tag fires
  useEffect(() => {
    if (gameVars.in_preparation) {
      wasPrepActiveRef.current = true;
    } else if (wasPrepActiveRef.current && weatherStage === 0) {
      // Prep just ended → storm arriving
      setWeatherStage(1);
    }
  }, [gameVars.in_preparation]);

  // ============================================
  // AMBIENT SOUND STATE MACHINE
  //   ending → outro music | radio overlay → radio noise | storm stage → silence (wind carries it) | prep active → electricity | else → room
  useEffect(() => {
    if (showEndingScreen) {
      playAmbient('outro');
    } else if (showRadioBroadcast) {
      playAmbient('radio');
    } else if (weatherStage >= 1) {
      playAmbient(null); // wind layer takes over
    } else if (gameVars.in_preparation) {
      playAmbient('prep');
    } else {
      playAmbient(null); // intro narrative — silent (menu music has already faded)
    }
  }, [weatherStage, gameVars.in_preparation, showEndingScreen, showRadioBroadcast, playAmbient]);

  // Wind volume/track tracks weather stage — switches to wind.wav at storm (stage 2)
  useEffect(() => {
    if (showEndingScreen) {
      setWindVolume(0);
    } else if (weatherStage === 2) {
      switchWindTrack('Sound/wind.wav', WIND_VOLS[2]);
    } else {
      setWindVolume(WIND_VOLS[weatherStage] ?? WIND_VOLS[0]);
    }
  }, [weatherStage, showEndingScreen, setWindVolume, switchWindTrack, WIND_VOLS]);

  // After sleep fade completes, silently advance to wake_up → triggers STORM_ARRIVAL
  useEffect(() => {
    if (!showSleepFade) return;
    const t = setTimeout(() => {
      const story = storyRef.current;
      if (story?.currentChoices.length > 0) {
        story.ChooseChoiceIndex(0);
        continueStory();
      }
    }, 2600);
    return () => clearTimeout(t);
  }, [showSleepFade]);

  // ============================================
  // STORY FUNCTIONS
  // ============================================

  // Helper to read all game variables from Ink
  const readGameVars = (story) => {
    const vars = {
      temperature: story.variablesState["temperature"],
      // Preparation categories
      prep_water: story.variablesState["prep_water"],
      prep_food: story.variablesState["prep_food"],
      prep_heat: story.variablesState["prep_heat"],
      prep_light: story.variablesState["prep_light"],
      prep_info: story.variablesState["prep_info"],
      prep_medication: story.variablesState["prep_medication"],
      phone_drained: story.variablesState["phone_drained"],
      phone_battery: story.variablesState["phone_battery"],
      phone_low: story.variablesState["phone_low"],
      total_prep: story.variablesState["total_prep"],
      med_card: story.variablesState["med_card"],
      water_target: story.variablesState["water_target"],
      water_collected: story.variablesState["water_collected"],
      water_bathtub: story.variablesState["water_bathtub"],
      water_tub_late: story.variablesState["water_tub_late"],
      tub_tap_on: story.variablesState["tub_tap_on"],
      tub_full_at: story.variablesState["tub_full_at"],
      tub_warned_at: story.variablesState["tub_warned_at"],
      // Time tracking
      current_time: story.variablesState["current_time"],
      storm_time: story.variablesState["storm_time"],
      start_time: story.variablesState["start_time"],
      in_preparation: story.variablesState["in_preparation"],
      // Shopping list
      shop_water: story.variablesState["shop_water"],
      shop_water_amount: story.variablesState["shop_water_amount"],
      shop_food: story.variablesState["shop_food"],
      shop_batteries: story.variablesState["shop_batteries"],
      shop_meds: story.variablesState["shop_meds"],
      shop_warm: story.variablesState["shop_warm"],
      shop_flashlight: story.variablesState["shop_flashlight"],
      shop_powerbank: story.variablesState["shop_powerbank"],
      shop_headlamp: story.variablesState["shop_headlamp"],
      shop_lantern: story.variablesState["shop_lantern"],
      shop_matches: story.variablesState["shop_matches"],
      shop_radio: story.variablesState["shop_radio"],
      owns_flashlight: story.variablesState["owns_flashlight"],
      shop_visited: story.variablesState["shop_visited"],
      // Heat sub-vars
      heat_sealed: story.variablesState["heat_sealed"],
      heat_one_room: story.variablesState["heat_one_room"],
      heat_pipes: story.variablesState["heat_pipes"],
      heat_stove: story.variablesState["heat_stove"],
      info_radio: story.variablesState["info_radio"],
      med_organized: story.variablesState["med_organized"],
      // Light sub-vars
      light_flashlight: story.variablesState["light_flashlight"],
      light_batteries: story.variablesState["light_batteries"],
      light_headlamp: story.variablesState["light_headlamp"],
      light_lantern: story.variablesState["light_lantern"],
      light_powerbank: story.variablesState["light_powerbank"],
      light_rationing: story.variablesState["light_rationing"],
      flashlight_spot: story.variablesState["flashlight_spot"],
      backup_spot: story.variablesState["backup_spot"],
      // Ending tracking
      ending_type: story.variablesState["ending_type"],
      call_outcome: story.variablesState["call_outcome"],
      dialed_number: story.variablesState["dialed_number"],
    };
    // Score from the levels the player is shown (a flashlight lost in the dark counts as basic)
    vars.total_prep = CATEGORY_KEYS.reduce((sum, cat) => sum + displayLevel(cat.key, vars), 0);
    setGameVars(vars);
    return vars;
  };

  // Function to get next story chunk and update display
  // ── Bathtub tap: once the tub is full, a message under the top bar (and a
  // tap icon in the bar) asks the player to turn it off, wherever they are.
  // The warning counts as seen only once no pop-up covers it; the story lets
  // the tub overflow a few minutes after that (TUB_GRACE_MINUTES).
  const tubFull = !!gameVars.in_preparation && !!gameVars.tub_tap_on &&
    (gameVars.current_time || 0) >= (gameVars.tub_full_at || 0);
  const [tubNote, setTubNote] = useState(false);
  // No dependency list: runs after every screen change, so a pop-up closing
  // is caught too
  useEffect(() => {
    const story = storyRef.current;
    if (!tubFull || !story || story.variablesState['tub_warned_at'] >= 0) return;
    if (document.querySelector('[aria-modal="true"]')) return;
    story.variablesState['tub_warned_at'] = story.variablesState['current_time'];
  });
  useEffect(() => {
    if (!tubNote) return;
    const id = setTimeout(() => setTubNote(false), 3500);
    return () => clearTimeout(id);
  }, [tubNote]);
  const handleTubOff = () => {
    const story = storyRef.current;
    if (!story) return;
    playSfx('click');
    story.variablesState['tub_tap_on'] = false;
    readGameVars(story);
    setTubNote(true);
  };

  // Checks the player already walked to (home, kitchen). Kept outside the
  // story state, so it survives Back: leaving the form and coming in again
  // opens the form at once, with the same minutes charged, and no second wait.
  const walkedRef = useRef({});
  const FORM_AFTER_WALK = { home: setShowHomeSetup, kitchen: setShowPantryCheck };
  const startGoCheck = (task) => {
    const walked = walkedRef.current[task];
    if (!walked || !FORM_AFTER_WALK[task]) { setGoCheckTask(task); return; }
    setCheckSkipped(walked.skipped);
    const story = storyRef.current;
    if (story) {
      story.variablesState["current_time"] = (story.variablesState["current_time"] || 1200) + walked.minutes;
      readGameVars(story);
    }
    FORM_AFTER_WALK[task](true);
  };

  const continueStory = () => {
    const story = storyRef.current;

    if (!story) {
      console.error('Story not initialized!');
      return;
    }

    // Get the next chunk of story text
    const lines = [];

    // Reset per-run scene marker; will be re-set by any HEAT_HUB tag in this run
    let sceneThisRun = null;

    // Keep calling Continue() while there's more content
    while (story.canContinue) {
      const pathBefore = story.state.currentPathString;
      const text = story.Continue();  // Get next line
      lines.push(text);

      // Story scenes listed in lib/scenePictures.js get their picture from there.
      // The position after the line is empty when the story stops at choices,
      // so the position before it is the fallback.
      const scenePicture = pictureForPath(story.state.currentPathString, story.variablesState) || pictureForPath(pathBefore, story.variablesState);
      if (scenePicture) setBackground(scenePicture);

      // Process tags for this line
      const tags = story.currentTags;
      console.log('Tags:', tags);  // Debug log

      // Pre-pass: NOTE_PROMPT nudges. Must run BEFORE the main loop because
      // several tag handlers below `return` early (e.g. RADIO_BROADCAST), which
      // would otherwise skip a NOTE_PROMPT tag that comes after them in the knot.
      for (const tag of tags) {
        if (tag.startsWith('NOTE_PROMPT:')) {
          const section = tag.replace('NOTE_PROMPT:', '').trim();
          // The radio screen has its own write-down card that opens the notebook,
          // so there only unlock the section (no top-bar animation after the radio).
          if (tags.includes('RADIO_BROADCAST')) notebook?.unlockSection(section);
          else notebook?.nudge(section);
        }
      }

      for (const tag of tags) {
        // Check for BACKGROUND tag
        if (tag.startsWith('BACKGROUND:')) {
          let url = tag.replace('BACKGROUND:', '').trim();

          // ../Images/Room.jpg → <site path>/Images/Room.jpg, so it also works
          // on the live site, which lives under /storm-alert/
          if (url.startsWith('../')) {
            url = import.meta.env.BASE_URL + url.slice(3);
          }
          // a scene listed in lib/scenePictures.js keeps that picture instead
          setBackground(scenePicture || url);
          setTrail([]); // a new scene starts a fresh column
        }

        // Check for WEATHER_STAGE tag
        if (tag.startsWith('WEATHER_STAGE:')) {
          const stage = parseInt(tag.replace('WEATHER_STAGE:', '').trim(), 10);
          if (!isNaN(stage)) setWeatherStage(stage);
        }

        // Check for SLEEP_FADE tag — slow fade to black before storm
        if (tag === 'SLEEP_FADE') {
          setShowSleepFade(true);
          setStoryText([]);
          setChoices([]);
          return;
        }

        // Check for STORM_ARRIVAL tag — show dramatic overlay
        if (tag === 'STORM_ARRIVAL') {
          setShowStormArrival(true);
        }

        // Check for CONSEQUENCE tag (shows a visual card alongside the narrative)
        if (tag.startsWith('CONSEQUENCE:')) {
          setConsequenceCard(tag.replace('CONSEQUENCE:', '').trim());
        }

        // Check for PHONE_KEYPAD tag
        if (tag.startsWith('PHONE_KEYPAD:')) {
          const scenario = tag.replace('PHONE_KEYPAD:', '').trim();
          console.log('Showing phone keypad for scenario:', scenario);
          // The situation is shown first, on its own screen; the player opens the
          // keypad from there (and returns to it by closing the keypad)
          setKeypadScenario(scenario);
          setShowKeypad(false);
          setCallAttempts(0);
        }

        // Check for SMS tag
        if (tag.startsWith('SMS:')) {
          console.log('Showing SMS overlay');
          playSfx('open');
          setShowSMS(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for FAMILY_SETUP tag
        if (tag === 'FAMILY_SETUP') {
          console.log('Showing family setup');
          setShowFamilySetup(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // The real-time "go and look" gate fronts every physical check: it
        // charges the time, then opens the overlay (or resumes the story).
        // GO_CHECK: <task> covers the fetch actions that have no overlay.
        if (tag.startsWith('GO_CHECK:')) {
          const task = tag.replace('GO_CHECK:', '').trim();
          console.log('Showing go-check timer for', task);
          setGoCheckTask(task);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        if (tag === 'PANTRY_CHECK') {
          console.log('Showing go-check timer before pantry check');
          startGoCheck('kitchen');
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for HOME_SETUP tag
        if (tag === 'HOME_SETUP') {
          console.log('Showing go-check timer before home setup');
          startGoCheck('home');
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for HEAT_HUB tag — heat-note widget should appear
        if (tag === 'HEAT_HUB') {
          sceneThisRun = 'heat_hub';
        }

        // Check for LIGHT_AUDIT tag
        if (tag === 'LIGHT_AUDIT') {
          console.log('Showing light audit');
          setShowLightAudit(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for LIGHT_HUB tag — light-note widget should appear
        if (tag === 'LIGHT_HUB') {
          sceneThisRun = 'light_hub';
        }

        // Check for FLASHLIGHT_SEARCH tag — crisis-night dark search mini-game
        if (tag === 'FLASHLIGHT_SEARCH') {
          readGameVars(story); // the search needs fresh light facts (flashlight, spot)
          setShowFlashlightSearch(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for RUMOR_SORT tag — Signal vs Noise mini-game
        if (tag === 'RUMOR_SORT') {
          setShowRumorSort(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for MED_CABINET tag — medicine cabinet triage mini-game
        // The medicine drill runs first and the real-world check follows it —
        // see handleCabinetCheckClose.
        if (tag === 'MED_CABINET') {
          setShowCabinetCheck(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for BREAKING_NEWS tag (disabled — keeping only official SMS)
        // if (tag === 'BREAKING_NEWS') {
        //   setShowBreakingNews(true);
        //   setStoryText([]);
        //   setChoices([]);
        //   return;
        // }

        // Check for RADIO_BROADCAST tag
        if (tag === 'RADIO_BROADCAST') {
          console.log('Showing radio broadcast');
          setShowRadioBroadcast(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }

        // Check for STORE_SHOPPING tag
        if (tag === 'SHOP_RECEIPT') sceneThisRun = 'shop_receipt';

        if (tag === 'STORE_SHOPPING') {
          console.log('Showing store overlay');
          setShowStore(true);
          setStoryText(lines);
          setChoices([]);
          return;
        }


        // Check for ENDING_SCREEN tag
        if (tag === 'ENDING_SCREEN') {
          console.log('Showing ending screen');
          const vars = readGameVars(story);
          recordProgress('ending', vars.ending_type);
          endSession().catch(() => {});
          // Consenting players rate themselves first, before seeing scores.
          hasConsent()
            .then(yes => (yes ? setShowPostRating(true) : setShowEndingScreen(true)))
            .catch(() => setShowEndingScreen(true));
          setStoryText(lines);
          setChoices([]);
          return;
        }
      }
    }

    // Which area this screen belongs to (null outside the six areas). The choices
    // on screen were written inside the screen's own knot (e.g. heat_hub), so
    // their source names the area; with no choices, use where the story stopped.
    {
      const where = story.currentChoices[0]?.sourcePath || story.state.currentPathString || '';
      const areaMatch = where.split('.')[0].match(/^(?:category_)?(water|food|heat|light|info|med|medication)(?:_|$)/);
      setStoryArea(areaMatch ? (areaMatch[1].startsWith('med') ? 'meds' : areaMatch[1]) : null);
    }

    // Remove lines whose text is fully contained within another line in the same batch
    // (prevents the Ink story from echoing the same sentence twice)
    const stripHtml = (s) => s.replace(/<[^>]*>/g, '').trim().toLowerCase();
    const deduped = lines.filter((line, i) => {
      const t = stripHtml(line);
      if (!t) return true;
      return !lines.some((other, j) => {
        if (i === j) return false;
        const o = stripHtml(other);
        return o.length > t.length && o.includes(t);
      });
    });

    // Update the story text display
    setStoryText(deduped);

    // Apply scene marker (e.g. heat_hub) for inline widgets like HeatNote
    setCurrentScene(sceneThisRun);

    // Read game variables from Ink
    readGameVars(story);

    // Get current choices from Ink
    const currentChoices = story.currentChoices;

    // Update choices display
    setChoices(currentChoices);
    const choiceKnot = currentChoices[0]?.sourcePath?.split('.')[0];
    if (choiceKnot) setKnot(choiceKnot);

    console.log('Story text:', lines);
    console.log('Choices:', currentChoices);
  };

  // Function to handle when user clicks a choice
  // sfxName defaults to 'click' but can be overridden by prep cards
  const handleChoiceClick = (choiceIndex, sfxName = 'click', keepTrail = false) => {
    const story = storyRef.current;

    if (!story) return;

    playSfx(sfxName);

    setConsequenceCard(null);

    // Save current state before making the choice
    historyRef.current.push({
      inkState: story.state.toJson(),
      background,
      storyText,
      trail,
    });

    // Running column: the passage just read moves up, with the answer picked under it.
    // Anything other than a plain story choice (hub, mini-game) starts a fresh column.
    if (layout === 'column' && keepTrail) {
      const picked = stripEmoji(story.currentChoices[choiceIndex]?.text || '');
      setTrail((prev) => [...prev, { text: storyText, picked }].slice(-3));
    } else {
      setTrail([]);
    }
    setHistoryLength(historyRef.current.length);

    logEvent('choice', knot, { index: choiceIndex }).catch(() => {});

    // Tell Ink which choice was selected
    story.ChooseChoiceIndex(choiceIndex);

    // Get next part of story
    continueStory();
  };

  // Back button handler
  const handleBack = () => {
    const story = storyRef.current;
    if (!story || historyRef.current.length === 0) return;
    playSfx('close');

    const prev = historyRef.current.pop();
    setHistoryLength(historyRef.current.length);

    // Restore Ink state
    story.state.LoadJson(prev.inkState);

    // Restore background
    setBackground(prev.background);

    // Dismiss any active overlays
    setShowKeypad(false);
    setKeypadScenario(null);
    setCallResult(null);
    setDialedNumber('');
    setShowRadioBroadcast(false);
    setShowSMS(false);
    setShowStore(false);
    setShowWaterCalc(false);
    setConsequenceCard(null);
    setShowEndingScreen(false);
    setShowFamilySetup(false);
    setShowRumorSort(false);
    setShowCabinetCheck(false);
    setShowPantryCheck(false);
    setShowHomeSetup(false);
    setShowLightAudit(false);
    setLiveStoreCost(0);
    setWaterCalcPendingIndex(null);
    setGoCheckTask(null);

    // Re-continue to sync choices and game vars, then restore saved text
    continueStory();
    setStoryText(prev.storyText);
    setTrail(prev.trail || []);
  };

  // ============================================
  // PHONE KEYPAD HANDLERS
  // ============================================

  const handlePhoneCall = (number, scenario) => {
    console.log('Dialed number:', number, 'for scenario:', scenario);
    setDialedNumber(number);
    setShowKeypad(false);
    setCallResult({ number, scenario });
  };

  const handlePhoneCancel = () => {
    setShowKeypad(false);
  };

  const handlePhoneReopen = () => {
    playSfx('open');
    setShowKeypad(true);
  };

  const handleCallResultContinue = (outcome) => {
    const story = storyRef.current;

    if (story && story.variablesState) {
      story.variablesState['call_outcome'] = outcome;
      story.variablesState['dialed_number'] = dialedNumber;
    }

    // Score: correct on 1st try = 3, 2nd = 2, 3rd = 1, anything else = 0
    setCallScore(outcome === 'help_success' ? Math.max(1, 3 - callAttempts) : 0);

    setCallResult(null);
    setDialedNumber('');
    setKeypadScenario(null);

    // Auto-advance past the [Continue] choice in the call knot, then advance
    // ink through the ending knot (sets ending_type) — OutcomeScreen covers the display
    if (story && story.currentChoices.length > 0) {
      story.ChooseChoiceIndex(0);
    }
    setShowOutcomeScreen(true);
    continueStory();
  };

  const handleOutcomeScreenClose = () => {
    setShowOutcomeScreen(false);
    const story = storyRef.current;
    // Auto-advance past [See your results] → ending_summary → # ENDING_SCREEN
    if (story && story.currentChoices.length > 0) {
      story.ChooseChoiceIndex(0);
      continueStory();
    }
  };

  const handleCallRetry = () => {
    playSfx('open');
    setCallAttempts(prev => prev + 1);
    setCallResult(null);
    setDialedNumber('');
    setShowKeypad(true);
  };

  // ============================================
  // SMS HANDLER
  // ============================================

  const handleSMSClose = () => {
    playSfx('close');
    setShowSMS(false);
    const story = storyRef.current;
    if (!story) return;
    continueStory();
    if (story.currentChoices.length > 0) {
      story.ChooseChoiceIndex(0);
      continueStory();
    }
  };

  // ============================================
  // RADIO BROADCAST HANDLER
  // ============================================

  const handleRadioBroadcastClose = () => {
    playSfx('close');
    setShowRadioBroadcast(false);
    // Continue the story, then auto-select the first choice to skip the extra "Continue"
    const story = storyRef.current;
    if (!story) return;
    continueStory();
    if (story.currentChoices.length > 0) {
      story.ChooseChoiceIndex(0);
      continueStory();
    }
  };

  // ============================================
  // WATER CALCULATION QUIZ HANDLER
  // ============================================

  const handleWaterCalcCancel = () => {
    setShowWaterCalc(false);
    setWaterCalcPendingIndex(null);
  };

  // Time spent away counting containers, charged mid-overlay.
  const handleWaterAwayTime = (minutes) => {
    const story = storyRef.current;
    if (!story) return;
    story.variablesState["current_time"] =
      (story.variablesState["current_time"] || 1200) + minutes;
    readGameVars(story);
  };

  const handleWaterCalcClose = (wasCorrect, measuredLitres = 0, guessed = false) => {
    setShowWaterCalc(false);
    const pendingIndex = waterCalcPendingIndex;
    setWaterCalcPendingIndex(null);

    const story = storyRef.current;
    if (!story) return;

    // Tell the Ink story the quiz has been completed so category_water
    // routes to water_containers_intro instead of its own built-in quiz knot.
    story.variablesState["water_quiz_done"] = true;

    // Store the amount the player measured in their kitchen
    story.variablesState["water_home_measured"] = measuredLitres;
    story.variablesState["water_guessed"] = guessed;
    // Adds to any water already there (bought first), never replaces it
    story.variablesState["water_collected"] = (story.variablesState["water_collected"] || 0) + measuredLitres;

    if (pendingIndex !== null) {
      handleChoiceClick(pendingIndex);
    }
  };

  // ============================================
  // FAMILY SETUP HANDLER
  // ============================================

  const handleFamilySetupClose = ({ extras }) => {
    setShowFamilySetup(false);
    const size = 1 + extras.length;
    const elderlyMember = extras.find(m => m.type === 'elderly');
    const typedRelation = elderlyMember?.relation?.trim();
    // Capitalise so the name reads right at the start of a sentence ("Grandma takes...")
    const elderlyRelation = typedRelation ? typedRelation.charAt(0).toUpperCase() + typedRelation.slice(1) : null;
    const hasElderly = !!elderlyMember;
    const childrenCount = extras.filter(m => m.type === 'child').length;
    const hasChildren = childrenCount > 0;
    const h = { size, elderlyRelation, hasElderly, hasChildren, childrenCount };
    setHousehold(h);
    setLastHousehold(extras);

    const story = storyRef.current;
    if (!story) return;
    story.variablesState["family_size"]      = size;
    story.variablesState["elderly_relation"] = elderlyRelation || "";
    story.variablesState["has_elderly"]      = hasElderly;
    story.variablesState["has_children"]     = hasChildren;
    story.variablesState["children_count"]   = childrenCount;
    story.variablesState["water_target"]     = size * 3 * 3;

    // Categories only — the relative's typed name (elderlyRelation) is never sent.
    saveHousehold({
      family_size: size,
      has_elderly: hasElderly,
      has_children: hasChildren,
      children_count: childrenCount,
      // New playthrough → forget the previous game's home answers.
      home_building: null,
      home_heating: null,
    }).catch(() => {});

    // Continue the story from where it paused to get the remaining text + choices
    continueStory();
  };

  // POST-RATING → save the playthrough's result, then show the ending.
  // `rating` is null when skipped; the scores are saved either way.
  const handlePostRatingDone = (rating) => {
    setShowPostRating(false);
    if (!resultSavedRef.current) {
      resultSavedRef.current = true;
      // Store whether the number was right, never the digits typed (O17).
      const { dialed_number: dialed, ...scores } = gameVars;
      saveResult({
        ...scores,
        dialed_correct: dialed ? dialed === getCorrectNumber(household).number : null,
        call_score: callScore,
        feel_prepared_after: rating,
      }).catch(() => {});
    }
    setShowEndingScreen(true);
  };

  // GO-CHECK (real-time walk-away) HANDLER
  // ============================================
  // Both paths charge time and then open whatever the task leads to; they
  // differ only in what they charge — real minutes away vs the flat cost of
  // estimating instead.
  const applyGoCheckCost = (minutes) => {
    const task = GO_CHECK_TASKS[goCheckTask];
    setGoCheckTask(null);

    const story = storyRef.current;
    if (story) {
      story.variablesState["current_time"] =
        (story.variablesState["current_time"] || 1200) + minutes;
      readGameVars(story);
    }

    switch (task?.next) {
      case 'pantry':  setShowPantryCheck(true);  break;
      case 'home':    setShowHomeSetup(true);    break;
      // 'story' — nothing to open, just resume the narrative
      default:        continueStory();           break;
    }
  };

  // PANTRY CHECK OVERLAY HANDLER
  // ============================================
  const handlePantryClose = ({ gaps, useFirst }) => {
    setShowPantryCheck(false);
    setPantryResult({ gaps: gaps || [], useFirst: useFirst || [] });

    const story = storyRef.current;
    if (!story) return;
    story.variablesState["pantry_checked"]         = true;
    story.variablesState["pantry_gaps_count"]      = (gaps || []).length;
    story.variablesState["pantry_use_first_count"] = (useFirst || []).length;

    continueStory();
  };

  // HOME SETUP OVERLAY HANDLER
  // ============================================
  const handleHomeSetupClose = (result) => {
    setShowHomeSetup(false);
    setHomeResult(result);

    const story = storyRef.current;
    if (!story) return;
    story.variablesState["home_setup_done"]        = true;
    story.variablesState["home_seal_count"]        = (result?.weakSpots || []).length;
    story.variablesState["home_has_exposed_pipes"] = !!result?.needsPipeInsulation;
    story.variablesState["home_high_heat_loss"]    = !!result?.highHeatLoss;
    story.variablesState["home_has_stove"]         = !!result?.hasStove;
    story.variablesState["home_building"]          = result?.building || "";
    story.variablesState["home_heating"]           = result?.heating || "";

    saveHousehold({
      home_building: result?.building ?? null,
      home_heating: result?.heating ?? null,
    }).catch(() => {});

    continueStory();
  };

  // LIGHT AUDIT OVERLAY HANDLER
  // ============================================
  const handleLightAuditClose = (result) => {
    setShowLightAudit(false);
    setLightResult(result);

    const story = storyRef.current;
    if (!story) return;
    story.variablesState["light_audit_done"] = true;
    story.variablesState["owns_flashlight"]  = !!result?.hasFlashlight;
    story.variablesState["owns_headlamp"]    = !!result?.hasHeadlamp;
    story.variablesState["owns_lantern"]     = !!result?.hasLantern;
    story.variablesState["owns_candles"]     = !!result?.hasCandles;
    story.variablesState["owns_matches"]     = !!result?.hasMatches;
    story.variablesState["owns_powerbank"]   = !!result?.hasPowerBank;

    continueStory();
  };

  // FLASHLIGHT SEARCH (crisis night) HANDLER
  // ============================================
  const handleFlashlightSearchClose = (result) => {
    setShowFlashlightSearch(false);

    const story = storyRef.current;
    if (!story) return;
    story.variablesState["flashlight_search_done"] = true;
    story.variablesState["search_seconds"]    = result?.seconds ?? 0;
    story.variablesState["search_found"]      = !!result?.foundIt;
    story.variablesState["search_known_spot"] = !!result?.usedKnownSpot;

    continueStory();
  };

  // RUMOR SORT (Signal vs Noise) HANDLER
  // ============================================
  const handleRumorSortClose = (result) => {
    setShowRumorSort(false);

    const story = storyRef.current;
    if (!story) return;
    story.variablesState["info_drill_done"]  = true;
    story.variablesState["info_drill_score"] = result?.correct ?? 0;

    continueStory();
  };

  // CABINET CHECK (medicine triage) HANDLER
  // ============================================
  const handleCabinetCheckClose = (result) => {
    setShowCabinetCheck(false);

    const story = storyRef.current;
    if (story) {
      story.variablesState["med_cabinet_done"]  = true;
      story.variablesState["med_cabinet_score"] = result?.correct ?? 0;
      story.variablesState["med_cabinet_total"] = result?.total ?? 0;
      if ((result?.restock ?? 0) > 0) {
        story.variablesState["shop_meds"] = true;
      }
    }

    // Now that the drill has taught the criteria, send them to their own
    // medicines. The gate resumes the story once the time is charged.
    setGoCheckTask('medicines');
  };

  // STORE OVERLAY HANDLER
  // ============================================

  // Leaving the store without buying: nothing bought, no time spent. Opened from
  // the hub button it just closes; opened by the story it undoes the choice that
  // led there, like the Back button.
  const handleStoreCancel = () => {
    handleBack();
  };

  // One rule for every trip: only what went into the basket counts.
  // (The shopping list is a reminder; listing something buys nothing.)
  // Trips can be repeated; each one costs its own minutes.
  const handleStoreClose = (basketItems, timeCost = 0, listStatus = []) => {
    setShowStore(false);
    setLiveStoreCost(0);
    const story = storyRef.current;
    if (!story) return;
    const v = story.variablesState;
    const has = (id) => basketItems.includes(id);
    const atLeast = (key, level) => { v[key] = Math.max(v[key] || 0, level); };
    // The checkout text describes this trip only
    for (const k of ['water', 'batteries', 'flashlight', 'powerbank', 'headlamp', 'lantern', 'matches',
      'warm', 'meds', 'first_aid', 'good_food', 'cook_food']) v[`bought_${k}`] = false;

    // Water: tops the supply up to what the household needs
    // Only as much as one person carries home on foot; the rest stays on the list
    let waterBought = 0;
    let waterLeft = 0;
    if (has('water')) {
      const need = Math.max(0, (v["water_target"] || 0) - (v["water_collected"] || 0));
      waterBought = Math.min(need, WATER_CARRY_LIMIT);
      waterLeft = need - waterBought;
      v["water_collected"] = (v["water_collected"] || 0) + waterBought;
      v["shop_water_amount"] = waterLeft;
      v["bought_water"] = waterBought > 0;
      if (v["water_collected"] >= (v["water_target"] || 0)) v["prep_water"] = 2;
      else if (v["water_collected"] > 0) atLeast("prep_water", 1);
    }

    // Light
    if (has('flashlight')) { v["light_flashlight"] = true; v["bought_flashlight"] = true; }
    if (has('batteries'))  { v["light_batteries"] = true; v["info_radio_batteries"] = true; v["bought_batteries"] = true; }
    if (has('headlamp'))   { v["light_headlamp"] = true; v["bought_headlamp"] = true; }
    if (has('lantern'))    { v["light_lantern"] = true; v["bought_lantern"] = true; }
    if (has('power_bank')) { v["light_powerbank"] = true; v["bought_powerbank"] = true; }
    if (has('candles'))    { v["owns_candles"] = true; v["light_candles"] = true; }
    if (has('matches'))    { v["owns_matches"] = true; v["bought_matches"] = true; }
    // Same rule as the light area: a flashlight with fresh batteries is well prepared
    if (v["light_flashlight"] && v["light_batteries"]) atLeast("prep_light", 2);
    else if (['flashlight', 'headlamp', 'lantern', 'power_bank', 'candles'].some(has)) atLeast("prep_light", 1);

    // Information: a hand-crank radio needs no batteries
    if (has('radio_manual')) { v["info_radio"] = true; v["info_radio_batteries"] = true; }
    // Same rule as the information area: radio with power, and the phone charged
    if (v["info_radio"] && v["info_radio_batteries"] && v["info_phone_charged"]) atLeast("prep_info", 2);
    else if (has('radio_manual')) atLeast("prep_info", 1);

    // Heat: blankets count like gathering warm clothes and blankets at home
    if (has('blanket')) { v["heat_clothing"] = true; v["bought_warm"] = true; atLeast("prep_heat", 1); }

    // Medicine
    if (has('medicines')) { v["bought_meds"] = true; atLeast("prep_medication", 1); }
    if (has('first_aid')) { v["med_first_aid"] = true; v["bought_first_aid"] = true; atLeast("prep_medication", 1); }

    // Food: shelf-stable food that needs no cooking is well prepared;
    // pasta, rice and noodles only half, as they need cooking.
    const foodMap = {
      canned: 'food_canned', crackers: 'food_crackers', nuts: 'food_nuts',
      energy_bars: 'food_energy_bars', chocolate: 'food_chocolate', bread: 'food_longlife_bread',
      honey_jam: 'food_honey_jam', dried: 'food_dried', frozen: 'food_frozen',
      fresh: 'food_fresh_produce', milk: 'food_milk', yogurt: 'food_yogurt',
    };
    // Food bought on an earlier trip is still in the cupboard
    for (const [basketId, inkVar] of Object.entries(foodMap)) if (has(basketId)) v[inkVar] = true;
    if (has('instant_noodles')) v["food_dried"] = true;
    v["bought_cook_food"] = has('dried') || has('instant_noodles');
    const goodFood = ['canned', 'crackers', 'nuts', 'energy_bars', 'chocolate', 'bread', 'honey_jam', 'peanut_butter'].some(has);
    v["bought_good_food"] = goodFood;
    if (goodFood) atLeast("prep_food", 2);
    else if (v["food_dried"]) atLeast("prep_food", 1);

    // Bought items come off the shopping list
    const listFlags = { water: 'shop_water', batteries: 'shop_batteries', flashlight: 'shop_flashlight',
      headlamp: 'shop_headlamp', lantern: 'shop_lantern', matches: 'shop_matches', power_bank: 'shop_powerbank', radio_manual: 'shop_radio',
      blanket: 'shop_warm', medicines: 'shop_meds' };
    for (const [id, flag] of Object.entries(listFlags)) if (has(id)) v[flag] = false;
    // Water too heavy to carry in one go stays on the list
    if (waterLeft > 0) v["shop_water"] = true;
    if (goodFood) v["shop_food"] = false;

    // The trip: its real minutes
    v["shop_visited"] = true;
    v["current_time"] = (v["current_time"] || 1200) + timeCost;
    v["shop_minutes"] = timeCost;

    setShopReceipt({
      items: basketItems,
      waterAmount: waterBought,
      waterLeft,
      ownsCandles: !!v["owns_candles"],
      missing: listStatus.filter(r => !r.covered).map(r => r.label),
      minutes: timeCost,
      goodFood,
      noUsefulFood: !!v["shop_food"] && !goodFood && !v["bought_cook_food"],
    });

    // Continue the story and auto-select the first choice to proceed to checkout
    continueStory();
    if (story.currentChoices.length > 0) {
      story.ChooseChoiceIndex(0);
      continueStory();
    }
  };

  // ============================================
  // CRISIS SCREEN HANDLER
  // ============================================

  // Disabled — keeping only official SMS
  // const handleBreakingNewsClose = () => {
  //   setShowBreakingNews(false);
  //   const story = storyRef.current;
  //   if (!story) return;
  //   if (story.currentChoices.length > 0) {
  //     story.ChooseChoiceIndex(0);
  //     continueStory();
  //   }
  // };

  // ============================================
  // RENDER
  // ============================================

  // List of preparation categories with their icons and labels
  const categories = [
    { key: 'prep_water', icon: '💧', tKey: 'water' },
    { key: 'prep_food', icon: '🍞', tKey: 'food' },
    { key: 'prep_heat', icon: '🔥', tKey: 'heat' },
    { key: 'prep_light', icon: '🔦', tKey: 'light' },
    { key: 'prep_info', icon: '📻', tKey: 'info' },
    { key: 'prep_medication', icon: '💊', tKey: 'medication' },
  ].map(c => ({ ...c, label: t(`inkStory.prepCategories.${c.tKey}.label`) }));

  // True only at the main preparation hub.
  // Requires 3+ distinct category keywords AND 4+ choices so sub-menus
  // (which have 2-3 choices and focus on a single category) never trigger the grid.
  // Categories are found by their icon (see PREP_EMOJI_KEYS), not by English words.
  const isCategoryChoice = (text) => !!PREP_CHOICE_VARS[getPrepChoiceKey(text)];
  const isShopChoice = (text) => ['shop', 'store'].includes(getPrepChoiceKey(text));
  const catKeywordCount = new Set(
    choices.filter(c => isCategoryChoice(c.text)).map(c => PREP_CHOICE_VARS[getPrepChoiceKey(c.text)])
  ).size;
  const atPrepHub =
    !!gameVars.in_preparation &&
    choices.length >= 4 &&
    catKeywordCount >= 3;

  // True when the storm has arrived (no preparation time left)
  const timeUp = !!gameVars.in_preparation &&
    gameVars.current_time >= gameVars.storm_time;

  // True if a shop/store choice already exists in current Ink choices
  const hasShopChoice = choices.some((c) => isShopChoice(c.text));

  // Weather values keyed to narrative stages:
  //   0 = normal / preparation   →  cold but calm
  //   1 = pre-storm              →  dropping fast, wind picking up
  //   2 = during storm / crisis  →  power out, worst conditions
  const WEATHER_STAGES = [
    { temp: -8,  wind: 15,  tempClass: 'temp-normal',   windClass: 'wind-calm' },
    { temp: -15, wind: 48,  tempClass: 'temp-prestorm',  windClass: 'wind-prestorm' },
    { temp: -22, wind: 85,  tempClass: 'temp-storm',     windClass: 'wind-storm' },
  ];
  const { temp: displayTemp, wind: windSpeed, tempClass, windClass } = WEATHER_STAGES[weatherStage] ?? WEATHER_STAGES[0];

  // Clock, time left and the share of preparation time still left (top bar)
  const inPrep = !!gameVars.in_preparation;
  const nowMinutes = (gameVars.current_time || 0) + (showStore ? liveStoreCost : 0);
  const minutesLeft = Math.max(0, (gameVars.storm_time || 0) - nowMinutes);
  const prepSpan = Math.max(1, (gameVars.storm_time || 0) - (gameVars.start_time || 0));
  const timeShare = Math.max(0, Math.min(1, minutesLeft / prepSpan));
  const clockText = `${String(Math.floor(nowMinutes / 60) % 24).padStart(2, '0')}:${String(nowMinutes % 60).padStart(2, '0')}`;
  const readyCount = categories.filter((c) => gameVars[c.key] > 0).length;
  // The scene photo behind everything; the street at night until the story names a room
  // (the shop receipt needs the whole screen, so it has no picture either)
  const noPicture = background === NO_PICTURE || currentScene === 'shop_receipt';
  // The morning emergency: its own screen with a red band and an EMERGENCY label
  const isEmergency = knot === 'emergency_situation' && !keypadScenario;
  const scenePhoto = background || `${import.meta.env.BASE_URL}Images/scenes/street-night.jpg`;

  return (
    <div className={`ink-story-container sa-story${atPrepHub ? ' prep-hub-container is-hub' : ''}`} data-theme={weatherStage >= 2 ? 'night' : undefined} data-area={!atPrepHub && inPrep && storyArea ? storyArea : undefined} data-layout={layout}>
      {!noPicture && <div className="sa-photo sa-story__photo" aria-hidden="true"><img src={scenePhoto} alt="" /></div>}
      {weatherStage >= 1 && <Snowfall count={weatherStage >= 2 ? 70 : 30} />}

      {/* Page heading for screen-reader users finding their place */}
      <h1 className="sr-only">Storm Alert</h1>

      {/* Top bar: time, weather, your home's six windows, tools */}
      <header ref={gameBarRef} className={`sa-gamebar${showStore || showFamilySetup ? ' is-over-overlay' : ''}`}>
        <div className="sa-gamebar__time">
          {/* No Back while a mini-game or pop-up is open: undoing the story under it
              can leave the game stuck (e.g. the store's own flow never resumes). */}
          {historyLength > 0 && !openOverlay && !keypadScenario && (
            <button type="button" className="sa-gamebar__tool" onClick={handleBack} title={t('inkStory.hub.goBack')} aria-label={t('inkStory.hub.goBack')}>
              <Back />
            </button>
          )}
          {inPrep && <span className="sa-clock">{clockText}</span>}
          {inPrep && <span className={`sa-left${timeShare <= 0.25 ? ' is-low' : ''}`}>{t('inkStory.hub.minLeft', { minutes: minutesLeft })}</span>}
        </div>

        <div className={`sa-gamebar__weather ${tempClass}`}>
          <span><Thermo /> {displayTemp}°C</span>
          <span className={windClass}><Wind /> {windSpeed} km/h</span>
        </div>

        <div className="sa-windows sa-gamebar__home" role="img" aria-label={t('inkStory.hub.homeReady', { count: readyCount })}>
          {categories.map((cat) => {
            // One icon per area: dim until started, then in the area's own colour (soft when basic, full when thorough)
            const level = gameVars[cat.key] || 0;
            return (
              <span
                key={cat.key}
                className={`sa-areaicon${level > 0 ? ' is-on' : ''}${level >= 2 ? ' is-full' : ''}`}
                data-area={cat.key === 'prep_medication' ? 'meds' : cat.key.replace('prep_', '')}
                style={{ '--icon': `url("${TOPBAR_ICONS[cat.key]}")` }}
                title={`${cat.label}: ${t(`inkStory.prepStatus.${level}`)}`}
              />
            );
          })}
          <span className="sa-windows__label" aria-hidden="true">{readyCount}/6</span>
        </div>

        {/* Notebook, account and settings live in the bar.
            data-keep-active: still usable while a pop-up is open, e.g. to take notes during the radio. */}
        <div className="bar-tools sa-gamebar__tools" data-keep-active>
          {/* Shopping list: grows as you prepare; in the shop it moves into the shop screen */}
          {tubFull && (
            <button
              type="button"
              className="bar-tool sa-gamebar__tool tub-tap"
              onClick={handleTubOff}
              aria-label={t('inkStory.tub.turnOff')}
              title={t('inkStory.tub.turnOff')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 10h9a4 4 0 0 1 4 4v1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M4 7v6M9 5h6M12 5v5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <path className="tub-tap__drop" d="M17 18.5c0 1-.7 1.7-1.5 1.7S14 19.5 14 18.5c0-.9 1.5-2.5 1.5-2.5s1.5 1.6 1.5 2.5z" fill="currentColor"/>
              </svg>
            </button>
          )}
          {tubNote && (
            <p className="tub-note sa-note" role="status">{t('inkStory.tub.done')}</p>
          )}
          {inPrep && !showStore && <ShoppingList vars={gameVars} />}
          <NotebookButton inline />
          {accountAllowed && (
            <button
              type="button"
              className="bar-tool sa-gamebar__tool"
              onClick={() => { playSfx('open'); setShowSettings(false); setShowAccount(true); }}
              aria-label={t('inkStory.settings.account')}
              title={t('inkStory.settings.account')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
            </button>
          )}
          <button
            type="button"
            className={`bar-tool sa-gamebar__tool ${showSettings ? 'is-open' : ''}`}
            onClick={() => { playSfx('click'); setShowSettings((v) => !v); }}
            aria-label={t('dialogs.settings')}
            aria-expanded={showSettings}
            aria-controls={SETTINGS_ID}
            title={t('dialogs.settings')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke="currentColor" strokeWidth="2" fill="none"/><circle cx="16" cy="7" r="2.5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="8" cy="17" r="2.5" fill="none" stroke="currentColor" strokeWidth="2"/></svg>
          </button>
          {showSettings && (
            <SettingsPanel
              muted={muted}
              onToggleMute={() => { playSfx('click'); toggleMute(); }}
              textInstant={textSpeed === 'instant'}
              onToggleText={() => { playSfx('click'); toggleTextSpeed(); }}
              onClose={() => setShowSettings(false)}
            />
          )}
        </div>

        {/* Bathtub full: message under the whole bar, centred, until the tap is off */}
        {tubFull && (
          <div className="tub-alert" role="alert">
            <p>{t('inkStory.tub.alert')}</p>
            <button type="button" className="sa-btn tub-alert__btn" onClick={handleTubOff}>
              {t('inkStory.tub.alertBtn')}
            </button>
          </div>
        )}

        {/* Time left as a bar along the foot of the top bar (preparation only) */}
        {inPrep && (
          <div className="sa-timebar sa-gamebar__timebar" aria-hidden="true">
            <span style={{ width: `${timeShare * 100}%` }} />
          </div>
        )}
      </header>


      <main
        ref={storyWrapperRef}
        className={`story-wrapper sa-story__panel ${textSpeed === 'instant' ? 'text-instant' : ''} ${atPrepHub ? 'prep-hub-mode' : ''} ${showScrollHint ? 'has-scroll-hint' : ''}${choicesTall ? ' choices-tall' : ''}${noPicture ? ' is-plain' : ''}${isEmergency ? ' is-emergency' : ''}${currentScene === 'shop_receipt' ? ' is-receipt' : ''}`}
      >
        {!storyLoaded ? (
          <p>{t('inkStory.hub.loading')}</p>
        ) : (
          <>
            {/* The scene's photo heads the page */}
            {inPrep && !atPrepHub && storyArea
              ? <AreaTile area={storyArea} className="sa-story__scene sa-story__areaband" />
              : !noPicture && <div className="sa-story__scene" aria-hidden="true"><img src={scenePhoto} alt="" /></div>}

            {/* Running column: earlier passages of this scene, with the answer picked */}
            {layout === 'column' && trail.map((past, i) => (
              <section key={i} className="sa-story__past">
                {past.text.map(stripEmojiHtml).filter((h) => h.replace(/<[^>]+>/g, '').trim() && !/^\s*✓/.test(h)).map((html, j) => (
                  <p key={j} dangerouslySetInnerHTML={{ __html: html }} />
                ))}
                <p className="sa-story__picked"><Arrow />{past.picked}</p>
              </section>
            ))}

            {isEmergency && (
              <div className="sa-emergency__head" role="heading" aria-level="2">{t('inkStory.emergency.title')}</div>
            )}

            {/* Story text (only if there's visible text) */}
            {storyText.some((line) => line.trim() !== '') && (
              <div ref={currentPassageRef} tabIndex={-1} className={`story-content${atPrepHub ? ' story-content-fixed' : ''}`}>
                {/* key: each new step mounts fresh, so it settles in (feel.css) */}
                <div className="story-text is-new" key={storyText.join('\n')}>
                  {(() => {
                    // Group consecutive "✓ …" status lines into one short ticked list
                    const blocks = [];
                    storyText.forEach((line, index) => {
                      const isCheck = /^\s*✓/.test(line.replace(/<[^>]+>/g, ''));
                      const last = blocks[blocks.length - 1];
                      if (isCheck) {
                        const chip = line.replace(/^\s*✓\s*/, '').trim();
                        if (last && last.type === 'chips') last.items.push(chip);
                        else blocks.push({ type: 'chips', items: [chip], key: index });
                      } else {
                        // Emoji are decoration from the old look: drop them, and skip lines that were only emoji
                        const html = stripEmojiHtml(line);
                        if (html.replace(/<[^>]+>/g, '').trim() !== '') blocks.push({ type: 'p', html, key: index });
                      }
                    });
                    return blocks.map((b) =>
                      b.type === 'chips' ? (
                        <ul key={b.key} className="prep-status-chips sa-story__ticks">
                          {b.items.map((c, i) => (
                            <li key={i} className="prep-status-chip">
                              <Tick />
                              <span dangerouslySetInnerHTML={{ __html: c }} />
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p key={b.key} dangerouslySetInnerHTML={{ __html: b.html }} />
                      )
                    );
                  })()}
                </div>
                {currentScene === 'shop_receipt' && <ShopReceipt receipt={shopReceipt} />}
                {currentScene === 'heat_hub' && (
                  <HeatNote
                    homeResult={homeResult}
                    done={{
                      sealed:  !!gameVars.heat_sealed,
                      pipes:   !!gameVars.heat_pipes,
                      oneRoom: !!gameVars.heat_one_room,
                    }}
                  />
                )}
                {currentScene === 'light_hub' && (
                  <LightNote
                    // A flashlight the player could not find counts as not owned
                    lightResult={lightResult && { ...lightResult, hasFlashlight: !!lightResult.hasFlashlight && !!gameVars.owns_flashlight }}
                    done={{
                      batteries: !!gameVars.light_batteries,
                      headlamp:  !!gameVars.light_headlamp,
                      lantern:   !!gameVars.light_lantern,
                      powerbank: !!gameVars.light_powerbank,
                      rationing: !!gameVars.light_rationing,
                    }}
                    listed={{
                      flashlight: !!gameVars.shop_flashlight,
                      batteries:  !!gameVars.shop_batteries,
                      headlamp:   !!gameVars.shop_headlamp,
                      lantern:    !!gameVars.shop_lantern,
                      powerbank:  !!gameVars.shop_powerbank,
                    }}
                  />
                )}
              </div>
            )}

            {/* Consequence card — shown per crisis narrative beat */}
            {consequenceCard && (
              <ConsequenceCard category={consequenceCard} gameVars={gameVars} />
            )}

            {/* While the phone keypad or a call result is up, the story's own
                buttons stay hidden: pressing them skipped the call and left
                the keypad open over the rest of the experience. */}
            {keypadScenario && !showKeypad && !callResult && (
              <div className="choices sa-story__choices">
                {showScrollHint && layout === 'steps' && (
                  <div className="scroll-hint scroll-hint--bar" aria-hidden="true">
                    <span className="scroll-hint-chevron">⌄ {t('inkStory.hub.moreBelow')}</span>
                  </div>
                )}
                <button type="button" className="choice-btn sa-btn sa-btn--go sa-story__choice" onClick={handlePhoneReopen}>
                  <span className="choice-label">{stripEmoji(t('phoneKeypad.reopen'))}</span><Arrow />
                </button>
              </div>
            )}
            {choices.length > 0 && !showKeypad && !callResult && !keypadScenario && (
              atPrepHub ? (
                /* Preparation hub: the six areas as a ruled list, shop + done pinned below */
                <div className={`prep-hub-layout sa-hub sa-hubv-${hubVariant}`}>
                  {timeUp && (
                    <p className="sa-note sa-note--alert" role="status">
                      <strong>{t('inkStory.hub.stormArrived')}</strong> {t('inkStory.hub.stormArrivedNote')}
                    </p>
                  )}

                  {/* Option C: who you are preparing for, above the six windows of your home */}
                  {hubVariant === 'c' && (
                    <p className="sa-hub__household" aria-label={t('inkStory.hub.household', { count: household.size || 1 })}>
                      {Array.from({ length: household.size || 1 }, (_, i) => <Person key={i} />)}
                      <span>{t('inkStory.hub.household', { count: household.size || 1 })}{household.elderlyRelation ? ` · ${household.elderlyRelation}` : ''}</span>
                    </p>
                  )}

                  <ul className="sa-hub__areas">
                    {choices
                      .map((choice, index) => ({ choice, index }))
                      .filter(({ choice }) => isCategoryChoice(choice.text))
                      .map(({ choice, index }) => {
                        const meta = getPrepChoiceMeta(choice.text);
                        const level = meta.gameVar ? gameVars[meta.gameVar] || 0 : 0;
                        const isDone = level > 0;
                        const isLocked = timeUp && !isDone;
                        const areaKey = PREP_T_KEY[getPrepChoiceKey(choice.text)];
                        const tileArea = areaKey === 'medication' ? 'meds' : areaKey;
                        const handleAreaClick = () => {
                          if (isLocked) return;
                          // The water quiz runs once; later visits go straight to the containers
                          // (re-running it would overwrite the water already counted).
                          const waterQuizDone = !!storyRef.current?.variablesState['water_quiz_done'];
                          if (meta.gameVar === 'prep_water' && !isDone && !waterQuizDone) {
                            playSfx('prep_water');
                            setWaterCalcPendingIndex(index);
                            setShowWaterCalc(true);
                          } else {
                            handleChoiceClick(index, meta.gameVar || 'click');
                          }
                        };
                        return (
                          <li key={index} data-area={tileArea}>
                            <button
                              type="button"
                              className={`sa-area${isDone ? ' is-ready' : ''}${isLocked ? ' is-locked' : ''}`}
                              aria-disabled={isLocked || undefined}
                              onClick={handleAreaClick}
                            >
                              <AreaTile area={tileArea} className="sa-area__tile" />
                              <span className="sa-area__name">{stripEmoji(choice.text)}</span>
                              <span className="sa-area__meta">
                                {isDone && <Tick />}
                                {isLocked ? t('inkStory.hub.noTime') : isDone ? t(`inkStory.prepStatus.${level}`) : meta.timeRange}
                              </span>
                              {meta.description && <span className="sa-area__desc">{meta.description}</span>}
                              <Chevron className="sa-area__chev" />
                            </button>
                          </li>
                        );
                      })}
                  </ul>

                  <div className="sa-hub__actions">
                    {/* Go to Shop — hidden once the storm arrives */}
                    {!timeUp && hasShopChoice && (
                      choices
                        .map((choice, index) => ({ choice, index }))
                        .filter(({ choice }) => isShopChoice(choice.text))
                        .map(({ choice, index }) => (
                          <button key={index} type="button" className="sa-btn sa-btn--line" onClick={() => handleChoiceClick(index)}>
                            <Cart /><span>{stripEmoji(choice.text)}</span><span className="sa-hub__cost">20+ min</span>
                          </button>
                        ))
                    )}

                    {/* Done: whatever is left, not a category and not the shop */}
                    {choices
                      .map((choice, index) => ({ choice, index }))
                      .filter(({ choice }) => !isCategoryChoice(choice.text) && !isShopChoice(choice.text))
                      .map(({ choice, index }) => (
                        <button key={index} type="button" className="sa-btn sa-btn--go" onClick={() => handleChoiceClick(index)}>
                          {timeUp ? t('inkStory.hub.doneTimeUp') : stripEmoji(choice.text)}
                        </button>
                      ))}
                  </div>
                </div>
              ) : (
                /* Story choices: one choice is the way on (amber), several are equal options */
                <div className="choices sa-story__choices">
                  {/* One step per screen: the "more below" hint rides on top of the
                      pinned buttons, so it is always at the foot and never covers them */}
                  {showScrollHint && layout === 'steps' && (
                    <div className="scroll-hint scroll-hint--bar" aria-hidden="true">
                      <span className="scroll-hint-chevron">⌄ {t('inkStory.hub.moreBelow')}</span>
                    </div>
                  )}
                  {choices.map((choice, index) => {
                    const single = choices.length === 1;
                    const label = stripEmoji(choice.text);
                    // A way back already starts with its own arrow: no second, forward arrow
                    const isBack = label.startsWith('←');
                    return (
                      <button
                        key={index}
                        type="button"
                        className={`choice-btn sa-btn ${single ? 'sa-btn--go' : 'sa-btn--line'} sa-story__choice`}
                        onClick={() => handleChoiceClick(index, 'click', true)}
                      >
                        <span className="choice-label">{label}</span>{single && !isBack && <Arrow />}
                      </button>
                    );
                  })}
                </div>
              )
            )}

            {/* Scroll-down hint — pinned to the bottom of this box, only
                shown while it actually overflows the screen. */}
            {showScrollHint && layout !== 'steps' && (
              <div className="scroll-hint" aria-hidden="true">
                <span className="scroll-hint-chevron">⌄ {t('inkStory.hub.moreBelow')}</span>
              </div>
            )}
          </>
        )}
      </main>

      {/* Phone Keypad Overlay */}
      {showKeypad && (
        <PhoneKeypad
          onCall={handlePhoneCall}
          onCancel={handlePhoneCancel}
          scenario={keypadScenario}
        />
      )}

      {/* Call Result Overlay */}
      {callResult && (
        <CallResult
          dialedNumber={callResult.number}
          scenario={callResult.scenario}
          attempts={callAttempts}
          oneCallOnly={!!gameVars.phone_low}
          warm={(gameVars.prep_heat || 0) > 0}
          childrenCount={household.childrenCount || 0}
          onContinue={handleCallResultContinue}
          onRetry={handleCallRetry}
        />
      )}

      {/* SMS Overlay */}
      {showSMS && (
        <ModalShell className="sms-overlay" onClick={handleSMSClose} label={t('dialogs.sms')}>
          <div className="sms-phone" onClick={(e) => e.stopPropagation()}>
            <div className="sms-header">
              <div className="sms-avatar sms-avatar-govt">🛡</div>
              <div className="sms-contact-info">
                <div className="sms-contact">{t('sms.contact')}</div>
                <div className="sms-contact-sub">{t('sms.contactSub')}</div>
              </div>
              <div className="sms-time">{t('sms.time')}</div>
            </div>
            <div className="sms-body">
              <div className="sms-bubble sms-bubble-govt">
                <span className="sms-alert-tag">{t('sms.alertTag')}</span>
                {t('sms.body')}
                <br /><br />
                {t('sms.body2')}
                <br /><br />
                <span className="sms-ref">Ref: NCM-{new Date().getFullYear()}-STORM</span>
              </div>
            </div>
            <button className="sms-close-btn sa-btn sa-btn--go" onClick={handleSMSClose}>
              {t('sms.acknowledge')}
            </button>
          </div>
        </ModalShell>
      )}

      {/* Radio Broadcast Overlay */}
      {showRadioBroadcast && (
        <ModalShell className="radio-broadcast-overlay" label={t('dialogs.radio')}>
          <div className="radio-broadcast">

            {/* ── Left: broadcast narrative ── */}
            <div className="radio-broadcast-left">
              <div className="radio-icon">📻</div>
              <h3>{t('radioBroadcast.title')}</h3>
              <div className="broadcast-content">
                <p className="broadcast-static">{t('radioBroadcast.static')}</p>
                <p>{t('radioBroadcast.line1')}</p>
                <p>{t('radioBroadcast.line2')}</p>
                <p>{t('radioBroadcast.line3')}</p>
                <p className="broadcast-static">{t('radioBroadcast.static')}</p>
              </div>
            </div>

            {/* ── Right: emergency numbers reference ── */}
            <div className="radio-broadcast-right">
              <h4 className="broadcast-numbers-title">{t('radioBroadcast.numbersTitle')}</h4>
              <div className="broadcast-number-item">
                <span className="broadcast-number">112</span>
                <span className="broadcast-number-desc">{t('radioBroadcast.number112')}</span>
              </div>
              <div className="broadcast-number-item">
                <span className="broadcast-number">1220</span>
                <span className="broadcast-number-desc">{t('radioBroadcast.number1220')}</span>
              </div>
              <div className="broadcast-number-item">
                <span className="broadcast-number">1247</span>
                <span className="broadcast-number-desc">{t('radioBroadcast.number1247')}</span>
              </div>
              <div className="broadcast-number-item">
                <span className="broadcast-number">1343</span>
                <span className="broadcast-number-desc">{t('radioBroadcast.number1343')}</span>
              </div>
              <WriteCue delay={250} onClick={() => notebook?.open('numbers', { reference: 'radio' })} action={t('radioBroadcast.openNotebook')}>{t('radioBroadcast.hint')}</WriteCue>
            </div>

            {/* ── Button spans full width ── */}
            <button className="broadcast-close-btn sa-btn sa-btn--go" onClick={handleRadioBroadcastClose}>
              {t('radioBroadcast.continue')}
            </button>

          </div>
        </ModalShell>
      )}

      {/* Water Calculation Quiz */}
      {showWaterCalc && (
        <WaterCalculation
          familySize={household.size}
          awayFlatCost={GO_CHECK_TASKS.water.flatCost}
          awayMinSeconds={GO_CHECK_TASKS.water.minAway}
          onAwayTime={handleWaterAwayTime}
          onClose={handleWaterCalcClose}
          onCancel={handleWaterCalcCancel}
        />
      )}

      {/* Store Overlay */}
      {showStore && (
        <StoreOverlay
          shopWaterAmount={Math.max(0, (gameVars.water_target || 0) - (gameVars.water_collected || 0))}
          lateTrip={isLateTrip(gameVars)}
          shoppingGaps={pantryResult.gaps}
          shopVars={gameVars}
          onClose={handleStoreClose}
          onCancel={handleStoreCancel}
          onTimeCostChange={setLiveStoreCost}
        />
      )}

      {/* Outcome Screen Overlay */}
      {showOutcomeScreen && (
        <OutcomeScreen
          endingType={gameVars.ending_type}
          household={household}
          prepTotal={gameVars.total_prep || 0}
          medsKnown={!!(gameVars.med_card || gameVars.med_organized)}
          onContinue={handleOutcomeScreenClose}
        />
      )}

      {/* Breaking News Overlay (disabled — keeping only official SMS) */}
      {/* {showBreakingNews && (
        <BreakingNews onContinue={handleBreakingNewsClose} />
      )} */}

      {/* Sleep Fade Overlay */}
      {showSleepFade && (
        <div
          className={`sleep-fade-overlay${sleepFadingOut ? ' sleep-fade-out' : ''}`}
          onAnimationEnd={sleepFadingOut ? () => { setShowSleepFade(false); setSleepFadingOut(false); } : undefined}
        />
      )}

      {/* Storm Arrival Overlay */}
      {showStormArrival && (
        <StormArrival onDismiss={() => {
          setShowStormArrival(false);
          if (showSleepFade) setSleepFadingOut(true);
        }} />
      )}

      {/* Post-game self-rating — before the ending, so scores can't sway it */}
      {showPostRating && <PostRating onDone={handlePostRatingDone} />}

      {/* Ending Screen Overlay */}
      {showEndingScreen && (
        <EndingScreen
          gameVars={gameVars}
          endingType={gameVars.ending_type}
          household={household}
          callScore={callScore}
          onPlayAgain={onReturnToMenu}
        />
      )}

      {/* Family Setup Overlay */}
      {showFamilySetup && (
        <FamilySetup onClose={handleFamilySetupClose} />
      )}

      {/* Go-Check Overlay — real-time gate in front of every physical check */}
      {goCheckTask && (
        <GoCheck
          task={goCheckTask}
          flatCost={GO_CHECK_TASKS[goCheckTask]?.flatCost ?? 10}
          minAwaySeconds={GO_CHECK_TASKS[goCheckTask]?.minAway}
          onBack={(m) => { walkedRef.current[goCheckTask] = { minutes: m, skipped: false }; setCheckSkipped(false); applyGoCheckCost(m); }}
          onSkip={(m) => { walkedRef.current[goCheckTask] = { minutes: m, skipped: true }; setCheckSkipped(true); applyGoCheckCost(m); }}
        />
      )}

      {/* Pantry Check Overlay */}
      {showPantryCheck && (
        <PantryCheck
          household={household}
          estimate={checkSkipped}
          onClose={handlePantryClose}
          onCancel={handleBack}
        />
      )}

      {/* Home Setup Overlay */}
      {showHomeSetup && (
        <HomeSetup
          estimate={checkSkipped}
          onClose={handleHomeSetupClose}
          onCancel={handleBack}
        />
      )}

      {/* Light Audit Overlay */}
      {showLightAudit && (
        <LightAudit
          onClose={handleLightAuditClose}
          onCancel={handleBack}
        />
      )}

      {/* Crisis-night flashlight search */}
      {showFlashlightSearch && (
        <FlashlightSearch
          // A set-out headlamp or lantern counts too; the best known spot wins
          hasFlashlight={!!(gameVars.light_flashlight || gameVars.light_headlamp || gameVars.light_lantern)}
          knownSpot={(() => {
            const spot = Math.max(gameVars.light_flashlight ? (gameVars.flashlight_spot ?? -1) : -1, gameVars.backup_spot ?? -1);
            return spot === 2 ? 'bedside' : spot === 1 ? 'hallway' : 'none';
          })()}
          onClose={handleFlashlightSearchClose}
        />
      )}

      {/* Information "Signal vs Noise" rumor game */}
      {showRumorSort && (
        <RumorSort onClose={handleRumorSortClose} onCancel={handleBack} />
      )}

      {/* Medication "Medicine cabinet check" mini-game */}
      {showCabinetCheck && (
        <CabinetCheck household={household} onClose={handleCabinetCheckClose} onCancel={handleBack} />
      )}

      {showAccount && <Account onClose={() => setShowAccount(false)} />}
    </div>
  );
}

export default InkStory;
