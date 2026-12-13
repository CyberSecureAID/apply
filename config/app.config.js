/* app.config.js — CONFIGURACION GENERAL (editable sin tocar el codigo).
 * Aqui van: marca, claves PUBLICAS de Firebase y Web3Forms, y el correo de avisos.
 * Las claves publicas de Firebase NO son un secreto: la seguridad la ponen las REGLAS de Firestore
 * (Fase 3). Aun asi, nunca pongas aqui claves privadas ni el SIN de nadie.
 *
 * FASE 1: solo se usan BRAND y los textos. Firebase y Web3Forms se conectan en la Fase 3; mientras
 * esten vacios, el formulario funciona igual y el envio queda en modo "demostracion" (guarda la
 * solicitud en el navegador y muestra la pantalla de exito, sin mandar nada a ningun servidor).
 */
export const BRAND = {
  nombre: 'North Peak',
  nombreLegal: 'North Peak Construction Alliance Inc.',
  // Logo opcional: ruta a una imagen en assets/img/. Vacio = se usa el nombre en texto.
  logo: 'assets/img/logo-mark.png',
  // Portada (tarjeta de presentacion) para la pantalla de bienvenida (SOLO movil). WebP sin fondo. Vacio = sin portada.
  banner: 'assets/img/banner.webp',
  // Imagen vertical del riel de marca (SOLO escritorio). WebP sin fondo, bordes redondeados. Vacio = usa texto.
  railImage: 'assets/img/rail.webp',
  // Prefijo de la referencia que ve el candidato (ej. NP-7F3K2A).
  refPrefijo: 'NP',
  // Correo corporativo que recibe el aviso de cada solicitud (Fase 3). Dejalo vacio hasta tenerlo.
  correoAvisos: '',
};

// Claves PUBLICAS de Firebase. NO son secreto: la seguridad la ponen las reglas de Firestore + App Check.
export const FIREBASE = {
  apiKey: 'AIzaSyDFvUm84bmA-8qBKOaaDv-z7BAQ88C5HLs',
  authDomain: 'north-peak-form.firebaseapp.com',
  projectId: 'north-peak-form',
  storageBucket: 'north-peak-form.firebasestorage.app',
  messagingSenderId: '329880616156',
  appId: '1:329880616156:web:d73823b75112286e28c819',
  measurementId: 'G-0D71Z5ME46',
};

// App Check (Fase 3): clave de sitio de reCAPTCHA v3. Vacio = App Check desactivado.
export const APPCHECK = { recaptchaSiteKey: '' };

// Web3Forms (Fase 3): access key del formulario. Vacio = no se manda correo (solo se guarda en Firestore).
export const WEB3FORMS = { accessKey: '' };

// ¿Esta todo lo de servidor configurado? Si no, el formulario corre en modo demostracion (sin enviar).
export const MODO_DEMO = !FIREBASE.apiKey || !FIREBASE.projectId;
