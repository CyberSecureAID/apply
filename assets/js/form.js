/* form.js — ASISTENTE del formulario (una pregunta por pantalla).
 * Vanilla JS, sin dependencias. Guarda el avance en el telefono (localStorage) y lo borra al enviar.
 * El ENVIO real a Firestore + Web3Forms se conecta en la Fase 3; aqui, si falta la config, corre en
 * MODO DEMO: arma el payload (con la MISMA forma del modelo de datos), lo deja en consola y muestra la
 * pantalla de exito con una referencia. Asi puedes probar todo el recorrido sin servidor.
 */
import { BRAND, MODO_DEMO } from '../../config/app.config.js?v=4';
import { T, PRIVACIDAD } from '../../config/i18n.js?v=3';
import {
  OFICIOS, ANOS, ZONAS, INGLES, OTROS_IDIOMAS, RADIO, TITULOS,
  CERTS_PRINCIPALES, CERTS_OPCIONALES, DISPONIBILIDAD, MAQUINARIA, SI_NO, SI_NO_NOSE,
} from '../../config/trades.js?v=3';
import { svgIcon } from './icons.js?v=2';

const LS_KEY = 'np_apply_v1';
const CONSENT_VERSION = '2026-12-en-es-1';
const PEAK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M2 20h20L14.5 5l-3.6 7-2.4-3.2z"/></svg>';

/* ---------- estado ---------- */
let lang = 'en';   // INGLES por defecto (Canadá). El usuario puede cambiar a Español en cualquier momento.
let idx = 0;
let A = nuevoA();
let errActual = '';

function nuevoA() {
  return {
    firstName: '', lastName: '', phone: '', email: '',
    authorizedToWork: null, region: null, city: '',
    english: null, otherLanguages: [],
    driverLicense: null, vehicleAvailable: null, travelRadius: null,
    union: null, unionName: '',
    specialties: [],                 // [{trade, years}]
    title: null, certOfQualification: null,
    safety: { wah: { has: null, date: '' }, whmis: null, fourstep: null, other: [] },
    operatesMachinery: null, machinery: [], machineryList: '',
    availability: null, summary: '',
    consent: false,
  };
}

/* ---------- utilidades ---------- */
const $app = () => document.getElementById('app');
const tr = (k) => (T[lang] && T[lang][k] != null ? T[lang][k] : k);
const L = (o) => (o ? o[lang] : '');   // etiqueta es/en de un item de catalogo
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

function guardar() { try { localStorage.setItem(LS_KEY, JSON.stringify({ A, lang, idx })); } catch (_) {} }
function limpiar() { try { localStorage.removeItem(LS_KEY); } catch (_) {} }
function leerGuardado() { try { const r = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); return r && r.A ? r : null; } catch (_) { return null; } }

