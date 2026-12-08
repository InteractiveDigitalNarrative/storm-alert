import { useState } from 'react';
import { SheetFrame } from './ui/EntryFrame';
import { Arrow } from './ui/icons';
import { useTranslation } from '../hooks/useTranslation';

const AGE_BRACKETS = ['under_18', '18_24', '25_34', '35_44', '45_54', '55_64', '65_plus'];
const GENDERS = ['male', 'female', 'non_binary', 'prefer_not_say'];
const PREP_LEVELS = ['fully', 'somewhat', 'never'];
// Same scale + labels as the post-game question (PostRating) → true pre/post pair.
const FEEL_LEVELS = ['fully', 'somewhat', 'not_at_all'];

// knownAge / knownGender come from the library profile; those questions are hidden
function Demography({ knownAge = null, knownGender = null, onSubmit, onSkip }) {
  const { t } = useTranslation();
  const [age, setAge] = useState(knownAge || '');
  const [gender, setGender] = useState(knownGender || '');
  const [prep, setPrep] = useState('');
  const [feel, setFeel] = useState('');

  const canContinue = age && gender && prep && feel;

  const handleContinue = () => {
    if (!canContinue) return;
    onSubmit({ age, gender, prep_before: prep, feel_prepared_before: feel });
  };

  // One question with a few answers: real radio buttons, so arrow keys and
  // screen readers work.
  const choiceGroup = (id, label, keys, value, onPick, labelKey) => (
    <fieldset className="sa-choices">
      <legend className="sa-legend" id={id}>{label}</legend>
      {keys.map((key) => (
        <label key={key} className="sa-choice">
          <input type="radio" name={id} value={key} checked={value === key} onChange={() => onPick(key)} />
          <span>{t(`${labelKey}.${key}`)}</span>
        </label>
      ))}
    </fieldset>
  );

  return (
    <SheetFrame
      photo="storm-cabin"
      title={<h1 className="sa-entry__title">{t('demography.title')}</h1>}
      actions={
        <div className="sa-survey__actions">
          <button className="sa-btn sa-btn--go" type="submit" form="survey-form" disabled={!canContinue}>
            <span>{t('demography.continue')}</span><Arrow />
          </button>
          <button className="sa-btn sa-btn--plain" type="button" onClick={onSkip}>
            {t('demography.skip')}
          </button>
        </div>
      }
    >
      <form id="survey-form" className="sa-survey" onSubmit={(e) => { e.preventDefault(); handleContinue(); }}>
        <p className="sa-body sa-survey__lede">{t('demography.subtitle')}</p>

        <div className="sa-survey__grid">
          {!knownAge && (
            <div className="sa-field">
              <label htmlFor="demo-age">{t('demography.ageLabel')}</label>
              <select id="demo-age" value={age} onChange={(e) => setAge(e.target.value)}>
                <option value="">{t('demography.selectPlaceholder')}</option>
                {AGE_BRACKETS.map((key) => (
                  <option key={key} value={key}>{t(`demography.ageOptions.${key}`)}</option>
                ))}
              </select>
            </div>
          )}

          {!knownGender && choiceGroup('demo-gender', t('demography.genderLabel'), GENDERS, gender, setGender, 'demography.genderOptions')}
          {choiceGroup('demo-prep', t('demography.prepLabel'), PREP_LEVELS, prep, setPrep, 'demography.prepOptions')}
          {/* How prepared they feel now: pairs with the post-game question */}
          {choiceGroup('demo-feel', t('demography.feelLabel'), FEEL_LEVELS, feel, setFeel, 'postRating.options')}
        </div>
      </form>
    </SheetFrame>
  );
}

export default Demography;
