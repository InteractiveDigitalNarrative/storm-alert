import { useState, useRef, useEffect } from 'react';
import './EndingScreen.css';
import Account from './Account';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import { getCorrectNumber } from '../lib/correctNumber';
import { shouldOfferAccount, markAccountOffered, saveChecklist, getChecklist } from '../lib/data';
import { CATEGORY_KEYS, rankAreas, resultKey, displayLevel } from '../lib/weakAreas';
import { useLanguage } from '../context/LanguageContext';
import { downloadChecklistPdf } from '../lib/checklistPdf';
import OlevalmisText from './OlevalmisText';
import { Arrow, Back } from './ui/icons';
import waterIcon from '../assets/area-icons/water.svg';
import foodIcon from '../assets/area-icons/food.svg';
import heatIcon from '../assets/area-icons/heat.svg';
import lightIcon from '../assets/area-icons/light.svg';
import infoIcon from '../assets/area-icons/info.svg';
import medsIcon from '../assets/area-icons/meds.svg';

// The planning screen's area icons and colours, instead of the old emoji
const AREA = {
  prep_water: { icon: waterIcon, area: 'water' },
  prep_food: { icon: foodIcon, area: 'food' },
  prep_heat: { icon: heatIcon, area: 'heat' },
  prep_light: { icon: lightIcon, area: 'light' },
  prep_info: { icon: infoIcon, area: 'info' },
  prep_medication: { icon: medsIcon, area: 'meds' },
};
const AreaIcon = ({ k }) => (
  <span className="end-areaicon" data-area={AREA[k].area} style={{ '--icon': `url("${AREA[k].icon}")` }} aria-hidden="true" />
);
const STEPS = 3;

