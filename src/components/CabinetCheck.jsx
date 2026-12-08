import { useState, useMemo } from 'react';
import './CabinetCheck.css';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import AreaTile from './AreaTile';
import { Tick, Close, Restock } from './ui/icons';

// Item pool. Distinct emoji per item; `fridge` flags a cold-chain medicine.
// The shelf is assembled from the player's household, so it stays personal.
//
// `expiryMonths` is an offset from today, not a fixed date. The label the
// player reads is derived at render time so the shelf can never go stale.
// The offsets are constants, so the gaps quoted in each item's `why` text
// ("that date was 8 months ago") stay accurate forever.
const POOL = {
  base: [
    { id: 'painkillers', emoji: '💊', correct: 'toss',    expiryMonths: -8 },
    { id: 'plasters',    emoji: '🩹', correct: 'keep',    expiryMonths: 26 },
    { id: 'antiseptic',  emoji: '🧴', correct: 'restock', expiryMonths: 14 },
  ],
  solo: [
    { id: 'allergy',  emoji: '🤧', correct: 'toss', expiryMonths: -1 },
    { id: 'vitamins', emoji: '🟢', correct: 'keep', expiryMonths: 9 },
  ],
  elderly: [
    { id: 'bp_pills', emoji: '❤️', correct: 'restock', expiryMonths: 11 },
    { id: 'insulin',  emoji: '🧪', correct: 'keep', fridge: true, expiryMonths: 10 },
  ],
  children: [
    { id: 'fever_syrup', emoji: '🍼', correct: 'restock', expiryMonths: 1 },
    { id: 'epipen',      emoji: '💉', correct: 'toss', expiryMonths: -2 },
  ],
};

// Medicine labels carry MM/YYYY, so that's what the player reads and compares
// against today. Snap to the 1st before shifting months, or a 31st rolls over
// into the following month.
function expiryLabel(monthsFromNow = 0) {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + monthsFromNow);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function buildItems(household) {
  const items = [...POOL.base];
  if (household?.hasElderly)  items.push(...POOL.elderly);
  if (household?.hasChildren) items.push(...POOL.children);
  if (!household?.hasElderly && !household?.hasChildren) items.push(...POOL.solo);
  return items;
}

const VERDICTS = ['keep', 'restock', 'toss'];

// Line icons for the verdict badges (were text characters)
const BADGE = { keep: <Tick aria-hidden="true" />, restock: <Restock aria-hidden="true" />, toss: <Close aria-hidden="true" /> };

