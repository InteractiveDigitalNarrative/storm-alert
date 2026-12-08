import { useState, useEffect } from 'react';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import './OutcomeScreen.css';
import { Tick, Clock, Close } from './ui/icons';

// Line icons in the design's style (the old ones were text and an emoji)
const Wave = (p) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" {...p}>
    <path d="M4 13c2.5-4 5-4 8 0s5.5 4 8 0" />
  </svg>
);

const ICONS = { good: Tick, partial: Wave, delayed: Clock, bad: Close };

const LINE_DELAY_MS = 1100;
const FIRST_LINE_DELAY_MS = 600;

function OutcomeScreen({ endingType, household, prepTotal = 0, medsKnown = false, onContinue }) {
  const { t } = useTranslation();
  const dialogRef = useDialog();
  const type = endingType ?? 'bad';
  const Icon = ICONS[type] ?? ICONS.bad;
  const headline = t(`outcomeScreen.${type}.headline`);

  const elderlyName = household?.elderlyRelation || 'your relative';
  const { hasElderly, hasChildren } = household ?? {};

  // Pick the right variant for this household
  let variant;
  if (type === 'good') {
    if (hasElderly && hasChildren) variant = 'elderlyAndChildren';
    else if (hasElderly) variant = 'elderly';
    else if (hasChildren) variant = 'children';
    else variant = 'solo';
  } else if (type === 'bad') {
    if (hasElderly) variant = 'elderly';
    else if (hasChildren) variant = 'children';
    else variant = 'solo';
  } else {
    variant = hasElderly ? 'elderly' : 'default';
  }

  const rawLines = t(`outcomeScreen.${type}.${variant}`);
  const story = Array.isArray(rawLines) ? [...rawLines] : [];
  // A relative's emergency: a ready medicine list makes the helpers' job quicker
  if (type === 'good' && hasElderly) {
    story.splice(2, 0, t(medsKnown ? 'outcomeScreen.medKnown' : 'outcomeScreen.medUnknown'));
  }
  // Closing line follows how prepared the player was (same bands as the night summary)
  const tier = prepTotal >= 10 ? 'high' : prepTotal >= 6 ? 'mid' : 'low';
  story.push(t(`outcomeScreen.prepLine.${type === 'good' ? 'good' : 'other'}.${tier}`));
  const lines = story.map(
    line => line.replace(/\{\{elderlyName\}\}/g, elderlyName)
      .replace(/\{\{childrenWord\}\}/g, t(household?.childrenCount === 1 ? 'outcomeScreen.childOne' : 'outcomeScreen.childMany'))
  );

  const [visibleLines, setVisibleLines] = useState(0);
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const timers = [];
    lines.forEach((_, i) => {
      timers.push(
        setTimeout(() => setVisibleLines(i + 1), FIRST_LINE_DELAY_MS + i * LINE_DELAY_MS)
      );
    });
    timers.push(
      setTimeout(() => setShowButton(true), FIRST_LINE_DELAY_MS + lines.length * LINE_DELAY_MS + 300)
    );
    return () => timers.forEach(clearTimeout);
  }, [lines.length]);

  return (
    <div className={`outcome-overlay is-${ICONS[type] ? type : 'bad'}`} ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('dialogs.outcome')}>
      <div className="outcome-content">
        <div className="outcome-icon-wrap">
          <Icon className="outcome-icon" aria-hidden="true" />
        </div>

        <h2 className="outcome-headline">{headline}</h2>

        <div className="outcome-lines">
          {lines.map((line, i) => (
            <p
              key={i}
              className={`outcome-line ${i < visibleLines ? 'visible' : ''}`}
            >
              {line}
            </p>
          ))}
        </div>

        <div className={`outcome-btn-wrap ${showButton ? 'visible' : ''}`}>
          <button className="sa-btn sa-btn--go outcome-btn" onClick={onContinue}>
            {t('outcomeScreen.seeResults')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OutcomeScreen;
