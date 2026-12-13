/* export.js — Construccion de exportaciones de candidatos (CSV, TXT, XLSX, PDF).
 *
 * Logica PURA de formato: recibe filas YA en texto (displayRows: objetos { clave: 'valor' }) y la libreria
 * (ExcelJS / jsPDF) como parametro. No depende del DOM ni de los catalogos, asi que corre igual en el
 * navegador y en pruebas de Node (por eso se puede verificar de verdad antes de entregar).
 *
 * - CSV: SOLO cabecera + filas (sin titulos), limpio para importar a una base de datos.
 * - TXT y PDF: un candidato por bloque, con secciones y etiquetas (legible como la ficha, y copiable).
 * - XLSX: tabla profesional con cabecera fija, columnas Ref/Nombre fijas, filtro, anchos y ajuste de texto.
 */

export const COLUMNS = [
  { key: 'ref', h: 'Ref', w: 13 },
  { key: 'firstName', h: 'First name', w: 15 },
  { key: 'lastName', h: 'Last name', w: 15 },
  { key: 'status', h: 'Status', w: 16 },
  { key: 'level', h: 'Level', w: 14 },
  { key: 'phone', h: 'Phone', w: 18 },
  { key: 'email', h: 'Email', w: 26 },
  { key: 'authorized', h: 'Authorized', w: 11 },
  { key: 'english', h: 'English', w: 15 },
  { key: 'specialties', h: 'Specialties', w: 42 },
  { key: 'title', h: 'Title', w: 18 },
  { key: 'coq', h: 'Cert. of Qualification', w: 13 },
  { key: 'wah', h: 'WAH', w: 18 },
  { key: 'whmis', h: 'WHMIS', w: 9 },
  { key: 'fourstep', h: '4-Step', w: 9 },
  { key: 'machinery', h: 'Machinery', w: 28 },
  { key: 'license', h: 'Driver licence', w: 12 },
  { key: 'vehicle', h: 'Vehicle', w: 9 },
  { key: 'travel', h: 'Travel radius', w: 16 },
  { key: 'union', h: 'Union', w: 20 },
  { key: 'availability', h: 'Availability', w: 16 },
  { key: 'region', h: 'Region', w: 24 },
  { key: 'city', h: 'City', w: 15 },
  { key: 'otherLangs', h: 'Other languages', w: 20 },
  { key: 'stage', h: 'Stage', w: 14 },
  { key: 'missing', h: 'Missing for Ready', w: 26 },
  { key: 'summary', h: 'Summary', w: 46 },
  { key: 'source', h: 'Source', w: 20 },
  { key: 'received', h: 'Received', w: 20 },
];

/* Secciones para los formatos legibles (TXT, PDF y "copiar todo" de la ficha). Como la ficha. */
export const SECTIONS = [
  { t: 'Applicant', rows: [['Phone', 'phone'], ['Email', 'email'], ['Authorized to work', 'authorized'], ['Location', 'location'], ['English', 'english'], ['Other languages', 'otherLangs']] },
  { t: 'Experience', rows: [['Specialties', 'specialties'], ['Title', 'title'], ['Cert. of Qualification', 'coq']] },
  { t: 'Safety', rows: [['WAH', 'wah'], ['WHMIS', 'whmis'], ['4 Steps', 'fourstep'], ['Machinery', 'machinery']] },
  { t: 'Logistics', rows: [['Driver licence', 'license'], ['Vehicle', 'vehicle'], ['Travel', 'travel'], ['Union', 'union'], ['Availability', 'availability']] },
  { t: 'Classification', rows: [['Summary', 'summary'], ['Stage', 'stage'], ['Missing for Ready', 'missing'], ['Source', 'source']] },
];

const NAVY = '0E3A5E';
const esc = (v) => (v == null ? '' : String(v));

