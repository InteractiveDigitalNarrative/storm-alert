import './ChecklistContent.css';
import { useTranslation } from '../hooks/useTranslation';
import { useAudioContext } from '../context/AudioContext';
import { rankAreas } from '../lib/weakAreas';
import OlevalmisText from './OlevalmisText';

const NUMBERS = ['112', '1220', '1247', '1343'];

// The home checklist: ranked areas with tick boxes (the household's water
// amount sits on the Water line), then the emergency numbers.
// Shown in "My checklist"; the downloaded PDF (lib/checklistPdf.js) has the
// same content. The relative's typed name is left out on purpose.
function ChecklistContent({ levels, household, ticks = {}, onTick }) {
  const { t } = useTranslation();
  const { playSfx } = useAudioContext();
  const { fixFirst, alsoWorkOn, covered } = rankAreas(t, levels, household);
  const size = household?.size || 1;
  const label = (key) => t(`endingScreen.categoryLabels.${key}`);
  // The household's water amount goes with the Water line
  const withWater = (text) => `${/[.!?]$/.test(text) ? text : `${text}.`} ${t('printChecklist.water', { litres: size * 3 * 3 })}`;

  const renderList = (areas, note) => (
    <ul className="hc-list">
      {areas.map(area => (
        <li key={area.key}>
          <label className="hc-item">
            <input
              type="checkbox"
              className="hc-check"
              checked={!!ticks[area.key]}
              onChange={(e) => { if (e.target.checked) playSfx('tick'); onTick(area.key, e.target.checked); }}
            />
            <span>
              <strong>{label(area.key)}:</strong> {area.key === 'prep_water' ? withWater(note || area.tip) : (note || area.tip)}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {fixFirst.length > 0 && (
        <section>
          <h3 className="hc-heading">{t('endingScreen.sectionFixFirst')}</h3>
          {renderList(fixFirst)}
        </section>
      )}
      {alsoWorkOn.length > 0 && (
        <section>
          <h3 className="hc-heading">{t('endingScreen.sectionAlsoWorkOn')}</h3>
          {renderList(alsoWorkOn)}
        </section>
      )}
      {covered.length > 0 && (
        <section>
          <h3 className="hc-heading">{t('printChecklist.covered')}</h3>
          {renderList(covered, t('printChecklist.coveredNote'))}
        </section>
      )}

      <section>
        <h3 className="hc-heading">{t('endingScreen.sectionNumbers')}</h3>
        <table className="hc-numbers">
          <tbody>
            {NUMBERS.map(n => (
              <tr key={n}>
                <th>{n}</th>
                <td>{t(`endingScreen.emergencyNumbers.${n}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="hc-footer">
        <p><OlevalmisText text={t('endingScreen.visitOlevalmis')} /></p>
        <p>{t('printChecklist.footer')}</p>
      </footer>
    </>
  );
}

export default ChecklistContent;