function utm() {
  const q = new URLSearchParams(location.search), o = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((k) => { const v = q.get(k); if (v) o[k.replace('utm_', '')] = v.slice(0, 80); });
  return o;
}
function referencia() {
  const abc = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = '';
  for (let i = 0; i < 6; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return `${BRAND.refPrefijo || 'NP'}-${s}`;
}

/* ---------- pasos ---------- */
function pasos() {
  const anos = A.specialties.map((sp) => ({ id: 'anos_' + sp.trade, type: 'anos', trade: sp.trade, sec: 'exp' }));
  return [
    { id: 'intro', type: 'intro' },
    { id: 'nombre', type: 'nombre', sec: 'about' },
    { id: 'contacto', type: 'contacto', sec: 'about' },
    { id: 'autorizado', type: 'single', field: 'authorizedToWork', q: 'qAutorizado', ayuda: 'ayudaAutorizado', opts: SI_NO, bool: true, sec: 'about' },
    { id: 'zona', type: 'zona', sec: 'about' },
    { id: 'ingles', type: 'ingles', sec: 'about' },
    { id: 'movilidad', type: 'movilidad', sec: 'about' },
    { id: 'union', type: 'union', sec: 'about' },
    { id: 'oficios', type: 'oficios', sec: 'exp' },
    ...anos,
    { id: 'titulo', type: 'titulo', sec: 'exp' },
    { id: 'safety', type: 'safety', sec: 'safety' },
    { id: 'maquinaria', type: 'maquinaria', sec: 'more' },
    { id: 'disponibilidad', type: 'single', field: 'availability', q: 'qDisponibilidad', opts: DISPONIBILIDAD, sec: 'more' },
    { id: 'resumen', type: 'resumen', sec: 'more' },
    { id: 'consent', type: 'consent', sec: 'finish' },
    { id: 'review', type: 'review', sec: 'finish' },
  ];
}
const SEC_KEY = { about: 'secAbout', exp: 'secExp', safety: 'secSafety', more: 'secMore', finish: 'secFinish' };
function secName(p) { return p && p.sec ? tr(SEC_KEY[p.sec]) : ''; }
function wordmark() {
  if (BRAND.logo) return el('span', { class: 'wordmark' }, [el('img', { src: BRAND.logo, alt: BRAND.nombre || 'North Peak', onerror: function () { this.remove(); } }), BRAND.nombre || 'North Peak']);
  return el('span', { class: 'wordmark' }, BRAND.nombre || 'North Peak');
}
function setLang(l) { if (l === lang) return; lang = l; document.documentElement.lang = lang; guardar(); render(); }
function langToggle() {
  const seg = el('div', { class: 'lang-seg', role: 'group', 'aria-label': 'Language / Idioma' });
  [['en', 'EN'], ['es', 'ES']].forEach(([l, t]) => seg.appendChild(el('button', { class: 'seg-opt' + (lang === l ? ' on' : ''), type: 'button', 'aria-pressed': lang === l ? 'true' : 'false', onclick: () => setLang(l) }, t)));
  return seg;
}

/* ---------- render ---------- */
function pad(n) { return String(Math.max(0, n)).padStart(2, '0'); }

function railEl(paso, pct, esIntro) {
  const rail = el('aside', { class: 'rail' }, [wordmark(), el('span', { class: 'lang mobile-only' }, langToggle())]);
  const main = el('div', { class: 'rail-main' });
  const fallbackRail = () => { if (main.querySelector('.rail-eyebrow')) return; main.insertBefore(el('p', { class: 'rail-sub' }, tr('railSub')), main.firstChild); main.insertBefore(el('h2', { class: 'rail-title' }, tr('railTitle')), main.firstChild); main.insertBefore(el('div', { class: 'rail-eyebrow' }, tr('railEyebrow')), main.firstChild); };
  if (BRAND.railImage) main.appendChild(el('img', { class: 'rail-art', src: BRAND.railImage, alt: BRAND.nombreLegal || BRAND.nombre || 'North Peak', onerror: function () { this.remove(); fallbackRail(); } }));
  else fallbackRail();
  if (!esIntro) main.appendChild(el('div', { class: 'rail-step' }, [
    el('div', { class: 'num' }, [el('span', {}, tr('paso')), el('b', {}, `${pad(idx)} / ${pad(pasos().length - 1)}`)]),
    el('div', { class: 'ctx' }, secName(paso)),
    el('div', { class: 'track' }, el('i', { style: `width:${pct}%` })),
  ]));
  rail.appendChild(main);
  rail.appendChild(el('div', { class: 'rail-foot' }, [
    el('div', { class: 'trust' }, [el('span', { class: 'd' }), tr('trustOntario')]),
    el('div', { class: 'trust' }, [el('span', { class: 'd' }), tr('trustPrivacidad')]),
    el('div', { class: 'lang-d' }, langToggle()),
  ]));
  return rail;
}

function render() {
  const P = pasos();
  idx = Math.max(0, Math.min(idx, P.length - 1));
  const paso = P[idx];
  const esIntro = paso.type === 'intro';
  const total = P.length - 1;
  const pct = Math.round((idx / total) * 100);

  const pane = el('section', { class: 'pane' });
  if (MODO_DEMO && !esIntro) pane.appendChild(el('div', { class: 'demo-flag' }, lang === 'es' ? 'Modo demostración: la solicitud no se envía todavía' : 'Demo mode: application is not sent yet'));
  if (!esIntro) pane.appendChild(el('div', { class: 'pane-bar' }, el('div', { class: 'prog-track' }, el('div', { class: 'prog-fill', style: `width:${pct}%` }))));
  const bin = el('div', { class: 'body-in' });
  if (!esIntro) bin.appendChild(el('p', { class: 'q-eyebrow' }, `${secName(paso)} · ${pad(idx)}/${pad(total)}`));
  (RENDER[paso.type] || (() => {}))(bin, paso);
  if (errActual) bin.appendChild(el('div', { class: 'msg-err', role: 'alert' }, errActual));
  pane.appendChild(el('main', { class: 'body' }, bin));
  if (!esIntro) pane.appendChild(navBar(paso));

  $app().replaceChildren(el('div', { class: 'shell' }, [railEl(paso, pct, esIntro), pane]));
  const h = document.querySelector('.q-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}

function navBar(paso) {
  const esUltimo = paso.type === 'review';
  const inner = el('div', { class: 'inner' });
  if (idx > 1) inner.appendChild(el('button', { class: 'btn btn-ghost back', type: 'button', onclick: irAtras }, '← ' + tr('atras')));
  inner.appendChild(el('button', { class: 'btn btn-primary next', type: 'button', id: 'btn-next', onclick: esUltimo ? enviar : irSiguiente }, esUltimo ? tr('enviar') : tr('siguiente') + ' →'));
  return el('nav', { class: 'nav' }, inner);
}

/* ---------- renderers por tipo ---------- */
const RENDER = {
  intro(b) {
    const w = el('div', { class: 'intro-wrap' });
    if (BRAND.banner) w.appendChild(el('img', { class: 'intro-hero', src: BRAND.banner, alt: BRAND.nombreLegal || BRAND.nombre || 'North Peak Construction Alliance', onerror: function () { this.remove(); } }));
    w.appendChild(el('h1', { class: 'q-title' }, tr('bienvenidaTitulo')));
    w.appendChild(el('p', { class: 'lead' }, tr('bienvenidaTexto')));
    const g = leerGuardado();
    if (g && g.idx > 1) {
      w.appendChild(el('p', { class: 'ayuda' }, tr('continuarGuardado')));
      w.appendChild(el('button', { class: 'btn btn-primary', type: 'button', style: 'max-width:360px;margin-bottom:.7rem', onclick: () => { A = Object.assign(nuevoA(), g.A); lang = g.lang || lang; idx = g.idx; document.documentElement.lang = lang; render(); } }, tr('continuar')));
      w.appendChild(el('button', { class: 'btn btn-ghost', type: 'button', style: 'max-width:360px', onclick: () => { limpiar(); A = nuevoA(); idx = 1; render(); } }, tr('empezarDeNuevo')));
    } else {
      w.appendChild(el('button', { class: 'btn btn-primary', type: 'button', style: 'max-width:360px', onclick: () => { idx = 1; guardar(); render(); } }, tr('empezar')));
    }
    b.appendChild(w);
  },

  nombre(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qNombre')));
    b.appendChild(campoTexto('firstName', tr('nombre'), 'given-name'));
    b.appendChild(campoTexto('lastName', tr('apellido'), 'family-name'));
  },

  contacto(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qContacto')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaTelefono')));
    b.appendChild(campoTexto('phone', tr('telefono') + ' *', 'tel', 'tel'));
    b.appendChild(campoTexto('email', tr('correo') + ' ' + tr('opcional'), 'email', 'email'));
  },

  single(b, p) {
    b.appendChild(el('h1', { class: 'q-title' }, tr(p.q)));
    if (p.ayuda) b.appendChild(el('p', { class: 'ayuda' }, tr(p.ayuda)));
    b.appendChild(opciones(p.opts, () => A[p.field], (v) => { A[p.field] = p.bool ? (v === 'yes') : v; errActual = ''; guardar(); render(); }, false, p.bool));
  },

  zona(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qZona')));
    b.appendChild(opciones(ZONAS, () => A.region, (v) => { A.region = v; errActual = ''; guardar(); render(); }));
    b.appendChild(el('div', { class: 'field', style: 'margin-top:1rem' }, [
      el('label', { for: 'f-city' }, tr('qCiudad')),
      inputTexto('city', 'f-city', tr('ciudad'), 'address-level2'),
    ]));
  },

  ingles(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qIngles')));
    b.appendChild(opciones(INGLES, () => A.english, (v) => { A.english = v; errActual = ''; guardar(); render(); }));
    b.appendChild(el('h2', { style: 'margin-top:1.3rem;font-size:1.15rem' }, tr('qOtrosIdiomas')));
    b.appendChild(opciones(OTROS_IDIOMAS, () => A.otherLanguages, (v) => { toggleArr(A.otherLanguages, v); guardar(); render(); }, true));
  },

  movilidad(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qLicencia')));
    b.appendChild(opciones(SI_NO, () => boolId(A.driverLicense), (v) => { A.driverLicense = v === 'yes'; errActual = ''; guardar(); render(); }, false, true));
    b.appendChild(el('h2', { style: 'margin-top:1.3rem;font-size:1.15rem' }, tr('qVehiculo')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaVehiculo')));
    b.appendChild(opciones(SI_NO, () => boolId(A.vehicleAvailable), (v) => { A.vehicleAvailable = v === 'yes'; errActual = ''; guardar(); render(); }, false, true));
    b.appendChild(el('h2', { style: 'margin-top:1.3rem;font-size:1.15rem' }, tr('qRadio')));
    b.appendChild(opciones(RADIO, () => A.travelRadius, (v) => { A.travelRadius = v; errActual = ''; guardar(); render(); }));
  },

  union(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qUnion')));
    b.appendChild(opciones(SI_NO_NOSE, () => A.union, (v) => { A.union = v; errActual = ''; guardar(); render(); }));
    if (A.union === 'yes') {
      b.appendChild(el('div', { class: 'field', style: 'margin-top:1rem' }, [
        el('label', { for: 'f-union' }, tr('qUnionCual')),
        inputTexto('unionName', 'f-union', tr('unionNombre')),
      ]));
    }
  },

  oficios(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qOficios')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaOficios')));
    const sel = new Set(A.specialties.map((s) => s.trade));
    const grid = el('div', { class: 'opts grid' });
    OFICIOS.forEach((o) => {
      const on = sel.has(o.id);
      grid.appendChild(el('button', {
        class: 'opt multi' + (on ? ' sel' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false',
        onclick: () => {
          if (sel.has(o.id)) A.specialties = A.specialties.filter((s) => s.trade !== o.id);
          else A.specialties.push({ trade: o.id, years: null });
          errActual = ''; guardar(); render();
        },
      }, [el('span', { class: 'ic', html: svgIcon(o.id) }), el('span', { class: 'tx' }, L(o)), el('span', { class: 'mark' })]));
    });
    b.appendChild(grid);
  },

  anos(b, p) {
    const of = OFICIOS.find((o) => o.id === p.trade);
    const sp = A.specialties.find((s) => s.trade === p.trade);
    b.appendChild(el('h1', { class: 'q-title' }, [tr('qAnos') + ' ', el('span', { class: 'q-trade' }, L(of)), '?']));
    b.appendChild(el('p', { class: 'ayuda' }, tr('anosDe')));
    b.appendChild(opciones(ANOS, () => (sp ? sp.years : null), (v) => { if (sp) sp.years = v; errActual = ''; guardar(); render(); }));
  },

  titulo(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qTitulo')));
    const opts = TITULOS.map((t) => ({ id: t.id, es: t.es, en: t.en, exp: lang === 'es' ? t.exp_es : t.exp_en }));
    b.appendChild(opciones(opts, () => A.title, (v) => { A.title = v; errActual = ''; guardar(); render(); }, false, false, true));
    b.appendChild(el('h2', { style: 'margin-top:1.3rem;font-size:1.15rem' }, tr('qCoQ')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaCoQ')));
    b.appendChild(opciones(SI_NO, () => boolId(A.certOfQualification), (v) => { A.certOfQualification = v === 'yes'; errActual = ''; guardar(); render(); }, false, true));
  },

  safety(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qSafety')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaSafety')));
    CERTS_PRINCIPALES.forEach((c) => {
      const blk = el('div', { class: 'block' }, [
        el('h3', {}, c.nombre),
        el('div', { class: 'ayuda', style: 'margin:.2rem 0 .5rem' }, lang === 'es' ? c.es : c.en),
      ]);
      const key = c.id === 'wah' ? 'wah' : c.id === 'whmis' ? 'whmis' : 'fourstep';
      const get = () => (key === 'wah' ? A.safety.wah.has : A.safety[key]);
      blk.appendChild(opciones(SI_NO_NOSE, get, (v) => { if (key === 'wah') A.safety.wah.has = v; else A.safety[key] = v; errActual = ''; guardar(); render(); }));
      if (c.pideFecha && A.safety.wah.has === 'yes') {
        blk.appendChild(el('div', { class: 'field', style: 'margin:.8rem 0 0' }, [
          el('label', { for: 'f-wahdate' }, tr('fechaAprox') + ' ' + tr('opcional')),
          el('input', { class: 'input', id: 'f-wahdate', type: 'month', value: A.safety.wah.date || '', 'aria-label': tr('mesAno'), onchange: (e) => { A.safety.wah.date = e.target.value; guardar(); } }),
        ]));
      }
      b.appendChild(blk);
    });
    b.appendChild(el('h2', { style: 'margin-top:.4rem;font-size:1.15rem' }, tr('qSafetyOpc')));
    b.appendChild(opciones(CERTS_OPCIONALES.map((c) => ({ id: c.id, es: c.nombre, en: c.nombre })), () => A.safety.other, (v) => { toggleArr(A.safety.other, v); guardar(); render(); }, true));
  },

  maquinaria(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qMaquinaria')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaMaquinaria')));
    b.appendChild(opciones(SI_NO, () => boolId(A.operatesMachinery), (v) => { A.operatesMachinery = v === 'yes'; if (v !== 'yes') { A.machinery = []; A.machineryList = ''; } errActual = ''; guardar(); render(); }, false, true));
    if (A.operatesMachinery === true) {
      b.appendChild(el('h2', { style: 'margin-top:1.4rem;font-size:1.15rem' }, tr('qMaquinariaCuales')));
      b.appendChild(opciones(MAQUINARIA, () => A.machinery, (v) => { toggleArr(A.machinery, v); guardar(); render(); }, true));
      b.appendChild(el('div', { class: 'field', style: 'margin-top:1rem' }, [
        el('label', { for: 'f-maq' }, tr('maquinariaOtra')),
        inputTexto('machineryList', 'f-maq', tr('maquinariaLista')),
      ]));
    }
  },

  resumen(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('qResumen')));
    b.appendChild(el('p', { class: 'ayuda' }, tr('ayudaResumen')));
    const ta = el('textarea', { class: 'input', id: 'f-sum', maxlength: '400', rows: '5', 'aria-label': tr('qResumen') }, A.summary || '');
    const cont = el('div', { class: 'contador' }, `${(A.summary || '').length}/400 ${tr('caracteres')}`);
    ta.addEventListener('input', (e) => { A.summary = e.target.value; cont.textContent = `${e.target.value.length}/400 ${tr('caracteres')}`; guardar(); });
    b.appendChild(el('div', { class: 'field' }, [ta, cont]));
  },

  consent(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('consentTitulo')));
    b.appendChild(el('div', { class: 'consent-box' }, T[lang].consentCuerpo(PRIVACIDAD)));
    const chk = el('input', { type: 'checkbox', id: 'f-consent' });
    chk.checked = !!A.consent;
    const lab = el('label', { class: 'consent-check' + (A.consent ? ' sel' : ''), for: 'f-consent' }, [chk, el('span', {}, tr('consentAceptar'))]);
    chk.addEventListener('change', (e) => { A.consent = e.target.checked; errActual = ''; guardar(); lab.classList.toggle('sel', e.target.checked); });
    b.appendChild(lab);
    // honeypot anti-spam: invisible para personas; los bots lo rellenan y el envio se descarta
    b.appendChild(el('div', { class: 'hp-wrap', 'aria-hidden': 'true' }, [
      el('label', { for: 'f-hp' }, 'Company'),
      el('input', { class: 'hp', id: 'f-hp', type: 'text', tabindex: '-1', autocomplete: 'off' }),
    ]));
  },

  review(b) {
    b.appendChild(el('h1', { class: 'q-title' }, tr('revisarTitulo')));
    const ul = el('ul', { class: 'rev' });
    const fila = (k, v) => ul.appendChild(el('li', {}, [el('span', { class: 'k' }, k), el('span', { class: 'v' }, v || '—')]));
    fila(tr('nombre'), `${A.firstName} ${A.lastName}`.trim());
    fila(tr('telefono'), A.phone);
    if (A.email) fila(tr('correo'), A.email);
    fila(tr('qAutorizado'), A.authorizedToWork ? tr('si') : tr('no'));
    fila(tr('qZona'), (L(ZONAS.find((z) => z.id === A.region)) || '') + (A.city ? ', ' + A.city : ''));
    fila(tr('qIngles'), L(INGLES.find((i) => i.id === A.english)));
    fila(tr('qOficios'), A.specialties.map((s) => L(OFICIOS.find((o) => o.id === s.trade)) + (s.years ? ' (' + L(ANOS.find((y) => y.id === s.years)) + ')' : '')).join(', '));
    fila(tr('qDisponibilidad'), L(DISPONIBILIDAD.find((d) => d.id === A.availability)));
    b.appendChild(ul);
  },

  success(b) {
    const ref = A._ref || referencia();
    b.innerHTML = '';
    const wrap = el('div', { class: 'exito' }, [
      el('div', { class: 'tick', 'aria-hidden': 'true' }, '✓'),
      el('h1', { class: 'q-title' }, tr('exitoTitulo')),
      el('p', {}, tr('exitoRef')),
      el('div', { class: 'ref' }, ref),
      el('p', {}, tr('exitoGuarda')),
      el('p', {}, tr('exitoQueSigue')),
      el('button', { class: 'btn btn-ghost', type: 'button', style: 'max-width:320px;margin:1rem auto 0', onclick: () => { A = nuevoA(); idx = 0; limpiar(); render(); } }, tr('exitoOtra')),
    ]);
    b.appendChild(wrap);
  },
};

