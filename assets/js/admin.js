/* admin.js — PANEL de administracion (solo admins). Login con Firebase Auth, verifica admin, lista
 * candidatos paginando de 50 en 50 (no carga toda la base), clasifica los pendientes, deja ver la ficha
 * con pipeline y notas, y exporta a CSV a prueba de inyeccion de formulas. Todo lo sensible lo protegen
 * las reglas de Firestore: aqui solo entra quien este en /admins. */
import { initFirebase, getAuthMod } from './firebase-init.js?v=1';
import { clasificar, evaluarWah } from './classify.js?v=1';
import { STATUS_LABELS, LEVEL_LABELS, MISSING_LABELS } from '../../config/rules.js?v=1';
import { OFICIOS, ZONAS, INGLES, OTROS_IDIOMAS, RADIO, DISPONIBILIDAD, TITULOS, ANOS, MAQUINARIA, CERTS_OPCIONALES } from '../../config/trades.js?v=3';
import { BRAND } from '../../config/app.config.js?v=2';

const PAG = 50;
let F = null, user = null, lang = 'en';
let rows = [], lastDoc = null, hayMas = false, cargando = false, vista = 'all', filtros = {}, msg = '', msgTipo = '';

/* ---- i18n del panel ---- */
const D = {
  en: { titulo: 'Applicants', salir: 'Log out', correo: 'Email', clave: 'Password', entrar: 'Sign in',
    acceso: 'Admin access', accesoTxt: 'Sign in with your authorized account.', noAutor: 'This account is not an administrator. Ask to be added to /admins.',
    noConfig: 'Firebase is not configured yet. Paste your config in config/app.config.js.',
    todos: 'All', ready: 'Ready', needs: 'Needs training', noelig: 'Not eligible', pend: 'Unprocessed',
    procesar: 'Process new', exportar: 'Export CSV', mas: 'Load more', buscar: 'Search name/phone/ref',
    nada: 'No applicants yet.', ref: 'Ref', nombre: 'Name', tel: 'Phone', estado: 'Status', nivel: 'Level', espec: 'Specialties', zona: 'Zone', creado: 'Received',
    pipeline: 'Status', notas: 'Notes', addNota: 'Add note', guardar: 'Save', cerrar: 'Close',
    seccDatos: 'Applicant', seccExp: 'Experience', seccSafety: 'Safety', seccLog: 'Logistics', seccCat: 'Classification', seccMeta: 'Source',
    si: 'Yes', no: 'No', nose: 'Unknown', autoriz: 'Authorized to work', ingles: 'English', otros: 'Other languages',
    licencia: 'Driver licence', vehiculo: 'Vehicle', radio: 'Travel', union: 'Union', titulo: 'Title', coq: 'Cert. of Qualification',
    maquinaria: 'Machinery', dispo: 'Availability', resumen: 'Summary', faltan: 'Missing for Ready', campana: 'Campaign',
    procOK: (n) => `${n} applicant(s) classified.`, procNada: 'Nothing pending to process.',
    pipe: { new: 'New', contacted: 'Contacted', interviewed: 'Interviewed', hired: 'Hired', rejected: 'Rejected' },
    wah: { vigente: 'WAH valid', vencido: 'WAH expired', 'por-vencer': 'WAH expiring', 'sin-fecha': 'WAH (no date)', none: 'No WAH', unknown: 'WAH unknown' },
  },
  es: { titulo: 'Candidatos', salir: 'Salir', correo: 'Correo', clave: 'Contraseña', entrar: 'Entrar',
    acceso: 'Acceso de administrador', accesoTxt: 'Entra con tu cuenta autorizada.', noAutor: 'Esta cuenta no es administradora. Pide que te agreguen a /admins.',
    noConfig: 'Firebase aún no está configurado. Pega tu config en config/app.config.js.',
    todos: 'Todos', ready: 'Listos', needs: 'Falta capacitación', noelig: 'No elegibles', pend: 'Sin procesar',
    procesar: 'Procesar nuevos', exportar: 'Exportar CSV', mas: 'Cargar más', buscar: 'Buscar nombre/teléfono/ref',
    nada: 'Aún no hay candidatos.', ref: 'Ref', nombre: 'Nombre', tel: 'Teléfono', estado: 'Estado', nivel: 'Nivel', espec: 'Especialidades', zona: 'Zona', creado: 'Recibido',
    pipeline: 'Seguimiento', notas: 'Notas', addNota: 'Agregar nota', guardar: 'Guardar', cerrar: 'Cerrar',
    seccDatos: 'Candidato', seccExp: 'Experiencia', seccSafety: 'Seguridad', seccLog: 'Logística', seccCat: 'Clasificación', seccMeta: 'Origen',
    si: 'Sí', no: 'No', nose: 'No sé', autoriz: 'Autorizado a trabajar', ingles: 'Inglés', otros: 'Otros idiomas',
    licencia: 'Licencia', vehiculo: 'Vehículo', radio: 'Viaje', union: 'Sindicato', titulo: 'Título', coq: 'Certificate of Qualification',
    maquinaria: 'Maquinaria', dispo: 'Disponibilidad', resumen: 'Resumen', faltan: 'Falta para Listo', campana: 'Campaña',
    procOK: (n) => `${n} candidato(s) clasificado(s).`, procNada: 'No hay pendientes por procesar.',
    pipe: { new: 'Nuevo', contacted: 'Contactado', interviewed: 'Entrevistado', hired: 'Contratado', rejected: 'Descartado' },
    wah: { vigente: 'WAH vigente', vencido: 'WAH vencido', 'por-vencer': 'WAH por vencer', 'sin-fecha': 'WAH (sin fecha)', none: 'Sin WAH', unknown: 'WAH no sé' },
  },
};
const t = (k) => D[lang][k];
const PIPE = ['new', 'contacted', 'interviewed', 'hired', 'rejected'];

