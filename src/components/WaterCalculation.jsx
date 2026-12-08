import { useState } from 'react';
import './WaterCalculation.css';
import GoCheck from './GoCheck';
import WriteCue from './WriteCue';
import AreaTile from './AreaTile';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';

// Order matters here. The player is given the rate, then sent away to count
// what they actually have, and only then asked to do the sum, by which point
// the numbers are off screen and several real minutes have passed. Whether
// they wrote them down is the whole lesson, so the wrong answers on offer are
// the plausible mis-rememberings: forgetting the 3 days, or misrecalling the
// rate as 2 L.
const STEPS = { RATE: 'rate', AWAY: 'away', MEASURE: 'measure', CALCULATE: 'calculate' };

function WaterCalculation({ familySize = 2, awayFlatCost = 3, awayMinSeconds, onAwayTime, onClose, onCancel }) {
  const { playSfx } = useAudioContext();
  const { t } = useTranslation();
  const dialogRef = useDialog();
  const PEOPLE = familySize;
  const DAYS = 3;
  const L_PER_PERSON_DAY = 3;
  const CORRECT = PEOPLE * DAYS * L_PER_PERSON_DAY;

  const BASE_OPTIONS = [
    {
      value: PEOPLE * L_PER_PERSON_DAY,
      label: `${PEOPLE * L_PER_PERSON_DAY} ${t('waterCalc.screen3Unit')}`,
      correct: false,
      feedback: t('waterCalc.feedbackOneDay', { days: DAYS }),
    },
    {
      value: CORRECT,
      label: `${CORRECT} ${t('waterCalc.screen3Unit')}`,
      correct: true,
      feedback: t('waterCalc.feedbackCorrect', { lPerDay: L_PER_PERSON_DAY, people: PEOPLE, peopleWord: t(PEOPLE === 1 ? 'waterCalc.personOne' : 'waterCalc.personMany'), days: DAYS, total: CORRECT }),
    },
    {
      value: PEOPLE * 2 * DAYS,
      label: `${PEOPLE * 2 * DAYS} ${t('waterCalc.screen3Unit')}`,
      correct: false,
      feedback: t('waterCalc.feedbackTwoL', { lPerDay: L_PER_PERSON_DAY }),
    },
    {
      value: 100,
      label: `100 ${t('waterCalc.screen3Unit')}`,
      correct: false,
      ridiculous: true,
      feedback: t('waterCalc.feedbackRidiculous'),
    },
  ].filter((opt, i, arr) =>
    arr.findIndex(o => o.value === opt.value) === i
  );

  // Shuffled once per visit, so the right answer is not always in the same
  // place but the order does not jump while the player is choosing.
  const [order] = useState(() => {
    const idx = BASE_OPTIONS.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  });
  const OPTIONS = order.map(i => BASE_OPTIONS[i]).filter(Boolean);

  const [step, setStep] = useState(STEPS.RATE);
  const [selected, setSelected] = useState(null);
  const [measuredLitres, setMeasuredLitres] = useState('');
  // Skipped the real check: the next screen asks for a rough guess instead
  const [estimated, setEstimated] = useState(false);

  const handleBackFromCheck = (minutes) => {
    onAwayTime?.(minutes);
    setStep(STEPS.MEASURE);
  };

  const handleSelect = (opt) => {
    playSfx(opt.correct ? 'success' : 'fail');
    setSelected(opt);
  };

  const handleMeasuredChange = (e) => {
    const raw = e.target.value;
    if (raw === '') { setMeasuredLitres(''); return; }
    const val = parseInt(raw, 10);
    setMeasuredLitres(isNaN(val) || val < 0 ? '' : val);
  };

  const isDisabled = (opt) => {
    if (!selected) return false;
    if (selected.correct) return true;
    if (opt.correct) return false;
    return true;
  };

  const isFaded = (opt) => {
    if (!selected || selected.value === opt.value) return false;
    if (!selected.correct && opt.correct) return false;
    return true;
  };

  // The note strings start with a notebook emoji; the poster box carries that meaning itself.
  const noteHtml = (key) => t(key).replace(/^\s*🗒️\s*/u, '');

  const isAre = PEOPLE === 1 ? t('waterCalc.is') : t('waterCalc.are');
  const personPeople = PEOPLE === 1 ? t('waterCalc.person') : t('waterCalc.people');

  // The walk-away gate replaces the panel entirely, it is its own overlay.
  if (step === STEPS.AWAY) {
    return (
      <GoCheck
        task="water"
        flatCost={awayFlatCost}
        minAwaySeconds={awayMinSeconds}
        onBack={(m) => { setEstimated(false); handleBackFromCheck(m); }}
        onSkip={(m) => { setEstimated(true); handleBackFromCheck(m); }}
      />
    );
  }

  return (
    <div className="act-overlay" data-area="water" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('dialogs.water')}>
      {/* The area's own tile: faceted colour and its icon */}
      <div className="act-art"><AreaTile area="water" className="act-tile" /></div>
      <div className="act-panel">

        {/* ── STEP 1: the rate, and the nudge to write it down ── */}
        {step === STEPS.RATE && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.water.label')}</p>
              <h2>{t('waterCalc.screen1Title')}</h2>
              <p className="act-subtitle">{t('waterCalc.screen1Subtitle')}</p>
            </div>

            {/* The three numbers to remember, poster size */}
            <dl className="act-nums">
              <div className="act-num"><dt>{personPeople}</dt><dd>{PEOPLE}</dd></div>
              <div className="act-num"><dt>{t('waterCalc.daysLabel')}</dt><dd>{DAYS}</dd></div>
              <div className="act-num"><dt>{t('waterCalc.rateLabel')}</dt><dd>{L_PER_PERSON_DAY}<small>L</small></dd></div>
            </dl>
            <p className="sa-visually-hidden" dangerouslySetInnerHTML={{
              __html: t('waterCalc.screen1Text', { isAre, people: PEOPLE, personPeople, days: DAYS })
            }} />
            <p className="act-text" dangerouslySetInnerHTML={{
              __html: t('waterCalc.screen1Text2', { lPerDay: L_PER_PERSON_DAY })
            }} />

            <WriteCue as="div" area delay={600} html={t('waterCalc.screen1Note')} />

            <button className="act-go" onClick={() => { playSfx('click'); setStep(STEPS.AWAY); }}>
              {t('waterCalc.screen1Btn')}
            </button>

            <button className="sa-btn sa-btn--plain" onClick={() => { playSfx('close'); onCancel?.(); }}>
              {t('waterCalc.screen1Back')}
            </button>
          </div>
        )}

        {/* ── STEP 2: what they found while they were away ── */}
        {step === STEPS.MEASURE && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.water.label')}</p>
              <h2>{t(estimated ? 'waterCalc.screen3TitleEstimate' : 'waterCalc.screen3Title')}</h2>
              <p className="act-subtitle">{t(estimated ? 'waterCalc.screen3SubtitleEstimate' : 'waterCalc.screen3Subtitle')}</p>
            </div>

            <div className="act-info-block">
              <p className="act-text">{t(estimated ? 'waterCalc.screen3TextEstimate' : 'waterCalc.screen3Text')}</p>
              <p className="act-text">{t(estimated ? 'waterCalc.screen3Text2Estimate' : 'waterCalc.screen3Text2')}</p>
              <div className="act-input-group">
                <input
                  type="number"
                  min="0"
                  max="999"
                  value={measuredLitres}
                  onChange={handleMeasuredChange}
                  className="act-number-input"
                />
                <span className="act-input-unit">{t('waterCalc.screen3Unit')}</span>
              </div>
              <p className="act-text act-text-hint">{t('waterCalc.screen3Hint')}</p>
            </div>

            <button className="act-go" onClick={() => { playSfx('click'); setStep(STEPS.CALCULATE); }}>
              {t('waterCalc.screen3Btn')}
            </button>
          </div>
        )}

        {/* ── STEP 3: the sum, with the rate no longer on screen ── */}
        {step === STEPS.CALCULATE && (
          <div className="act-screen">
            <div className="act-header">
              <p className="act-kicker">{t('inkStory.prepCategories.water.label')}</p>
              <h2>{t('waterCalc.screen2Title')}</h2>
              <p className="act-subtitle">{t('waterCalc.screen2Subtitle')}</p>
            </div>

            <div className="act-say" dangerouslySetInnerHTML={{ __html: noteHtml('waterCalc.screen2Note') }} />

            <div className="act-options">
              {OPTIONS.map((opt) => {
                const isSelected = selected?.value === opt.value;
                const stateClass = isSelected
                  ? opt.correct ? 'act-option-correct' : 'act-option-wrong'
                  : '';

                return (
                  <button
                    key={opt.value}
                    className={[
                      'act-option',
                      stateClass,
                      isFaded(opt) ? 'act-option-faded' : '',
                    ].join(' ')}
                    onClick={() => handleSelect(opt)}
                    disabled={isDisabled(opt)}
                  >
                    <span className="act-option-label">{opt.label}</span>
                    {isSelected && (
                      <span className="act-option-feedback">{opt.feedback}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {selected && (
              <button
                className="act-go"
                onClick={() => {
                  playSfx('click');
                  onClose(selected.correct, measuredLitres === '' ? 0 : Number(measuredLitres), estimated);
                }}
              >
                {selected.correct ? t('waterCalc.screen2BtnCorrect') : t('waterCalc.screen2BtnWrong')}
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

export default WaterCalculation;
