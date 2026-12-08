import './NotebookButton.css';
import { useNotebook } from '../context/NotebookContext';
import { useTranslation } from '../hooks/useTranslation';

// Notebook icon: lines of a page, reused in the pill.
function PageIcon({ className, withPen = false }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path className="nb-page" d="M6 3h10l3 3v15H6z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path className="nb-line nb-l1" d="M9 9h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path className="nb-line nb-l2" d="M9 13h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path className="nb-line nb-l3" d="M9 17h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      {withPen && (
        <path className="nb-pen" d="M16 4.5l3.5 3.5-6.8 6.8-4.2.9.9-4.2z" />
      )}
    </svg>
  );
}

// Floating notebook button, available on the menu and throughout the experience.
// When the story asks to write something down: the icon "writes" (pen draws its
// lines, amber ring pulses), then a "Worth noting" label slides out of it with a
// drawn underline under the section name. Plays once per nudge (keyed on nudgeId).
function NotebookButton({ inline = false }) {
  const { t } = useTranslation();
  const { open, isOpen, nudgeSection, nudgeId, hasContent } = useNotebook();

  if (isOpen) return null;

  const nudged = Boolean(nudgeSection);

  return (
    <div className={inline ? 'nbtn-inline' : 'nbtn-wrap'}>
      <button
        key={nudged ? `n${nudgeId}` : 'idle'}
        className={`${inline ? 'bar-tool' : 'nbtn-fab'} ${nudged ? 'nbtn-fab-nudged' : ''} ${hasContent ? 'nbtn-fab-filled' : ''}`}
        onClick={() => open(nudgeSection || undefined)}
        aria-label={t('notebook.open')}
        title={t('notebook.open')}
      >
        {nudged && <span className="nbtn-ring" aria-hidden="true" />}
        <PageIcon className="nbtn-icon" withPen={nudged} />
        {nudged && <span className="nbtn-dot" aria-hidden="true" />}
      </button>
      {nudged && (
        <button
          key={`p${nudgeId}`}
          className="nbtn-pill"
          onClick={() => open(nudgeSection)}
        >
          <PageIcon className="nbtn-pill-icon" />
          {t('notebook.nudge')}
          <span className="nbtn-pill-section">
            {t(`notebook.sections.${nudgeSection}.label`)}
            <svg className="nbtn-pill-under" viewBox="0 0 140 8" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 5 C 30 2, 60 7, 90 4 S 130 3, 138 5" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}

export default NotebookButton;
