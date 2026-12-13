/* icons.js — iconos de LINEA (monocromo, heredan el color) para los oficios. Profesionales, no emoji.
 * Cada valor es el contenido interno de un <svg viewBox="0 0 24 24">. Editable: cambia el trazo aqui. */
export const ICON = {
  carpenter:   '<path d="M14 6l4 4"/><path d="M15.5 3.5l5 5-2 2-5-5z"/><path d="M13 7.5L4 16.5a2 2 0 1 0 3 3l9-9"/>',
  mason:       '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 14.5h18M9.5 5v5M14.5 10v4.5M9.5 14.5V19"/>',
  concrete:    '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12v9M4 7.5l8 4.5 8-4.5"/>',
  drywall:     '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M8.5 5v14M3 12h18"/>',
  painter:     '<rect x="3.5" y="4.5" width="13" height="6" rx="1.2"/><path d="M16.5 7.5H20v4h-7"/><path d="M12.5 11.5V15a1 1 0 0 1-1 1h-1v4"/>',
  plumber:     '<path d="M4 6a2.5 2.5 0 0 1 5 0v4h6V6a2.5 2.5 0 0 1 5 0"/><path d="M4 6V3.5M15 10v6.5a2.5 2.5 0 0 1-2.5 2.5H9"/>',
  electrician: '<path d="M13 2.5L5 13.5h6l-1.5 8 9-11.5h-6z"/>',
  roofer:      '<path d="M3 12l9-7 9 7"/><path d="M5.5 10.5V19h13v-8.5"/><path d="M10 19v-4.5h4V19"/>',
  welder:      '<path d="M12 3c2.2 3 3.3 5.2 3.3 7.2a3.3 3.3 0 0 1-6.6 0C8.7 8.2 9.8 6 12 3z"/><path d="M8 20.5h8"/>',
  operator:    '<path d="M3 16.5h10v-4H3z"/><path d="M13 16.5V10h3l2 3h3v3.5"/><circle cx="6.5" cy="18.5" r="1.6"/><circle cx="17.5" cy="18.5" r="1.6"/>',
  laborer:     '<path d="M4 16a8 8 0 0 1 16 0"/><path d="M2.5 16h19"/><path d="M12 4.2v3.8M9 5.2l1.2 3M15 5.2l-1.2 3"/>',
  rebar:       '<path d="M4 20L20 4M8.5 20L20 8.5M4 15.5L15.5 4"/>',
  hvac:        '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6 10h8M6 14h5"/><circle cx="17" cy="13" r="1.1"/>',
  scaffolder:  '<path d="M5 3v18M12 3v18M19 3v18"/><path d="M5 8h14M5 13h14M5 18h14"/>',
  flooring:    '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v6M15 9v6M9 15v6"/>',
  glazier:     '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M4 12h16"/>',
  insulation:  '<path d="M4 8l2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2"/><path d="M4 14l2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2"/>',
  demolition:  '<circle cx="7" cy="16.5" r="3.1"/><path d="M9.3 14.2L18 5.5M18 5.5h-4.4M18 5.5v4.4"/>',
  landscaping: '<path d="M12 21v-7"/><path d="M12 14c0-3 2-6 6-6 0 3-2 6-6 6z"/><path d="M12 16c0-3-2-6-6-6 0 3 2 6 6 6z"/>',
  other:       '<circle cx="12" cy="12" r="8.2"/><path d="M12 8.2v7.6M8.2 12h7.6"/>',
};
export function svgIcon(id, cls) {
  const inner = ICON[id] || ICON.other;
  return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
