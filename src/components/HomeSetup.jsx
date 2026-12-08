import { useState, useMemo } from 'react';
import './HomeSetup.css';
import AreaTile from './AreaTile';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import { Tick } from './ui/icons';

// Building type: a fixed fact about where you live (pick one).
const BUILDINGS = [
  { id: 'apartment', emoji: '🏢' },
  { id: 'detached',  emoji: '🏠' },
  { id: 'terraced',  emoji: '🏘️' },
  { id: 'rural',     emoji: '🏡' },
];

// Heating system: determines what fails in the outage (pick one).
const HEATINGS = [
  { id: 'district', emoji: '♨️' },
  { id: 'electric', emoji: '🔌' },
  { id: 'wood_gas', emoji: '🪵' },
];

// Things you can toggle that are true about the place (some fixable, some not).
const ITEMS = [
  { id: 'old_windows',    emoji: '🪟' },
  { id: 'balcony_door',   emoji: '🚪' },
  { id: 'exposed_layout', emoji: '🌡️' },
  { id: 'exposed_pipes',  emoji: '🧊' },
];

function computeResult(building, heating, toggled) {
  const has = (id) => !!toggled[id];

  // Weak spots you can actually do something about before the storm.
  const weakSpots = [];
  if (has('old_windows'))  weakSpots.push('old_windows');
  if (has('balcony_door')) weakSpots.push('balcony_door');

  // Fixed structural facts you cannot change: only plan around.
  const fixed = [];
  if (building === 'detached') fixed.push('detached');
  if (building === 'rural')    fixed.push('rural');
  if (has('exposed_layout'))   fixed.push('exposed_layout');

  const hasStove = heating === 'wood_gas';
  const highHeatLoss =
    building === 'detached' || building === 'rural' || has('exposed_layout');

  const tips = [];
  if (!hasStove)             tips.push('no_stove_aspirational');
  if (building === 'apartment') tips.push('apartment_neighbors');

  return {
    building,
    heating,
    weakSpots,
    fixed,
    needsPipeInsulation: has('exposed_pipes'),
    highHeatLoss,
    hasStove,
    tips,
  };
}

