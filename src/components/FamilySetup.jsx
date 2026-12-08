import { useState } from 'react';
import './FamilySetup.css';
import { useAudioContext } from '../context/AudioContext';
import { useTranslation } from '../hooks/useTranslation';
import { useDialog } from '../hooks/useDialog';
import { getLastHousehold } from '../lib/data';
import { Arrow, Close } from './ui/icons';

// "Who's in your household?". Class prefix "hh-": the old "fs-" names clashed
// with the flashlight search styles.
function FamilySetup({ onClose }) {
  // Pre-filled with the last playthrough's household (device only).
  const [extras, setExtras] = useState(() => getLastHousehold() || []);
  const [showElderlyForm, setShowElderlyForm] = useState(false);
  const [elderlyName, setElderlyName] = useState('');
  const { playSfx } = useAudioContext();
  const { t } = useTranslation();
  const dialogRef = useDialog();

  const hasElderly = extras.some(m => m.type === 'elderly');

  const addAdult = () => {
    playSfx('purchase');
    setExtras(prev => [...prev, { type: 'adult' }]);
    setShowElderlyForm(false);
  };

  const addChild = () => {
    playSfx('purchase');
    setExtras(prev => [...prev, { type: 'child' }]);
    setShowElderlyForm(false);
  };

  const handleElderlyClick = () => {
    playSfx('open');
    setShowElderlyForm(true);
    setElderlyName('');
  };

  const addElderly = () => {
    const relation = elderlyName.trim();
    if (!relation) return;
    playSfx('purchase');
    setExtras(prev => [...prev, { type: 'elderly', relation }]);
    setShowElderlyForm(false);
    setElderlyName('');
  };

  const removeExtra = (index) => {
    playSfx('close');
    setExtras(prev => prev.filter((_, i) => i !== index));
  };

  const getMemberLabel = (m) => {
    if (m.type === 'adult') return t('familySetup.adultLabel');
    if (m.type === 'elderly') return m.relation ? m.relation.charAt(0).toUpperCase() + m.relation.slice(1) : t('familySetup.elderlyLabel');
    return t('familySetup.childLabel');
  };

  const getMemberTypeTag = (m) => {
    if (m.type === 'adult') return t('familySetup.adultTag');
    if (m.type === 'elderly') return t('familySetup.elderlyTag');
    return t('familySetup.childTag');
  };

  return (
    <div className="hh-overlay" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="hh-heading">
      <div className="hh-panel">

        <div className="hh-header">
          <h2 id="hh-heading">{t('familySetup.heading')}</h2>
          <p className="hh-subtitle">{t('familySetup.subtitle')}</p>
        </div>

        {/* Household member list */}
        <div className="hh-member-list">
          <div className="hh-member-row hh-member-you">
            <span className="hh-member-name">{t('familySetup.you')}</span>
            <span className="hh-member-tag hh-tag-you">{t('familySetup.alwaysPresent')}</span>
          </div>
          {extras.map((m, i) => (
            <div key={i} className={`hh-member-row hh-member-type-${m.type}`}>
              <span className="hh-member-name">{getMemberLabel(m)}</span>
              <span className={`hh-member-tag hh-tag-${m.type}`}>{getMemberTypeTag(m)}</span>
              <button
                type="button"
                className="hh-remove-btn"
                onClick={() => removeExtra(i)}
                aria-label={t('familySetup.remove', { name: getMemberLabel(m) })}
                title={t('familySetup.remove', { name: getMemberLabel(m) })}
              >
                <Close />
              </button>
            </div>
          ))}
        </div>

        {/* Add member buttons */}
        <div className="hh-add-buttons">
          <button type="button" className="hh-add-btn" onClick={addAdult}>
            {t('familySetup.addAdult')}
          </button>
          {!hasElderly && (
            <button type="button" className="hh-add-btn hh-add-elderly" onClick={handleElderlyClick}>
              {t('familySetup.addElderly')}
            </button>
          )}
          <button type="button" className="hh-add-btn hh-add-child" onClick={addChild}>
            {t('familySetup.addChild')}
          </button>
        </div>

        {/* Elderly name form */}
        {showElderlyForm && (
          <div className="hh-elderly-form">
            <label className="hh-elderly-label" htmlFor="hh-elderly-input">{t('familySetup.elderlyQuestion')}</label>
            <div className="hh-elderly-row">
              <input
              id="hh-elderly-input"
              className="hh-elderly-input"
              type="text"
              value={elderlyName}
              onChange={e => setElderlyName(e.target.value)}
              placeholder={t('familySetup.elderlyPlaceholder')}
              onKeyDown={e => { if (e.key === 'Enter') addElderly(); }}
              autoFocus
            />
            <button
              type="button"
              className="hh-elderly-add-btn"
              onClick={addElderly}
              disabled={!elderlyName.trim()}
            >
              {t('familySetup.addToHousehold')}
            </button>
            </div>
          </div>
        )}

        <button type="button" className="act-go hh-done-btn" onClick={() => { playSfx('open'); onClose({ extras }); }}>
          <span>{t('familySetup.done')}</span><Arrow aria-hidden="true" />
        </button>

      </div>
    </div>
  );
}

export default FamilySetup;
