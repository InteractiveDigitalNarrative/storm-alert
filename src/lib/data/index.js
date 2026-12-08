// Data layer — the ONLY way game screens save or delete player data.
// Screens call these functions; this file applies the rules in ./config.js
// (consent, allow-listed fields, master switch) and hands clean records to one
// backend adapter. Swapping backends = new adapter, screens untouched.
//
// Every write goes through an on-device queue: saved to localStorage first,
// then sent in order. If sending fails (offline, server down) it stays queued
// and is retried with growing delays — nothing is lost on a reload.

import { DATA_CONFIG } from './config.js';
import { localAdapter } from './localAdapter.js';
import { supabaseAdapter } from './supabaseAdapter.js';
import { CATEGORY_KEYS, RESULT_FLAGS } from '../weakAreas.js';
import { storageKey } from '../storageKey.js';

const ADAPTERS = { local: localAdapter, supabase: supabaseAdapter };

// Master switch off → device-only adapter, whatever `adapter` says.
function pickAdapter() {
  if (!DATA_CONFIG.collectionEnabled) return localAdapter;
  return ADAPTERS[DATA_CONFIG.adapter] || localAdapter;
}

const adapter = pickAdapter();
let loginRedirect = adapter.handleRedirect?.() || null;

// Keep only allow-listed fields holding short primitive values (or null =
// unknown), so free text (names, notes) can never slip into a record.
function clean(kind, data) {
  const allowed = kind === 'payload' ? Object.keys(data || {}) : DATA_CONFIG.fields[kind] || [];
  const out = {};
  for (const key of allowed) {
    const value = data?.[key];
    if (value === null || typeof value === 'number' || typeof value === 'boolean') out[key] = value;
    else if (typeof value === 'string' && value.length <= DATA_CONFIG.maxValueLength) out[key] = value;
  }
  return out;
}

const now = () => new Date().toISOString();

// ── Device-only storage ──────────────────────────────────────────────────
// Stored on this device only, consent or not; never sent to any backend.

const DEVICE_KEYS = {
  surveyDone: 'storm_survey_done',
  lastHousehold: 'storm_last_household',
  playthroughs: 'storm_playthrough_count',
  session: 'storm_current_session',
  queue: 'storm_data_queue',
  adult: 'storm_adult',
  consent: 'storm_consent',
  accountOffered: 'storm_account_offered',
  checklist: 'storm_checklist',
};

function deviceGet(key) {
  try { return JSON.parse(localStorage.getItem(storageKey(key))); } catch { return null; }
}

function deviceSet(key, value) {
  try { localStorage.setItem(storageKey(key), JSON.stringify(value)); } catch { /* ignore */ }
}

function deviceRemove(key) {
  try { localStorage.removeItem(storageKey(key)); } catch { /* ignore */ }
}

// ── Consent ──────────────────────────────────────────────────────────────

// Current consent counts only if given under the current consent version.
// The device's own copy comes first: it is the only record of a "no" (the
// server keeps nothing about people who refuse). Without one, the backend is
// asked, e.g. for an account that just signed in on a new device.
export async function getConsent() {
  const current = (c) => (c && c.version === DATA_CONFIG.consentVersion ? c : null);
  const local = current(deviceGet(DEVICE_KEYS.consent));
  if (local) return local;
  const remote = current(await adapter.getConsent());
  if (remote) deviceSet(DEVICE_KEYS.consent, remote);
  return remote;
}

export async function hasConsent() {
  return !!(await getConsent())?.given;
}

// Record the player's answer (yes or no). A yes is also sent to the backend
// as proof (queued, so it survives being offline). A no is kept on this
// device only, and first wipes everything stored or waiting to be sent (also
// the login, so an account's email goes too) and the home checklist. If that
// wipe fails, it throws and the old answer stands.
export async function setConsent(given) {
  const consent = { version: DATA_CONFIG.consentVersion, given: !!given, at: now() };
  if (given) {
    deviceSet(DEVICE_KEYS.consent, consent);
    enqueue('consent', consent);
    // Said yes in the middle of a game: that game's row was never sent, and
    // every later save of the game points at it. Send it now.
    sendSessionRow();
  } else {
    deviceRemove(DEVICE_KEYS.queue);
    await adapter.deleteAll();
    deviceRemove(DEVICE_KEYS.checklist);
    deviceSet(DEVICE_KEYS.consent, consent);
  }
  return consent;
}

