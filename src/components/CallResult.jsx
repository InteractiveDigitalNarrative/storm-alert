// CallResult.jsx - Shows the consequence of the emergency call

import { useEffect } from 'react';
import './PhoneKeypad.css';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import { Tick, Warn, Phone, Half } from './ui/icons';

// The story data names the icon with a character; the screen draws a line icon
const RESULT_ICON = { '✓': Tick, '⚠️': Warn, '📞': Phone, '◐': Half };

function CallResult({ dialedNumber, scenario, attempts = 0, oneCallOnly = false, warm = false, childrenCount = 0, onContinue, onRetry }) {
  const { t } = useTranslation();
  const dialogRef = useDialog();

  const scenarioData = t(`callResult.scenarios.${scenario}`) || t('callResult.scenarios.grandmother_emergency');
  const consequence = scenarioData[dialedNumber] || scenarioData['default'];

  // Children wording follows the household; a dead phone cuts the call
  // short, so the "try another number" ending is replaced
  const one = childrenCount === 1;
  let message = (consequence.message || '')
    .replace('{{childrenNeed}}', t(one ? 'callResult.childNeedOne' : 'callResult.childNeedMany'))
    .replace('{{childrenOf}}', t(one ? 'callResult.childOfOne' : 'callResult.childOfMany'))
    // Living alone: a warm home means the caller is not also freezing
    .replace('{{feeling}}', t(warm ? 'callResult.feelingWarm' : 'callResult.feelingCold'))
    .replace('{{feelingShort}}', warm ? '' : t('callResult.feelingColdShort'));
  if (oneCallOnly && consequence.allowRetry) {
    const parts = message.split('\n\n');
    message = [...parts.slice(0, -1), t('callResult.batteryDead')].join('\n\n');
  }

  const attemptsUsed = attempts + 1;
  // A phone drained by a night of use as a light has one call in it
  const canRetry = consequence.allowRetry && !oneCallOnly && attempts < 2;
  const isLastChance = canRetry && attempts === 1;

  const { playSfx } = useAudioContext();
  useEffect(() => {
    if (consequence.type === 'success') {
      playSfx('success');
    } else {
      playSfx('fail');
    }
  }, [consequence.type, playSfx]);

  return (
    <div className="call-result-overlay" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('dialogs.callResult')}>
      <div className={`call-result ${consequence.type}`}>
        <div className="call-result-icon">{(() => { const Icon = RESULT_ICON[consequence.icon]; return Icon ? <Icon aria-hidden="true" /> : null; })()}</div>
        <h3>{consequence.title}</h3>
        <p style={{ whiteSpace: 'pre-line' }}>{message}</p>

        {consequence.allowRetry && !oneCallOnly && (
          <p className="call-attempt-counter">
            {t('callResult.attemptCounter', { current: attemptsUsed })}
            {isLastChance && <span className="last-chance"> {t('callResult.lastChance')}</span>}
          </p>
        )}

        {canRetry ? (
          <div className="sa-btn-pair">
            <button className="continue-btn" onClick={() => { playSfx('click'); onRetry(); }}>
              {t('callResult.tryAgain')}
            </button>
            <button className="continue-btn secondary-btn" onClick={() => { playSfx('close'); onContinue('no_help'); }}>
              {t('callResult.giveUp')}
            </button>
          </div>
        ) : consequence.allowRetry ? (
          <button className="continue-btn" onClick={() => { playSfx('click'); onContinue('no_help'); }}>
            {t('callResult.continue')}
          </button>
        ) : (
          <button className="continue-btn" onClick={() => { playSfx('click'); onContinue(consequence.outcome); }}>
            {t('callResult.continue')}
          </button>
        )}
      </div>
    </div>
  );
}

export default CallResult;