/* ---------- helpers de UI ---------- */
function campoTexto(field, label, autocomplete, type) {
  const id = 'f-' + field;
  return el('div', { class: 'field' }, [el('label', { for: id }, label), inputTexto(field, id, label, autocomplete, type)]);
}
function inputTexto(field, id, label, autocomplete, type) {
  const inp = el('input', { class: 'input', id, type: type || 'text', value: A[field] || '', autocomplete: autocomplete || 'off', 'aria-label': label, inputmode: type === 'tel' ? 'tel' : undefined });
  inp.addEventListener('input', (e) => { A[field] = e.target.value; errActual = ''; guardar(); });
  return inp;
}
function opciones(opts, get, set, multi, bool, conExp) {
  const cont = el('div', { class: 'opts' });
  opts.forEach((o) => {
    const val = bool ? o.id : o.id;
    const cur = get();
    const on = multi ? (Array.isArray(cur) && cur.includes(o.id)) : (bool ? (cur === o.id) : (cur === o.id));
    cont.appendChild(el('button', {
      class: 'opt' + (multi ? ' multi' : '') + (on ? ' sel' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false',
      onclick: () => set(o.id),
    }, [
      o.icono ? el('span', { class: 'ic', 'aria-hidden': 'true' }, o.icono) : null,
      el('span', { class: 'tx' }, conExp && o.exp ? [L(o), el('span', { class: 'exp' }, o.exp)] : L(o)),
      el('span', { class: 'mark' }),
    ]));
  });
  return cont;
}
function toggleArr(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); }
function boolId(v) { return v === true ? 'yes' : v === false ? 'no' : null; }