/* ---- DOM helper ---- */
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
function fecha(r) { try { if (r.createdAt && r.createdAt.toDate) return r.createdAt.toDate().toLocaleString(); if (r.createdAtClient) return new Date(r.createdAtClient).toLocaleString(); } catch (_) {} return '—'; }
function reRender() { if (user) pintar(); else pintarLogin(); }
function langBtn() { return el('button', { class: 'out', type: 'button', onclick: () => { lang = lang === 'es' ? 'en' : 'es'; reRender(); } }, lang === 'es' ? 'EN' : 'ES'); }

/* ---- arranque ---- */
(async function init() {
  F = await initFirebase();
  if (!F) { root().appendChild(el('div', { class: 'adm-login' }, [el('h1', {}, 'North Peak · Admin'), el('p', { class: 'adm-note' }, t('noConfig'))])); return; }
  const a = await getAuthMod(F.app); F.auth = a.auth; F.authMod = a.mod;
  a.mod.onAuthStateChanged(a.auth, (u) => { user = u; if (u) verificarAdmin(); else pintarLogin(); });
})().catch((e) => { try { root().textContent = 'Error: ' + e.message; } catch (_) {} });

async function verificarAdmin() {
  // Solo un admin puede leer candidatos (reglas). Si la lectura pasa, es admin.
  try { const { collection, query, limit, getDocs } = F.fs; await getDocs(query(collection(F.db, 'candidates'), limit(1))); vista = 'all'; rows = []; lastDoc = null; await cargar(true); }
  catch (e) { pintarNoAutorizado(); }
}

