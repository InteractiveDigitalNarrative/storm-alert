// LoadingScreen.jsx: preloads all audio + images, then goes on to the menu by itself
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { CoverFrame, Lines } from './ui/EntryFrame';

const BASE_URL = import.meta.env.BASE_URL;

const AUDIO_ASSETS = [
  'Sound/Menu.mp3',
  'Sound/PreparationMusic.mp3',
  'Sound/radio_noise_loop.wav',
  'Sound/outro-music.mp3',
  'Sound/wind%20woosh%20loop.ogg',
  'Sound/open.ogg',
  'Sound/close.ogg',
  'Sound/water.wav',
  'Sound/fire.ogg',
  'Sound/rustle.flac',
];

const IMAGE_ASSETS = ['Images/scenes/storm-cabin.jpg', 'Images/scenes/street-night.jpg'];

const TOTAL = AUDIO_ASSETS.length + IMAGE_ASSETS.length;

export default function LoadingScreen({ onEnter }) {
  const { t } = useTranslation();
  const STATUS_LINES = t('loadingScreen.statusLines');
  const [loaded, setLoaded]       = useState(0);
  const [statusIdx, setStatusIdx] = useState(0);

  // Cycle through status lines while loading
  useEffect(() => {
    const id = setInterval(() => {
      setStatusIdx((i) => (i + 1) % STATUS_LINES.length);
    }, 1600);
    return () => clearInterval(id);
  }, [STATUS_LINES.length]);

  useEffect(() => {
    const done = () => setLoaded((n) => n + 1);
    const elements = [];

    AUDIO_ASSETS.forEach((src) => {
      const a = new Audio();
      a.preload = 'auto';
      a.addEventListener('canplay', done, { once: true });
      a.addEventListener('error',   done, { once: true });
      a.src = BASE_URL + src;
      elements.push(a);
    });

    IMAGE_ASSETS.forEach((src) => {
      const img = new Image();
      img.onload  = done;
      img.onerror = done;
      img.src = BASE_URL + src;
      elements.push(img);
    });

    const timeout = setTimeout(() => setLoaded(TOTAL), 10_000);

    return () => {
      clearTimeout(timeout);
      elements.forEach((el) => { if (el instanceof HTMLAudioElement) el.src = ''; });
    };
  }, []);

  const progress = Math.min(100, Math.round((loaded / TOTAL) * 100));
  const ready    = loaded >= TOTAL;

  // Fewer taps (C1): no ENTER button; once everything is loaded, go on by itself
  // after a short moment, so "ready" can still be seen and heard.
  const enterRef = useRef(onEnter);
  useEffect(() => { enterRef.current = onEnter; }, [onEnter]);
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => enterRef.current(), 700);
    return () => clearTimeout(id);
  }, [ready]);

  return (
    <CoverFrame photo="storm-cabin">
      <p className="sa-display"><Lines text={t('loadingScreen.title')} /></p>
      <h1 className="sa-cover__line">{t('loadingScreen.tagline')}</h1>

      <div
        className="sa-timebar sa-loading__bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label={t('loadingScreen.enter')}
      >
        <span style={{ width: `${progress}%` }} />
      </div>
      {/* The changing lines are for the eye only; a screen reader hears just "ready" */}
      <p className="sa-meta sa-loading__status" aria-hidden="true">
        {ready ? t('loadingScreen.ready') : STATUS_LINES[statusIdx]}
      </p>
      <p className="sr-only" aria-live="polite">{ready ? t('loadingScreen.ready') : ''}</p>

      <p className="sa-meta sa-loading__pct" aria-hidden="true">{progress}%</p>
    </CoverFrame>
  );
}
