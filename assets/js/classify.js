/* classify.js — CLASIFICADOR. Funcion PURA: recibe las respuestas crudas (y opcionalmente "now" para
 * pruebas deterministas) y devuelve categoria, nivel por especialidad, estado de WAH, que le falta y
 * etiquetas. No toca el DOM, Firestore ni estado global. El panel la corre sobre las respuestas
 * ORIGINALES (lo calculado en el navegador del candidato se puede manipular; aqui manda el panel).
 *
 * NO usa origen, edad, sexo ni motivo protegido. El vehiculo NUNCA cambia el estado: solo es etiqueta.
 */
import { RULES, RULES_VERSION } from '../../config/rules.js?v=1';
import { ANOS } from '../../config/trades.js?v=3';

const MINA = Object.fromEntries(ANOS.map((a) => [a.id, a.minA]));
const ORDEN = { beginner: 1, intermediate: 2, expert: 3 };

/* Nivel por años de experiencia (minimo del rango). */
export function nivelDeAnos(yearsId) {
  const a = MINA[yearsId] != null ? MINA[yearsId] : 0;
  if (a >= RULES.nivel.expertoDesde) return 'expert';
  if (a >= RULES.nivel.intermedioDesde) return 'intermediate';
  return 'beginner';
}

/* Meses transcurridos desde una fecha 'YYYY-MM'. null si no es valida. */
export function mesesDesde(ym, now) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(ym || '')); if (!m) return null;
  const d = now ? new Date(now) : new Date();
  return (d.getFullYear() - +m[1]) * 12 + (d.getMonth() + 1 - +m[2]);
}

/* Estado del WAH: vigente / vencido / por-vencer / sin-fecha / none / unknown. */
export function evaluarWah(safety, now) {
  const w = (safety && safety.wah) || {};
  if (w.has === 'unknown') return { tiene: 'unknown', estado: 'unknown', vigente: false, vencido: false, porVencer: false };
  if (w.has !== 'yes') return { tiene: false, estado: 'none', vigente: false, vencido: false, porVencer: false };
  const meses = mesesDesde(w.date, now);
  if (meses == null) return { tiene: true, estado: 'sin-fecha', vigente: true, vencido: false, porVencer: false }; // dijo que si, sin fecha: se asume vigente (verificar)
  const vencido = meses > RULES.wahVigenciaMeses;
  const porVencer = !vencido && (RULES.wahVigenciaMeses - meses) <= RULES.wahPorVencerMeses;
  return { tiene: true, estado: vencido ? 'vencido' : (porVencer ? 'por-vencer' : 'vigente'), vigente: !vencido, vencido, porVencer, meses };
}

/* CLASIFICACION principal. */
export function clasificar(r, now) {
  r = r || {};
  const specs = Array.isArray(r.specialties) ? r.specialties : [];
  const niveles = specs.map((s) => ({ trade: s.trade, years: s.years, level: nivelDeAnos(s.years) }));
  const topLevel = niveles.reduce((mx, n) => (ORDEN[n.level] > ORDEN[mx || 'beginner'] ? n.level : mx), niveles.length ? 'beginner' : null);

  const wah = evaluarWah(r.safety, now);
  const inglesOk = RULES.inglesMinimo.includes(r.english);
  const whmisOk = !!(r.safety && r.safety.whmis === 'yes');
  const fourOk = !!(r.safety && r.safety.fourstep === 'yes');
  const tieneEspecialidad = specs.length >= 1;

  // Que le falta para "Listo para obra" (solo relevante si esta autorizado a trabajar)
  const faltan = [];
  if (!inglesOk) faltan.push('english');
  if (RULES.ticketsListo.includes('wah') && !wah.vigente) faltan.push('wah');
  if (RULES.ticketsListo.includes('whmis') && !whmisOk) faltan.push('whmis');
  if (RULES.ticketsListo.includes('fourstep') && !fourOk) faltan.push('fourstep');
  if (!tieneEspecialidad) faltan.push('specialty');

  let status;
  if (r.authorizedToWork !== true) status = 'not-eligible';   // sin autorizacion: no elegible (manda sobre todo)
  else if (faltan.length === 0) status = 'ready';             // autorizado + ingles + 3 tickets + 1 especialidad
  else status = 'needs-training';                             // autorizado pero le falta algo

  const tags = {
    union: r.union === 'yes' ? 'union' : (r.union === 'no' ? 'non-union' : 'union-unknown'),
    zone: r.region || null,
    vehicle: r.vehicleAvailable ? 'vehicle' : 'no-vehicle',   // SOLO logistica, nunca descarta
    license: r.driverLicense ? 'license' : 'no-license',
    radius: r.travelRadius || null,
    availability: r.availability || null,
    specialties: specs.map((s) => s.trade),
    level: topLevel,
  };

  return {
    status,
    levels: niveles,
    topLevel,
    title: r.title || null,                 // el titulo/rango se guarda APARTE, no define el nivel
    certOfQualification: !!r.certOfQualification,
    wah,
    missing: faltan,
    tags,
    rulesVersion: RULES_VERSION,
  };
}
