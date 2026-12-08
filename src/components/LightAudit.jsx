import { useState, useMemo } from 'react';
import './LightAudit.css';
import AreaTile from './AreaTile';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';

const ITEMS = [
  { id: 'flashlight',  emoji: '🔦' },
  { id: 'headlamp',    emoji: '💡' },
  { id: 'lantern',     emoji: '🏮' },
  { id: 'candles',     emoji: '🕯️' },
  { id: 'matches',     emoji: '🔥' },
  { id: 'power_bank',  emoji: '🔌' },
];

function computeResult(toggled) {
  const has = (id) => !!toggled[id];

  const gaps = [];
  if (!has('flashlight')) gaps.push('no_flashlight');
  if (!has('headlamp'))   gaps.push('no_handsfree');
  if (!has('lantern'))    gaps.push('no_area');
  // Candles are useless without a way to light them.
  if (has('candles') && !has('matches')) gaps.push('candles_no_matches');
  if (!has('power_bank')) gaps.push('no_powerbank');

  const tips = [];
  if (has('candles')) tips.push('candle_safety');
  tips.push('battery_rotation');

  return {
    gaps,
    hasFlashlight: has('flashlight'),
    hasHeadlamp:   has('headlamp'),
    hasLantern:    has('lantern'),
    hasCandles:    has('candles'),
    hasMatches:    has('matches'),
    hasPowerBank:  has('power_bank'),
    tips,
  };
}

function LightAudit({ onClose, onCancel }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();
  const dialogRef = useDialog({ onEscape: onCancel });
  const [screen, setScreen] = useState(1);
  const [toggled, setToggled] = useState({});

  const result = useMemo(() => computeResult(toggled), [toggled]);

  const toggle = (id) => {
    playSfx('click');
    setToggled(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const goToSummary = () => {
    playSfx('click');
    setScreen(2);
  };

  const handleDone = () => {
    playSfx('close');
    onClose?.(result);
  };

  // The note strings start with a notebook emoji; the panel carries that meaning itself.
  const noteHtml = (key) => t(key).replace(/^\s*🗒️\s*/u, '');

  return (
    <div className="act-overlay" data-area="light" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('lightAudit.title')}>
      {/* The area's own tile: faceted colour and its icon */}
      <div className="act-art"><AreaTile area="light" className="act-tile" /></div>
      <div className="act-panel">

        {screen === 1 && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.light.label')}</p>
              <h2>{t('lightAudit.title')}</h2>
              <p className="act-subtitle">{t('lightAudit.subtitle')}</p>
            </div>

            <div className="act-say" dangerouslySetInnerHTML={{ __html: noteHtml('lightAudit.realCheckNote') }} />

            <div className="la-items-grid">
              {ITEMS.map(item => {
                const on = !!toggled[item.id];
                return (
                  <button
                    key={item.id}
                    className={`la-item ${on ? 'la-item-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(item.id)}
                  >
                    <span className="la-item-emoji" aria-hidden="true">{item.emoji}</span>
                    <span className="la-item-name">{t(`lightAudit.items.${item.id}`)}</span>
                    {on && <span className="la-item-check" aria-hidden="true">✓</span>}
                  </button>
                );
              })}
            </div>

            <button className="act-go" onClick={goToSummary}>
              {t('lightAudit.continueBtn')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('close'); onCancel?.(); }}>
              {t('lightAudit.backBtn')}
            </button>
          </div>
        )}

        {screen === 2 && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.light.label')}</p>
              <h2>{t('lightAudit.summaryTitle')}</h2>
              <p className="act-subtitle">{t('lightAudit.summarySubtitle')}</p>
            </div>

            <section className="la-summary la-summary-gaps">
              <h3 className="la-summary-heading">{t('lightAudit.gapsTitle')}</h3>
              {result.gaps.length === 0 ? (
                <p className="la-summary-empty">{t('lightAudit.gapsEmpty')}</p>
              ) : (
                <ul className="la-summary-list">
                  {result.gaps.map(id => (
                    <li key={id}>{t(`lightAudit.gapLabels.${id}`)}</li>
                  ))}
                </ul>
              )}
            </section>

            {result.tips.length > 0 && (
              <section className="la-summary la-summary-tips">
                <h3 className="la-summary-heading">{t('lightAudit.tipsTitle')}</h3>
                <ul className="la-summary-list">
                  {result.tips.map(tip => (
                    <li key={tip}>{t(`lightAudit.tipLabels.${tip}`)}</li>
                  ))}
                </ul>
              </section>
            )}

            <button className="act-go" onClick={handleDone}>
              {t('lightAudit.doneBtn')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('click'); setScreen(1); }}>
              {t('lightAudit.editBtn')}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default LightAudit;
