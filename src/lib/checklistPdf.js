// Builds the home checklist as an A4 PDF and downloads it. Made on the device
// only: nothing is stored or sent. jsPDF is loaded on the first click so the
// game itself does not get heavier.
// Same content as "My checklist" (ChecklistContent.jsx); the relative's typed
// name is left out on purpose.

import { rankAreas } from './weakAreas';
import { OLEVALMIS_URL } from './olevalmis';

const NUMBERS = ['112', '1220', '1247', '1343'];
const PAGE_W = 210;
const MARGIN = 16;
const TEXT_W = PAGE_W - 2 * MARGIN;
const BOX = 5;       // tick box size, mm
const LINE = 5.6;    // line height, mm (11.5pt text)

// Colours (RGB). Kept light so the page still prints well.
const NAVY = [19, 34, 58];
const INK = [28, 37, 51];
const MUTED = [97, 106, 120];
const LINE_C = [222, 214, 200];
const AMBER = [224, 154, 43];
const SECTION = {
  fix: { bar: [181, 64, 47], tint: [251, 238, 235] },
  also: { bar: [208, 138, 30], tint: [252, 244, 230] },
  covered: { bar: [46, 122, 78], tint: [236, 245, 239] },
};
const AREA = {
  prep_water: [47, 111, 174],
  prep_food: [122, 139, 47],
  prep_heat: [196, 85, 44],
  prep_light: [180, 128, 20],
  prep_info: [42, 138, 138],
  prep_medication: [63, 138, 90],
};

