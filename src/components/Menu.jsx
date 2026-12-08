// Menu.jsx - Main menu component for Storm Alert game

import { useEffect, useState } from 'react';
// Menu.css gives the base pop-up frame used by the account, your-data and checklist pop-ups
import './Menu.css';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { isSignedIn } from '../lib/platform';
import { canUseAccount, getChecklist } from '../lib/data';
import { CoverFrame, Lines, EuLogo } from './ui/EntryFrame';
import ModalShell from './ui/ModalShell';
import { Arrow, Chevron, Close } from './ui/icons';
import Account from './Account.jsx';
import YourData from './YourData.jsx';
import MyChecklist from './MyChecklist.jsx';


// STEP 2: COMPONENT FUNCTION
// This component receives 3 props from its parent:
// - onStartGame: function to call when user clicks "Start"
// - onContinueGame: function to call when user clicks "Continue"
// - hasSavedGame: boolean - true if there's a saved game
function Menu({ onStartGame, onContinueGame, hasSavedGame }) {

  const [showAbout, setShowAbout] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [showYourData, setShowYourData] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  // The home checklist exists once a game has been finished on this device
  const [hasChecklist] = useState(() => !!getChecklist());
  // Accounts only when data goes to a database, the player agreed to share it
  // and is not under 18
  const [accountAllowed, setAccountAllowed] = useState(false);
  const { playSfx } = useAudioContext();
  const { t } = useTranslation();

  const handleStartClick = () => {
    playSfx('open');
    onStartGame();
  };

  const handleContinueClick = () => {
    playSfx('open');
    onContinueGame();
  };

  useEffect(() => {
    let live = true;
    canUseAccount().then((yes) => live && setAccountAllowed(yes)).catch(() => {});
    return () => { live = false; };
  }, []);

  const handleAccountClick = () => {
    playSfx('open');
    setShowAccount(true);
  };

  const handleYourDataClick = () => {
    playSfx('open');
    setShowYourData(true);
  };

  const handleAboutClick = () => {
    playSfx('open');
    setShowAbout(true);
  };

  const handleCloseAbout = () => {
    playSfx('close');
    setShowAbout(false);
  };

  const links = [
    hasChecklist && { key: 'checklist', label: t('menu.myChecklist'), onClick: () => { playSfx('open'); setShowChecklist(true); } },
    accountAllowed && { key: 'account', label: t('menu.account'), onClick: handleAccountClick },
    // Everyone: re-read the consent text, change the answer, delete
    { key: 'data', label: t('menu.yourData'), onClick: handleYourDataClick },
    { key: 'about', label: t('menu.about'), onClick: handleAboutClick },
  ].filter(Boolean);

  return (
    <>
      <CoverFrame photo="storm-cabin" className="sa-menu">
        {/* Only players who came through the IDN Library (signed in) see the way back */}
        {isSignedIn() && (
          <a className="sa-link sa-menu__back" href="/">
            <Chevron />{t('menu.backToLibrary')}
          </a>
        )}

        <p className="sa-meta">{t('menu.subtitle')}</p>
        <h1 className="sa-display"><Lines text={t('menu.title')} /></h1>
        <p className="sa-cover__line sa-menu__tagline">{t('menu.tagline')}</p>

        <div className="sa-entry__stack">
          <button type="button" onClick={handleStartClick} className="sa-btn sa-btn--go">
            <span>{t('menu.start')}</span><Arrow />
          </button>
          {hasSavedGame && (
            <button type="button" onClick={handleContinueClick} className="sa-btn sa-btn--line">
              {t('menu.continue')}
            </button>
          )}
        </div>

        <ul className="sa-list sa-menu__links">
          {links.map((link) => (
            <li key={link.key}>
              <button type="button" className="sa-row sa-row--plain" onClick={link.onClick}>
                <span className="sa-row__name">{link.label}</span><Chevron className="sa-row__chev" />
              </button>
            </li>
          ))}
        </ul>
      </CoverFrame>

      {showAccount && <Account onClose={() => setShowAccount(false)} />}
      {showYourData && <YourData onClose={() => setShowYourData(false)} />}
      {showChecklist && <MyChecklist onClose={() => setShowChecklist(false)} />}

      {showAbout && (
        <div className="sa-modal" onClick={(e) => { if (e.target === e.currentTarget) handleCloseAbout(); }}>
          <ModalShell className="sa-dialog" label={t('menu.aboutTitle')} onEscape={handleCloseAbout}>
            <div className="sa-dialog__head">
              <h2>{t('menu.aboutTitle')}</h2>
              <button type="button" className="sa-dialog__close" aria-label={t('notebook.close')} onClick={handleCloseAbout}>
                <Close />
              </button>
            </div>
            <div className="sa-dialog__body">
              <p className="sa-body">{t('menu.aboutP1')}</p>
              <p className="sa-body">{t('menu.aboutP2')}</p>
              <EuLogo />
              <button type="button" className="sa-btn sa-btn--confirm" onClick={handleCloseAbout}>
                {t('menu.gotIt')}
              </button>
            </div>
          </ModalShell>
        </div>
      )}
    </>
  );
}

// STEP 4: EXPORT
// Make this component available to import in other files
export default Menu;
