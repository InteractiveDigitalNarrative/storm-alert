import { useEffect, useState } from 'react';
import './Account.css';
import ModalShell from './ui/ModalShell';
import { useTranslation } from '../hooks/useTranslation';
import { useAudioContext } from '../context/AudioContext';
import { useLanguage } from '../context/LanguageContext';
import { getAccount, getConsent, setConsent } from '../lib/data';
import { ConsentText } from './Consent';

// "Your data", opened from the menu, for every player. Shows their consent
// answer, the consent text again (read-only), and lets them change the answer.
// Stopping = deleting: a "no" wipes everything saved, account and email
// included (setConsent). Both changes restart the game so every screen
// starts from the new answer.
function YourData({ onClose }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { playSfx } = useAudioContext();
  const [consent, setConsentState] = useState(undefined); // undefined = loading
  const [hasAccount, setHasAccount] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    getConsent()
      .then((c) => live && setConsentState(c))
      .catch(() => live && setConsentState(null));
    getAccount()
      .then((a) => live && setHasAccount(!!a && !a.guest))
      .catch(() => {});
    return () => { live = false; };
  }, []);

  const close = () => {
    playSfx('close');
    onClose();
  };

  const change = async (given) => {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await setConsent(given);
      window.location.reload();
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  const date = (iso) => {
    try { return new Date(iso).toLocaleDateString(language === 'et' ? 'et-EE' : 'en-GB'); } catch { return ''; }
  };

  let status;
  if (consent === undefined) status = t('account.loading');
  else if (!consent) status = t('yourData.statusNone');
  else status = t(consent.given ? 'yourData.statusYes' : 'yourData.statusNo', { date: date(consent.at) });

  let actions = null;
  if (consent?.given && confirming) {
    actions = (
      <>
        <p className="account-question">{t('yourData.confirm')}</p>
        {hasAccount && <p className="account-note">{t('yourData.confirmAccount')}</p>}
        <div className="account-actions">
          <button className="sa-btn sa-btn--line" type="button" onClick={() => setConfirming(false)} disabled={busy}>
            {t('yourData.cancel')}
          </button>
          <button className="sa-btn sa-btn--go" type="button" onClick={() => change(false)} disabled={busy}>
            {t('yourData.delete')}
          </button>
        </div>
      </>
    );
  } else if (consent?.given) {
    actions = (
      <button className="sa-btn sa-btn--line" type="button" onClick={() => setConfirming(true)}>
        {t('yourData.stop')}
      </button>
    );
  } else if (consent !== undefined) {
    actions = (
      <button className="sa-btn sa-btn--line" type="button" onClick={() => change(true)} disabled={busy}>
        {t('yourData.start')}
      </button>
    );
  }

  return (
    <ModalShell className="modal account-modal" label={t('yourData.title')} onEscape={close}>
      <div className="modal-content account-content">
        <button type="button" className="close-modal" onClick={close} aria-label={t('settings.close')}><span aria-hidden="true">&times;</span></button>
        <h2>{t('yourData.title')}</h2>
        <p className="account-text">{status}</p>

        <details className="your-data-text">
          <summary>{t('yourData.readText')}</summary>
          <div className="your-data-consent">
            <ConsentText />
          </div>
        </details>

        {actions}
        {error && <p className="account-error" role="alert">{t('account.errorGeneric')}</p>}
      </div>
    </ModalShell>
  );
}

export default YourData;
