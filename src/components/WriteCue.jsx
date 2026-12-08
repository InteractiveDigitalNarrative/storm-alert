import { useEffect, useRef, useState } from 'react';
import './WriteCue.css';

// ids of cues that already played this session: screens that are revisited
// (light plan, heat plan) show the finished look instead of replaying.
const played = new Set();

// "Write this down" line with a small writing animation: a notebook icon whose
// lines are drawn by a pen (amber ring pulses), then an underline draws under
// the text. Plays once on mount. Calm mode / reduce motion show the end state.
// Pass the sentence as `html` (may hold <strong>) or as children.
function WriteCue({ html, children, className = '', as: TagProp = 'p', delay = 400, id, area = false, onClick, action }) {
  const [still] = useState(() => (id ? played.has(id) : false));
  useEffect(() => { if (id) played.add(id); }, [id]);
  // Start only once the card is on screen (on long screens it sits below the fold)
  const ref = useRef(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect(); }
    }, { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const textProps = html
    ? { dangerouslySetInnerHTML: { __html: html.replace(/^\s*🗒️\s*/u, '') } }
    : { children: typeof children === 'string' ? children.replace(/^\s*🗒️\s*/u, '') : children };
  let Tag = TagProp;
  // With onClick the whole card is a button; `action` is the small line under the text.
  if (onClick) Tag = 'button';
  return (
    <Tag ref={ref} {...(onClick ? { type: 'button', onClick } : {})} className={`write-cue ${area ? 'write-cue--area' : ''} ${still ? 'write-cue--still' : ''} ${seen ? '' : 'write-cue--waiting'} ${className}`} style={{ '--cue-delay': `${delay}ms` }}>
      <span className="write-cue-sweep" aria-hidden="true" />
      <span className="write-cue-icon" aria-hidden="true">
        <span className="write-cue-ring" />
        <svg viewBox="0 0 24 24">
          <path className="wc-page" d="M6 3h10l3 3v15H6z" />
          <path className="wc-line wc-l1" d="M9 9h7" />
          <path className="wc-line wc-l2" d="M9 13h7" />
          <path className="wc-line wc-l3" d="M9 17h4" />
          <path className="wc-pen" d="M16 4.5l3.5 3.5-6.8 6.8-4.2.9.9-4.2z" />
        </svg>
      </span>
      <span className="write-cue-text">
        <span className="write-cue-u" {...textProps} />
        {action && <span className="write-cue-action">{action} <span aria-hidden="true">→</span></span>}
      </span>
    </Tag>
  );
}

export default WriteCue;