// ── Offline queue ────────────────────────────────────────────────────────

const QUEUE_LIMIT = 2000;       // oldest dropped beyond this — protects storage
const BATCH_SIZE = 50;          // events sent per request
const RETRY_MIN_MS = 5000;
const RETRY_MAX_MS = 5 * 60 * 1000;

let flushing = false;
let retryDelay = RETRY_MIN_MS;
let retryTimer = null;

const readQueue = () => deviceGet(DEVICE_KEYS.queue) || [];
const writeQueue = (q) => deviceSet(DEVICE_KEYS.queue, q.slice(-QUEUE_LIMIT));

function enqueue(op, data) {
  writeQueue([...readQueue(), { op, data }]);
  flush();
}

// Sends one queue item — or a run of consecutive events as one batch.
// Returns how many items were sent.
async function sendNext(queue) {
  const first = queue[0];
  if (first.op === 'event') {
    let n = 0;
    while (n < queue.length && n < BATCH_SIZE && queue[n].op === 'event') n++;
    await adapter.logEvents(queue.slice(0, n).map(item => item.data));
    return n;
  }
  const method = {
    consent: 'saveConsent',
    profile: 'saveProfile',
    household: 'saveHousehold',
    session: 'saveSession',
    result: 'saveResult',
  }[first.op];
  if (method) await adapter[method](first.data);
  else warnDropped(first.op, 1, 'unknown save type');
  return 1; // unknown ops are dropped rather than blocking the queue forever
}

// Send everything queued, in order. Stops at the first failure and retries
// later — unless the server will never accept the item (bad value, missing
// session, refused by the rules), in which case it is dropped so the rest of
// the queue can move.
export async function flush({ keepalive = false } = {}) {
  if (flushing) return;
  flushing = true;
  clearTimeout(retryTimer);
  adapter.setKeepalive?.(keepalive);
  try {
    let queue = readQueue();
    while (queue.length) {
      let sent;
      try {
        sent = await sendNext(queue);
      } catch (err) {
        if (!err?.permanent) throw err;
        sent = dropCount(queue);
        warnDropped(queue[0].op, sent, err.message);
      }
      // Re-read: new items may have been queued while we were sending.
      queue = readQueue().slice(sent);
      writeQueue(queue);
    }
    retryDelay = RETRY_MIN_MS;
  } catch {
    retryTimer = setTimeout(flush, retryDelay);
    retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
  } finally {
    adapter.setKeepalive?.(false);
    flushing = false;
  }
}

// Dev builds only: say in the console when saves are dropped, so a bug
// cannot hide. Logs the save type and the error, never the saved data.
function warnDropped(op, count, reason) {
  if (!import.meta.env.DEV) return;
  console.warn(`[data] dropped ${count} "${op}" save${count === 1 ? '' : 's'}: ${reason}`);
}

// How many items a rejected send covers: a run of events, or one record.
function dropCount(queue) {
  if (queue[0].op !== 'event') return 1;
  let n = 0;
  while (n < queue.length && n < BATCH_SIZE && queue[n].op === 'event') n++;
  return n;
}

export const pendingCount = () => readQueue().length;

// Retry when the connection comes back or the tab is being left. `pagehide`
// also covers a closed tab, where a normal request would be cut off: the
// browser is asked to finish it in the background (keepalive).
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flush());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', () => flush({ keepalive: true }));
  flush(); // anything left over from last visit
}

// ── Device info (coarse only) ────────────────────────────────────────────

// phone / tablet / desktop from screen size + touch — never the user-agent.
export function getDeviceClass() {
  if (typeof window === 'undefined') return null;
  const shortSide = Math.min(window.screen?.width || 0, window.screen?.height || 0);
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  if (shortSide && shortSide < 600) return 'phone';
  if (touch) return 'tablet';
  return 'desktop';
}

// ── Sessions (one per playthrough) ───────────────────────────────────────

