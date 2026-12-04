/**
 * Ikon SVG custom, vektor, sesuai tema game (militer/pertahanan, palet gelap).
 * Tidak ada emoji.
 */
const S = 'viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const stroke = (c) => `stroke="${c}"`;
const fillish = (c) => `fill="${c}" fill-opacity="0.22"`;

export const ICONS = {
  farm: `<svg ${S} ${stroke('#65a30d')} ${fillish('#65a30d')}><ellipse cx="12" cy="18" rx="8" ry="2.5" fill="#000" fill-opacity="0.2" stroke="none"/><rect x="4" y="8" width="16" height="9" rx="1.5"/><path d="M4 13h16M7 8v3l2-1 2 1V8M13 8v3l2-1 2 1V8"/><path d="M10 17v3M14 17v3"/></svg>`,
  house: `<svg ${S} ${stroke('#d97706')} ${fillish('#d97706')}><ellipse cx="12" cy="18.5" rx="8" ry="2" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M3 11l9-8 9 8"/><path d="M5 10v9h14v-9"/><rect x="9.5" y="14" width="5" height="5" rx="0.8"/><path d="M9.5 14h5"/></svg>`,
  shop: `<svg ${S} ${stroke('#0284c7')} ${fillish('#0284c7')}><ellipse cx="12" cy="18.5" rx="8" ry="2" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M4 7l1-3h14l1 3"/><rect x="4" y="7" width="16" height="10" rx="1"/><path d="M9 7v2a3 3 0 006 0V7M4 11.5h16"/></svg>`,
  bank: `<svg ${S} ${stroke('#10b981')} ${fillish('#10b981')}><ellipse cx="12" cy="18.5" rx="9" ry="2" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M3 9l9-5 9 5"/><path d="M4 9v8.5M20 9v8.5M3 20h18"/><rect x="7" y="11.5" width="2.5" height="4.5"/><rect x="10.75" y="11.5" width="2.5" height="4.5"/><rect x="14.5" y="11.5" width="2.5" height="4.5"/></svg>`,
  solar: `<svg ${S} ${stroke('#facc15')} ${fillish('#facc15')}><ellipse cx="12" cy="19" rx="7" ry="1.8" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M12 4v10M12 14l-4 3M12 14l4 3"/><rect x="7" y="2" width="10" height="3.5" rx="0.7"/><path d="M8.5 3.5h1.2M11 3.5h1.2M13.5 3.5h1.2"/></svg>`,
  generator: `<svg ${S} ${stroke('#fb923c')} ${fillish('#fb923c')}><ellipse cx="12" cy="19" rx="7" ry="1.8" fill="#000" fill-opacity="0.2" stroke="none"/><rect x="6" y="8" width="12" height="8" rx="1.2"/><path d="M8 8V5h8v3"/><path d="M10 12h1.5M10 14.5h1.5M14 12h1.5M14 14.5h1.5"/></svg>`,
  battery: `<svg ${S} ${stroke('#2dd4bf')} ${fillish('#2dd4bf')}><ellipse cx="12" cy="19" rx="7" ry="1.8" fill="#000" fill-opacity="0.2" stroke="none"/><rect x="7" y="3" width="10" height="14" rx="2"/><rect x="9.5" y="5.5" width="5" height="9" rx="1"/><path d="M10 12h4M10 9h4M10 15h2"/></svg>`,
  wall: `<svg ${S} ${stroke('#94a3b8')} ${fillish('#94a3b8')}><rect x="3" y="6" width="18" height="13" rx="1.5"/><path d="M3 12h18M9 6v13M15 6v13"/><path d="M9 12h6"/></svg>`,
  mg: `<svg ${S} ${stroke('#f59e0b')} ${fillish('#f59e0b')}><ellipse cx="12" cy="19" rx="8" ry="1.8" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M4 13l4-2 8 2 4 1.5-4 1.5-8 2-4-2z"/><path d="M8 11v6M12 11v6M16 12.5v3"/><path d="M4 13v4M20 14v3"/><circle cx="20" cy="15.5" r="0.8"/></svg>`,
  cannon: `<svg ${S} ${stroke('#ef4444')} ${fillish('#ef4444')}><ellipse cx="12" cy="19" rx="8" ry="1.8" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M4 17c4-3 8-3 12 0M7 14c0-2 1.5-3 4-3M7 14c0-1 .7-2 2-2.5"/><path d="M9 12l8-5 2 3-8 5"/><path d="M4 18h8M4 20h6"/></svg>`,
  frost: `<svg ${S} ${stroke('#38bdf8')} ${fillish('#38bdf8')}><path d="M12 2v20M2 12h20"/><path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/></svg>`,
  laser: `<svg ${S} ${stroke('#c084fc')} ${fillish('#c084fc')}><circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8" stroke-dasharray="2.5 2.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>`,
  flame: `<svg ${S} ${stroke('#f97316')} ${fillish('#f97316')}><ellipse cx="12" cy="19.5" rx="5" ry="1.5" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M12 3c1.5 3 4 4.5 4 8a4 4 0 01-8 0c0-1.5.5-2.5 1-3.5C10 9 11 8 12 3z"/><path d="M12 21a4 4 0 004-4c0-1.5-.5-2.5-1-3.5"/><path d="M10.5 14c.5 1.5 1.5 2 2.5 2"/></svg>`,
  sniper: `<svg ${S} ${stroke('#22c55e')} ${fillish('#22c55e')}><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="12" r="7" stroke-dasharray="1.5 3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  aa: `<svg ${S} ${stroke('#f472b6')} ${fillish('#f472b6')}><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="12" cy="12" r="1.6"/></svg>`,
  railgun: `<svg ${S} ${stroke('#22d3ee')} ${fillish('#22d3ee')}><path d="M3 9h14l4 3-4 3H3v-6z"/><path d="M6 9v6M9 9v6M12 9v6"/><path d="M21 12h1"/></svg>`,
  disruptor: `<svg ${S} ${stroke('#a78bfa')} ${fillish('#a78bfa')}><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="8.5" stroke-dasharray="2.5 2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>`,
  mine: `<svg ${S} ${stroke('#94a3b8')} ${fillish('#94a3b8')}><ellipse cx="12" cy="19.5" rx="6.5" ry="1.6" fill="#000" fill-opacity="0.2" stroke="none"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.5" fill="#ef4444" fill-opacity="0.6" stroke="#ef4444"/><path d="M12 5.5v2M12 16.5v2M5.5 12h2M16.5 12h2"/><path d="M8 8l1.4 1.4M16 16l-1.4-1.4M16 8l-1.4 1.4M8 16l1.4-1.4"/></svg>`,
  inspect: `<svg ${S} ${stroke('#a5b4fc')} ${fillish('#a5b4fc')}><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/><path d="M8.5 11h5M11 8.5v5"/></svg>`,
  repair: `<svg ${S} ${stroke('#4ade80')} ${fillish('#4ade80')}><path d="M14 7l3-3a2.5 2.5 0 013.5 3.5l-3 3-3.5-3.5z"/><path d="M12 9l4 4-6.5 6.5a2 2 0 01-2.8 0l-2.2-2.2a2 2 0 010-2.8L12 9z"/></svg>`,
  hero: `<svg ${S} ${stroke('#22c55e')} ${fillish('#22c55e')}><circle cx="12" cy="8" r="3.2"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/><path d="M12 5l1.5 3L12 10.5 10.5 8z"/></svg>`,
  skull: `<svg ${S} ${stroke('#ef4444')} ${fillish('#ef4444')}><path d="M12 3a7 7 0 00-7 7c0 2.5 1.2 4 2.5 5V18a1.5 1.5 0 001.5 1.5h6A1.5 1.5 0 0016.5 18v-3c1.3-1 2.5-2.5 2.5-5a7 7 0 00-7-7z"/><circle cx="9" cy="11" r="1.2"/><circle cx="15" cy="11" r="1.2"/><path d="M11 15h2"/></svg>`,
  target: `<svg ${S} ${stroke('#fbbf24')} ${fillish('#fbbf24')}><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/></svg>`,
  pause: `<svg ${S} ${stroke('#f59e0b')}><path d="M9 6v12M15 6v12"/></svg>`,
  speed: `<svg ${S} ${stroke('#38bdf8')}><path d="M4 18l9-10M4 18h9M13 18l7-10"/></svg>`,
  soundOn: `<svg ${S} ${stroke('#f8fafc')}><path d="M11 6L6 10H3v4h3l5 4V6z"/><path d="M16 9a3.5 3.5 0 010 6M18.5 7a6 6 0 010 10"/></svg>`,
  soundOff: `<svg ${S} ${stroke('#f8fafc')}><path d="M11 6L6 10H3v4h3l5 4V6z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>`,
  question: `<svg ${S} ${stroke('#94a3b8')}><circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 015 0c0 1.5-2 1.6-2 3"/><circle cx="12" cy="16" r="0.7" fill="#94a3b8"/></svg>`,
  close: `<svg ${S} ${stroke('#94a3b8')}><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  gold: `<svg ${S} ${stroke('#fbbf24')} ${fillish('#fbbf24')}><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M8.5 10h7M8.5 14h7"/></svg>`,
  material: `<svg ${S} ${stroke('#94a3b8')} ${fillish('#94a3b8')}><ellipse cx="12" cy="18" rx="7" ry="2" fill="#000" fill-opacity="0.2" stroke="none"/><path d="M5 12c0-3 3-6 7-6s7 3 7 6-3 6-7 6-7-3-7-6z"/><path d="M12 6v12M7.5 9c1.2 1 3.3 1.5 4.5 1.5M7.5 15c1.2-1 3.3-1.5 4.5-1.5"/></svg>`,
  core: `<svg ${S} ${stroke('#38bdf8')} ${fillish('#38bdf8')}><path d="M12 3l8 4.5V16c0 4.5-3.2 7.2-8 8.5-4.8-1.3-8-4-8-8.5V7.5z"/><path d="M12 8v9M8.5 10.5h7M8.5 14.5h7"/></svg>`,
  wave: `<svg ${S} ${stroke('#ef4444')} ${fillish('#ef4444')}><path d="M12 3l8 4v6c0 4.5-3.2 7.2-8 8.5-4.8-1.3-8-4-8-8.5V7z"/><path d="M12 7v6M8.5 9h7"/></svg>`,
  war: `<svg ${S} ${stroke('#f87171')} ${fillish('#f87171')}><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17"/><path d="M12 3.5a8.5 8.5 0 010 17"/></svg>`,
  defense: `<svg ${S} ${stroke('#38bdf8')} ${fillish('#38bdf8')}><path d="M12 3l8 4v6c0 4.5-3.2 7.2-8 8.5-4.8-1.3-8-4-8-8.5V7z"/><path d="M12 8v8M9 11h6"/></svg>`,
  resource: `<svg ${S} ${stroke('#4ade80')} ${fillish('#4ade80')}><path d="M13 2L3 14h8l-1 8L21 10h-8z"/></svg>`,
};