/* ---- login ---- */
function pintarLogin() {
  root().innerHTML = '';
  const err = el('div');
  const correo = el('input', { class: 'input', type: 'email', autocomplete: 'username', placeholder: t('correo') });
  const clave = el('input', { class: 'input', type: 'password', autocomplete: 'current-password', placeholder: t('clave') });
  const entrar = async () => {
    err.innerHTML = '';
    try { await F.authMod.signInWithEmailAndPassword(F.auth, correo.value.trim(), clave.value); }
    catch (e) { err.appendChild(el('div', { class: 'adm-msg err' }, (e && e.code) || (e && e.message) || 'Error')); }
  };
  const card = el('div', { class: 'adm-login' }, [
    el('h1', {}, t('acceso')), el('p', {}, t('accesoTxt')),
    el('div', { class: 'field' }, [el('label', {}, t('correo')), correo]),
    el('div', { class: 'field' }, [el('label', {}, t('clave')), clave]),
    err,
    el('button', { class: 'btn btn-primary', type: 'button', onclick: entrar }, t('entrar')),
    el('div', { style: 'text-align:center;margin-top:1rem' }, langBtn()),
  ]);
  clave.addEventListener('keydown', (e) => { if (e.key === 'Enter') entrar(); });
  root().appendChild(card);
}
function pintarNoAutorizado() {
  root().innerHTML = '';
  root().appendChild(el('div', { class: 'adm-login' }, [
    el('h1', {}, '🔒'), el('p', {}, t('noAutor')),
    el('button', { class: 'btn btn-ghost', type: 'button', onclick: () => F.authMod.signOut(F.auth) }, t('salir')),
  ]));
}

/* ---- carga / paginacion ---- */
async function cargar(reset) {
  if (cargando) return; cargando = true; msg = '';
  if (reset) { rows = []; lastDoc = null; }
  try {
    const { collection, query, where, orderBy, limit, startAfter, getDocs } = F.fs;
    const cons = [];
    if (['ready', 'needs-training', 'not-eligible'].includes(vista)) cons.push(where('status', '==', vista));
    else if (vista === 'unprocessed') cons.push(where('processed', '==', false));
    cons.push(orderBy('createdAt', 'desc'), limit(PAG));
    if (lastDoc) cons.push(startAfter(lastDoc));
    const snap = await getDocs(query(collection(F.db, 'candidates'), ...cons));
    snap.forEach((d) => rows.push(Object.assign({ id: d.id }, d.data())));
    if (snap.docs.length) lastDoc = snap.docs[snap.docs.length - 1];
    hayMas = snap.size === PAG;
  } catch (e) { msg = ((e && e.code) || (e && e.message) || 'Error') + (/(index)/i.test(String(e)) ? ' — crea el índice que pide la consola' : ''); msgTipo = 'err'; }
  cargando = false; pintar();
}

async function procesar() {
  msg = ''; try {
    const { collection, query, where, limit, getDocs, writeBatch, doc, serverTimestamp } = F.fs;
    const snap = await getDocs(query(collection(F.db, 'candidates'), where('processed', '==', false), limit(300)));
    if (snap.empty) { msg = t('procNada'); msgTipo = 'ok'; pintar(); return; }
    const batch = writeBatch(F.db); let n = 0;
    snap.forEach((d) => { const c = clasificar(d.data()); batch.set(doc(F.db, 'candidates', d.id), { status: c.status, level: c.topLevel || 'none', tags: c.tags, missing: c.missing, wahEstado: c.wah.estado, rulesVersion: c.rulesVersion, processed: true, computedAt: serverTimestamp() }, { merge: true }); n++; });
    await batch.commit(); msg = D[lang].procOK(n); msgTipo = 'ok'; await cargar(true);
  } catch (e) { msg = (e && e.code) || (e && e.message) || 'Error'; msgTipo = 'err'; pintar(); }
}

/* ---- filtros cliente ---- */
function filtrar(list) {
  const q = (filtros.q || '').toLowerCase().trim();
  return list.filter((r) => {
    if (filtros.spec && !((r.specialties || []).some((s) => s.trade === filtros.spec))) return false;
    if (filtros.zone && r.region !== filtros.zone) return false;
    if (filtros.level && (r.level || (r.tags && r.tags.level)) !== filtros.level) return false;
    if (filtros.pipe && (r.pipeline || 'new') !== filtros.pipe) return false;
    if (q) { const hay = `${r.firstName || ''} ${r.lastName || ''} ${r.phone || ''} ${r.ref || ''}`.toLowerCase(); if (!hay.includes(q)) return false; }
    return true;
  });
}

/* ---- pintar panel ---- */
function pintar() { if (!user) return; const lista = filtrar(rows); pintarPanel(lista); }

