import { useState, useMemo } from 'react';
import './PantryCheck.css';
import AreaTile from './AreaTile';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import { Tick } from './ui/icons';

const ITEMS = [
  { id: 'bread',      emoji: '🍞', spoils: true  },
  { id: 'canned',     emoji: '🥫', spoils: false },
  { id: 'nuts_pb',    emoji: '🥜', spoils: false },
  { id: 'produce',    emoji: '🍎', spoils: true  },
  { id: 'dairy',      emoji: '🥛', spoils: true  },
  { id: 'frozen',     emoji: '🧊', spoils: true  },
  { id: 'kid_snacks', emoji: '🍪', spoils: false },
  { id: 'soft_food',  emoji: '🍯', spoils: false },
];

function computeResult(toggled, household) {
  const has = (id) => !!toggled[id];

  const coverage = {
    shelf_stable_protein: has('canned') || has('nuts_pb'),
    no_cook_food:         has('nuts_pb') || has('kid_snacks') || has('soft_food'),
    kid_snack:            has('kid_snacks'),
    soft_food:            has('soft_food'),
  };

  const gaps = [];
  if (!coverage.shelf_stable_protein) gaps.push('shelf_stable_protein');
  if (!coverage.no_cook_food)         gaps.push('no_cook_food');
  if (household?.hasChildren && !coverage.kid_snack) gaps.push('kid_snack');
  if (household?.hasElderly  && !coverage.soft_food) gaps.push('soft_food');

  const useFirst = ITEMS.filter(it => it.spoils && has(it.id)).map(it => it.id);

  return { gaps, useFirst };
}

function PantryCheck({ household = {}, estimate = false, onClose, onCancel }) {
  const { t } = useTranslation();
  const dialogRef = useDialog();
  const { playSfx } = useAudioContext();
  const [screen, setScreen] = useState(1);
  const [toggled, setToggled] = useState({});

  const result = useMemo(() => computeResult(toggled, household), [toggled, household]);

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

  const elderlyRelation = household?.elderlyRelation;

  // The note string starts with a notebook emoji; the note panel carries that meaning itself.
  const noteHtml = (key) => t(key).replace(/^\s*🗒️\s*/u, '');
  const kicker = t('inkStory.prepCategories.food.label');

  return (
    <div className="act-overlay pc-overlay" data-area="food" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('pantry.title')}>
      {/* The area's own tile: faceted colour and its icon */}
      <div className="act-art"><AreaTile area="food" className="act-tile" /></div>
      <div className="act-panel">

        {screen === 1 && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{kicker}</p>
              <h2>{t('pantry.title')}</h2>
              <p className="act-subtitle">{t(estimate ? 'pantry.subtitleEstimate' : 'pantry.subtitle')}</p>
            </div>

            <div className="act-say" dangerouslySetInnerHTML={{ __html: noteHtml(estimate ? 'pantry.realCheckNoteEstimate' : 'pantry.realCheckNote') }} />

            <div className="pc-items-grid">
              {ITEMS.map(item => {
                const on = !!toggled[item.id];
                return (
                  <button
                    key={item.id}
                    className={`pc-item ${on ? 'pc-item-on' : ''}`}
                    onClick={() => toggle(item.id)}
                    aria-pressed={on}
                  >
                    <span className="pc-item-emoji" aria-hidden="true">{item.emoji}</span>
                    <span className="pc-item-name">{t(`pantry.items.${item.id}`)}</span>
                    {on && <span className="pc-item-check" aria-hidden="true"><Tick /></span>}
                  </button>
                );
              })}
            </div>

            <button className="act-go" onClick={goToSummary}>
              {t('pantry.continueBtn')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('close'); onCancel?.(); }}>
              {t('pantry.backBtn')}
            </button>
          </div>
        )}

        {screen === 2 && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{kicker}</p>
              <h2>{t('pantry.summaryTitle')}</h2>
              <p className="act-subtitle">{t('pantry.summarySubtitle')}</p>
            </div>

            <div className="pc-summary-section">
              <div className="pc-summary-heading">
                <span className="pc-summary-dot pc-dot-use" aria-hidden="true" />
                {t('pantry.useFirstTitle')}
              </div>
              {result.useFirst.length === 0 ? (
                <p className="pc-summary-empty">{t('pantry.useFirstEmpty')}</p>
              ) : (
                <ul className="pc-summary-list">
                  {result.useFirst.map(id => (
                    <li key={id}>
                      <span className="pc-summary-item-emoji" aria-hidden="true">
                        {ITEMS.find(i => i.id === id)?.emoji}
                      </span>
                      {t(`pantry.items.${id}`)}
                      <span className="pc-summary-reason">
                        {t(`pantry.spoilReason.${id}`)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pc-summary-section pc-summary-gap">
              <div className="pc-summary-heading">
                <span className="pc-summary-dot pc-dot-gap" aria-hidden="true" />
                {t('pantry.gapsTitle')}
              </div>
              {result.gaps.length === 0 ? (
                <p className="pc-summary-empty">{t('pantry.gapsEmpty')}</p>
              ) : (
                <ul className="pc-summary-list">
                  {result.gaps.map(gap => (
                    <li key={gap}>
                      <span className="pc-summary-bullet" aria-hidden="true">•</span>
                      {gap === 'soft_food' && elderlyRelation
                        ? t('pantry.gapLabels.soft_food_named', { name: elderlyRelation })
                        : t(`pantry.gapLabels.${gap}`)}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {household?.hasElderly && (
              <div className="act-say">
                {t('pantry.medReminder', { name: elderlyRelation || t('pantry.elderlyFallback') })}
              </div>
            )}

            <button className="act-go" onClick={handleDone}>
              {t('pantry.doneBtn')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('click'); setScreen(1); }}>
              {t('pantry.editBtn')}
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default PantryCheck;
