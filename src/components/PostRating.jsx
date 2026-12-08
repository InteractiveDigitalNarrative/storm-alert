import { useState } from 'react';
import './Demography.css';
import { useTranslation } from '../hooks/useTranslation';
import { momentPicture } from '../lib/scenePictures';
import { useDialog } from '../hooks/useDialog';

const BASE_URL = import.meta.env.BASE_URL;

const LEVELS = ['fully', 'somewhat', 'not_at_all'];

// Post-game self-rating, shown BEFORE the ending screen so the scores there
// can't sway the answer. Only shown to players who agreed to share data.
// Same look as the start survey (reuses Demography.css).
function PostRating({ onDone }) {
  const { t } = useTranslation();
  const dialogRef = useDialog();
  const [level, setLevel] = useState('');

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('postRating.title')}
      className="demo-screen"
      style={{ backgroundImage: `url(${momentPicture('results', 'street-night.jpg')})` }}
    >
      <div className="demo-overlay" />
      <div className="demo-vignette" />

      <div className="demo-card">
        <h1 className="demo-title">{t('postRating.title')}</h1>
        <p className="demo-subtitle">{t('postRating.subtitle')}</p>

        <div className="demo-field">
          {/* Pick one: real radio buttons, the same as the start survey */}
          <fieldset className="sa-choices">
            <legend className="demo-label">{t('postRating.question')}</legend>
            {LEVELS.map((key) => (
              <label key={key} className="sa-choice">
                <input type="radio" name="post-rating" value={key} checked={level === key} onChange={() => setLevel(key)} />
                <span>{t(`postRating.options.${key}`)}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="demo-actions">
          <button className="sa-btn sa-btn--plain demo-skip" type="button" onClick={() => onDone(null)}>
            {t('postRating.skip')}
          </button>
          <button
            className="sa-btn sa-btn--go demo-continue"
            type="button"
            onClick={() => onDone(level)}
            disabled={!level}
          >
            {t('postRating.continue')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default PostRating;