/* ---------- navegacion + validacion ---------- */
function irAtras() { errActual = ''; idx = Math.max(0, idx - 1); guardar(); render(); }
function irSiguiente() { const e = validar(pasos()[idx]); if (e) { errActual = e; render(); return; } errActual = ''; idx += 1; guardar(); render(); }

function validar(p) {
  const t = T[lang];
  switch (p.type) {
    case 'nombre': if (!A.firstName.trim() || !A.lastName.trim()) return t.errNombre; break;
    case 'contacto': {
      const dig = (A.phone || '').replace(/\D/g, '');
      if (dig.length < 10) return t.errTelefono;
      if (A.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(A.email)) return t.errCorreo;
      break;
    }
    case 'single': if (p.field && (p.bool ? A[p.field] == null : !A[p.field])) return t.errRequerido; break;
    case 'zona': if (!A.region) return t.errRequerido; if (!A.city.trim()) return t.errRequerido; break;
    case 'ingles': if (!A.english) return t.errRequerido; break;
    case 'movilidad': if (A.driverLicense == null || A.vehicleAvailable == null || !A.travelRadius) return t.errRequerido; break;
    case 'union': if (!A.union) return t.errRequerido; break;
    case 'oficios': if (!A.specialties.length) return t.errElige; break;
    case 'anos': { const sp = A.specialties.find((s) => s.trade === p.trade); if (!sp || !sp.years) return t.errRequerido; break; }
    case 'titulo': if (!A.title || A.certOfQualification == null) return t.errRequerido; break;
    case 'safety': if (!A.safety.wah.has || !A.safety.whmis || !A.safety.fourstep) return t.errRequerido; break;
    case 'maquinaria': if (A.operatesMachinery == null) return t.errRequerido; break;
    case 'consent': if (!A.consent) return t.errConsent; break;
  }
  return '';
}

