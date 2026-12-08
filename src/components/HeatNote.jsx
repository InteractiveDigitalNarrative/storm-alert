import './HeatNote.css';
import { useTranslation } from '../hooks/useTranslation';
import { Tick } from './ui/icons';
import WriteCue from './WriteCue';

function HeatNote({ homeResult, done }) {
  const { t } = useTranslation();

  if (!homeResult) return null;

  const { weakSpots = [], needsPipeInsulation, hasStove, tips = [] } = homeResult;

  const chips = [];

  // Sealing the house is the single highest-impact move: always actionable,
  // so always tracked. Show the specific weak spots as detail when there are any.
  chips.push({
    key: 'seal',
    label: weakSpots.length > 0
      ? t('heatNote.chips.seal_weak_spots')
      : t('heatNote.chips.seal_house'),
    detail: weakSpots.length > 0
      ? weakSpots.map(id => t(`homeSetup.weakSpotLabels.${id}`)).join(', ')
      : null,
    covered: !!done?.sealed,
  });

  if (needsPipeInsulation) {
    chips.push({
      key: 'insulate_pipes',
      label: t('heatNote.chips.insulate_pipes'),
      detail: null,
      covered: !!done?.pipes,
    });
  }

  // A warm room concentrates body heat and is worth doing in any home: always tracked.
  chips.push({
    key: 'concentrate_heat',
    label: t('heatNote.chips.concentrate_heat'),
    detail: null,
    covered: !!done?.oneRoom,
  });

  if (chips.length === 0 && tips.length === 0) return null;

  const covered = chips.filter(c => c.covered).length;

  return (
    <section className="heat-note" data-area="heat" aria-label={t('heatNote.title')}>
      <div className="heat-note-header">
        <p className="heat-note-kicker">{t('inkStory.prepCategories.heat.label')}</p>
        <h3 className="heat-note-title">{t('heatNote.title')}</h3>
        {chips.length > 0 && (
          <span className="heat-note-progress">
            {covered} / {chips.length} {t('heatNote.covered')}
          </span>
        )}
      </div>

      {chips.length > 0 && (
        <ul className="heat-note-chips">
          {chips.map(chip => (
            <li
              key={chip.key}
              className={`heat-note-chip ${chip.covered ? 'heat-note-chip-covered' : ''}`}
            >
              <span className="heat-note-check" aria-hidden="true">{chip.covered && <Tick />}</span>
              <span className="heat-note-chip-text">
                {chip.label}
                {chip.detail && <span className="heat-note-chip-detail">: {chip.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!hasStove && (
        <p className="heat-note-tip">{t('heatNote.tips.no_stove')}</p>
      )}

      {chips.length > 0 && (
        <WriteCue as="div" area id="heat-plan" delay={600} className="heat-note-write">{t('heatNote.writeDown')}</WriteCue>
      )}
    </section>
  );
}

export default HeatNote;