const currentSession = () => deviceGet(DEVICE_KEYS.session);

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// New game. The playthrough number counts on this device even without consent,
// so it's still right if the player agrees later.
export async function startSession({ language } = {}) {
  const playthrough = (deviceGet(DEVICE_KEYS.playthroughs) || 0) + 1;
  deviceSet(DEVICE_KEYS.playthroughs, playthrough);
  // The row's details are kept on the device, so they can be sent later if
  // the player only agrees to share in the middle of this game.
  const session = {
    id: randomId(),
    started_ms: Date.now(),
    row: { playthrough, language, device_class: getDeviceClass(), game_version: DATA_CONFIG.gameVersion, started_at: now() },
    sent: false,
  };
  deviceSet(DEVICE_KEYS.session, session);
  if (await hasConsent()) sendSessionRow();
  return currentSession();
}

// Queue the current game's session row once (only called with consent).
function sendSessionRow() {
  const session = currentSession();
  if (!session || session.sent || !session.row) return;
  enqueue('session', { id: session.id, ...clean('session', session.row) });
  deviceSet(DEVICE_KEYS.session, { ...session, sent: true });
}

// Saved game continued. Same playthrough → same session, marked with a
// `resume` event. No session on this device (e.g. data was deleted) → new one.
export async function resumeSession({ language } = {}) {
  if (!currentSession()) return startSession({ language });
  if (await hasConsent()) sendSessionRow();
  await logEvent('resume', 'game');
  return currentSession();
}

// Game reached an ending.
export async function endSession() {
  const session = currentSession();
  if (!session || !(await hasConsent())) return false;
  enqueue('session', { id: session.id, ...clean('session', { ended_at: now(), completed: true }) });
  return true;
}

// ── Records ──────────────────────────────────────────────────────────────

export async function saveProfile(data) {
  if (!(await hasConsent())) return false;
  enqueue('profile', { ...clean('profile', data), at: now() });
  return true;
}

// Per playthrough; family + home answers arrive separately and are merged.
export async function saveHousehold(data) {
  if (!(await hasConsent())) return false;
  enqueue('household', {
    session_id: currentSession()?.id ?? null,
    ...clean('household', data),
    at: now(),
  });
  return true;
}

// `screen` is a short id (overlay name or Ink knot), never display text.
export async function logEvent(type, screen, payload = {}) {
  if (!DATA_CONFIG.events.includes(type)) return false;
  if (!(await hasConsent())) return false;
  const session = currentSession();
  enqueue('event', {
    session_id: session?.id ?? null,
    type,
    screen: String(screen || '').slice(0, DATA_CONFIG.maxValueLength),
    payload: clean('payload', payload),
    at: now(),
    // Time since the playthrough started — durations per screen come from
    // the gaps between consecutive screen_view events.
    t_ms: session ? Date.now() - session.started_ms : null,
  });
  return true;
}

export async function saveResult(data) {
  if (!(await hasConsent())) return false;
  enqueue('result', {
    session_id: currentSession()?.id ?? null,
    ...clean('result', data),
    at: now(),
  });
  return true;
}

// ── Player-level ─────────────────────────────────────────────────────────

export async function getUserId() {
  return adapter.getUserId();
}

export async function exportMyData() {
  return adapter.exportAll();
}

// "Delete my data": removes everything, including the consent record, the
// queue and the device-only conveniences (survey asked again, no pre-fill).
// Backend first: if that fails it throws and nothing is removed here.
export async function deleteMyData() {
  await adapter.deleteAll();
  for (const key of Object.values(DEVICE_KEYS)) deviceRemove(key);
}

// ── Optional account ─────────────────────────────────────────────────────
// Only backends with a login offer accounts; the local adapter does not, so
// the live game (master switch off) never shows the account screen. Under
// `accountMinAge`: no offer, no email.

export const accountsAvailable = typeof adapter.linkEmail === 'function';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const isValidEmail = (email) =>
  typeof email === 'string' && email.length <= 254 && EMAIL_RE.test(email.trim());

// Login links bring the player back to the game's start page.
const redirectUrl = () =>
  typeof window === 'undefined' ? undefined : window.location.origin + (import.meta.env?.BASE_URL || '/');

export async function getAccount() {
  return accountsAvailable ? adapter.getAccount() : null;
}

// Did this page open from a login link? 'linked' | 'signedIn' | 'error' |
// null. Answers once.
export function takeLoginRedirect() {
  const result = loginRedirect;
  loginRedirect = null;
  return result;
}

