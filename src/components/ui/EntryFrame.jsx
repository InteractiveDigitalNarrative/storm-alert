import '../../styles/entry.css';
import Snowfall from './Snowfall';

const BASE_URL = import.meta.env.BASE_URL;

// A full-screen cover: the photo fills the screen (slow drift, light snow) and a
// solid ink panel carries all the text and the choices.
export function CoverFrame({ photo, className = '', children, ...rest }) {
  return (
    <div className={`sa-cover ${className}`.trim()} {...rest}>
      <div className="sa-photo sa-cover__photo"><img src={`${BASE_URL}Images/scenes/${photo}.jpg`} alt="" /></div>
      <Snowfall />
      <main className="sa-cover__panel">{children}</main>
      <div className="sa-cover__eu"><EuLogo /></div>
    </div>
  );
}

// A paper sheet laid over the night scene, for screens that are mostly reading.
// Title on an ink head, text in the middle (scrolls if it must), actions pinned at the foot.
export function SheetFrame({ photo, title, actions, children, ...rest }) {
  return (
    <div className="sa-sheetscreen" {...rest}>
      <div className="sa-photo sa-cover__photo"><img src={`${BASE_URL}Images/scenes/${photo}.jpg`} alt="" /></div>
      <Snowfall count={40} />
      <main className="sa-sheet">
        <div className="sa-sheet__head">{title}</div>
        <div className="sa-sheet__body">{children}</div>
        <div className="sa-sheet__foot">{actions}</div>
      </main>
    </div>
  );
}

export function EuLogo() {
  return (
    <div className="sa-entry__eu">
      <img src={`${BASE_URL}Images/EULogo.jpg`} alt="Co-funded by the European Union" />
    </div>
  );
}

// Splits a title written with "\n" into lines.
export function Lines({ text }) {
  return text.split('\n').map((line, i, arr) => (
    <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
  ));
}
