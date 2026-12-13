/* rules.js — REGLAS de clasificacion, EDITABLES sin tocar el codigo. Cambia aqui un umbral y cambia en
 * todo el sistema. El candidato NUNCA ve su categoria; el panel recalcula con estas reglas sobre las
 * respuestas originales. Al cambiar una regla, SUBE RULES_VERSION: cada candidato guarda con que version
 * se evaluo, y el panel puede recalcular los viejos con la nueva.
 *
 * PRINCIPIO LEGAL: la clasificacion NO usa origen, edad, sexo ni ningun motivo protegido (ni siquiera se
 * recogen esos datos). El vehiculo es solo logistica: NUNCA descarta a nadie, solo es una etiqueta.
 */
export const RULES_VERSION = '2026-12-1';

export const RULES = {
  // Nivel por especialidad segun años de experiencia (minimo del rango elegido)
  nivel: { expertoDesde: 5, intermedioDesde: 2 },   // Experto >=5, Intermedio 2-4, Principiante <2

  // WAH (Working at Heights): en Ontario vence a los 3 años. Aviso "por vencer" dentro de N meses.
  wahVigenciaMeses: 36,
  wahPorVencerMeses: 3,

  // Para "Listo para obra": ingles al menos basico y los tres safety tickets vigentes.
  inglesMinimo: ['basic', 'conversational', 'advanced'],
  ticketsListo: ['wah', 'whmis', 'fourstep'],
};

/* Etiquetas y estados: IDS estables (no cambiar) + texto ES/EN para el panel (Fase 4). */
export const STATUS_LABELS = {
  'ready':         { es: 'Listo para obra',    en: 'Ready for site',   color: 'ok' },
  'needs-training':{ es: 'Falta capacitación', en: 'Needs training',   color: 'warn' },
  'not-eligible':  { es: 'No elegible por ahora', en: 'Not eligible yet', color: 'off' },
};
export const LEVEL_LABELS = {
  'beginner':     { es: 'Principiante', en: 'Beginner' },
  'intermediate': { es: 'Intermedio',   en: 'Intermediate' },
  'expert':       { es: 'Experto',      en: 'Expert' },
};
export const MISSING_LABELS = {
  'english':   { es: 'Inglés básico', en: 'Basic English' },
  'wah':       { es: 'WAH vigente',   en: 'Valid WAH' },
  'whmis':     { es: 'WHMIS',         en: 'WHMIS' },
  'fourstep':  { es: '4 Steps',       en: '4 Steps' },
  'specialty': { es: 'Una especialidad', en: 'One specialty' },
};
