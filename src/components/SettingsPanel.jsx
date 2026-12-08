import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from '../hooks/useTranslation';
import { readPrefs, savePrefs, TEXT_SCALES } from '../lib/prefs';
import { Close } from './ui/icons';
import './SettingsPanel.css';

export const SETTINGS_ID = 'settings-sheet';

function Switch({ label, on, onToggle, t }) {
  return (
    <button type="button" className="sa-switch" role="switch" aria-checked={on} onClick={onToggle}>
      <span>{label}</span>
      <span className="sa-switch__state" aria-hidden="true">{on ? t('settings.on') : t('settings.off')}</span>
      <span className="sa-switch__track" aria-hidden="true" />
    </button>
  );
}

// Settings that drop down from the top bar. Sound and text animation belong to
// the story; text size, high contrast and calm mode are kept on this device.
// Closes with its own Close button, Escape, a tap outside, or the settings button again.
export default function SettingsPanel({ muted, onToggleMute, textInstant, onToggleText, onClose }) {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState(readPrefs);
  const [top, setTop] = useState(null);
  const sheetRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);
  const update = (patch) => setPrefs(savePrefs(patch));

  // Sit just under the settings button. The top bar grows with the text size
  // and wraps on phones, so measure the button rather than guess.
  useLayoutEffect(() => {
    const place = () => {
      const btn = document.querySelector(`[aria-controls="${SETTINGS_ID}"]`);
      if (btn) setTop(Math.round(btn.getBoundingClientRect().bottom + 4));
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [prefs.textScale]);

  useEffect(() => {
    const opener = document.activeElement;
    sheetRef.current?.querySelector('button')?.focus();
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); } };
    // A tap outside closes; the settings button is left to toggle by itself.
    const onDown = (e) => {
      if (sheetRef.current?.contains(e.target)) return;
      if (e.target.closest?.(`[aria-controls="${SETTINGS_ID}"]`)) return;
      closeRef.current();
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown, true);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, []);

  // Drawn on <body>: the top bar would otherwise clip it. data-keep-active keeps it
  // usable while a pop-up is open.
  return createPortal(
    <div id={SETTINGS_ID} ref={sheetRef} className="settings-sheet" data-keep-active role="group"
         aria-labelledby="settings-title" style={top != null ? { top } : undefined}>
      <div className="settings-head">
        <h2 id="settings-title">{t('dialogs.settings')}</h2>
        <button type="button" className="settings-close" onClick={() => onClose()}>
          <span>{t('settings.close')}</span><Close aria-hidden="true" />
        </button>
      </div>
      <Switch label={t('inkStory.settings.sound')} on={!muted} onToggle={onToggleMute} t={t} />
      <Switch label={t('inkStory.settings.textAnimation')} on={!textInstant} onToggle={onToggleText} t={t} />
      <Switch label={t('settings.calm')} on={prefs.calm} onToggle={() => update({ calm: !prefs.calm })} t={t} />
      <Switch label={t('settings.contrast')} on={prefs.contrast === 'high'} onToggle={() => update({ contrast: prefs.contrast === 'high' ? 'normal' : 'high' })} t={t} />
      <fieldset className="settings-size">
        <legend>{t('settings.textSize')}</legend>
        <div className="sa-choices">
          {TEXT_SCALES.map((scale, i) => (
            <label key={scale} className="sa-choice">
              <input type="radio" name="text-size" checked={prefs.textScale === scale} onChange={() => update({ textScale: scale })} />
              <span style={{ fontSize: `${0.85 + i * 0.18}rem` }}>{t(`settings.sizes.${i}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <p className="settings-note">{t('settings.calmNote')}</p>
    </div>,
    document.body,
  );
}
