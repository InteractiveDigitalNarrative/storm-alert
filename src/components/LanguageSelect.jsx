import { CoverFrame } from './ui/EntryFrame';

// The cover: the first thing a player sees. Shown before a language is known,
// so every line is given in both languages.
// The line under the title is a stand-in (first line of "About") until the final line is chosen.
function LanguageSelect({ onSelect }) {
  return (
    <CoverFrame photo="storm-cabin">
      <p className="sa-meta" lang="et">Tormihoiatus</p>
      <p className="sa-display">Storm<br />Alert</p>
      <p className="sa-cover__line">A severe winter storm is closing in.</p>
      <p className="sa-cover__line-et" lang="et">Raske talvetorm on lähenemas.</p>

      <h1 className="sa-cover__ask">Choose your language <span lang="et">· Valige keel</span></h1>
      <div className="sa-btn-pair">
        <button type="button" className="sa-btn sa-btn--line" lang="en" onClick={() => onSelect('en')}>
          English
        </button>
        <button type="button" className="sa-btn sa-btn--line" lang="et" onClick={() => onSelect('et')}>
          Eesti keel
        </button>
      </div>
    </CoverFrame>
  );
}

export default LanguageSelect;
