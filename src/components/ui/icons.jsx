// Single-stroke icons drawn in code (no emoji). Decorative: the button text names the action.
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeLinecap: 'square', 'aria-hidden': true, focusable: false };

export const Arrow = (p) => <svg {...base} strokeWidth="2.6" {...p}><path d="M4 12h15M13 6l6 6-6 6" /></svg>;
export const Chevron = (p) => <svg {...base} strokeWidth="2.4" {...p}><path d="M9 5l7 7-7 7" /></svg>;
export const Close = (p) => <svg {...base} strokeWidth="2.6" {...p}><path d="M5 5l14 14M19 5L5 19" /></svg>;
export const Back = (p) => <svg {...base} strokeWidth="2.6" {...p}><path d="M20 12H5M11 6l-6 6 6 6" /></svg>;
export const Clock = (p) => <svg {...base} strokeWidth="2" {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
export const Thermo = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" /><path d="M12 9v7" /></svg>;
export const Wind = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3" /></svg>;
export const Cart = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M3 4h3l2.2 11h10.3L20.5 8H7" /><circle cx="9.5" cy="19.5" r="1.5" /><circle cx="17" cy="19.5" r="1.5" /></svg>;
export const Lock = (p) => <svg {...base} strokeWidth="2" {...p}><rect x="5" y="11" width="14" height="9" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>;
export const Tick = (p) => <svg {...base} strokeWidth="2.6" {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;

// The six preparation areas
export const Water = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z" /></svg>;
export const Food = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M5 10a7 4 0 0 1 14 0v9H5z" /><path d="M9 14v2M15 14v2" /></svg>;
export const Heat = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" /></svg>;
export const Light = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M4 9h9v6H4zM13 10l6-4v12l-6-4" /></svg>;
export const Info = (p) => <svg {...base} strokeWidth="2" {...p}><rect x="3" y="8" width="18" height="12" /><path d="M7 8l9-5" /><circle cx="15.5" cy="14" r="2.5" /><path d="M6 12h4M6 16h4" /></svg>;
export const Medicine = (p) => <svg {...base} strokeWidth="2" {...p}><g transform="rotate(-35 12 12)"><rect x="3.5" y="8.5" width="17" height="7" rx="3.5" /><path d="M12 8.5v7" /></g></svg>;
export const Person = (p) => <svg {...base} strokeWidth="2" {...p}><circle cx="12" cy="7.5" r="3.5" /><path d="M5 21c.8-4.5 3.5-7 7-7s6.2 2.5 7 7" /></svg>;
export const Child = (p) => <svg {...base} strokeWidth="2" {...p}><circle cx="12" cy="10" r="3" /><path d="M7 21c.6-3.6 2.4-5.5 5-5.5s4.4 1.9 5 5.5" /></svg>;
export const Elder = (p) => <svg {...base} strokeWidth="2" {...p}><circle cx="11" cy="7" r="3.5" /><path d="M4.5 21c.8-4.5 3.3-7 6.5-7 1.6 0 3 .6 4.1 1.7" /><path d="M18 13.5V21M18 13.5c0-1 1.5-1 1.5 0" /></svg>;
export const Plus = (p) => <svg {...base} strokeWidth="2.6" {...p}><path d="M12 5v14M5 12h14" /></svg>;

// Restock: a circular arrow
export const Restock = (p) => <svg {...base} strokeWidth="2.4" {...p}><path d="M19 12a7 7 0 1 1-2.05-4.95" /><path d="M19 4v4h-4" /></svg>;
// Warning: a triangle with a mark
export const Warn = (p) => <svg {...base} strokeWidth="2.2" {...p}><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17v.5" /></svg>;
// Phone handset
export const Phone = (p) => <svg {...base} strokeWidth="2" {...p}><path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z" /></svg>;
// Half: partly right
export const Half = (p) => <svg {...base} strokeWidth="2.2" {...p}><circle cx="12" cy="12" r="8" /><path d="M12 4v16" /><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none" /></svg>;
