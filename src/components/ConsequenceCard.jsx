import './ConsequenceCard.css';
import { useTranslation } from '../hooks/useTranslation';
import { resultKey, displayLevel } from '../lib/weakAreas';

import { Tick } from './ui/icons';
import waterIcon from '../assets/area-icons/water.svg';
import foodIcon from '../assets/area-icons/food.svg';
import heatIcon from '../assets/area-icons/heat.svg';
import lightIcon from '../assets/area-icons/light.svg';
import infoIcon from '../assets/area-icons/info.svg';
import medsIcon from '../assets/area-icons/meds.svg';

// The planning screen's area icons in the area colour (were emoji)
const CATEGORY_ICONS = { light: lightIcon, heat: heatIcon, water: waterIcon, food: foodIcon, info: infoIcon, medication: medsIcon };
const CATEGORY_AREA = { light: 'light', heat: 'heat', water: 'water', food: 'food', info: 'info', medication: 'meds' };
const GAME_VARS = { light: 'prep_light', heat: 'prep_heat', water: 'prep_water', food: 'prep_food', info: 'prep_info', medication: 'prep_medication' };

export default function ConsequenceCard({ category, gameVars }) {
  const { t } = useTranslation();

  const gameVar = GAME_VARS[category];
  if (!gameVar) return null;

  // Text and level follow how the player got there (see resultKey)
  const level = displayLevel(gameVar, gameVars);
  const result = t(`consequenceCard.categories.${category}.results.${resultKey(gameVar, gameVars)}`);
  const label = t(`consequenceCard.categories.${category}.label`);
  const levelLabel = t(`consequenceCard.levelLabels.${level}`);

  if (!result) return null;

  return (
    <div className={`cq-card is-level-${level}`}>
      <div className="cq-header">
        <span className="cq-icon" data-area={CATEGORY_AREA[category]} style={{ '--icon': `url("${CATEGORY_ICONS[category]}")` }} aria-hidden="true" />
        <div className="cq-title-block">
          <span className="cq-label">{label}</span>
          <span className="cq-level-label">{levelLabel}</span>
        </div>
        <div className="cq-dots">
          {[0, 1].map(i => (
            <span key={i} className={`cq-dot ${i < level ? 'filled' : ''}`} />
          ))}
        </div>
      </div>

      <div className="cq-prepared">
        {t('consequenceCard.youPrepared')} <strong>{result.prepared}</strong>
      </div>

      <div className="cq-consequence">
        {level === 2 && <Tick className="cq-check" aria-hidden="true" />}
        {/* The phone's real battery at dawn (charging beforehand changes it) */}
        {String(result.consequence).replace('{{battery}}', gameVars?.phone_battery ?? 9)}
      </div>

      {result.tip && (
        <div className="cq-tip">{result.tip}</div>
      )}
    </div>
  );
}