function badgeEstado(s) { const m = STATUS_LABELS[s]; return m ? el('span', { class: 'badge ' + m.color }, m[lang]) : el('span', { class: 'badge off' }, '—'); }
function badgeWah(r) { const est = r.wahEstado || (r.safety ? evaluarWah(r.safety).estado : 'none'); const cls = est === 'vencido' ? 'exp' : est === 'por-vencer' ? 'soon' : est === 'vigente' ? 'ok' : 'off'; return el('span', { class: 'badge ' + cls }, D[lang].wah[est] || est); }

function pintarPanel(lista) {
  root().innerHTML = '';
  root().appendChild(el('header', { class: 'adm-top' }, [
    el('span', { class: 'wordmark' }, (BRAND.nombre || 'North Peak') + ' · Admin'),
    el('span', { class: 'sp' }),
    el('span', { class: 'who' }, user.email || ''),
    langBtn(),
    el('button', { class: 'out', type: 'button', onclick: () => F.authMod.signOut(F.auth) }, t('salir')),
  ]));
  const wrap = el('div', { class: 'adm-wrap' });

  // herramientas
  const selVista = el('select', { onchange: (e) => { vista = e.target.value; cargar(true); } },
    [['all', t('todos')], ['ready', t('ready')], ['needs-training', t('needs')], ['not-eligible', t('noelig')], ['unprocessed', t('pend')]]
      .map(([v, tx]) => el('option', { value: v, ...(v === vista ? { selected: 'selected' } : {}) }, tx)));
  const busca = el('input', { type: 'search', placeholder: t('buscar'), value: filtros.q || '', oninput: (e) => { filtros.q = e.target.value; pintar(); } });
  const selSpec = el('select', { onchange: (e) => { filtros.spec = e.target.value || null; pintar(); } },
    [el('option', { value: '' }, t('espec'))].concat(OFICIOS.map((o) => el('option', { value: o.id, ...(filtros.spec === o.id ? { selected: 'selected' } : {}) }, o[lang]))));
  const selZona = el('select', { onchange: (e) => { filtros.zone = e.target.value || null; pintar(); } },
    [el('option', { value: '' }, t('zona'))].concat(ZONAS.map((z) => el('option', { value: z.id, ...(filtros.zone === z.id ? { selected: 'selected' } : {}) }, z[lang]))));
  const selNivel = el('select', { onchange: (e) => { filtros.level = e.target.value || null; pintar(); } },
    [el('option', { value: '' }, t('nivel'))].concat(['beginner', 'intermediate', 'expert'].map((lv) => el('option', { value: lv, ...(filtros.level === lv ? { selected: 'selected' } : {}) }, LEVEL_LABELS[lv][lang]))));
  const selPipe = el('select', { onchange: (e) => { filtros.pipe = e.target.value || null; pintar(); } },
    [el('option', { value: '' }, t('pipeline'))].concat(PIPE.map((p) => el('option', { value: p, ...(filtros.pipe === p ? { selected: 'selected' } : {}) }, D[lang].pipe[p]))));
  wrap.appendChild(el('div', { class: 'adm-tools' }, [
    selVista, busca, selSpec, selZona, selNivel, selPipe,
    el('span', { class: 'sp', style: 'flex:1' }),
    el('button', { class: 'adm-btn gold', type: 'button', onclick: procesar }, t('procesar')),
    el('button', { class: 'adm-btn', type: 'button', onclick: () => exportar(lista) }, t('exportar')),
  ]));
  if (msg) wrap.appendChild(el('div', { class: 'adm-msg ' + (msgTipo || 'ok') }, msg));
  wrap.appendChild(el('div', { class: 'adm-count' }, `${lista.length}${hayMas ? '+' : ''} · ${t('creado')} ↓`));

  // tabla
  if (!lista.length) wrap.appendChild(el('div', { class: 'adm-tablewrap' }, el('div', { class: 'adm-empty' }, t('nada'))));
  else {
    const thead = el('tr', {}, [t('ref'), t('nombre'), t('tel'), t('estado'), t('nivel'), t('espec'), t('zona'), 'WAH', t('creado')].map((h, i) => el('th', i >= 5 ? { class: 'hide-sm' } : {}, h)));
    const tbody = el('tbody', {}, lista.map((r) => el('tr', { onclick: () => ficha(r) }, [
      el('td', { class: 'adm-ref' }, r.ref || r.id.slice(0, 6)),
      el('td', {}, `${r.firstName || ''} ${r.lastName || ''}`.trim() || '—'),
      el('td', {}, r.phone || '—'),
      el('td', {}, badgeEstado(r.status)),
      el('td', {}, el('span', { class: 'badge lvl' }, (LEVEL_LABELS[r.level || (r.tags && r.tags.level)] || { [lang]: '—' })[lang])),
      el('td', { class: 'hide-sm' }, (r.specialties || []).map((s) => L(OFICIOS, s.trade)).join(', ') || '—'),
      el('td', { class: 'hide-sm' }, L(ZONAS, r.region)),
      el('td', { class: 'hide-sm' }, badgeWah(r)),
      el('td', { class: 'hide-sm' }, fecha(r)),
    ])));
    wrap.appendChild(el('div', { class: 'adm-tablewrap' }, el('table', { class: 'adm' }, [el('thead', {}, thead), tbody])));
  }
  if (hayMas) wrap.appendChild(el('div', { style: 'text-align:center;margin-top:1rem' }, el('button', { class: 'adm-btn', type: 'button', onclick: () => cargar(false) }, t('mas'))));
  root().appendChild(wrap);
}