function CabinetCheck({ household, onClose, onCancel }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();

  const dialogRef = useDialog();
  const items = useMemo(() => buildItems(household), [household]);

  const [verdicts, setVerdicts] = useState({});
  const [selected, setSelected] = useState(null);
  const [showSummary, setShowSummary] = useState(false);

  const checkedCount = Object.keys(verdicts).length;
  const allDone = items.every(it => verdicts[it.id]);
  const selectedItem = items.find(it => it.id === selected);
  const selectedVerdict = selected ? verdicts[selected] : null;

  const pickItem = (id) => {
    playSfx('open');
    setSelected(id);
  };

  const judge = (verdict) => {
    if (!selectedItem || verdicts[selected]) return;
    const right = verdict === selectedItem.correct;
    playSfx(right ? 'success' : 'fail');
    setVerdicts(prev => ({ ...prev, [selected]: verdict }));
  };

  const correctCount = items.filter(it => verdicts[it.id] === it.correct).length;
  // The player's own calls, the same ones that go on the shopping list
  const restockList = items.filter(it => verdicts[it.id] === 'restock' || verdicts[it.id] === 'toss');

  const finish = () => {
    playSfx('close');
    onClose?.({
      correct: correctCount,
      total: items.length,
      // What the player themselves flagged to replace, not the answer key:
      // only their own calls put medicines on the shopping list.
      restock: items.filter(it => verdicts[it.id] === 'restock' || verdicts[it.id] === 'toss').length,
    });
  };

  const kicker = <p className="act-kicker">{t('inkStory.prepCategories.medication.label')}</p>;

  if (showSummary) {
    return (
      <div className="act-overlay" data-area="meds" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('cabinetCheck.summaryTitle')}>
        <div className="act-art"><AreaTile area="meds" className="act-tile" /></div>
        <div className="act-panel">
          <div className="act-screen">
            <div className="act-header">
              {kicker}
              <h2>{t('cabinetCheck.summaryTitle')}</h2>
            </div>

            <dl className="act-nums">
              <div className="act-num">
                <dt>{t('cabinetCheck.scoreLabel')}</dt>
                <dd>{correctCount}<small>/{items.length}</small></dd>
              </div>
            </dl>

            {restockList.length > 0 && <div className="cc-restock">
              <p className="cc-restock-head">{t('cabinetCheck.restockTitle')}</p>
              <ul className="cc-restock-list">
                {restockList.map(it => (
                  <li key={it.id}>
                    <span className="cc-restock-emoji" aria-hidden="true">{it.emoji}</span>
                    {t(`cabinetCheck.items.${it.id}.name`)}
                  </li>
                ))}
              </ul>
            </div>}

            <div className="act-say" dangerouslySetInnerHTML={{ __html: t('cabinetCheck.takeaway') }} />

            <button className="act-go" onClick={finish}>
              {t('cabinetCheck.done')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="act-overlay" data-area="meds" ref={dialogRef} role="dialog" aria-modal="true" aria-label={t('cabinetCheck.title')}>
      <div className="act-art"><AreaTile area="meds" className="act-tile" /></div>
      <div className="act-panel">
        <div className="act-screen">
          <div className="act-header">
            {kicker}
            <h2>{t('cabinetCheck.title')}</h2>
            <p className="act-subtitle">{t('cabinetCheck.subtitle')}</p>
          </div>

          {/* Reference point for every date on the shelf. Without it the
              player can't fairly judge what's expired. */}
          <div className="cc-meta">
            <span className="cc-today">{t('cabinetCheck.todayLabel', { date: expiryLabel(0) })}</span>
            <span className="cc-progress">{checkedCount} / {items.length}</span>
          </div>

          <div className="cc-shelf">
            {items.map(it => {
              const v = verdicts[it.id];
              return (
                <button
                  key={it.id}
                  className={`cc-item ${selected === it.id ? 'cc-item-active' : ''} ${v ? `cc-item-${v}` : ''}`}
                  onClick={() => pickItem(it.id)}
                  aria-pressed={selected === it.id}
                >
                  {it.fridge && <span className="cc-frost" title={t('cabinetCheck.fridgeTag')} aria-hidden="true">❄️</span>}
                  <span className="cc-item-emoji" aria-hidden="true">{it.emoji}</span>
                  <span className="cc-item-name">{t(`cabinetCheck.items.${it.id}.name`)}</span>
                  {v && <span className={`cc-item-badge cc-badge-${v}`}>{BADGE[v]}</span>}
                </button>
              );
            })}
          </div>

          {selectedItem ? (
            <div className="cc-inspect" key={selected}>
              <div className="cc-inspect-detail">
                <span className="cc-inspect-name">{t(`cabinetCheck.items.${selected}.name`)}</span>
                {/* The raw label, deliberately unstyled by verdict: reading the
                    date and judging it is the skill being taught. */}
                <span className="cc-inspect-date">
                  {t('cabinetCheck.expLabel')} {expiryLabel(selectedItem.expiryMonths)}
                </span>
                <span className="cc-inspect-qty">{t(`cabinetCheck.items.${selected}.qty`)}</span>
                {selectedItem.fridge && (
                  <span className="cc-inspect-fridge">{t('cabinetCheck.fridgeTag')}</span>
                )}
              </div>

              {!selectedVerdict ? (
                <div className="cc-verdicts">
                  {VERDICTS.map(vd => (
                    <button key={vd} className="act-option cc-verdict" onClick={() => judge(vd)}>
                      <span className="act-option-label">{t(`cabinetCheck.verdicts.${vd}`)}</span>
                      <span className="cc-verdict-hint">{t(`cabinetCheck.verdictHints.${vd}`)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="cc-feedback">
                  <p className={`cc-feedback-verdict ${selectedVerdict === selectedItem.correct ? 'cc-right' : 'cc-wrong'}`}>
                    {selectedVerdict === selectedItem.correct ? <Tick className="cc-verdict-icon" aria-hidden="true" /> : <Close className="cc-verdict-icon" aria-hidden="true" />}
                    {selectedVerdict === selectedItem.correct
                      ? t('cabinetCheck.correct')
                      : t('cabinetCheck.incorrect', { verdict: t(`cabinetCheck.verdicts.${selectedItem.correct}`) })}
                  </p>
                  <p className="act-text cc-why">{t(`cabinetCheck.items.${selected}.why`)}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="cc-hint">{t('cabinetCheck.hint')}</p>
          )}

          {allDone && (
            <button className="act-go" onClick={() => { playSfx('click'); setShowSummary(true); }}>
              {t('cabinetCheck.seeList')}
            </button>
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

export default CabinetCheck;
