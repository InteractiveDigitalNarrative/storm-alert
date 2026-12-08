// App.jsx - Main application component

import { useState, useEffect, useRef } from 'react';
import Menu from './components/Menu.jsx';
import InkStory, { SAVE_KEY } from './components/InkStory.jsx';
import LoadingScreen from './components/LoadingScreen.jsx';
import LanguageSelect from './components/LanguageSelect.jsx';
import Demography from './components/Demography.jsx';
import Consent from './components/Consent.jsx';
import { LoginNote } from './components/Account.jsx';
import { getConsent, saveProfile, isSurveyDone, markSurveyDone, rememberAdult, takeLoginRedirect } from './lib/data';
import { readProfile, recordProgress } from './lib/platform';
import { AudioProvider, useAudioContext } from './context/AudioContext.jsx';
import { LanguageProvider, useLanguage } from './context/LanguageContext.jsx';
import { NotebookProvider, useNotebook } from './context/NotebookContext.jsx';
import Notebook from './components/Notebook.jsx';
import NotebookButton from './components/NotebookButton.jsx';
import './App.css';

function AppContent() {
  const { setLanguage } = useLanguage();
  // Library profile: skip the language picker when the language is already known.
  // The consent question still follows (see the effect after handleLanguageSelect).
  const [profile] = useState(readProfile);
  const [currentScreen, setCurrentScreen] = useState(profile.language ? 'starting' : 'language');
  const [hasSavedGame, setHasSavedGame] = useState(false);
  const [resume, setResume] = useState(false);
  // Opened from a login link? Show the note once over the first screen.
  const [loginNote, setLoginNote] = useState(takeLoginRedirect);

  const { playAmbient } = useAudioContext();
  const { clear: clearNotebook } = useNotebook();

  // DEV: ?scene=<key> skips the intro UI and drops straight into the game,
  // where InkStory jumps to the matching slice (see DEV_SCENES in InkStory).
  // Optional ?lang=et. Dev build only.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.get('scene')) return;
    setLanguage(params.get('lang') === 'et' ? 'et' : 'en');
    setCurrentScreen('game');
  }, [setLanguage]);

  // Play menu ambient whenever we return to the menu (user has already interacted by then)
  useEffect(() => {
    if (currentScreen === 'menu') {
      playAmbient('menu');
    }
  }, [currentScreen, playAmbient]);

  // Whether an in-progress save exists — refreshed each time we head to the menu.
  const refreshSavedGame = () => {
    try {
      setHasSavedGame(!!localStorage.getItem(SAVE_KEY));
    } catch {
      setHasSavedGame(false);
    }
  };

  // Consent is asked once per consent version, the survey once per player.
  // No consent → straight to the game (no data, so no survey either).
  const afterConsent = (given) =>
    setCurrentScreen(given && !isSurveyDone() ? 'demography' : 'loading');

  const handleLanguageSelect = async (lang) => {
    setLanguage(lang);
    // Server unreachable or busy → ask again rather than leave the player stuck
    const consent = await getConsent().catch(() => null);
    if (!consent) setCurrentScreen('consent');
    else afterConsent(consent.given);
  };

  // Language already known from the library: continue exactly as if it was picked
  const profileLanguageHandled = useRef(false);
  useEffect(() => {
    if (!profile.language || profileLanguageHandled.current) return;
    if (import.meta.env.DEV && new URLSearchParams(window.location.search).get('scene')) return;
    profileLanguageHandled.current = true;
    // The language itself is already set by LanguageProvider from the profile
    getConsent().catch(() => null).then((consent) => {
      if (!consent) setCurrentScreen('consent');
      else afterConsent(consent.given);
    });
  });

  const handleConsentDone = (given) => afterConsent(given);

  // Adult or not, from an age bracket; null = unknown.
  const adultFrom = (age) => (age ? age !== 'under_18' : null);

  // Saved only with consent (the data layer checks); never blocks the game.
  // The age answer also decides, on this device, whether accounts are offered.
  const handleDemographySubmit = (data) => {
    saveProfile(data).catch(() => {});
    rememberAdult(adultFrom(data.age));
    markSurveyDone();
    setCurrentScreen('loading');
  };

  const handleDemographySkip = () => {
    rememberAdult(adultFrom(profile.age)); // library profile, if any
    markSurveyDone();
    setCurrentScreen('loading');
  };

  // Loading screen "ENTER" click — first user gesture, safe to start audio
  const handleEnter = () => {
    playAmbient('menu');
    refreshSavedGame();
    setCurrentScreen('menu');
  };

  const handleStartGame = () => {
    // New game — discard any in-progress save so it starts clean.
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    clearNotebook();
    recordProgress('start');
    setResume(false);
    setCurrentScreen('game');
  };

  const handleContinueGame = () => {
    // Resume the saved game in the language it was played in.
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      const save = raw ? JSON.parse(raw) : null;
      if (save?.lang) setLanguage(save.lang);
    } catch { /* ignore — InkStory will fall back to a fresh start */ }
    setResume(true);
    setCurrentScreen('game');
  };

  const handleReturnToMenu = () => {
    refreshSavedGame();
    setCurrentScreen('menu');
  };

  return (
    <div className="App">
      {currentScreen === 'language' && (
        <LanguageSelect onSelect={handleLanguageSelect} />
      )}

      {currentScreen === 'consent' && (
        <Consent onDone={handleConsentDone} />
      )}

      {currentScreen === 'demography' && (
        <Demography
          knownAge={profile.age}
          knownGender={profile.gender}
          onSubmit={handleDemographySubmit}
          onSkip={handleDemographySkip}
        />
      )}

      {currentScreen === 'loading' && (
        <LoadingScreen onEnter={handleEnter} />
      )}

      {currentScreen === 'menu' && (
        <Menu
          onStartGame={handleStartGame}
          onContinueGame={handleContinueGame}
          hasSavedGame={hasSavedGame}
        />
      )}

      {currentScreen === 'game' && (
        <InkStory onReturnToMenu={handleReturnToMenu} resume={resume} />
      )}

      {loginNote && <LoginNote result={loginNote} onClose={() => setLoginNote(null)} />}

      {/* Digital notebook — available on the menu and throughout the game */}
      {/* Notebook: floating button on the menu only; in the game it sits in the top bar */}
      {currentScreen === 'menu' && <NotebookButton />}
      {(currentScreen === 'menu' || currentScreen === 'game') && <Notebook />}

    </div>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AudioProvider>
        <NotebookProvider>
          <AppContent />
        </NotebookProvider>
      </AudioProvider>
    </LanguageProvider>
  );
}

export default App;
