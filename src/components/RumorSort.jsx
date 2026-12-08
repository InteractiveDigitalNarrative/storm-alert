import { useState } from 'react';
import './RumorSort.css';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import AreaTile from './AreaTile';

// The feed. `correct` is the intended verdict; `channel` tags the source style.
const MESSAGES = [
  { id: 'gov_alert',     correct: 'trust',  official: true },
  { id: 'water_poison',  correct: 'ignore', official: false },
  { id: 'free_fuel',     correct: 'verify', official: false },
  { id: 'radio_advice',  correct: 'trust',  official: true },
  { id: 'chain_forward', correct: 'ignore', official: false },
  { id: 'bridge_photo',  correct: 'verify', official: false },
];

const VERDICTS = ['trust', 'verify', 'ignore'];

function RumorSort({ onClose, onCancel }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();
  const dialogRef = useDialog();

  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  const msg = MESSAGES[index];
  const isLast = index === MESSAGES.length - 1;
  const wasRight = picked === msg.correct;

  const choose = (verdict) => {
    if (picked) return;
    setPicked(verdict);
    if (verdict === msg.correct) {
      playSfx('success');
      setCorrectCount(c => c + 1);
    } else {
      playSfx('fail');
    }
  };

  const next = () => {
    playSfx('click');
    if (isLast) {
      setShowSummary(true);
    } else {
      setIndex(i => i + 1);
      setPicked(null);
    }
  };

  const handleDone = () => {
    playSfx('close');
    onClose?.({ correct: correctCount, total: MESSAGES.length });
  };

  const kicker = <p className="act-kicker">{t('inkStory.prepCategories.info.label')}</p>;

  if (showSummary) {
    const total = MESSAGES.length;
    return (
      <div className="act-overlay" data-area="info" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('rumorSort.summaryTitle')}>
        <div className="act-art"><AreaTile area="info" className="act-tile" /></div>
        <div className="act-panel">
          <div className="act-screen">
            <div className="act-header">
              {kicker}
              <h2>{t('rumorSort.summaryTitle')}</h2>
            </div>

            <dl className="act-nums">
              <div className="act-num">
                <dt>{t('rumorSort.scoreLabel')}</dt>
                <dd>{correctCount}<small>/{total}</small></dd>
              </div>
            </dl>

            <div className="act-say" dangerouslySetInnerHTML={{ __html: t('rumorSort.takeaway') }} />

            <button className="act-go" onClick={handleDone}>
              {t('rumorSort.done')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="act-overlay" data-area="info" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('rumorSort.title')}>
      <div className="act-art"><AreaTile area="info" className="act-tile" /></div>
      <div className="act-panel">
        <div className="act-screen">
          <div className="act-header">
            {kicker}
            <h2>{t('rumorSort.title')}</h2>
            <p className="act-subtitle">{t('rumorSort.subtitle')}</p>
          </div>

          {/* One square per message: done, current, still to come */}
          <div className="rs-progress" aria-hidden="true">
            {MESSAGES.map((m, i) => (
              <span key={m.id} className={`rs-dot ${i === index ? 'rs-dot-on' : ''} ${i < index ? 'rs-dot-done' : ''}`} />
            ))}
          </div>

          <div key={msg.id} className={`rs-message ${msg.official ? 'rs-message-official' : ''}`}>
            <div className="rs-message-meta">
              <span className="rs-channel">{t(`rumorSort.messages.${msg.id}.channel`)}</span>
              {msg.official && <span className="rs-badge">{t('rumorSort.officialBadge')}</span>}
            </div>
            <p className="rs-message-text">{t(`rumorSort.messages.${msg.id}.text`)}</p>
          </div>

          {!picked ? (
            <div className="rs-verdicts">
              {VERDICTS.map(v => (
                <button key={v} className="act-option rs-verdict" onClick={() => choose(v)}>
                  <span className="act-option-label">{t(`rumorSort.verdicts.${v}`)}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="rs-feedback">
              <p className={`rs-feedback-verdict ${wasRight ? 'rs-right' : 'rs-wrong'}`}>
                {wasRight ? '✓ ' : '✗ '}
                {wasRight ? t('rumorSort.correct') : t('rumorSort.incorrect')}
                {!wasRight && (
                  <span className="rs-answer">
                    {' '}{t('rumorSort.shouldBe')} {t(`rumorSort.verdicts.${msg.correct}`)}
                  </span>
                )}
              </p>
              <p className="act-text rs-why">{t(`rumorSort.messages.${msg.id}.why`)}</p>
              <button className="act-go" onClick={next}>
                {isLast ? t('rumorSort.seeResult') : t('rumorSort.next')}
              </button>
            </div>
          )}

          {onCancel && (
            <button type="button" className="sa-btn sa-btn--plain" onClick={() => { playSfx('close'); onCancel(); }}>
              {t('inkStory.hub.goBack')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default RumorSort;
