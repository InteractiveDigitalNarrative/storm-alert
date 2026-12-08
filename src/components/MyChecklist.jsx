import { useState } from 'react';
import './Account.css';
import ModalShell from './ui/ModalShell';
import { useTranslation } from '../hooks/useTranslation';
import { useAudioContext } from '../context/AudioContext';
import { useLanguage } from '../context/LanguageContext';
import { getChecklist, setChecklistTick } from '../lib/data';
import ChecklistContent from './ChecklistContent';
import { downloadChecklistPdf } from '../lib/checklistPdf';

// "My checklist", opened from the menu: the latest game's home checklist,
// with ticks the player sets as they get things. Device only.
function MyChecklist({ onClose }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { playSfx } = useAudioContext();
  const [list, setList] = useState(() => getChecklist());

  if (!list) return null;

  const tick = (key, on) => {
    setChecklistTick(key, on);
    setList(getChecklist());
  };

  const download = () => {
    playSfx('open');
    downloadChecklistPdf({ t, language, levels: list.levels, household: list.household, ticks: list.ticks }).catch(() => {});
  };

  const close = () => {
    playSfx('close');
    onClose();
  };

  const date = new Date(list.at).toLocaleDateString(language === 'et' ? 'et-EE' : 'en-GB');

  return (
    <ModalShell className="modal account-modal" label={t('printChecklist.title')} onEscape={close}>
      <div className="modal-content account-content my-checklist">
        <button type="button" className="close-modal" onClick={close} aria-label={t('settings.close')}><span aria-hidden="true">&times;</span></button>
        <h2>{t('printChecklist.title')}</h2>
        <p className="account-note-plain">{t('printChecklist.fromGame', { date })}</p>
        <ChecklistContent levels={list.levels} household={list.household} ticks={list.ticks} onTick={tick} />
        <button className="sa-btn sa-btn--line" type="button" onClick={download}>
          {t('printChecklist.button')}
        </button>
      </div>
    </ModalShell>
  );
}

export default MyChecklist;