/* ---------- CSV (solo cabecera + filas, para importar a base de datos) ---------- */
function csvCell(v) { let s = esc(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'; return s; }
export function buildCSV(rows) {
  const lines = [COLUMNS.map((c) => csvCell(c.h)).join(',')];
  rows.forEach((r) => lines.push(COLUMNS.map((c) => csvCell(r[c.key])).join(',')));
  return '﻿' + lines.join('\r\n');
}

/* ---------- texto de UN candidato (bloque legible; sirve para TXT y para "copiar todo") ---------- */
export function candidateText(r) {
  const L = [];
  L.push(`#${r.ref}   ${esc(r.firstName)} ${esc(r.lastName)}`.trimEnd());
  L.push(`Status: ${r.status || '-'}   |   Level: ${r.level || '-'}   |   WAH: ${r.wah || '-'}`);
  L.push(`Received: ${r.received || '-'}`);
  L.push('');
  SECTIONS.forEach((sec) => {
    const vals = sec.rows.filter(([, k]) => esc(r[k]).trim() !== '');
    if (!vals.length) return;
    L.push(sec.t.toUpperCase());
    const wLab = Math.max(...sec.rows.map(([lab]) => lab.length));
    vals.forEach(([lab, k]) => L.push(`  ${(lab + ':').padEnd(wLab + 2)} ${esc(r[k])}`));
    L.push('');
  });
  return L.join('\n').trimEnd();
}

/* ---------- TXT (reporte completo, un candidato por bloque) ---------- */
export function buildTXT(rows, meta) {
  const bar = '='.repeat(74), dash = '-'.repeat(74), L = [];
  L.push(bar, (meta.titulo || 'Candidate Database').toUpperCase(), meta.sub || '', bar, '');
  rows.forEach((r) => { L.push(candidateText(r).replace(/\n/g, '\r\n')); L.push('', dash, ''); });
  return L.join('\r\n');
}

/* ---------- XLSX (tabla profesional) ---------- */
export async function buildXLSX(ExcelJS, rows, meta) {
  const wb = new ExcelJS.Workbook();
  wb.creator = meta.titulo || 'North Peak'; wb.created = new Date();
  const ws = wb.addWorksheet('Candidates', { views: [{ state: 'frozen', xSplit: 3, ySplit: 3 }] });   // fija cabecera + Ref/Nombre
  const n = COLUMNS.length;
  const thin = { style: 'thin', color: { argb: 'FFD9E1EC' } };
  const border = { top: thin, bottom: thin, left: thin, right: thin };
  ws.mergeCells(1, 1, 1, n);
  const t = ws.getCell(1, 1); t.value = meta.titulo || 'Candidate Database'; t.font = { bold: true, size: 14, color: { argb: 'FF' + NAVY } }; t.alignment = { vertical: 'middle' }; ws.getRow(1).height = 26;
  ws.mergeCells(2, 1, 2, n);
  const s = ws.getCell(2, 1); s.value = meta.sub || ''; s.font = { italic: true, size: 10, color: { argb: 'FF6F7D98' } };
  const hr = ws.getRow(3);
  COLUMNS.forEach((c, i) => { const cell = hr.getCell(i + 1); cell.value = c.h; cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + NAVY } }; cell.alignment = { vertical: 'middle', wrapText: true }; cell.border = border; });
  hr.height = 22;
  const wrap = new Set(['specialties', 'summary', 'machinery', 'missing', 'union']);
  rows.forEach((r, ri) => {
    const row = ws.getRow(4 + ri);
    COLUMNS.forEach((c, i) => {
      const cell = row.getCell(i + 1); cell.value = esc(r[c.key]);
      cell.alignment = { vertical: 'top', wrapText: wrap.has(c.key) };
      cell.border = border;
      if (ri % 2) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F7FB' } };
    });
  });
  COLUMNS.forEach((c, i) => { ws.getColumn(i + 1).width = c.w; });
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: n } };
  return wb;
}

/* ---------- PDF (reporte legible y COPIABLE, un candidato por bloque, como la ficha) ---------- */
export function buildPDF(jsPDFCtor, rows, meta) {
  const doc = new jsPDFCtor({ unit: 'pt', format: 'a4' });
  const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight();
  const M = 42, CW = PW - M * 2, LABW = 118;
  const navy = [14, 58, 94], gold = [140, 110, 20], ink = [25, 30, 40], mut = [108, 122, 148];
  let y = M;
  const need = (h) => { if (y + h > PH - M) { doc.addPage(); y = M; } };

  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(...navy);
  doc.text(meta.titulo || 'Candidate Database', M, y + 6); y += 24;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...mut);
  doc.text(meta.sub || '', M, y); y += 16;
  doc.setDrawColor(205, 216, 232); doc.setLineWidth(1); doc.line(M, y, M + CW, y); y += 20;

  rows.forEach((r) => {
    need(96);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...ink);
    doc.text((`${esc(r.firstName)} ${esc(r.lastName)}`).trim() || esc(r.ref), M, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...mut);
    doc.text(`#${esc(r.ref)}   ${r.received ? '·  ' + r.received : ''}`, M, y + 13); y += 26;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.setTextColor(...navy);
    doc.text(`${r.status || '-'}    ·    ${r.level || '-'}    ·    ${r.wah || '-'}`, M, y); y += 8;
    doc.setDrawColor(230, 236, 245); doc.setLineWidth(0.6); doc.line(M, y, M + CW, y); y += 14;
    SECTIONS.forEach((sec) => {
      const vals = sec.rows.filter(([, k]) => esc(r[k]).trim() !== '');
      if (!vals.length) return;
      need(18);
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(...gold);
      doc.text(sec.t.toUpperCase(), M, y); y += 13;
      vals.forEach(([lab, k]) => {
        const lines = doc.splitTextToSize(esc(r[k]), CW - LABW);
        need(Math.max(13, lines.length * 11) + 2);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...mut);
        doc.text(lab, M + 6, y);
        doc.setTextColor(...ink);
        doc.text(lines, M + LABW, y);
        y += Math.max(13, lines.length * 11);
      });
      y += 5;
    });
    doc.setDrawColor(200, 212, 228); doc.setLineWidth(0.9); doc.line(M, y, M + CW, y); y += 18;
  });

  const p = doc.internal.getNumberOfPages();
  for (let i = 1; i <= p; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(150); doc.text(`${esc(meta.titulo)}`, M, PH - 18); doc.text(`page ${i} of ${p}`, PW - M - 50, PH - 18); }
  return doc;
}
