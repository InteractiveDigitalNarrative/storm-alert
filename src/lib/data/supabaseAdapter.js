// Supabase adapter. Same methods as localAdapter, but rows go to the database.
// index.js is the only caller. Saves throw on failure so the queue retries;
// errors the server will never accept are thrown as PermanentError instead, and
// the queue drops those items rather than getting stuck on them.

import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env?.VITE_SUPABASE_URL;
const KEY = import.meta.env?.VITE_SUPABASE_ANON_KEY;

// Thrown for rows the server rejects for good: wrong value, missing session,
// policy refusal. Retrying cannot help.
export class PermanentError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PermanentError';
    this.permanent = true;
  }
}

// Postgres codes that mean "this row will never be accepted".
const PERMANENT_CODES = new Set([
  '22P02', // bad input syntax
  '23502', // not-null violation
  '23503', // foreign key: the session or player is missing
  '23514', // check constraint: value not on the allowed list
  '42501', // row level security refused it
  '42703', // column does not exist
]);

function raise(error) {
  if (!error) return;
  const permanent = PERMANENT_CODES.has(error.code) || String(error.code || '').startsWith('PGRST');
  if (permanent) throw new PermanentError(`${error.code} ${error.message}`);
  throw new Error(error.message || 'request failed');
}

// On a closing tab a normal request is cut off. `keepalive` asks the browser
// to finish it anyway. It is only allowed for small bodies, so it is used for
// the final flush, not everywhere.
let keepalive = false;

// The player id is the id of whoever is signed in. Guests get an anonymous
// login, which is a real account with no email attached.
let userIdPromise = null;
let knownUserId = null;
const accountListeners = new Set();

let client = null;
function db() {
  if (!client) {
    if (!URL || !KEY) throw new Error('Supabase URL or key missing');
    client = createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
      global: {
        fetch: (input, init = {}) => fetch(input, keepalive ? { ...init, keepalive: true } : init),
      },
    });
    // Logins made in another tab of this browser (e.g. a sign-in link) arrive
    // here too. A different player → forget the cached id, tell listeners.
    client.auth.onAuthStateChange((event, session) => {
      const id = session?.user?.id || null;
      const switched = !!knownUserId && id !== knownUserId;
      if (id) knownUserId = id;
      if (switched) userIdPromise = null;
      for (const fn of accountListeners) fn({ event, switched });
    });
  }
  return client;
}

async function userId() {
  const supabase = db();
  const { data: existing } = await supabase.auth.getUser();
  if (existing?.user?.id) return (knownUserId = existing.user.id);

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw new Error(error.message);
  const id = data.user.id;
  knownUserId = id;

  // Every other table points at players, so make sure the row is there.
  const { error: rowError } = await supabase.from('players').insert({ id });
  if (rowError && rowError.code !== '23505') raise(rowError); // 23505 = already there
  return id;
}