/* ---------- envio ---------- */
function payload() {
  return {
    ref: A._ref, createdAtClient: new Date().toISOString(), processed: false, lang,
    firstName: A.firstName.trim(), lastName: A.lastName.trim(), phone: A.phone.trim(), email: (A.email || '').trim(),
    authorizedToWork: !!A.authorizedToWork, region: A.region, city: A.city.trim(),
    english: A.english, otherLanguages: A.otherLanguages.slice(),
    driverLicense: !!A.driverLicense, vehicleAvailable: !!A.vehicleAvailable, travelRadius: A.travelRadius,
    union: A.union, unionName: (A.unionName || '').trim(),
    specialties: A.specialties.map((s) => ({ trade: s.trade, years: s.years })),
    title: A.title, certOfQualification: !!A.certOfQualification,
    safety: { wah: { has: A.safety.wah.has, date: A.safety.wah.date || '' }, whmis: A.safety.whmis, fourstep: A.safety.fourstep, other: A.safety.other.slice() },
    operatesMachinery: !!A.operatesMachinery, machinery: A.machinery.slice(), machineryList: (A.machineryList || '').trim(),
    availability: A.availability, summary: (A.summary || '').trim(),
    consent: { accepted: true, version: CONSENT_VERSION, at: new Date().toISOString() },
    utm: utm(),
  };
}

