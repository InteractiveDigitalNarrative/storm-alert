// Player display settings, kept on this device only (never sent anywhere).
// Applied as attributes on <html> so every screen and the design tokens follow them.
import { storageKey } from './storageKey';

const KEY = storageKey('storm-alert-prefs');
// Three sizes, each with its own layouts: html[data-text-size="normal|large|largest"].
export const TEXT_SCALES = [1, 1.25, 1.5];
export const TEXT_SIZE_NAMES = ['normal', 'large', 'largest'];

// Older saves had four sizes (1, 1.125, 1.25, 1.5): move them to the nearest of the three.
function nearestScale(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return 1;
  return TEXT_SCALES.reduce((best, s) => (Math.abs(s - n) < Math.abs(best - n) ? s : best), 1);
}
const DEFAULTS = { textScale: 1, contrast: 'normal', calm: false };

export function readPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const prefs = { ...DEFAULTS, ...saved };
    return { ...prefs, textScale: nearestScale(prefs.textScale) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function applyPrefs(prefs = readPrefs()) {
  const root = document.documentElement;
  const scale = nearestScale(prefs.textScale);
  // Scaling the root font size grows every rem-based size (new parts and old screens alike).
  // --text-scale stays 1 here: the tokens multiply rem by it, so setting both would scale twice.
  // (The design preview page sets --text-scale itself instead.)
  root.style.fontSize = `${scale * 100}%`;
  // Layout switches per size live in CSS under this attribute (pixel width rules ignore text size).
  root.dataset.textSize = TEXT_SIZE_NAMES[TEXT_SCALES.indexOf(scale)];
  if (prefs.contrast === 'high') root.dataset.contrast = 'high'; else delete root.dataset.contrast;
  if (prefs.calm) root.dataset.calm = 'on'; else delete root.dataset.calm;
}

export function savePrefs(patch) {
  const next = { ...readPrefs(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: still applies for this visit */ }
  applyPrefs(next);
  return next;
}

// Calm mode also counts as on when the device asks for reduced motion.
export function isCalm(prefs = readPrefs()) {
  return prefs.calm || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
