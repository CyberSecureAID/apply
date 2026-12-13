/* admin.js — PANEL de administracion en modo oscuro. Solo admins (login Firebase + coleccion /admins).
 * - Clasifica AUTOMATICAMENTE los nuevos al cargar (sin boton confuso).
 * - Filtros con estilo propio (no selects nativos), estadisticas, tabla y ficha oscuras.
 * - Exporta a Excel (.xlsx), CSV y Texto, muy bien organizado (documento corporativo).
 * - Modo demo: admin.html?demo=1 entra sin login con 10 candidatos de muestra (no toca la base),
 *   para ver el panel y probar las exportaciones. */
import { initFirebase, getAuthMod } from './firebase-init.js?v=3';
import { clasificar, evaluarWah } from './classify.js?v=1';
import { STATUS_LABELS, LEVEL_LABELS, MISSING_LABELS } from '../../config/rules.js?v=1';
import { OFICIOS, ZONAS, INGLES, OTROS_IDIOMAS, RADIO, DISPONIBILIDAD, TITULOS, ANOS, MAQUINARIA } from '../../config/trades.js?v=3';
import { BRAND } from '../../config/app.config.js?v=4';

const PAG = 50;
let F = null, user = null, lang = 'en', demo = false;
let rows = [], lastDoc = null, hayMas = false, cargando = false, vista = 'all', filtros = {}, msg = '', msgTipo = 'ok';

/* ---------- i18n del panel ---------- */
const D = {
  en: { titulo: 'Applicants', salir: 'Log out', salirDemo: 'Exit preview', correo: 'Email', clave: 'Password', entrar: 'Sign in',
    acceso: 'Admin sign in', accesoTxt: 'Enter with your authorized account.', sesion: 'Active session', preview: 'Preview mode · sample data',
    noAutor: 'This account is not an administrator. Ask to be added to /admins.', noConfig: 'Firebase is not configured yet. Paste your config in config/app.config.js.',
    all: 'All', ready: 'Ready', needs: 'Needs training', noelig: 'Not eligible',
    buscar: 'Search name, phone or ref', export: 'Export', excel: 'Excel (.xlsx)', csv: 'CSV (.csv)', txt: 'Text (.txt)',
    rerun: 'Re-run rules', rerunConfirm: 'Re-apply the current rules to every applicant?', refresh: 'Refresh',
    fSpec: 'Specialty', fZone: 'Zone', fLevel: 'Level', fPipe: 'Stage', todos: 'All',
    nada: 'No applicants to show.', ref: 'Ref', nombre: 'Name', tel: 'Phone', estado: 'Status', nivel: 'Level', espec: 'Specialties', zona: 'Zone', creado: 'Received',
    mas: 'Load more', shown: 'shown', classified: (n) => `${n} new applicant(s) classified automatically.`,
    stTotal: 'Shown', stReady: 'Ready', stNeeds: 'Needs training', stNoelig: 'Not eligible',
    pipeline: 'Stage', notas: 'Notes', addNota: 'Add note', cerrar: 'Close',
    seccCat: 'Classification', seccDatos: 'Applicant', seccExp: 'Experience', seccSafety: 'Safety', seccLog: 'Logistics', seccMeta: 'Source',
    si: 'Yes', no: 'No', nose: 'Unknown', autoriz: 'Authorized to work', ingles: 'English', otros: 'Other languages',
    licencia: 'Driver licence', vehiculo: 'Vehicle', radio: 'Travel', union: 'Union', titulo: 'Title', coq: 'Cert. of Qualification',
    maquinaria: 'Machinery', dispo: 'Availability', resumen: 'Summary', faltan: 'Missing for Ready', campana: 'Campaign',
    pipe: { new: 'New', contacted: 'Contacted', interviewed: 'Interviewed', hired: 'Hired', rejected: 'Rejected' },
    wah: { vigente: 'WAH valid', vencido: 'WAH expired', 'por-vencer': 'WAH expiring', 'sin-fecha': 'WAH (no date)', none: 'No WAH', unknown: 'WAH unknown' },
  },
  es: { titulo: 'Candidatos', salir: 'Salir', salirDemo: 'Salir de la vista previa', correo: 'Correo', clave: 'Contraseña', entrar: 'Entrar',
    acceso: 'Acceso de administrador', accesoTxt: 'Entra con tu cuenta autorizada.', sesion: 'Sesión activa', preview: 'Vista previa · datos de muestra',
    noAutor: 'Esta cuenta no es administradora. Pide que te agreguen a /admins.', noConfig: 'Firebase aún no está configurado. Pega tu config en config/app.config.js.',
    all: 'Todos', ready: 'Listos', needs: 'Falta capacitación', noelig: 'No elegibles',
    buscar: 'Buscar nombre, teléfono o ref', export: 'Exportar', excel: 'Excel (.xlsx)', csv: 'CSV (.csv)', txt: 'Texto (.txt)',
    rerun: 'Reclasificar', rerunConfirm: '¿Reaplicar las reglas actuales a todos los candidatos?', refresh: 'Actualizar',
    fSpec: 'Especialidad', fZone: 'Zona', fLevel: 'Nivel', fPipe: 'Etapa', todos: 'Todos',
    nada: 'No hay candidatos para mostrar.', ref: 'Ref', nombre: 'Nombre', tel: 'Teléfono', estado: 'Estado', nivel: 'Nivel', espec: 'Especialidades', zona: 'Zona', creado: 'Recibido',
    mas: 'Cargar más', shown: 'mostrados', classified: (n) => `${n} candidato(s) nuevo(s) clasificado(s) automáticamente.`,
    stTotal: 'Mostrados', stReady: 'Listos', stNeeds: 'Falta capacitación', stNoelig: 'No elegibles',
    pipeline: 'Etapa', notas: 'Notas', addNota: 'Agregar nota', cerrar: 'Cerrar',
    seccCat: 'Clasificación', seccDatos: 'Candidato', seccExp: 'Experiencia', seccSafety: 'Seguridad', seccLog: 'Logística', seccMeta: 'Origen',
    si: 'Sí', no: 'No', nose: 'No sé', autoriz: 'Autorizado a trabajar', ingles: 'Inglés', otros: 'Otros idiomas',
    licencia: 'Licencia', vehiculo: 'Vehículo', radio: 'Viaje', union: 'Sindicato', titulo: 'Título', coq: 'Certificate of Qualification',
    maquinaria: 'Maquinaria', dispo: 'Disponibilidad', resumen: 'Resumen', faltan: 'Falta para Listo', campana: 'Campaña',
    pipe: { new: 'Nuevo', contacted: 'Contactado', interviewed: 'Entrevistado', hired: 'Contratado', rejected: 'Descartado' },
    wah: { vigente: 'WAH vigente', vencido: 'WAH vencido', 'por-vencer': 'WAH por vencer', 'sin-fecha': 'WAH (sin fecha)', none: 'Sin WAH', unknown: 'WAH no sé' },
  },
};
const t = (k) => D[lang][k];
const PIPE = ['new', 'contacted', 'interviewed', 'hired', 'rejected'];

