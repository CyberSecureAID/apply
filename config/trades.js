/* trades.js — CATALOGOS editables del formulario (oficios, certificaciones, idiomas, zonas, titulos,
 * años, radio de viaje, disponibilidad). Cambiar aqui una opcion la cambia en el formulario Y en la
 * clasificacion (Fase 2), sin tocar el codigo. Cada opcion tiene id estable (no cambiar) + texto es/en.
 * Los iconos son emoji (se ven en cualquier Android barato y los reconoce gente con poca practica).
 */

// 8. Especialidades / oficios (seleccion multiple). Amplia variedad; editable.
export const OFICIOS = [
  { id: 'carpenter',   es: 'Carpintero',            en: 'Carpenter' },
  { id: 'mason',       es: 'Albañil / mampostería', en: 'Mason / bricklayer' },
  { id: 'concrete',    es: 'Concreto / encofrado',  en: 'Concrete / formwork' },
  { id: 'rebar',       es: 'Fierrero / armador',    en: 'Rebar / ironworker' },
  { id: 'drywall',     es: 'Drywall (tablaroca)',   en: 'Drywall' },
  { id: 'painter',     es: 'Pintor',                en: 'Painter' },
  { id: 'plumber',     es: 'Plomero',               en: 'Plumber' },
  { id: 'electrician', es: 'Electricista',          en: 'Electrician' },
  { id: 'hvac',        es: 'Climatización (HVAC)',  en: 'HVAC' },
  { id: 'roofer',      es: 'Techador',              en: 'Roofer' },
  { id: 'welder',      es: 'Soldador',              en: 'Welder' },
  { id: 'scaffolder',  es: 'Andamios / altura',     en: 'Scaffolding / heights' },
  { id: 'flooring',    es: 'Pisos / azulejo',       en: 'Flooring / tile' },
  { id: 'glazier',     es: 'Vidriero / ventanas',   en: 'Glazier / windows' },
  { id: 'insulation',  es: 'Aislamiento',           en: 'Insulation' },
  { id: 'demolition',  es: 'Demolición',            en: 'Demolition' },
  { id: 'landscaping', es: 'Paisajismo / exterior', en: 'Landscaping' },
  { id: 'operator',    es: 'Operador de equipo',    en: 'Equipment operator' },
  { id: 'laborer',     es: 'Ayudante general',      en: 'General laborer' },
  { id: 'other',       es: 'Otra',                  en: 'Other' },
];

// 9. Años de experiencia por oficio (cuenta experiencia de CUALQUIER pais, no se pregunta donde)
export const ANOS = [
  { id: 'lt1',   es: 'Menos de 1 año', en: 'Less than 1 year', minA: 0 },
  { id: '1',     es: '1 año',          en: '1 year',           minA: 1 },
  { id: '2',     es: '2 años',         en: '2 years',          minA: 2 },
  { id: '3',     es: '3 años',         en: '3 years',          minA: 3 },
  { id: '4',     es: '4 años',         en: '4 years',          minA: 4 },
  { id: '5-9',   es: '5 a 9 años',     en: '5 to 9 years',     minA: 5 },
  { id: '10+',   es: '10 años o más',  en: '10 years or more', minA: 10 },
];

// 4. Zona donde vive
export const ZONAS = [
  { id: 'toronto',    es: 'Toronto',                       en: 'Toronto' },
  { id: 'gta',        es: 'Gran Área de Toronto (GTA)',    en: 'Greater Toronto Area (GTA)' },
  { id: 'ontario',    es: 'Otra ciudad de Ontario',        en: 'Another city in Ontario' },
  { id: 'otra_prov',  es: 'Otra provincia de Canadá',      en: 'Another province in Canada' },
  { id: 'fuera',      es: 'Fuera de Canadá',               en: 'Outside Canada' },
];

// 5. Nivel de inglés
export const INGLES = [
  { id: 'none',          es: 'Nada',          en: 'None' },
  { id: 'basic',         es: 'Básico',        en: 'Basic' },
  { id: 'conversational',es: 'Conversacional',en: 'Conversational' },
  { id: 'advanced',      es: 'Avanzado',      en: 'Advanced' },
];
export const OTROS_IDIOMAS = [
  { id: 'spanish', es: 'Español', en: 'Spanish' },
  { id: 'other',   es: 'Otro',    en: 'Other' },
];

// 6. ¿Qué tan lejos puede ir a la obra? (claro y distinto, sin repetir "1 h 30")
export const RADIO = [
  { id: '30',  es: 'Cerca (hasta 30 min)',      en: 'Nearby (up to 30 min)' },
  { id: '60',  es: 'Hasta 1 hora',              en: 'Up to 1 hour' },
  { id: '120', es: 'Hasta 2 horas',             en: 'Up to 2 hours' },
  { id: 'any', es: 'A cualquier parte de Ontario', en: 'Anywhere in Ontario' },
];