export async function downloadChecklistPdf({ t, language, levels, household, ticks = {} }) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const { fixFirst, alsoWorkOn, covered } = rankAreas(t, levels, household);
  const size = household?.size || 1;
  const date = new Date().toLocaleDateString(language === 'et' ? 'et-EE' : 'en-GB');
  const fill = (c) => doc.setFillColor(...c);
  const stroke = (c) => doc.setDrawColor(...c);
  const color = (c) => doc.setTextColor(...c);

  // ── Title band ─────────────────────────────────────────────
  fill(NAVY); doc.rect(0, 0, PAGE_W, 40, 'F');
  fill(AMBER); doc.rect(0, 40, PAGE_W, 1.4, 'F');
  color(AMBER); doc.setFont('helvetica', 'bold').setFontSize(9);
  doc.text(t('printChecklist.brand'), MARGIN, 14, { charSpace: 0.9 });
  color([255, 255, 255]); doc.setFontSize(24);
  doc.text(t('printChecklist.title'), MARGIN, 26);
  color([190, 200, 214]); doc.setFont('helvetica', 'normal').setFontSize(10.5);
  doc.text(t('printChecklist.fromGame', { date }), MARGIN, 34);

  let y = 52;

  // Wrap text to a width, returns lines
  const wrap = (text, width) => doc.splitTextToSize(String(text), width);

  // One section: coloured side bar, heading, items with tick boxes
  const section = (title, kind, items, textFor) => {
    if (!items.length) return;
    const style = SECTION[kind];
    const textX = MARGIN + 7 + BOX + 4;
    const textW = PAGE_W - MARGIN - 5 - textX;
    // measure first so the background fits
    doc.setFont('helvetica', 'normal').setFontSize(11.5);
    const rows = items.map(area => ({ area, lines: wrap(textFor(area), textW) }));
    const height = 13 + rows.reduce((h, r) => h + 6 + r.lines.length * LINE + 3, 0) + 1;
    fill(style.tint); doc.roundedRect(MARGIN, y, TEXT_W, height, 2, 2, 'F');
    fill(style.bar); doc.rect(MARGIN, y, 1.8, height, 'F');
    color(style.bar); doc.setFont('helvetica', 'bold').setFontSize(10);
    doc.text(title.toUpperCase(), MARGIN + 7, y + 8, { charSpace: 0.6 });
    let iy = y + 16.5;
    for (const { area, lines } of rows) {
      // tick box
      fill([255, 255, 255]); stroke(MUTED); doc.setLineWidth(0.35);
      doc.roundedRect(MARGIN + 7, iy - BOX + 0.8, BOX, BOX, 0.6, 0.6, 'FD');
      if (ticks[area.key]) {
        stroke(INK); doc.setLineWidth(0.6);
        doc.line(MARGIN + 8, iy - 1.3, MARGIN + 9.3, iy + 0.2);
        doc.line(MARGIN + 9.3, iy + 0.2, MARGIN + 11.3, iy - 3);
      }
      // area name in its colour, tip below
      color(AREA[area.key] || INK); doc.setFont('helvetica', 'bold').setFontSize(11.5);
      doc.text(t(`endingScreen.categoryLabels.${area.key}`), textX, iy);
      color(INK); doc.setFont('helvetica', 'normal');
      doc.text(lines, textX, iy + 6);
      iy += 6 + lines.length * LINE + 3;
    }
    y += height + 6;
  };

  // The household's water amount goes with the Water line, wherever it lands
  const waterLine = t('printChecklist.water', { litres: size * 3 * 3 });
  const withWater = (area, text) => {
    if (area.key !== 'prep_water') return text;
    return `${/[.!?]$/.test(text) ? text : `${text}.`} ${waterLine}`;
  };
  section(t('endingScreen.sectionFixFirst'), 'fix', fixFirst, a => withWater(a, a.tip));
  section(t('endingScreen.sectionAlsoWorkOn'), 'also', alsoWorkOn, a => withWater(a, a.tip));
  section(t('printChecklist.covered'), 'covered', covered, a => withWater(a, t('printChecklist.coveredNote')));

  // ── Emergency numbers: 2 × 2 boxes ─────────────────────────
  y += 2;
  color(NAVY); doc.setFont('helvetica', 'bold').setFontSize(10);
  doc.text(t('endingScreen.sectionNumbers').toUpperCase(), MARGIN, y, { charSpace: 0.6 });
  y += 5;
  const gap = 4;
  const boxW = (TEXT_W - gap) / 2;
  const boxH = 21;
  NUMBERS.forEach((n, i) => {
    const bx = MARGIN + (i % 2) * (boxW + gap);
    const by = y + Math.floor(i / 2) * (boxH + gap);
    const urgent = n === '112';
    fill(urgent ? NAVY : [255, 255, 255]); stroke(urgent ? NAVY : LINE_C); doc.setLineWidth(0.3);
    doc.roundedRect(bx, by, boxW, boxH, 2, 2, 'FD');
    color(urgent ? [255, 138, 115] : [181, 64, 47]); doc.setFont('helvetica', 'bold').setFontSize(24);
    doc.text(n, bx + 6, by + 13.5);
    color(urgent ? [255, 255, 255] : INK); doc.setFont('helvetica', 'normal').setFontSize(10.5);
    const label = wrap(t(`endingScreen.emergencyNumbers.${n}`), boxW - 40);
    doc.text(label, bx + 35, by + 12 - (label.length - 1) * 2.2);
  });
  y += 2 * boxH + gap + 9;

  // ── Footer ─────────────────────────────────────────────────
  stroke(LINE_C); doc.setLineWidth(0.3); doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 5;
  color(MUTED); doc.setFont('helvetica', 'normal').setFontSize(9.5);
  // The sentence with "olevalmis.ee" in blue and clickable
  const visit = t('endingScreen.visitOlevalmis');
  const at = visit.indexOf('olevalmis.ee');
  if (at < 0) {
    doc.text(visit, MARGIN, y);
  } else {
    const before = visit.slice(0, at);
    const after = visit.slice(at + 'olevalmis.ee'.length);
    let x = MARGIN;
    doc.text(before, x, y); x += doc.getTextWidth(before);
    color([47, 111, 174]);
    doc.textWithLink('olevalmis.ee', x, y, { url: OLEVALMIS_URL });
    x += doc.getTextWidth('olevalmis.ee');
    color(MUTED); doc.text(after, x, y);
  }
  doc.text(t('printChecklist.footer'), MARGIN, y + 5);

  doc.save(t('printChecklist.fileName'));
}