function EndingScreen({ gameVars, endingType, household, callScore, onPlayAgain }) {
  const { playSfx } = useAudioContext();
  const { t } = useTranslation();
  const dialogRef = useDialog();
  const { language } = useLanguage();
  const elderlyName = household?.elderlyRelation || 'your relative';
  const correctEntry = getCorrectNumber(household);
  const [offerAccount, setOfferAccount] = useState(false);
  // One step per screen: 0 how it went, 1 your six areas, 2 what to do at home
  const [step, setStep] = useState(0);
  const overlayRef = useRef(null);
  const headRef = useRef(null);
  useEffect(() => {
    overlayRef.current?.scrollTo?.(0, 0);
    if (step > 0) headRef.current?.focus();
  }, [step]);
  const goTo = (n) => { playSfx('click'); setStep(n); };
  // Keep this game's checklist on the device for "My checklist" in the menu.
  const [checklistTicks] = useState(() => {
    saveChecklist(gameVars, household);
    return getChecklist()?.ticks || {};
  });

  const downloadChecklist = () => {
    playSfx('open');
    downloadChecklistPdf({ t, language, levels: gameVars, household, ticks: checklistTicks }).catch(() => {});
  };

  // Leaving the results: adults who share data get a one-time account offer
  // first (see shouldOfferAccount); everyone else goes straight on.
  const handlePlayAgain = async () => {
    playSfx('open');
    const offer = await shouldOfferAccount().catch(() => false);
    if (!offer) return onPlayAgain();
    markAccountOffered();
    setOfferAccount(true);
  };

  // Call feedback
  let callFeedbackKey = endingType || 'bad';
  if (callFeedbackKey === 'bad' && household?.hasElderly) callFeedbackKey = 'bad_elderly';
  const callFeedback = t(`endingScreen.callFeedback.${callFeedbackKey}`, {
    number: correctEntry.number,
    elderlyName,
  });

  // Emergency numbers list
  const EMERGENCY_NUMBERS = ['112', '1220', '1247', '1343'].map(num => ({
    number: num,
    desc: t(`endingScreen.emergencyNumbers.${num}`),
    correct: num === correctEntry.number,
  }));

  const totalPrep = gameVars.total_prep || 0;
  const dialedNumber = gameVars.dialed_number || '';
  const callPoints = callScore ?? 0;
  const totalScore = totalPrep + callPoints;

  const getBadge = (score) => {
    if (score >= 13) return { tier: 'good', label: t('endingScreen.wellPrepared') };
    if (score >= 9)  return { tier: 'partial', label: t('endingScreen.partiallyPrepared') };
    if (score >= 5)  return { tier: 'under', label: t('endingScreen.underprepared') };
    return { tier: 'none', label: t('endingScreen.unprepared') };
  };
  const badge = getBadge(totalScore);

  // Category results
  const getCatResult = (key) => {
    const result = t(`endingScreen.categoryResults.${key}.${resultKey(key, gameVars)}`);
    if (!result) return {};
    let consequence = result.consequence;
    if (household?.hasElderly && result.consequence_elderly) {
      consequence = result.consequence_elderly.replace('{{elderlyName}}', elderlyName);
    }
    return { ...result, consequence };
  };

  // What to work on, weakest first (shared with the home checklist)
  const { fixFirst, alsoWorkOn } = rankAreas(t, gameVars, household);

  const renderAreas = (areas) => (
    <ul className="takeaways">
      {areas.map(area => (
        <li key={area.key}>
          <AreaIcon k={area.key} />
          <span><strong>{t(`endingScreen.categoryLabels.${area.key}`)}:</strong> {area.tip}</span>
        </li>
      ))}
    </ul>
  );

  const renderDots = (level) => (
    <span className="prep-dots">
      {[0, 1].map((i) => (
        <span
          key={i}
          className={`dot ${i < level ? 'filled' : ''}`}
        />
      ))}
    </span>
  );

  // useDialog hands back a callback ref; the overlay is also kept for scrolling to the top
  const setRefs = (el) => { overlayRef.current = el; dialogRef(el); };

  const nav = (
    <div className="end-nav">
      {step > 0 && (
        <button type="button" className="minigame-back-btn end-back" onClick={() => goTo(step - 1)}>
          <Back aria-hidden="true" />{t('inkStory.hub.goBack')}
        </button>
      )}
      <span className="end-steps" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, i) => <span key={i} className={i === step ? 'is-on' : ''} />)}
      </span>
    </div>
  );

  return (
    <div className="ending-overlay" ref={setRefs} role="dialog" aria-modal="true" aria-label={t('dialogs.results')}>
      <div className={`ending-screen is-step-${step}`}>
        {nav}

        {step === 0 && (
          <>
            {/* How it went: the result in words and the score */}
            <div className={`ending-badge is-${badge.tier}`}>
              <h2>{badge.label}</h2>
              <p className="ending-summary">{callFeedback}</p>
            </div>
            <div className="prep-score">
              <span className="score-number">{totalScore}</span>
              <span className="score-label">/ 15</span>
              <div className="score-breakdown">
                <span>{totalPrep} <small>{t('endingScreen.preparation')}</small></span>
                <span>+</span>
                <span>{callPoints} <small>{t('endingScreen.emergencyCall')}</small></span>
              </div>
            </div>
            <button className="sa-btn sa-btn--go end-next" onClick={() => goTo(1)}>
              <span>{t('endingScreen.continue')}</span><Arrow aria-hidden="true" />
            </button>
          </>
        )}

        {step === 1 && (
          <>
            {/* Your six areas: what happened in each, no tips here */}
            <h2 className="section-title" ref={headRef} tabIndex={-1}>{t('endingScreen.sectionPrep')}</h2>
            <div className="report-grid">
              {CATEGORY_KEYS.map((cat) => {
                const level = displayLevel(cat.key, gameVars);
                const result = getCatResult(cat.key);
                const catLabel = t(`endingScreen.categoryLabels.${cat.key}`);
                return (
                  <div key={cat.key} className={`report-card is-level-${level}`} data-area={AREA[cat.key].area}>
                    <div className="card-header">
                      <AreaIcon k={cat.key} />
                      <span className="card-label">{catLabel}</span>
                      {renderDots(level)}
                      {/* the level in words too, not only by colour */}
                      <span className="card-level">{t(`inkStory.prepStatus.${level}`)}</span>
                    </div>
                    <p className="card-consequence">{result.consequence}</p>
                  </div>
                );
              })}
            </div>
            <button className="sa-btn sa-btn--go end-next" onClick={() => goTo(2)}>
              <span>{t('endingScreen.continue')}</span><Arrow aria-hidden="true" />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            {/* What to do at home: each tip once, the numbers, then save */}
            {fixFirst.length > 0 ? (
              <>
                <h2 className="section-title" ref={headRef} tabIndex={-1}>{t('endingScreen.sectionFixFirst')}</h2>
                {renderAreas(fixFirst)}
              </>
            ) : (
              <p className="takeaways-note" ref={headRef} tabIndex={-1}>{t('endingScreen.wellPreparedTakeaway')}</p>
            )}
            {alsoWorkOn.length > 0 && (
              <>
                <h3 className="section-title">{t('endingScreen.sectionAlsoWorkOn')}</h3>
                {renderAreas(alsoWorkOn)}
              </>
            )}

            <h3 className="section-title">{t('endingScreen.sectionNumbers')}</h3>
            <div className="numbers-box">
              {EMERGENCY_NUMBERS.map((entry) => (
                <div
                  key={entry.number}
                  className={`number-row ${dialedNumber === entry.number ? 'dialed' : ''} ${entry.correct ? 'correct-number' : ''}`}
                >
                  <span className="num">{entry.number}</span>
                  <span className="num-desc">{entry.desc}</span>
                  {dialedNumber === entry.number && (
                    <span className="num-tag">
                      {entry.correct ? t('endingScreen.youCalledThis') : t('endingScreen.youCalledThisWrong')}
                    </span>
                  )}
                  {entry.correct && dialedNumber !== entry.number && (
                    <span className="num-tag best">{t('endingScreen.bestChoice')}</span>
                  )}
                </div>
              ))}
              <p className="numbers-hint">{t('endingScreen.numbersHint')}</p>
            </div>
            <p className="takeaways-link"><OlevalmisText text={t('endingScreen.visitOlevalmis')} /></p>

            {/* The checklist is what players take home: the main button, kept in view */}
            <div className="end-foot">
              <button className="sa-btn sa-btn--go print-btn" onClick={downloadChecklist}>
                {t('printChecklist.button')}
              </button>
              <button className="sa-btn sa-btn--line play-again-btn" onClick={handlePlayAgain}>
                {t('endingScreen.playAgain')}
              </button>
            </div>
          </>
        )}
      </div>
      {offerAccount && <Account offer onClose={onPlayAgain} />}
    </div>
  );
}

export default EndingScreen;
