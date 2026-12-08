import { useState } from 'react';
import './Consent.css';
import { SheetFrame } from './ui/EntryFrame';
import { useTranslation } from '../hooks/useTranslation';
import { setConsent } from '../lib/data';
import { DATA_CONFIG } from '../lib/data/config';


// The consent text itself: also shown, read-only, on the "Your data" screen so
// players can re-read what they answered.
export function ConsentText() {
  const { t } = useTranslation();
  const list = (key) => (
    <ul className="consent-list">
      {(t(key) || []).map((item) => <li key={item}>{item}</li>)}
    </ul>
  );

  return (
    <>
      <p className="consent-intro">{t('consent.intro')}</p>

      <div className="consent-columns">
        <div className="consent-section">
          <h2 className="consent-label">{t('consent.collectLabel')}</h2>
          {list('consent.collect')}
        </div>

        <div className="consent-section">
          <h2 className="consent-label">{t('consent.neverLabel')}</h2>
          {list('consent.never')}
        </div>
      </div>

      <details className="consent-more">
        <summary>{t('consent.moreLabel')}</summary>
        {list('consent.more')}
      </details>

      {DATA_CONFIG.privacyNoticeUrl && (
        <a
          className="consent-link"
          href={DATA_CONFIG.privacyNoticeUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('consent.fullNotice')}
        </a>
      )}
    </>
  );
}

// Consent screen: shown after language select, before the survey. Yes and No
// are equally prominent (no nudging); either way the game stays fully playable.
function Consent({ onDone }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const answer = async (given) => {
    if (busy) return;
    setBusy(true);
    try {
      await setConsent(given);
    } finally {
      onDone(given);
    }
  };

  return (
    <SheetFrame
      photo="storm-cabin"
      title={<h1 className="sa-entry__title">{t('consent.title')}</h1>}
      actions={
        <>
          <p className="sa-note">{t('consent.optional')}</p>
          <div className="sa-btn-pair">
            <button className="sa-btn sa-btn--line" type="button" onClick={() => answer(false)} disabled={busy}>
              {t('consent.no')}
            </button>
            <button className="sa-btn sa-btn--line" type="button" onClick={() => answer(true)} disabled={busy}>
              {t('consent.yes')}
            </button>
          </div>
        </>
      }
    >
      <ConsentText />
    </SheetFrame>
  );
}

export default Consent;