// 12b. Maquinaria de construccion que sabe operar (seleccion multiple). Distinto de conducir un auto.
export const MAQUINARIA = [
  { id: 'excavator',  es: 'Excavadora',               en: 'Excavator' },
  { id: 'backhoe',    es: 'Retroexcavadora',          en: 'Backhoe' },
  { id: 'skidsteer',  es: 'Bobcat / minicargador',    en: 'Bobcat / skid steer' },
  { id: 'loader',     es: 'Cargador frontal',         en: 'Front loader' },
  { id: 'dozer',      es: 'Bulldozer',                en: 'Bulldozer' },
  { id: 'crane',      es: 'Grúa',                     en: 'Crane' },
  { id: 'forklift',   es: 'Montacargas',              en: 'Forklift' },
  { id: 'lift',       es: 'Plataforma / elevador',    en: 'Scissor / boom lift' },
  { id: 'dumptruck',  es: 'Camión de volteo',         en: 'Dump truck' },
  { id: 'roller',     es: 'Rodillo / compactadora',   en: 'Roller / compactor' },
  { id: 'pump',       es: 'Bomba de concreto',        en: 'Concrete pump' },
  { id: 'other',      es: 'Otra',                     en: 'Other' },
];

// 10. Título / rango (con explicacion corta de cada termino)
export const TITULOS = [
  { id: 'none',          es: 'Ninguno',            en: 'None',            exp_es: 'Todavía no tengo un rango formal.', exp_en: 'I do not have a formal rank yet.' },
  { id: 'apprentice1',   es: 'Aprendiz 1.er año',  en: 'Apprentice 1st yr', exp_es: 'Estoy aprendiendo el oficio, primer año registrado.', exp_en: 'Learning the trade, first registered year.' },
  { id: 'apprentice2',   es: 'Aprendiz 2.º año',   en: 'Apprentice 2nd yr', exp_es: 'Segundo año de aprendizaje registrado.', exp_en: 'Second registered year of apprenticeship.' },
  { id: 'apprentice3',   es: 'Aprendiz 3.er año',  en: 'Apprentice 3rd yr', exp_es: 'Tercer año de aprendizaje registrado.', exp_en: 'Third registered year of apprenticeship.' },
  { id: 'apprentice4',   es: 'Aprendiz 4.º año',   en: 'Apprentice 4th yr', exp_es: 'Cuarto año, casi listo para certificarte.', exp_en: 'Fourth year, almost ready to certify.' },
  { id: 'journeyman',    es: 'Journeyman',         en: 'Journeyman',      exp_es: 'Oficial certificado que trabaja por su cuenta en el oficio.', exp_en: 'Certified tradesperson who works independently.' },
  { id: 'foreman',       es: 'Foreman',            en: 'Foreman',         exp_es: 'Diriges a una cuadrilla en la obra.', exp_en: 'You lead a crew on site.' },
  { id: 'superintendent',es: 'Superintendent',     en: 'Superintendent',  exp_es: 'Supervisas varias cuadrillas o toda la obra.', exp_en: 'You oversee several crews or the whole site.' },
  { id: 'unknown',       es: 'No sé',              en: 'I am not sure',   exp_es: 'No estoy seguro de qué rango tengo.', exp_en: 'I am not sure which rank I have.' },
];

// 11. Safety tickets. Nombre OFICIAL en ingles + explicacion corta en español. Respuesta sí / no / no sé.
export const CERTS_PRINCIPALES = [
  { id: 'wah',      nombre: 'Working at Heights (WAH)', es: 'Curso para trabajar en altura. En Ontario vence a los 3 años.', en: 'Training to work at heights. In Ontario it expires after 3 years.', pideFecha: true },
  { id: 'whmis',    nombre: 'WHMIS',                    es: 'Manejo seguro de materiales peligrosos.', en: 'Safe handling of hazardous materials.', pideFecha: false },
  { id: 'fourstep', nombre: '4 Steps Safety Awareness', es: 'Worker Health and Safety Awareness in 4 Steps. Curso básico obligatorio del trabajador.', en: 'Worker Health and Safety Awareness in 4 Steps. Mandatory basic worker course.', pideFecha: false },
];
export const CERTS_OPCIONALES = [
  { id: 'forklift', nombre: 'Forklift / montacargas', es: 'Licencia para operar montacargas.', en: 'Licence to operate a forklift.' },
  { id: 'traffic',  nombre: 'Traffic control',        es: 'Control de tráfico en obra.', en: 'Traffic control on site.' },
  { id: 'firstaid', nombre: 'First Aid / primeros auxilios', es: 'Primeros auxilios y RCP.', en: 'First aid and CPR.' },
];

// 13. ¿Cuándo puede empezar?
export const DISPONIBILIDAD = [
  { id: 'now',    es: 'Ya, de inmediato',     en: 'Right away' },
  { id: '2weeks', es: 'En 2 semanas',         en: 'In 2 weeks' },
  { id: 'month',  es: 'En un mes o más',      en: 'In a month or more' },
];

// Respuestas sí / no / no sé (reutilizable)
export const SI_NO_NOSE = [
  { id: 'yes',     es: 'Sí',    en: 'Yes' },
  { id: 'no',      es: 'No',    en: 'No' },
  { id: 'unknown', es: 'No sé', en: 'I am not sure' },
];
export const SI_NO = [
  { id: 'yes', es: 'Sí', en: 'Yes' },
  { id: 'no',  es: 'No', en: 'No' },
];
