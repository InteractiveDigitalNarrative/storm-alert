import { useMemo } from 'react';
import waterIcon from '../assets/area-icons/water.svg';
import foodIcon from '../assets/area-icons/food.svg';
import heatIcon from '../assets/area-icons/heat.svg';
import lightIcon from '../assets/area-icons/light.svg';
import infoIcon from '../assets/area-icons/info.svg';
import medsIcon from '../assets/area-icons/meds.svg';
import './AreaTile.css';

// One preparation area as a square tile: a faceted background in the area's
// own colour and its icon in cream. The facets are plain triangles in small
// shades of one colour, lighter at the top left, darker at the bottom right.
const ICONS = { water: waterIcon, food: foodIcon, heat: heatIcon, light: lightIcon, info: infoIcon, meds: medsIcon };
const SEEDS = { water: 11, food: 18, heat: 25, light: 32, info: 39, meds: 46 };

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Triangles as { points, light } where light is -1..1 (used as a shade amount).
function buildFacets(seed, n = 5) {
  const r = rng(seed);
  const step = 100 / n;
  const pts = [];
  for (let y = 0; y <= n; y++) {
    const row = [];
    for (let x = 0; x <= n; x++) {
      const jx = x === 0 || x === n ? 0 : (r() - 0.5) * step * 0.8;
      const jy = y === 0 || y === n ? 0 : (r() - 0.5) * step * 0.8;
      row.push([x * step + jx, y * step + jy]);
    }
    pts.push(row);
  }
  const tris = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
      const pair = r() > 0.5 ? [[a, b, d], [a, d, c]] : [[a, b, c], [b, d, c]];
      for (const t of pair) {
        const cx = (t[0][0] + t[1][0] + t[2][0]) / 3;
        const cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
        const light = 0.14 - ((cx + cy) / 200) * 0.26 + (r() - 0.5) * 0.07;
        tris.push({ points: t.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' '), light });
      }
    }
  }
  return tris;
}

function AreaTile({ area, className = '' }) {
  const tris = useMemo(() => buildFacets(SEEDS[area] ?? 7), [area]);
  return (
    <div className={`area-tile area-tile--${area} ${className}`} aria-hidden="true">
      <svg className="area-tile__facets" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
        {tris.map((t, i) => {
          // mix the area colour toward white (light > 0) or black (light < 0)
          const fill = t.light >= 0
            ? `color-mix(in srgb, var(--area) ${Math.round(100 - t.light * 100)}%, #fff)`
            : `color-mix(in srgb, var(--area) ${Math.round(100 + t.light * 100)}%, #000)`;
          return <polygon key={i} points={t.points} style={{ fill, stroke: fill }} strokeWidth="0.3" />;
        })}
      </svg>
      <span className="area-tile__icon" style={{ '--icon': `url("${ICONS[area]}")` }} />
    </div>
  );
}

export default AreaTile;