/* ---- ficha ---- */
function ficha(r) {
  const c = clasificar(r);                     // categoria recalculada (autoritativa)
  const kv = (k, v) => el('div', { class: 'adm-kv' }, [el('span', { class: 'k' }, k), el('span', { class: 'v' }, v == null || v === '' ? '—' : v)]);
  const sn = (x) => x === 'yes' ? t('si') : x === 'no' ? t('no') : x === 'unknown' ? t('nose') : '—';
  const sheet = el('div', { class: 'adm-sheet' });
  const cerrar = () => overlay.remove();
  sheet.appendChild(el('button', { class: 'close', type: 'button', 'aria-label': t('cerrar'), onclick: cerrar }, '×'));
  sheet.appendChild(el('h2', {}, `${r.firstName || ''} ${r.lastName || ''}`.trim() || r.ref));
  sheet.appendChild(el('div', {}, [el('span', { class: 'adm-ref' }, r.ref || r.id), ' · ', fecha(r)]));

  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccCat')),
    el('div', { style: 'display:flex;gap:.5rem;flex-wrap:wrap;margin-bottom:.5rem' }, [badgeEstado(c.status), el('span', { class: 'badge lvl' }, (LEVEL_LABELS[c.topLevel] || { [lang]: '—' })[lang]), badgeWah(r)]),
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
    kv('WAH', sn(saf.wah && saf.wah.has) + (saf.wah && saf.wah.date ? ' · ' + saf.wah.date : '')),
    kv('WHMIS', sn(saf.whmis)), kv('4 Steps', sn(saf.fourstep)),
    kv(t('maquinaria'), r.operatesMachinery ? ((r.machinery || []).map((m) => L(MAQUINARIA, m)).join(', ') + (r.machineryList ? ' · ' + r.machineryList : '')) : t('no')),
  ]));

  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccLog')),
    kv(t('licencia'), r.driverLicense ? t('si') : t('no')), kv(t('vehiculo'), r.vehicleAvailable ? t('si') : t('no')),
    kv(t('radio'), L(RADIO, r.travelRadius)), kv(t('union'), r.union === 'yes' ? (t('si') + (r.unionName ? ' · ' + r.unionName : '')) : r.union === 'no' ? t('no') : t('nose')),
    kv(t('dispo'), L(DISPONIBILIDAD, r.availability)),
  ]));
  if (r.summary) sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('resumen')), el('div', {}, r.summary)]));
  if (r.utm && Object.keys(r.utm).length) sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('seccMeta')), kv(t('campana'), Object.entries(r.utm).map(([k, v]) => `${k}:${v}`).join(' · '))]));

  // pipeline
  const pipeBox = el('div', { class: 'adm-pipe' });
  const pintarPipe = () => { pipeBox.innerHTML = ''; PIPE.forEach((p) => pipeBox.appendChild(el('button', { class: (r.pipeline || 'new') === p ? 'on' : '', type: 'button', onclick: async () => { try { const { doc, updateDoc } = F.fs; await updateDoc(doc(F.db, 'candidates', r.id), { pipeline: p }); r.pipeline = p; pintarPipe(); pintar(); } catch (e) {} } }, D[lang].pipe[p]))); };
  pintarPipe();
  sheet.appendChild(el('div', { class: 'adm-sec' }, [el('h3', {}, t('pipeline')), pipeBox]));

  // notas
  const ta = el('textarea', { placeholder: t('addNota') });
  const lista = el('div');
  const pintarNotas = () => { lista.innerHTML = ''; (r.notes || []).slice().reverse().forEach((n) => lista.appendChild(el('div', { class: 'adm-note-item' }, [el('div', {}, n.text), el('div', { class: 'm' }, `${n.by || ''} · ${n.at ? new Date(n.at).toLocaleString() : ''}`)]))); };
  pintarNotas();
  const addNota = async () => { const txt = ta.value.trim(); if (!txt) return; try { const { doc, updateDoc, arrayUnion } = F.fs; const nota = { text: txt.slice(0, 1000), by: user.email || '', at: new Date().toISOString() }; await updateDoc(doc(F.db, 'candidates', r.id), { notes: arrayUnion(nota) }); r.notes = (r.notes || []).concat(nota); ta.value = ''; pintarNotas(); } catch (e) {} };
  sheet.appendChild(el('div', { class: 'adm-sec adm-notes' }, [el('h3', {}, t('notas')), ta, el('button', { class: 'adm-btn', type: 'button', style: 'margin-top:.5rem', onclick: addNota }, t('addNota')), lista]));

  const overlay = el('div', { class: 'adm-modal', onclick: (e) => { if (e.target === overlay) cerrar(); } }, sheet);
  document.body.appendChild(overlay);
}

