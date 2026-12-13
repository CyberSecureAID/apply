/* firebase-init.js — arranque de Firebase (solo cuando hay config). Carga el SDK modular desde el CDN
 * oficial de Google. Si falta la config (MODO_DEMO), NO carga nada: el formulario sigue en demostracion.
 *
 * Guarda PRIMERO en Firestore. Usa setDoc con un ID propio del envio (idempotente): si el usuario
 * reintenta por un fallo de red, no se crean duplicados. App Check (reCAPTCHA) se activa si hay site key
 * y ademas debe EXIGIRSE para Firestore desde la consola de Firebase.
 */
import { FIREBASE, APPCHECK } from '../../config/app.config.js?v=3';

const SDK = '10.14.0';   // version del SDK de Firebase (gstatic). Una sola linea para cambiarla.
let _ready = null;

export function firebaseListo() { return !!(FIREBASE && FIREBASE.apiKey && FIREBASE.projectId); }

export async function initFirebase() {
  if (!firebaseListo()) return null;
  if (_ready) return _ready;
  _ready = (async () => {
    const appMod = await import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app.js`);
    const fs = await import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-firestore.js`);
    const app = appMod.initializeApp(FIREBASE);
    if (APPCHECK && APPCHECK.recaptchaSiteKey) {
      try {
        const ac = await import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-app-check.js`);
        ac.initializeAppCheck(app, { provider: new ac.ReCaptchaV3Provider(APPCHECK.recaptchaSiteKey), isTokenAutoRefreshEnabled: true });
      } catch (e) { try { console.warn('[firebase] App Check no inicializado:', e); } catch (_) {} }
    }
    const db = fs.getFirestore(app);
    return { app, db, fs };
  })();
  return _ready;
}

/* Carga Auth bajo demanda (lo usa el panel, Fase 4). */
export async function getAuthMod(app) {
  const m = await import(`https://www.gstatic.com/firebasejs/${SDK}/firebase-auth.js`);
  return { mod: m, auth: m.getAuth(app) };
}

/* Guarda una solicitud. subId = id propio del envio (idempotente: reintento no duplica). */
export async function guardarCandidato(data, subId) {
  const f = await initFirebase();
  if (!f) throw new Error('Firebase no configurado');
  const { doc, setDoc, serverTimestamp } = f.fs;
  const id = subId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  await setDoc(doc(f.db, 'candidates', id), Object.assign({}, data, { createdAt: serverTimestamp(), processed: false }));
  return id;
}