/* ---------- helpers ---------- */
function el(tag, props, kids) {
  const n = document.createElement(tag);
  if (props) for (const k in props) {
    if (k === 'class') n.className = props[k];
    else if (k === 'text') n.textContent = props[k];
    else if (k === 'html') n.innerHTML = props[k];
    else if (k.startsWith('on') && typeof props[k] === 'function') n.addEventListener(k.slice(2), props[k]);
    else if (props[k] != null && props[k] !== false) n.setAttribute(k, props[k]);
  }
  (Array.isArray(kids) ? kids : kids != null ? [kids] : []).forEach((c) => c != null && n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return n;
}
const root = () => document.getElementById('admin');
const L = (list, id) => { const o = list.find((x) => x.id === id); return o ? o[lang] : (id || '—'); };
const Len = (list, id) => { const o = list.find((x) => x.id === id); return o ? o.en : (id || ''); };   // valor en ingles para exportar
const sn = (x) => x === 'yes' ? t('si') : x === 'no' ? t('no') : x === 'unknown' ? t('nose') : '—';
const snEn = (x) => x === 'yes' ? 'Yes' : x === 'no' ? 'No' : x === 'unknown' ? 'Unknown' : '';
function fecha(r) { try { if (r.createdAt && r.createdAt.toDate) return r.createdAt.toDate().toLocaleString(); if (r.createdAtClient) return new Date(r.createdAtClient).toLocaleString(); } catch (_) {} return '—'; }
function errText(e) { return (e && (e.code || e.message)) || 'Something went wrong'; }
function setMsg(m, tipo) { msg = m; msgTipo = tipo || 'ok'; pintar(); }
function clasFields(r) { const c = clasificar(r); return { status: c.status, level: c.topLevel || 'none', tags: c.tags, missing: c.missing, wahEstado: c.wah.estado, rulesVersion: c.rulesVersion, processed: true }; }
function wahTextEn(r) { const w = evaluarWah(r.safety); const m = { vigente: 'valid', vencido: 'expired', 'por-vencer': 'expiring', 'sin-fecha': 'no date', none: 'none', unknown: 'unknown' }; const d = r.safety && r.safety.wah && r.safety.wah.date; return (m[w.estado] || w.estado) + (d ? ' (' + d + ')' : ''); }
function langBtn() { return el('button', { class: 'out', type: 'button', onclick: () => { lang = lang === 'es' ? 'en' : 'es'; reRender(); } }, lang === 'es' ? 'EN' : 'ES'); }
function reRender() { if (user) pintar(); else pintarLogin(); }
document.addEventListener('click', () => document.querySelectorAll('.csel.open').forEach((c) => c.classList.remove('open')));
const mq = window.matchMedia('(max-width: 640px)');   // en movil la tabla se vuelve tarjetas
mq.addEventListener('change', () => { if (user) pintar(); });

/* select propio (menu oscuro, alineado a la izquierda) */
function csel(current, options, onPick, extra) {
  const wrap = el('div', { class: 'csel' });
  const cur = options.find((o) => o.value === current);
  const btn = el('button', { class: 'csel-btn', type: 'button' }, [el('span', {}, cur ? cur.label : options[0].label), el('span', { class: 'csel-car' }, '▼')]);
  btn.addEventListener('click', (e) => { e.stopPropagation(); const open = wrap.classList.contains('open'); document.querySelectorAll('.csel.open').forEach((c) => c.classList.remove('open')); if (!open) wrap.classList.add('open'); });
  const menu = el('div', { class: 'csel-menu' }, options.map((o) => el('button', { class: 'csel-opt' + (o.value === current ? ' on' : ''), type: 'button', onclick: (e) => { e.stopPropagation(); wrap.classList.remove('open'); onPick(o.value); } }, o.label)));
  if (extra) menu.setAttribute('style', extra);
  wrap.appendChild(btn); wrap.appendChild(menu);
  return wrap;
}

/* ---------- datos de muestra (modo demo) ---------- */
const SAMPLE = [
  { ref: 'NP-7A3C21', createdAtClient: '2026-12-10T15:20:00', firstName: 'Michael', lastName: 'Thompson', phone: '647 555 0142', email: 'm.thompson@example.com', authorizedToWork: true, region: 'gta', city: 'Mississauga', english: 'advanced', otherLanguages: [], driverLicense: true, vehicleAvailable: true, travelRadius: '120', union: 'yes', unionName: 'LiUNA 183', specialties: [{ trade: 'carpenter', years: '10+' }, { trade: 'concrete', years: '5-9' }], title: 'journeyperson', certOfQualification: true, safety: { wah: { has: 'yes', date: '2024-06' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'now', summary: 'Lead carpenter, 12 years in high-rise forming.', utm: { source: 'facebook', campaign: 'gta-dec' }, pipeline: 'contacted' },
  { ref: 'NP-9F1B08', createdAtClient: '2026-12-10T10:05:00', firstName: 'David', lastName: 'Chen', phone: '416 555 0199', email: 'david.chen@example.com', authorizedToWork: true, region: 'toronto', city: 'Toronto', english: 'conversational', otherLanguages: ['mandarin'], driverLicense: true, vehicleAvailable: false, travelRadius: '60', union: 'no', unionName: '', specialties: [{ trade: 'electrician', years: '5-9' }], title: 'journeyperson', certOfQualification: true, safety: { wah: { has: 'yes', date: '2025-01' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: '2weeks', summary: '309A electrician, commercial.', utm: { source: 'facebook' }, pipeline: 'new' },
  { ref: 'NP-2E6D54', createdAtClient: '2026-12-09T18:40:00', firstName: 'Carlos', lastName: 'Ramirez', phone: '905 555 0171', email: '', authorizedToWork: true, region: 'ontario', city: 'Hamilton', english: 'basic', otherLanguages: ['spanish'], driverLicense: true, vehicleAvailable: true, travelRadius: '60', union: 'unknown', unionName: '', specialties: [{ trade: 'mason', years: '3' }], title: 'none', certOfQualification: false, safety: { wah: { has: 'yes', date: '2024-10' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'now', summary: 'Bricklayer and block.', utm: {}, pipeline: 'new' },
  { ref: 'NP-5C8A12', createdAtClient: '2026-12-09T12:15:00', firstName: 'James', lastName: 'Wilson', phone: '647 555 0120', email: 'jwilson@example.com', authorizedToWork: true, region: 'gta', city: 'Brampton', english: 'conversational', otherLanguages: [], driverLicense: true, vehicleAvailable: true, travelRadius: '120', union: 'yes', unionName: 'Boilermakers', specialties: [{ trade: 'welder', years: '5-9' }], title: 'journeyperson', certOfQualification: true, safety: { wah: { has: 'yes', date: '2024-02' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'now', summary: 'CWB certified welder.', utm: {}, pipeline: 'interviewed' },
  { ref: 'NP-1B4F77', createdAtClient: '2026-12-08T09:30:00', firstName: 'Robert', lastName: 'Taylor', phone: '705 555 0188', email: 'r.taylor@example.com', authorizedToWork: true, region: 'otra_prov', city: 'Ottawa', english: 'advanced', otherLanguages: [], driverLicense: true, vehicleAvailable: true, travelRadius: 'any', union: 'no', unionName: '', specialties: [{ trade: 'operator', years: '10+' }], title: 'other', certOfQualification: false, safety: { wah: { has: 'yes', date: '2025-06' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: true, machinery: ['excavator', 'loader', 'dozer'], machineryList: '', availability: 'month', summary: 'Heavy equipment operator, earthworks.', utm: { source: 'referral' }, pipeline: 'new' },
  { ref: 'NP-6D2E39', createdAtClient: '2026-12-08T16:50:00', firstName: 'Luis', lastName: 'Garcia', phone: '416 555 0133', email: '', authorizedToWork: true, region: 'gta', city: 'Toronto', english: 'basic', otherLanguages: ['spanish'], driverLicense: false, vehicleAvailable: false, travelRadius: '30', union: 'unknown', unionName: '', specialties: [{ trade: 'laborer', years: '1' }], title: 'none', certOfQualification: false, safety: { wah: { has: 'no', date: '' }, whmis: 'no', fourstep: 'no', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'now', summary: 'General labour, eager to get tickets.', utm: { source: 'facebook' }, pipeline: 'new' },
  { ref: 'NP-8A9C03', createdAtClient: '2026-12-07T11:10:00', firstName: 'Ahmed', lastName: 'Hassan', phone: '647 555 0160', email: 'ahmed.h@example.com', authorizedToWork: true, region: 'toronto', city: 'Toronto', english: 'none', otherLanguages: ['arabic'], driverLicense: true, vehicleAvailable: true, travelRadius: '60', union: 'no', unionName: '', specialties: [{ trade: 'drywall', years: '2' }], title: 'none', certOfQualification: false, safety: { wah: { has: 'yes', date: '2024-08' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: '2weeks', summary: 'Drywall and taping.', utm: {}, pipeline: 'new' },
  { ref: 'NP-3F7B61', createdAtClient: '2026-12-07T14:25:00', firstName: 'Peter', lastName: 'Novak', phone: '905 555 0144', email: 'pnovak@example.com', authorizedToWork: true, region: 'ontario', city: 'Oshawa', english: 'conversational', otherLanguages: [], driverLicense: true, vehicleAvailable: true, travelRadius: '120', union: 'no', unionName: '', specialties: [{ trade: 'plumber', years: '4' }], title: 'apprentice', certOfQualification: false, safety: { wah: { has: 'yes', date: '2020-05' }, whmis: 'yes', fourstep: 'yes', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'month', summary: 'Plumbing apprentice, 3rd term.', utm: {}, pipeline: 'contacted' },
  { ref: 'NP-4E1D90', createdAtClient: '2026-12-06T08:45:00', firstName: 'John', lastName: 'Smith', phone: '647 555 0111', email: 'jsmith@example.com', authorizedToWork: false, region: 'gta', city: 'Vaughan', english: 'basic', otherLanguages: [], driverLicense: true, vehicleAvailable: false, travelRadius: '60', union: 'unknown', unionName: '', specialties: [{ trade: 'painter', years: '2' }], title: 'none', certOfQualification: false, safety: { wah: { has: 'no', date: '' }, whmis: 'no', fourstep: 'no', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'now', summary: 'Residential painter.', utm: { source: 'facebook' }, pipeline: 'new' },
  { ref: 'NP-0C5A48', createdAtClient: '2026-12-06T19:05:00', firstName: 'Samuel', lastName: 'Okafor', phone: '416 555 0155', email: 's.okafor@example.com', authorizedToWork: false, region: 'fuera', city: 'Lagos', english: 'conversational', otherLanguages: [], driverLicense: false, vehicleAvailable: false, travelRadius: '30', union: 'unknown', unionName: '', specialties: [{ trade: 'concrete', years: '3' }], title: 'none', certOfQualification: false, safety: { wah: { has: 'unknown', date: '' }, whmis: 'unknown', fourstep: 'unknown', other: [] }, operatesMachinery: false, machinery: [], machineryList: '', availability: 'month', summary: 'Concrete finisher, relocating.', utm: {}, pipeline: 'new' },
];

/* ---------- arranque ---------- */
(async function init() {
  demo = /[?&]demo=1/.test(location.search) || location.hash === '#demo';
  if (demo) {
    user = { demo: true };
    rows = SAMPLE.map((s) => Object.assign({ id: s.ref }, s, clasFields(s)));
    hayMas = false; pintar(); return;
  }
  F = await initFirebase();
  if (!F) { root().appendChild(el('div', { class: 'adm-login' }, [el('div', { class: 'adm-brandbig' }, el('img', { src: BRAND.logo, alt: 'North Peak', onerror: function () { this.remove(); } })), el('h1', {}, 'North Peak · Admin'), el('p', {}, t('noConfig'))])); return; }
  const a = await getAuthMod(F.app); F.auth = a.auth; F.authMod = a.mod;
  a.mod.onAuthStateChanged(a.auth, (u) => { user = u; if (u) verificarAdmin(); else pintarLogin(); });
})().catch((e) => { try { root().textContent = 'Error: ' + e.message; } catch (_) {} });

async function verificarAdmin() {
  try { const { collection, query, limit, getDocs } = F.fs; await getDocs(query(collection(F.db, 'candidates'), limit(1))); }
  catch (e) { pintarNoAutorizado(); return; }
  vista = 'all'; await cargar(true); procesarAuto();
}

/* ---------- login ---------- */
function pintarLogin() {
  root().innerHTML = '';
  const err = el('div');
  const correo = el('input', { type: 'email', autocomplete: 'username', placeholder: t('correo') });
  const clave = el('input', { type: 'password', autocomplete: 'current-password', placeholder: t('clave') });
  const entrar = async () => { err.innerHTML = ''; try { await F.authMod.signInWithEmailAndPassword(F.auth, correo.value.trim(), clave.value); } catch (e) { err.appendChild(el('div', { class: 'adm-msg err' }, (e && e.code) || (e && e.message) || 'Error')); } };
  clave.addEventListener('keydown', (e) => { if (e.key === 'Enter') entrar(); });
  root().appendChild(el('div', { class: 'adm-login' }, [
    el('div', { class: 'adm-brandbig' }, el('img', { src: BRAND.logo, alt: 'North Peak', onerror: function () { this.remove(); } })),
    el('h1', {}, t('acceso')), el('p', {}, t('accesoTxt')),
    el('div', { class: 'field' }, [el('label', {}, t('correo')), correo]),
    el('div', { class: 'field' }, [el('label', {}, t('clave')), clave]),
    err,
    el('button', { class: 'adm-btn gold', type: 'button', onclick: entrar }, t('entrar')),
    el('div', { class: 'foot' }, langBtn()),
  ]));
}
function pintarNoAutorizado() {
  root().innerHTML = '';
  root().appendChild(el('div', { class: 'adm-login' }, [el('h1', {}, '🔒'), el('p', {}, t('noAutor')), el('div', { class: 'foot' }, el('button', { class: 'out', type: 'button', onclick: () => F.authMod.signOut(F.auth) }, t('salir')))]));
}

/* ---------- carga / paginacion ---------- */
async function cargar(reset) {
  if (demo || cargando) { pintar(); return; }
  cargando = true; if (reset) { rows = []; lastDoc = null; }
  try {
    const { collection, query, orderBy, limit, startAfter, getDocs } = F.fs;
    const cons = [orderBy('createdAt', 'desc'), limit(PAG)];   // solo orderBy: usa el indice automatico, sin indices compuestos
    if (lastDoc) cons.push(startAfter(lastDoc));
    const snap = await getDocs(query(collection(F.db, 'candidates'), ...cons));
    snap.forEach((d) => rows.push(Object.assign({ id: d.id }, d.data())));
    if (snap.docs.length) lastDoc = snap.docs[snap.docs.length - 1];
    hayMas = snap.size === PAG;
  } catch (e) { msg = errText(e); msgTipo = 'err'; }
  cargando = false; pintar();
}

async function procesarAuto() {
  try {
    const { collection, query, where, limit, getDocs, writeBatch, doc, serverTimestamp } = F.fs;
    const snap = await getDocs(query(collection(F.db, 'candidates'), where('processed', '==', false), limit(300)));
    if (snap.empty) return;
    const batch = writeBatch(F.db); let n = 0;
    snap.forEach((d) => { const c = clasificar(d.data()); batch.set(doc(F.db, 'candidates', d.id), Object.assign(clasFields(d.data()), { computedAt: serverTimestamp() }), { merge: true }); n++; });
    await batch.commit(); await cargar(true); setMsg(D[lang].classified(n), 'ok');
  } catch (e) { /* silencioso: la tabla ya se muestra */ }
}

async function reclasificar() {
  if (demo) { rows = rows.map((r) => Object.assign({}, r, clasFields(r))); setMsg(D[lang].classified(rows.length), 'ok'); return; }
  if (!window.confirm(t('rerunConfirm'))) return;
  try {
    const { collection, query, orderBy, limit, startAfter, getDocs, writeBatch, doc, serverTimestamp } = F.fs;
    let cursor = null, n = 0, guard = 0;
    while (guard++ < 120) {
      const cons = [orderBy('createdAt', 'desc'), limit(200)]; if (cursor) cons.push(startAfter(cursor));
      const snap = await getDocs(query(collection(F.db, 'candidates'), ...cons));
      if (snap.empty) break;
      const batch = writeBatch(F.db);
      snap.forEach((d) => { batch.set(doc(F.db, 'candidates', d.id), Object.assign(clasFields(d.data()), { computedAt: serverTimestamp() }), { merge: true }); n++; });
      await batch.commit();
      cursor = snap.docs[snap.docs.length - 1]; if (snap.size < 200) break;
    }
    await cargar(true); setMsg(D[lang].classified(n), 'ok');
  } catch (e) { setMsg(errText(e), 'err'); }
}

/* ---------- filtros cliente ---------- */
function filtrar(list, withVista) {
  const q = (filtros.q || '').toLowerCase().trim();
  return list.filter((r) => {
    if (withVista !== false && ['ready', 'needs-training', 'not-eligible'].includes(vista) && r.status !== vista) return false;
    if (filtros.spec && !((r.specialties || []).some((s) => s.trade === filtros.spec))) return false;
    if (filtros.zone && r.region !== filtros.zone) return false;
    if (filtros.level && (r.level || (r.tags && r.tags.level)) !== filtros.level) return false;
    if (filtros.pipe && (r.pipeline || 'new') !== filtros.pipe) return false;
    if (q) { const hay = `${r.firstName || ''} ${r.lastName || ''} ${r.phone || ''} ${r.ref || ''}`.toLowerCase(); if (!hay.includes(q)) return false; }
    return true;
  });
}

/* ---------- pintar ---------- */
function pintar() { if (!user) return; pintarPanel(filtrar(rows, true)); }
function badgeEstado(s) { const m = STATUS_LABELS[s]; return m ? el('span', { class: 'badge ' + m.color }, m[lang]) : el('span', { class: 'badge off' }, '—'); }
function badgeNivel(lv) { const m = LEVEL_LABELS[lv]; return el('span', { class: 'badge lvl' }, m ? m[lang] : '—'); }
function badgeWah(r) { const est = r.wahEstado || (r.safety ? evaluarWah(r.safety).estado : 'none'); const cls = est === 'vencido' ? 'exp' : est === 'por-vencer' ? 'soon' : est === 'vigente' ? 'ok' : 'off'; return el('span', { class: 'badge ' + cls }, D[lang].wah[est] || est); }

function pintarPanel(lista) {
  root().innerHTML = '';
  // topbar
  root().appendChild(el('header', { class: 'adm-top' }, [
    el('span', { class: 'adm-brand' }, [el('img', { src: BRAND.logo, alt: 'North Peak', onerror: function () { this.remove(); } }), el('span', { class: 'nm' }, BRAND.nombre || 'North Peak')]),
    el('span', { class: 'tag' }, 'Admin'),
    el('span', { class: 'sp' }),
    el('span', { class: 'adm-session' }, [el('span', { class: 'dot' }), demo ? t('preview') : t('sesion')]),
    langBtn(),
    el('button', { class: 'out', type: 'button', onclick: () => { if (demo) { location.href = location.pathname; } else { F.authMod.signOut(F.auth); } } }, demo ? t('salirDemo') : t('salir')),
  ]));

  const wrap = el('div', { class: 'adm-wrap' });
  if (demo) wrap.appendChild(el('div', { class: 'adm-demo' }, t('preview') + ' — ' + lista.length + ' ' + t('shown')));

  // estadisticas
  const all = filtrar(rows, false);
  const cnt = (s) => all.filter((r) => (r.status) === s).length;
  wrap.appendChild(el('div', { class: 'adm-stats' }, [
    el('div', { class: 'adm-stat all' }, [el('div', { class: 'n' }, String(all.length) + (hayMas ? '+' : '')), el('div', { class: 'l' }, t('stTotal'))]),
    el('div', { class: 'adm-stat ok' }, [el('div', { class: 'n' }, String(cnt('ready'))), el('div', { class: 'l' }, t('stReady'))]),
    el('div', { class: 'adm-stat warn' }, [el('div', { class: 'n' }, String(cnt('needs-training'))), el('div', { class: 'l' }, t('stNeeds'))]),
    el('div', { class: 'adm-stat off' }, [el('div', { class: 'n' }, String(cnt('not-eligible'))), el('div', { class: 'l' }, t('stNoelig'))]),
  ]));

  // pestañas de vista
  const tabs = [['all', t('all')], ['ready', t('ready')], ['needs-training', t('needs')], ['not-eligible', t('noelig')]];
  wrap.appendChild(el('div', { class: 'adm-tabs' }, tabs.map(([v, lab]) => el('button', { class: 'adm-tab' + (vista === v ? ' on' : ''), type: 'button', onclick: () => { vista = v; pintar(); } }, lab))));

  // herramientas (buscar + filtros propios + exportar)
  const busca = el('input', { class: 'adm-search', type: 'search', placeholder: t('buscar'), value: filtros.q || '', oninput: (e) => { filtros.q = e.target.value; pintar(); } });
  const optTodos = (lab) => [{ value: '', label: lab }];
  const selSpec = csel(filtros.spec || '', optTodos(t('fSpec')).concat(OFICIOS.map((o) => ({ value: o.id, label: o[lang] }))), (v) => { filtros.spec = v || null; pintar(); });
  const selZona = csel(filtros.zone || '', optTodos(t('fZone')).concat(ZONAS.map((z) => ({ value: z.id, label: z[lang] }))), (v) => { filtros.zone = v || null; pintar(); });
  const selNivel = csel(filtros.level || '', optTodos(t('fLevel')).concat(['beginner', 'intermediate', 'expert'].map((lv) => ({ value: lv, label: LEVEL_LABELS[lv][lang] }))), (v) => { filtros.level = v || null; pintar(); });
  const selPipe = csel(filtros.pipe || '', optTodos(t('fPipe')).concat(PIPE.map((p) => ({ value: p, label: D[lang].pipe[p] }))), (v) => { filtros.pipe = v || null; pintar(); });
  wrap.appendChild(el('div', { class: 'adm-tools' }, [
    busca, selSpec, selZona, selNivel, selPipe,
    el('span', { class: 'adm-spacer', style: 'flex:1' }),
    exportMenu(),
  ]));

  if (msg) wrap.appendChild(el('div', { class: 'adm-msg ' + msgTipo }, msg));
  wrap.appendChild(el('div', { class: 'adm-count' }, `${lista.length} ${t('shown')}`));

  // tabla (escritorio) / tarjetas (movil)
  if (!lista.length) wrap.appendChild(el('div', { class: 'adm-tablewrap' }, el('div', { class: 'adm-empty' }, t('nada'))));
  else if (mq.matches) wrap.appendChild(el('div', { class: 'adm-cards' }, lista.map((r) => tarjeta(r))));
  else {
    const head = el('tr', {}, [t('ref'), t('nombre'), t('tel'), t('estado'), t('nivel'), t('espec'), t('zona'), 'WAH', t('creado')].map((h, i) => el('th', i >= 5 ? { class: 'hide-sm' } : {}, h)));
    const body = el('tbody', {}, lista.map((r) => el('tr', { onclick: () => ficha(r) }, [
      el('td', {}, el('span', { class: 'adm-ref' }, r.ref || r.id.slice(0, 7))),
      el('td', {}, `${r.firstName || ''} ${r.lastName || ''}`.trim() || '—'),
      el('td', {}, r.phone || '—'),
      el('td', {}, badgeEstado(r.status)),
      el('td', {}, badgeNivel(r.level || (r.tags && r.tags.level))),
      el('td', { class: 'hide-sm' }, (r.specialties || []).map((s) => L(OFICIOS, s.trade)).join(', ') || '—'),
      el('td', { class: 'hide-sm' }, L(ZONAS, r.region)),
      el('td', { class: 'hide-sm' }, badgeWah(r)),
      el('td', { class: 'hide-sm' }, fecha(r)),
    ])));
    wrap.appendChild(el('div', { class: 'adm-tablewrap' }, el('table', { class: 'adm' }, [el('thead', {}, head), body])));
  }
  if (hayMas && !demo) wrap.appendChild(el('div', { style: 'text-align:center;margin-top:1rem' }, el('button', { class: 'adm-btn', type: 'button', onclick: () => cargar(false) }, t('mas'))));
  root().appendChild(wrap);
}

/* menu de exportacion */
function exportMenu() {
  const wrap = el('div', { class: 'csel exp-menu' });
  const btn = el('button', { class: 'adm-btn gold', type: 'button' }, [t('export') + ' ', el('span', { class: 'csel-car' }, '▼')]);
  btn.addEventListener('click', (e) => { e.stopPropagation(); const open = wrap.classList.contains('open'); document.querySelectorAll('.csel.open').forEach((c) => c.classList.remove('open')); if (!open) wrap.classList.add('open'); });
  const run = (fn) => async (e) => { e.stopPropagation(); wrap.classList.remove('open'); try { const list = await gatherAll(); if (!list.length) { setMsg(t('nada'), 'err'); return; } await fn(list); } catch (err) { setMsg(errText(err), 'err'); } };
  const menu = el('div', { class: 'csel-menu', style: 'right:0;left:auto;min-width:180px' }, [
    el('button', { class: 'csel-opt', type: 'button', onclick: run(exportXLSX) }, t('excel')),
    el('button', { class: 'csel-opt', type: 'button', onclick: run(exportCSV) }, t('csv')),
    el('button', { class: 'csel-opt', type: 'button', onclick: run(exportTXT) }, t('txt')),
  ]);
  wrap.appendChild(btn); wrap.appendChild(menu);
  return wrap;
}

async function gatherAll() {
  if (demo) return filtrar(rows);
  const { collection, query, orderBy, limit, startAfter, getDocs } = F.fs;
  let all = [], cursor = null, guard = 0;
  while (guard++ < 120) {
    const cons = [orderBy('createdAt', 'desc'), limit(300)];
    if (cursor) cons.push(startAfter(cursor));
    const snap = await getDocs(query(collection(F.db, 'candidates'), ...cons));
    snap.forEach((d) => all.push(Object.assign({ id: d.id }, d.data())));
    cursor = snap.docs[snap.docs.length - 1];
    if (snap.size < 300) break;
  }
  return filtrar(all);
}

/* tarjeta de candidato (vista movil): sin desfase ni telefono partido */
function tarjeta(r) {
  const trades = (r.specialties || []).map((s) => L(OFICIOS, s.trade)).join(', ');
  return el('div', { class: 'adm-card', onclick: () => ficha(r) }, [
    el('div', { class: 'adm-card-top' }, [el('div', { class: 'adm-card-name' }, `${r.firstName || ''} ${r.lastName || ''}`.trim() || '—'), badgeEstado(r.status)]),
    el('div', { class: 'adm-card-meta' }, [el('span', { class: 'adm-ref' }, r.ref || r.id.slice(0, 7)), el('span', {}, r.phone || '—')]),
    el('div', { class: 'adm-card-badges' }, [badgeNivel(r.level || (r.tags && r.tags.level)), badgeWah(r), trades ? el('span', { class: 'adm-card-trades' }, trades) : null]),
  ]);
}

/* ---------- ficha ---------- */
function ficha(r) {
  const c = clasificar(r);
  const kv = (k, v) => el('div', { class: 'adm-kv' }, [el('span', { class: 'k' }, k), el('span', { class: 'v' }, v == null || v === '' ? '—' : v)]);
  const sheet = el('div', { class: 'adm-sheet' });
  const cerrar = () => overlay.remove();
  sheet.appendChild(el('button', { class: 'close', type: 'button', 'aria-label': t('cerrar'), onclick: cerrar }, '×'));
  sheet.appendChild(el('h2', {}, `${r.firstName || ''} ${r.lastName || ''}`.trim() || r.ref));
  sheet.appendChild(el('div', { class: 'sub' }, (r.ref || r.id) + ' · ' + fecha(r)));

  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccCat')),
    el('div', { style: 'display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.5rem' }, [badgeEstado(c.status), badgeNivel(c.topLevel), badgeWah(r)]),
    c.missing.length ? kv(t('faltan'), c.missing.map((m) => (MISSING_LABELS[m] || { [lang]: m })[lang]).join(', ')) : null,
  ]));
  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccDatos')),
    kv(t('tel'), r.phone), kv(t('correo'), r.email), kv(t('autoriz'), r.authorizedToWork ? t('si') : t('no')),
    kv(t('zona'), L(ZONAS, r.region) + (r.city ? ', ' + r.city : '')), kv(t('ingles'), L(INGLES, r.english)),
    kv(t('otros'), (r.otherLanguages || []).map((o) => L(OTROS_IDIOMAS, o)).join(', ')),
  ]));
  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccExp')),
    kv(t('espec'), (r.specialties || []).map((s) => `${L(OFICIOS, s.trade)} (${L(ANOS, s.years)})`).join(' · ')),
    kv(t('titulo'), L(TITULOS, r.title)), kv(t('coq'), r.certOfQualification ? t('si') : t('no')),
  ]));
  const saf = r.safety || {};
  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccSafety')),
    kv('WAH', sn(saf.wah && saf.wah.has) + (saf.wah && saf.wah.date ? ' · ' + saf.wah.date : '')), kv('WHMIS', sn(saf.whmis)), kv('4 Steps', sn(saf.fourstep)),
    kv(t('maquinaria'), r.operatesMachinery ? ((r.machinery || []).map((m) => L(MAQUINARIA, m)).join(', ') + (r.machineryList ? ' · ' + r.machineryList : '')) : t('no')),
  ]));
  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccLog')),
    kv(t('licencia'), r.driverLicense ? t('si') : t('no')), kv(t('vehiculo'), r.vehicleAvailable ? t('si') : t('no')),
    kv(t('radio'), L(RADIO, r.travelRadius)), kv(t('union'), r.union === 'yes' ? (t('si') + (r.unionName ? ' · ' + r.unionName : '')) : r.union === 'no' ? t('no') : t('nose')),
    kv(t('dispo'), L(DISPONIBILIDAD, r.availability)),
  ]));
  if (r.summary) sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('resumen')), el('div', { style: 'color:var(--ad-txt);font-size:.92rem;line-height:1.5' }, r.summary)]));
  if (r.utm && Object.keys(r.utm).length) sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccMeta')), kv(t('campana'), Object.entries(r.utm).map(([k, v]) => `${k}:${v}`).join(' · '))]));

  const pipeBox = el('div', { class: 'adm-pipe' });
  const pintarPipe = () => { pipeBox.innerHTML = ''; PIPE.forEach((p) => pipeBox.appendChild(el('button', { class: (r.pipeline || 'new') === p ? 'on' : '', type: 'button', onclick: async () => { if (demo) { r.pipeline = p; pintarPipe(); pintar(); return; } try { const { doc, updateDoc } = F.fs; await updateDoc(doc(F.db, 'candidates', r.id), { pipeline: p }); r.pipeline = p; pintarPipe(); pintar(); } catch (e) {} } }, D[lang].pipe[p]))); };
  pintarPipe();
  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('pipeline')), pipeBox]));

  const ta = el('textarea', { placeholder: t('addNota') });
  const listaN = el('div');
  const pintarNotas = () => { listaN.innerHTML = ''; (r.notes || []).slice().reverse().forEach((n) => listaN.appendChild(el('div', { class: 'adm-note-item' }, [el('div', {}, n.text), el('div', { class: 'm' }, `${n.by || ''} · ${n.at ? new Date(n.at).toLocaleString() : ''}`)]))); };
  pintarNotas();
  const addNota = async () => { const txt = ta.value.trim(); if (!txt) return; const nota = { text: txt.slice(0, 1000), by: demo ? 'preview' : (user.email || ''), at: new Date().toISOString() }; if (demo) { r.notes = (r.notes || []).concat(nota); ta.value = ''; pintarNotas(); return; } try { const { doc, updateDoc, arrayUnion } = F.fs; await updateDoc(doc(F.db, 'candidates', r.id), { notes: arrayUnion(nota) }); r.notes = (r.notes || []).concat(nota); ta.value = ''; pintarNotas(); } catch (e) {} };
  sheet.appendChild(el('div', { class: 'adm-sec adm-notes' }, [el('h3', {}, t('notas')), ta, el('button', { class: 'adm-btn', type: 'button', style: 'margin-top:.5rem', onclick: addNota }, t('addNota')), listaN]));

  const overlay = el('div', { class: 'adm-modal', onclick: (e) => { if (e.target === overlay) cerrar(); } }, sheet);
  document.body.appendChild(overlay);
}

