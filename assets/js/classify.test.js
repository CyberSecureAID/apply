/* classify.test.js — pruebas de la clasificacion (sin framework). Corre en el navegador (abre test.html)
 * o con Playwright. Usa una fecha fija (now) para que el resultado sea siempre el mismo. */
import { clasificar, nivelDeAnos, evaluarWah } from './classify.js?v=1';

// Candidato base "Listo para obra" (se sobreescriben campos por prueba). WAH con fecha reciente.
const ready = () => ({
  authorizedToWork: true, english: 'basic',
  safety: { wah: { has: 'yes', date: '2025-06' }, whmis: 'yes', fourstep: 'yes', other: [] },
  specialties: [{ trade: 'carpenter', years: '2' }],
  union: 'no', region: 'gta', driverLicense: true, vehicleAvailable: true,
  travelRadius: '60', availability: 'now', title: 'journeyman', certOfQualification: true,
});

export function runTests(now = '2026-12-12') {
  const R = [];
  const eq = (name, a, b) => R.push({ name, pass: a === b, got: JSON.stringify(a), exp: JSON.stringify(b) });
  const ok = (name, cond) => R.push({ name, pass: !!cond });
  let c;

  c = clasificar({ ...ready(), authorizedToWork: false }, now);
  eq('no autorizado manda -> not-eligible', c.status, 'not-eligible');

  c = clasificar(ready(), now);
  eq('completo -> ready', c.status, 'ready');
  ok('ready sin faltantes', c.missing.length === 0);

  c = clasificar({ ...ready(), safety: { wah: { has: 'yes', date: '2025-06' }, whmis: 'no', fourstep: 'yes' } }, now);
  eq('sin WHMIS -> needs-training', c.status, 'needs-training');
  ok('faltante incluye whmis', c.missing.includes('whmis'));

  c = clasificar({ ...ready(), english: 'none' }, now);
  eq('ingles none -> needs-training', c.status, 'needs-training');
  ok('faltante incluye english', c.missing.includes('english'));

  c = clasificar({ ...ready(), safety: { wah: { has: 'yes', date: '2022-01' }, whmis: 'yes', fourstep: 'yes' } }, now);
  ok('WAH vencido (fecha vieja)', c.wah.vencido === true && c.wah.vigente === false);
  eq('WAH vencido -> needs-training', c.status, 'needs-training');
  ok('faltante incluye wah', c.missing.includes('wah'));

  c = clasificar({ ...ready(), safety: { wah: { has: 'yes', date: '' }, whmis: 'yes', fourstep: 'yes' } }, now);
  eq('WAH sin fecha -> estado sin-fecha', c.wah.estado, 'sin-fecha');
  eq('WAH sin fecha (dijo si) -> ready', c.status, 'ready');

  c = clasificar({ ...ready(), safety: { wah: { has: 'yes', date: '2024-01' }, whmis: 'yes', fourstep: 'yes' } }, now);
  ok('WAH por vencer sigue vigente', c.wah.porVencer === true && c.wah.vigente === true);
  eq('WAH por vencer -> ready', c.status, 'ready');

  eq('nivel lt1 -> beginner', nivelDeAnos('lt1'), 'beginner');
  eq('nivel 1 -> beginner', nivelDeAnos('1'), 'beginner');
  eq('nivel 2 -> intermediate', nivelDeAnos('2'), 'intermediate');
  eq('nivel 4 -> intermediate', nivelDeAnos('4'), 'intermediate');
  eq('nivel 5-9 -> expert', nivelDeAnos('5-9'), 'expert');
  eq('nivel 10+ -> expert', nivelDeAnos('10+'), 'expert');

  c = clasificar({ ...ready(), driverLicense: false, vehicleAvailable: false }, now);
  eq('sin vehiculo SIGUE ready (nunca descarta)', c.status, 'ready');
  eq('tag vehicle = no-vehicle', c.tags.vehicle, 'no-vehicle');

  c = clasificar({ ...ready(), specialties: [{ trade: 'carpenter', years: '1' }, { trade: 'welder', years: '10+' }] }, now);
  eq('topLevel = maximo (expert)', c.topLevel, 'expert');

  c = clasificar({ ...ready(), union: 'yes', region: 'toronto' }, now);
  eq('tag union', c.tags.union, 'union');
  eq('tag zone', c.tags.zone, 'toronto');

  c = clasificar({ ...ready(), specialties: [] }, now);
  eq('sin especialidad -> needs-training', c.status, 'needs-training');
  ok('faltante incluye specialty', c.missing.includes('specialty'));

  c = clasificar({ ...ready(), specialties: [{ trade: 'carpenter', years: '1' }], title: 'foreman' }, now);
  eq('nivel por AÑOS, no por titulo', c.topLevel, 'beginner');
  eq('titulo guardado aparte', c.title, 'foreman');

  const fail = R.filter((r) => !r.pass);
  return { total: R.length, pass: R.length - fail.length, fail: fail.length, results: R };
}

// Auto-ejecuta al abrir en el navegador (test.html)
if (typeof document !== 'undefined') {
  const r = runTests();
  const box = document.createElement('div');
  box.style.cssText = 'font-family:ui-monospace,monospace;max-width:720px;margin:2rem auto;padding:1rem';
  box.innerHTML = `<h2 style="color:${r.fail ? '#b4231f' : '#1c7d41'}">classify.test: ${r.pass}/${r.total} OK${r.fail ? ' · ' + r.fail + ' FALLAN' : ''}</h2>`
    + r.results.map((x) => `<div style="padding:4px 0;color:${x.pass ? '#1c7d41' : '#b4231f'}">${x.pass ? '✓' : '✗'} ${x.name}${x.pass ? '' : ` (obtuvo ${x.got}, esperaba ${x.exp})`}</div>`).join('');
  document.body.appendChild(box);
  try { console.log('[classify.test]', r.pass + '/' + r.total, 'OK;', r.fail, 'fallan'); } catch (_) {}
}