let enviando = false;
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
function yaGuardado(err) { const m = String((err && (err.code || err.message)) || ''); return (A._tries || 0) > 1 && /permission-denied|insufficient|PERMISSION/i.test(m); }

async function enviar() {
  if (enviando) return;                                             // anti doble-envio
  const e = validar({ type: 'consent' }); if (e) { errActual = e; render(); return; }
  const hp = document.getElementById('f-hp'); if (hp && hp.value.trim()) { exito(); return; }   // honeypot: bot -> finge exito, NO guarda
  enviando = true;
  const btn = document.getElementById('btn-next'); if (btn) { btn.disabled = true; btn.textContent = tr('enviando'); }
  A._ref = A._ref || referencia();
  A._subId = A._subId || uid();
  A._tries = (A._tries || 0) + 1;
  try {
    await guardarSolicitud(payload(), A._subId);
    limpiar(); enviando = false; exito();
  } catch (err) {
    enviando = false;
    if (yaGuardado(err)) { limpiar(); exito(); return; }            // reintento sobre un envio que ya existia: no duplica
    try { console.warn('[North Peak] el envio fallo:', err); } catch (_) {}
    errActual = tr('errEnvio'); if (btn) { btn.disabled = false; btn.textContent = tr('enviar'); }
    render();
  }
}

/* Guarda la solicitud. En MODO DEMO solo deja el registro en consola (no envia). Con la config puesta,
 * guarda en Firestore (idempotente por subId). El SDK de Firebase solo se carga aqui, nunca en demo. */
async function guardarSolicitud(data, subId) {
  if (MODO_DEMO) { console.log('[North Peak · DEMO] solicitud (no enviada):', data); return; }
  const { guardarCandidato } = await import('./firebase-init.js?v=3');
  await guardarCandidato(data, subId);
}

function exito() {
  const bin = el('div', { class: 'body-in' });
  RENDER.success(bin);
  const pane = el('section', { class: 'pane' }, el('main', { class: 'body' }, bin));
  $app().replaceChildren(el('div', { class: 'shell' }, [railEl({}, 100, true), pane]));
  const h = document.querySelector('.q-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}

/* ---------- arranque ---------- */
(function init() {
  const g = leerGuardado();
  if (g) { lang = g.lang || 'es'; }
  document.documentElement.lang = lang;
  render();
})();