function HomeSetup({ estimate = false, onClose, onCancel }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();
  const dialogRef = useDialog({ onEscape: onCancel });
  const [screen, setScreen] = useState(1);
  const [building, setBuilding] = useState(null);
  const [heating, setHeating] = useState(null);
  const [toggled, setToggled] = useState({});

  const result = useMemo(
    () => computeResult(building, heating, toggled),
    [building, heating, toggled]
  );

  const canContinue = !!building && !!heating;

  const toggle = (id) => {
    playSfx('click');
    setToggled(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const pick = (setter) => (id) => {
    playSfx('click');
    setter(id);
  };

  const goToSummary = () => {
    if (!canContinue) return;
    playSfx('click');
    setScreen(2);
  };

  const handleDone = () => {
    playSfx('close');
    onClose?.(result);
  };

  // The note string starts with a notebook emoji; the note panel carries that meaning itself.
  const noteHtml = (key) => t(key).replace(/^\s*🗒️\s*/u, '');

  // One tickable cell; the same look for single picks and toggles.
  const cell = (id, emoji, label, on, onClick) => (
    <button
      key={id}
      className={`hs-item ${on ? 'hs-item-on' : ''}`}
      onClick={onClick}
      aria-pressed={on}
    >
      <span className="hs-item-emoji" aria-hidden="true">{emoji}</span>
      <span className="hs-item-name">{label}</span>
      {on && <span className="hs-item-check" aria-hidden="true"><Tick /></span>}
    </button>
  );

  return (
    <div className={`act-overlay hs-overlay${screen === 1 ? ' hs-long' : ''}`} data-area="heat" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('homeSetup.title')}>
      {/* The area's own tile: faceted colour and its icon */}
      <div className="act-art"><AreaTile area="heat" className="act-tile" /></div>
      <div className="act-panel">

        {screen === 1 && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.heat.label')}</p>
              <h2>{t('homeSetup.title')}</h2>
              <p className="act-subtitle">{t('homeSetup.subtitle')}</p>
            </div>

            <div className="act-say" dangerouslySetInnerHTML={{ __html: noteHtml(estimate ? 'homeSetup.realCheckNoteEstimate' : 'homeSetup.realCheckNote') }} />

            <div className="hs-group">
              <p className="hs-group-label">{t('homeSetup.buildingTitle')}</p>
              <div className="hs-items-grid">
                {BUILDINGS.map(item => cell(
                  item.id, item.emoji, t(`homeSetup.buildingTypes.${item.id}`),
                  building === item.id, () => pick(setBuilding)(item.id)
                ))}
              </div>
            </div>

            <div className="hs-group">
              <p className="hs-group-label">{t('homeSetup.heatingTitle')}</p>
              <div className="hs-items-grid">
                {HEATINGS.map(item => cell(
                  item.id, item.emoji, t(`homeSetup.heatingTypes.${item.id}`),
                  heating === item.id, () => pick(setHeating)(item.id)
                ))}
              </div>
            </div>

            <div className="hs-group">
              <p className="hs-group-label">{t('homeSetup.itemsTitle')}</p>
              <div className="hs-items-grid">
                {ITEMS.map(item => cell(
                  item.id, item.emoji, t(`homeSetup.items.${item.id}`),
                  !!toggled[item.id], () => toggle(item.id)
                ))}
              </div>
            </div>

            <button className="act-go" onClick={goToSummary} disabled={!canContinue}>
              {canContinue ? t('homeSetup.continueBtn') : t('homeSetup.continueHint')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('close'); onCancel?.(); }}>
              {t('homeSetup.backBtn')}
            </button>
          </div>
        )}

        {screen === 2 && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.heat.label')}</p>
              <h2>{t('homeSetup.summaryTitle')}</h2>
              <p className="act-subtitle">{t('homeSetup.summarySubtitle')}</p>
            </div>

            {/* Weak spots: the things to fix before the storm */}
            <section className="hs-summary hs-summary-weak">
              <h3 className="hs-summary-heading">{t('homeSetup.weakSpotsTitle')}</h3>
              {result.weakSpots.length === 0 && !result.needsPipeInsulation ? (
                <p className="hs-summary-empty">{t('homeSetup.weakSpotsEmpty')}</p>
              ) : (
                <ul className="hs-summary-list">
                  {result.weakSpots.map(id => (
                    <li key={id}>{t(`homeSetup.weakSpotLabels.${id}`)}</li>
                  ))}
                  {result.needsPipeInsulation && (
                    <li>{t('homeSetup.weakSpotLabels.exposed_pipes')}</li>
                  )}
                </ul>
              )}
            </section>

            {/* Fixed facts: nothing to fix, only to plan around */}
            {result.fixed.length > 0 && (
              <section className="hs-summary hs-summary-fixed">
                <h3 className="hs-summary-heading">{t('homeSetup.fixedTitle')}</h3>
                <ul className="hs-summary-list">
                  {result.fixed.map(id => (
                    <li key={id}>{t(`homeSetup.fixedLabels.${id}`)}</li>
                  ))}
                </ul>
              </section>
            )}

            {result.tips.length > 0 && (
              <section className="hs-summary hs-summary-tips">
                <h3 className="hs-summary-heading">{t('homeSetup.tipsTitle')}</h3>
                <ul className="hs-summary-list">
                  {result.tips.map(tip => (
                    <li key={tip}>{t(`homeSetup.tipLabels.${tip}`)}</li>
                  ))}
                </ul>
              </section>
            )}

            <button className="act-go" onClick={handleDone}>
              {t('homeSetup.doneBtn')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('click'); setScreen(1); }}>
              {t('homeSetup.editBtn')}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default HomeSetup;