export const supabaseAdapter = {
  name: 'supabase',

  setKeepalive(on) {
    keepalive = !!on;
  },

  async getUserId() {
    userIdPromise = userIdPromise || userId().catch((e) => {
      userIdPromise = null;
      throw e;
    });
    return userIdPromise;
  },

  // Is anyone logged in on this device (guest or account)? Never creates one.
  async hasLogin() {
    const { data } = await db().auth.getSession();
    return !!data?.session;
  },

  // The latest answer wins. Only asked when the device has no answer of its
  // own (e.g. an account signing in on a new device), and only for someone
  // already logged in: a first-time visitor gets no login just for asking.
  async getConsent() {
    if (!(await this.hasLogin())) return null;
    const player_id = await this.getUserId();
    const { data, error } = await db()
      .from('consents')
      .select('version, given, given_at')
      .eq('player_id', player_id)
      .order('given_at', { ascending: false })
      .limit(1);
    raise(error);
    const row = data?.[0];
    return row ? { version: row.version, given: row.given, at: row.given_at } : null;
  },

  async saveConsent(consent) {
    const player_id = await this.getUserId();
    const { error } = await db().from('consents').insert({
      player_id,
      version: consent.version,
      given: consent.given,
      given_at: consent.at,
    });
    raise(error);
  },

  async saveProfile({ at, ...profile }) {
    const player_id = await this.getUserId();
    const { error } = await db()
      .from('profiles')
      .upsert({ player_id, created_at: at, ...profile }, { onConflict: 'player_id' });
    raise(error);
  },

  // Start and end of a playthrough arrive as two separate saves.
  async saveSession({ id, ...fields }) {
    const player_id = await this.getUserId();
    // The end of a game carries only ended_at + completed, so it updates the
    // row the start made. An upsert would first try to insert a row with no
    // playthrough, which the database refuses.
    const { error } = await ('playthrough' in fields
      ? db().from('sessions').upsert({ id, player_id, ...fields }, { onConflict: 'id' })
      : db().from('sessions').update(fields).eq('id', id));
    raise(error);
  },

  // Family answers and home answers also arrive separately.
  async saveHousehold({ session_id, at, ...fields }) {
    if (!session_id) throw new PermanentError('household without a session');
    const player_id = await this.getUserId();
    const { error } = await db()
      .from('households')
      .upsert({ session_id, player_id, updated_at: at, ...fields }, { onConflict: 'session_id' });
    raise(error);
  },

  async logEvents(events) {
    const player_id = await this.getUserId();
    const rows = events
      .filter(e => e.session_id)
      .map(({ at, ...e }) => ({ player_id, ...e, created_at: at }));
    if (!rows.length) return;
    const { error } = await db().from('events').insert(rows);
    raise(error);
  },

  // Written once per playthrough. A retry after a successful send hits the
  // duplicate, which is fine: the row is already there.
  async saveResult({ session_id, at, ...fields }) {
    if (!session_id) throw new PermanentError('result without a session');
    const player_id = await this.getUserId();
    const { error } = await db()
      .from('results')
      .insert({ session_id, player_id, created_at: at, ...fields });
    if (error?.code === '23505') return;
    raise(error);
  },

  // "See my data": every row this player has, straight from the database.
  async exportAll() {
    const player_id = await this.getUserId();
    const tables = ['consents', 'profiles', 'sessions', 'households', 'events', 'results'];
    const out = { user_id: player_id };
    for (const table of tables) {
      const { data, error } = await db().from(table).select('*').eq('player_id', player_id);
      raise(error);
      out[table] = data ?? [];
    }
    return out;
  },

  // "Delete my data": removes the login itself (004_delete_my_data.sql), which
  // takes every row and an account's email with it. Nobody logged in →
  // nothing stored → nothing to do.
  async deleteAll() {
    if (!(await this.hasLogin())) return;
    const { error } = await db().rpc('delete_my_data');
    raise(error);
    // The login no longer exists; forget it here too (before signing out, so
    // this is not mistaken for another player taking over). A new guest is
    // created the next time something is saved.
    userIdPromise = null;
    knownUserId = null;
    await db().auth.signOut({ scope: 'local' });
  },

  // ── Optional account (magic link) ──────────────────────────────────────
  // The email lives only in Supabase's login system, never in our tables.

  // A login link lands back here with the login in the address. Starting the
  // client early lets it read that and tidy the address. Returns 'linked'
  // (guest added an email), 'signedIn' (existing account), 'error' (expired
  // or used link) or null (not a login link).
  handleRedirect() {
    if (typeof window === 'undefined') return null;
    const hash = window.location.hash;
    if (!/access_token|error_description/.test(hash)) return null;
    db();
    if (/error_description/.test(hash)) return 'error';
    return /type=email_change/.test(hash) ? 'linked' : 'signedIn';
  },

  // fn({ event, switched }) on every login change, including other tabs.
  onAccountChange(fn) {
    db();
    accountListeners.add(fn);
    return () => accountListeners.delete(fn);
  },

  // null = no login yet on this device. Never creates a guest.
  async getAccount() {
    const { data } = await db().auth.getUser();
    const user = data?.user;
    if (!user) return null;
    return {
      guest: !!user.is_anonymous && !user.email,
      email: user.email || null,
      pendingEmail: user.new_email || null, // link sent, not clicked yet
    };
  },

  // Guest → account. Same player id, so everything saved so far stays with
  // it. Supabase emails a link; the account is ready once it is clicked.
  async linkEmail(email, redirectTo) {
    await this.getUserId();
    const { error } = await db().auth.updateUser({ email }, { emailRedirectTo: redirectTo });
    if (error) throw error;
  },

  // Existing account, this device. Only emails people who already have one.
  async signInWithEmail(email, redirectTo) {
    const { error } = await db().auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
    });
    if (error) throw error;
  },

  async signOut() {
    const { error } = await db().auth.signOut({ scope: 'local' });
    userIdPromise = null;
    if (error) throw error;
  },
};