// Another player signed in (e.g. via a sign-in link opened in another tab):
// what is queued and the current playthrough belong to the previous one, so
// they are dropped rather than sent under the wrong player.
if (accountsAvailable && adapter.onAccountChange) {
  adapter.onAccountChange(({ switched }) => {
    if (!switched) return;
    deviceRemove(DEVICE_KEYS.queue);
    deviceRemove(DEVICE_KEYS.session);
    deviceRemove(DEVICE_KEYS.consent); // the new player's own answer is on the server
  });
}

// cb() whenever the login changes, also from another tab. Returns unsubscribe.
export function onAccountChange(cb) {
  return adapter.onAccountChange ? adapter.onAccountChange(cb) : () => {};
}

// Whether to show the Account entry (menu, in-game button).
export async function canUseAccount() {
  if (!accountsAvailable || isAdult() === false) return false;
  return hasConsent();
}

// Age is asked once, in the survey. Only "adult or not" is kept, on this
// device: true / false / null (unknown, e.g. survey skipped → the account
// screen asks instead).
export function isAdult() {
  const v = deviceGet(DEVICE_KEYS.adult);
  return typeof v === 'boolean' ? v : null;
}
export function rememberAdult(adult) {
  if (typeof adult === 'boolean') deviceSet(DEVICE_KEYS.adult, adult);
}

// One-time account offer after the results: adults who share data and have
// no account yet. Offered once per device, whatever the answer.
export async function shouldOfferAccount() {
  if (!accountsAvailable || isAdult() !== true) return false;
  if (deviceGet(DEVICE_KEYS.accountOffered)) return false;
  if (!(await hasConsent())) return false;
  const account = await getAccount();
  return !account || account.guest;
}
export const markAccountOffered = () => deviceSet(DEVICE_KEYS.accountOffered, true);

// Turn this guest into an account. Asks for consent first: without it nothing
// is saved, so there is nothing for an account to keep.
export async function linkEmail(email) {
  if (!accountsAvailable || !(await hasConsent())) return false;
  await adapter.linkEmail(email.trim(), redirectUrl());
  return true;
}

export async function signInWithEmail(email) {
  if (!accountsAvailable) return false;
  await adapter.signInWithEmail(email.trim(), redirectUrl());
  return true;
}

// Send what is waiting first: it belongs to the account being left. Whatever
// could not be sent is dropped, so it never lands on the next player.
export async function signOut() {
  if (!accountsAvailable) return;
  await flush();
  deviceRemove(DEVICE_KEYS.queue);
  deviceRemove(DEVICE_KEYS.session);
  deviceRemove(DEVICE_KEYS.consent); // next guest is asked again
  await adapter.signOut();
}

// ── Device-only conveniences ─────────────────────────────────────────────

// Survey is asked once per player (answered or skipped) — a repeat "before"
// rating would no longer be a true baseline.
export const isSurveyDone = () => !!deviceGet(DEVICE_KEYS.surveyDone);
export const markSurveyDone = () => deviceSet(DEVICE_KEYS.surveyDone, true);

// Last household setup, to pre-fill the next playthrough. May hold the
// relative's typed name — which is why it lives here and not in the adapter.
export function getLastHousehold() {
  const extras = deviceGet(DEVICE_KEYS.lastHousehold);
  return Array.isArray(extras) ? extras : null;
}
export const setLastHousehold = (extras) => deviceSet(DEVICE_KEYS.lastHousehold, extras);

// "My checklist": the latest game's supply levels, for the menu. A tick
// survives a new game only if that area's level (so its advice) is unchanged.
export const getChecklist = () => deviceGet(DEVICE_KEYS.checklist);

export function saveChecklist(gameVars, household) {
  const old = getChecklist();
  const levels = {};
  const ticks = {};
  for (const flag of RESULT_FLAGS) levels[flag] = !!gameVars?.[flag];
  for (const { key } of CATEGORY_KEYS) {
    levels[key] = gameVars?.[key] || 0;
    if (old?.ticks?.[key] && old.levels?.[key] === levels[key]) ticks[key] = true;
  }
  deviceSet(DEVICE_KEYS.checklist, {
    levels,
    household: { size: household?.size || 1, hasElderly: !!household?.hasElderly },
    at: now(),
    ticks,
  });
}

export function setChecklistTick(key, on) {
  const list = getChecklist();
  if (!list) return;
  deviceSet(DEVICE_KEYS.checklist, { ...list, ticks: { ...list.ticks, [key]: !!on } });
}

export const backendName = adapter.name;
