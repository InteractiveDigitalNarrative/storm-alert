import { useEffect, useState } from 'react';
import './Account.css';
import ModalShell from './ui/ModalShell';
import { useTranslation } from '../hooks/useTranslation';
import { useAudioContext } from '../context/AudioContext';
import { getAccount, isAdult, isValidEmail, linkEmail, onAccountChange, rememberAdult, signInWithEmail, signOut } from '../lib/data';
import { DATA_CONFIG } from '../lib/data/config';

// Supabase error codes → our own messages. Anything else = generic error.
const ERROR_KEYS = {
  email_exists: 'account.errorExists',
  over_email_send_rate_limit: 'account.errorRateLimit',
  otp_disabled: 'account.errorNoAccount',
  user_not_found: 'account.errorNoAccount',
  email_address_invalid: 'account.errorInvalid',
};

// Where to start: the survey already told us adult or not. Only when that is
// unknown (survey skipped) does this screen ask.
function firstStep() {
  const adult = isAdult();
  if (adult === true) return 'email';
  if (adult === false) return 'under18';
  return 'age';
}

// Optional account, opened from the menu, or offered once after the results
// (`offer`). Guests can always keep playing.
// Steps: [offer] → [age, only if unknown] → email (new account or sign in) →
// "check your inbox". Under 18: guest only, no email is ever asked for
// (DATA_CONFIG.login). Only "adult or not" is kept, on this device.
function Account({ onClose, offer = false }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();
  const [account, setAccount] = useState(undefined); // undefined = loading
  const [step, setStep] = useState(offer ? 'offer' : firstStep); // offer | age | under18 | email | sent
  const [mode, setMode] = useState('link');          // link = new account, signin = existing
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Re-read on every login change: a link opened in another tab signs in
  // there, and this window should show it without a reload.
  useEffect(() => {
    let live = true;
    const load = () => getAccount()
      .then((a) => live && setAccount(a))
      .catch(() => live && setAccount(null));
    load();
    const stop = onAccountChange(load);
    return () => { live = false; stop(); };
  }, []);

  const close = () => {
    playSfx('close');
    onClose();
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!isValidEmail(email)) {
      setError('account.errorInvalid');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (mode === 'link') await linkEmail(email);
      else await signInWithEmail(email);
      setStep('sent');
    } catch (err) {
      const key = ERROR_KEYS[err?.code] || 'account.errorGeneric';
      setError(key);
      if (err?.code === 'email_exists') setMode('signin');
    } finally {
      setBusy(false);
    }
  };

  // Signing out starts the game over as a new guest, who is asked for
  // consent again.
  const handleSignOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
      window.location.reload();
    } catch {
      setError('account.errorGeneric');
      setBusy(false);
    }
  };

  const answerAge = (adult) => {
    rememberAdult(adult);
    setStep(adult ? 'email' : 'under18');
  };

  const switchMode = () => {
    setMode(mode === 'link' ? 'signin' : 'link');
    setError(null);
  };

  let body;
  if (account === undefined) {
    body = <p className="account-text">{t('account.loading')}</p>;
  } else if (account && !account.guest) {
    body = (
      <>
        <p className="account-text">{t('account.signedInAs', { email: account.email })}</p>
        <button className="sa-btn sa-btn--line" type="button" onClick={handleSignOut} disabled={busy}>
          {t('account.signOut')}
        </button>
      </>
    );
  } else if (step === 'offer') {
    body = (
      <>
        <p className="account-text">{t('account.offer')}</p>
        <p className="account-note-plain">{t('account.offerGuest')}</p>
        <div className="account-actions">
          <button className="sa-btn sa-btn--line" type="button" onClick={close}>
            {t('account.notNow')}
          </button>
          {/* Same weight as "Not now": no nudging, as on the consent screen */}
          <button className="sa-btn sa-btn--line" type="button" onClick={() => setStep(firstStep())}>
            {t('account.addEmail')}
          </button>
        </div>
      </>
    );
  } else if (step === 'age') {
    body = (
      <>
        <p className="account-text">{t('account.intro')}</p>
        {account?.pendingEmail && (
          <p className="account-note">{t('account.pending', { email: account.pendingEmail })}</p>
        )}
        <p className="account-question">
          {t('account.ageQuestion', { age: DATA_CONFIG.login.accountMinAge })}
        </p>
        <div className="account-actions">
          <button className="sa-btn sa-btn--line" type="button" onClick={() => answerAge(false)}>
            {t('account.no')}
          </button>
          <button className="sa-btn sa-btn--line" type="button" onClick={() => answerAge(true)}>
            {t('account.yes')}
          </button>
        </div>
      </>
    );
  } else if (step === 'under18') {
    body = (
      <>
        <p className="account-text">{t('account.under18')}</p>
        <button className="sa-btn sa-btn--go" type="button" onClick={close}>
          {t('account.close')}
        </button>
      </>
    );
  } else if (step === 'email') {
    body = (
      <form onSubmit={submit} noValidate>
        <p className="account-text">
          {t(mode === 'link' ? 'account.linkIntro' : 'account.signInIntro')}
        </p>
        <label className="account-label" htmlFor="account-email">{t('account.emailLabel')}</label>
        <input
          id="account-email"
          className="account-input"
          type="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {error && <p className="account-error" role="alert">{t(error)}</p>}
        <button className="sa-btn sa-btn--go" type="submit" disabled={busy}>
          {t('account.sendLink')}
        </button>
        <button className="account-switch" type="button" onClick={switchMode}>
          {t(mode === 'link' ? 'account.haveAccount' : 'account.newAccount')}
        </button>
      </form>
    );
  } else {
    body = (
      <>
        <p className="account-text">{t('account.sent', { email: email.trim() })}</p>
        <button className="sa-btn sa-btn--go" type="button" onClick={close}>
          {t('account.close')}
        </button>
      </>
    );
  }

  return (
    <ModalShell className="modal account-modal" label={t('account.title')} onEscape={close}>
      <div className="modal-content account-content">
        <button type="button" className="close-modal" onClick={close} aria-label={t('settings.close')}><span aria-hidden="true">&times;</span></button>
        <h2>{t('account.title')}</h2>
        {body}
        {error && step !== 'email' && <p className="account-error" role="alert">{t(error)}</p>}
      </div>
    </ModalShell>
  );
}

const NOTE_KEYS = {
  linked: { title: 'account.linkOkTitle', text: 'account.linkOk' },
  signedIn: { title: 'account.signedInTitle', text: 'account.signedInNote' },
  error: { title: 'account.linkErrorTitle', text: 'account.linkError' },
};

// Shown when the game opens from a login link (a new tab): says it worked and
// where the game is, so the fresh start screen does not look like a lost game.
export function LoginNote({ result, onClose }) {
  const { t } = useTranslation();
  return (
    <ModalShell className="modal account-note-modal" label={t(NOTE_KEYS[result].title)} onEscape={onClose}>
      <div className="modal-content account-content">
        <h2>{t(NOTE_KEYS[result].title)}</h2>
        <p className="account-text">{t(NOTE_KEYS[result].text)}</p>
        <button className="sa-btn sa-btn--go" type="button" onClick={onClose}>
          {t('account.ok')}
        </button>
      </div>
    </ModalShell>
  );
}

export default Account;