/* ---------- modelo de columnas para exportar (valores en ingles, documento corporativo) ---------- */
function FIELDS() {
  const yn = (b) => b ? 'Yes' : 'No';
  return [
    { h: 'Ref', w: 12, v: (r) => r.ref || r.id },
    { h: 'Received', w: 20, v: (r) => fecha(r) },
    { h: 'First name', w: 16, v: (r) => r.firstName || '' },
    { h: 'Last name', w: 16, v: (r) => r.lastName || '' },
    { h: 'Phone', w: 16, v: (r) => r.phone || '' },
    { h: 'Email', w: 24, v: (r) => r.email || '' },
    { h: 'Status', w: 16, v: (r) => (STATUS_LABELS[r.status] || {}).en || '' },
    { h: 'Level', w: 14, v: (r) => (LEVEL_LABELS[r.level || (r.tags && r.tags.level)] || {}).en || '' },
    { h: 'Authorized', w: 11, v: (r) => yn(r.authorizedToWork) },
    { h: 'English', w: 15, v: (r) => Len(INGLES, r.english) },
    { h: 'Specialties', w: 34, v: (r) => (r.specialties || []).map((s) => Len(OFICIOS, s.trade) + ' (' + Len(ANOS, s.years) + ')').join('; ') },
    { h: 'Title', w: 16, v: (r) => Len(TITULOS, r.title) },
    { h: 'Cert. of Qualification', w: 10, v: (r) => yn(r.certOfQualification) },
    { h: 'WAH', w: 18, v: (r) => wahTextEn(r) },
    { h: 'WHMIS', w: 10, v: (r) => snEn(r.safety && r.safety.whmis) },
    { h: '4-Step', w: 10, v: (r) => snEn(r.safety && r.safety.fourstep) },
    { h: 'Machinery', w: 26, v: (r) => r.operatesMachinery ? ((r.machinery || []).map((m) => Len(MAQUINARIA, m)).join('; ') + (r.machineryList ? ' / ' + r.machineryList : '')) : 'No' },
    { h: 'Driver licence', w: 10, v: (r) => yn(r.driverLicense) },
    { h: 'Vehicle', w: 9, v: (r) => yn(r.vehicleAvailable) },
    { h: 'Travel radius', w: 16, v: (r) => Len(RADIO, r.travelRadius) },
    { h: 'Union', w: 20, v: (r) => r.union === 'yes' ? ('Yes' + (r.unionName ? ' (' + r.unionName + ')' : '')) : r.union === 'no' ? 'No' : 'Unknown' },
    { h: 'Availability', w: 16, v: (r) => Len(DISPONIBILIDAD, r.availability) },
    { h: 'Region', w: 16, v: (r) => Len(ZONAS, r.region) },
    { h: 'City', w: 16, v: (r) => r.city || '' },
    { h: 'Other languages', w: 20, v: (r) => (r.otherLanguages || []).map((o) => Len(OTROS_IDIOMAS, o)).join('; ') },
    { h: 'Stage', w: 14, v: (r) => D.en.pipe[r.pipeline || 'new'] },
    { h: 'Missing for Ready', w: 26, v: (r) => clasificar(r).missing.map((m) => (MISSING_LABELS[m] || {}).en || m).join('; ') },
    { h: 'Summary', w: 40, v: (r) => r.summary || '' },
    { h: 'Source', w: 20, v: (r) => r.utm ? Object.entries(r.utm).map(([k, v]) => k + '=' + v).join(' ') : '' },
  ];
}
function fname(ext) { return `north-peak-candidates-${new Date().toISOString().slice(0, 10)}.${ext}`; }
function descargar(data, mime, name) { const blob = data instanceof Blob ? data : new Blob([data], { type: mime }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }

/* CSV (a prueba de inyeccion de formulas) */
function celda(v) { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'; return s; }
function exportCSV(list) {
  const F2 = FIELDS();
  const lines = ['North Peak Construction Alliance Inc. — Candidate Database', `Exported ${new Date().toLocaleString()} — ${list.length} applicant(s)`, '', F2.map((f) => celda(f.h)).join(',')];
  list.forEach((r) => lines.push(F2.map((f) => celda(f.v(r))).join(',')));
  descargar('﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8;', fname('csv'));
}

/* Texto (bloques por candidato, muy legible) */
function exportTXT(list) {
  const L2 = [], bar = '='.repeat(70), dash = '-'.repeat(70);
  L2.push(bar, 'NORTH PEAK CONSTRUCTION ALLIANCE INC.', 'Candidate Database', `Exported ${new Date().toLocaleString()} — ${list.length} applicant(s)`, bar, '');
  list.forEach((r) => {
    const c = clasificar(r);
    L2.push(`#${r.ref || r.id}   ${(r.firstName || '')} ${(r.lastName || '')}`.trim());
    L2.push(`Status: ${(STATUS_LABELS[c.status] || {}).en || '-'}  |  Level: ${(LEVEL_LABELS[c.topLevel] || {}).en || '-'}`);
    L2.push(`Received: ${fecha(r)}`);
    L2.push(`Phone: ${r.phone || '-'}    Email: ${r.email || '-'}`);
    L2.push(`Authorized to work: ${r.authorizedToWork ? 'Yes' : 'No'}    English: ${Len(INGLES, r.english) || '-'}`);
    L2.push(`Specialties: ${(r.specialties || []).map((s) => Len(OFICIOS, s.trade) + ' (' + Len(ANOS, s.years) + ')').join(', ') || '-'}`);
    L2.push(`Title: ${Len(TITULOS, r.title) || '-'}    Cert. of Qualification: ${r.certOfQualification ? 'Yes' : 'No'}`);
    L2.push(`Safety: WAH ${wahTextEn(r)}, WHMIS ${snEn(r.safety && r.safety.whmis) || '-'}, 4-Step ${snEn(r.safety && r.safety.fourstep) || '-'}`);
    L2.push(`Machinery: ${r.operatesMachinery ? ((r.machinery || []).map((m) => Len(MAQUINARIA, m)).join(', ') + (r.machineryList ? ' / ' + r.machineryList : '')) : 'No'}`);
    L2.push(`Licence: ${r.driverLicense ? 'Yes' : 'No'}    Vehicle: ${r.vehicleAvailable ? 'Yes' : 'No'}    Travel: ${Len(RADIO, r.travelRadius) || '-'}`);
    L2.push(`Union: ${r.union === 'yes' ? ('Yes' + (r.unionName ? ' (' + r.unionName + ')' : '')) : r.union === 'no' ? 'No' : 'Unknown'}    Availability: ${Len(DISPONIBILIDAD, r.availability) || '-'}`);
    L2.push(`Location: ${Len(ZONAS, r.region) || '-'}${r.city ? ', ' + r.city : ''}`);
    if ((r.otherLanguages || []).length) L2.push(`Other languages: ${r.otherLanguages.map((o) => Len(OTROS_IDIOMAS, o)).join(', ')}`);
    if (r.summary) L2.push(`Summary: ${r.summary}`);
    L2.push(`Stage: ${D.en.pipe[r.pipeline || 'new']}`);
    const miss = c.missing.map((m) => (MISSING_LABELS[m] || {}).en || m).join(', '); if (miss) L2.push(`Missing for Ready: ${miss}`);
    if (r.utm && Object.keys(r.utm).length) L2.push(`Source: ${Object.entries(r.utm).map(([k, v]) => k + '=' + v).join(' ')}`);
    L2.push(dash, '');
  });
  descargar(L2.join('\r\n'), 'text/plain;charset=utf-8;', fname('txt'));
}

/* Excel (.xlsx) con ExcelJS: titulo, cabecera con fondo, bordes, anchos, fila congelada y autofiltro */
async function exportXLSX(list) {
  const XLSX = window.ExcelJS;
  if (!XLSX) { exportCSV(list); setMsg('Excel library not available, exported CSV instead.', 'err'); return; }
  const F2 = FIELDS(), ncol = F2.length;
  const wb = new XLSX.Workbook(); wb.creator = 'North Peak Construction Alliance Inc.'; wb.created = new Date();
  const ws = wb.addWorksheet('Candidates', { views: [{ state: 'frozen', ySplit: 3 }] });
  const thin = { top: { style: 'thin', color: { argb: 'FFD9E1EC' } }, bottom: { style: 'thin', color: { argb: 'FFD9E1EC' } }, left: { style: 'thin', color: { argb: 'FFD9E1EC' } }, right: { style: 'thin', color: { argb: 'FFD9E1EC' } } };
  ws.mergeCells(1, 1, 1, ncol);
  const tcell = ws.getCell(1, 1); tcell.value = 'North Peak Construction Alliance Inc. — Candidate Database'; tcell.font = { bold: true, size: 14, color: { argb: 'FF0E3A5E' } }; tcell.alignment = { vertical: 'middle' }; ws.getRow(1).height = 26;
  ws.mergeCells(2, 1, 2, ncol);
  const scell = ws.getCell(2, 1); scell.value = `Exported ${new Date().toLocaleString()}  ·  ${list.length} applicant(s)`; scell.font = { italic: true, size: 10, color: { argb: 'FF6F7D98' } };
  const hr = ws.getRow(3);
  F2.forEach((f, i) => { const c = hr.getCell(i + 1); c.value = f.h; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0E3A5E' } }; c.alignment = { vertical: 'middle', wrapText: true }; c.border = thin; });
  hr.height = 20;
  list.forEach((r, ri) => { const row = ws.getRow(4 + ri); F2.forEach((f, i) => { const c = row.getCell(i + 1); c.value = f.v(r); c.alignment = { vertical: 'top', wrapText: false }; c.border = thin; if (ri % 2) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4F7FB' } }; }); });
  F2.forEach((f, i) => { ws.getColumn(i + 1).width = f.w || 16; });
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: ncol } };
  const buf = await wb.xlsx.writeBuffer();
  descargar(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), '', fname('xlsx'));
}