/* ---- export CSV (a prueba de inyeccion de formulas) ---- */
function celda(v) { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'; return s; }
function exportar(lista) {
  const cols = ['ref', 'firstName', 'lastName', 'phone', 'email', 'status', 'level', 'authorizedToWork', 'english', 'region', 'city',
    'specialties', 'title', 'certOfQualification', 'wah', 'whmis', 'fourstep', 'machinery', 'union', 'vehicle', 'license', 'travelRadius', 'availability', 'pipeline', 'summary', 'ref_rules', 'utm', 'created'];
  const fila = (r) => [
    r.ref || r.id, r.firstName, r.lastName, r.phone, r.email, (STATUS_LABELS[r.status] || {}).en || r.status || '', (LEVEL_LABELS[r.level || (r.tags && r.tags.level)] || {}).en || '',
    r.authorizedToWork ? 'yes' : 'no', r.english, r.region, r.city,
    (r.specialties || []).map((s) => `${s.trade}:${s.years}`).join(' | '), r.title, r.certOfQualification ? 'yes' : 'no',
    r.safety && r.safety.wah ? (r.safety.wah.has + (r.safety.wah.date ? '(' + r.safety.wah.date + ')' : '')) : '', r.safety && r.safety.whmis, r.safety && r.safety.fourstep,
    (r.machinery || []).join(' | ') + (r.machineryList ? ' | ' + r.machineryList : ''), r.union, r.vehicleAvailable ? 'yes' : 'no', r.driverLicense ? 'yes' : 'no', r.travelRadius, r.availability,
    r.pipeline || 'new', r.summary, r.rulesVersion, r.utm ? Object.entries(r.utm).map(([k, v]) => k + '=' + v).join(' ') : '', fecha(r),
  ].map(celda).join(',');
  const csv = '﻿' + cols.join(',') + '\n' + lista.map(fila).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `north-peak-candidatos-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
