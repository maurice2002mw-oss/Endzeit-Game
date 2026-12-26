const PFADE = {
  basis: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  karte: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  leute: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2.3.8 3.5 2.7 3.5 5.5',
  produktion: 'M13 7l4 4M15 9L5 19.5 3.5 18 14 8M11 5l4-2 6 6-2 4z',
  mehr: 'M4 6h16M4 12h16M4 18h16',
  start: 'M7 4l13 8-13 8z',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  vorspulen: 'M3 5l8 7-8 7zM12 5l8 7-8 7z',
  nahrung: 'M4 12h16a8 8 0 01-16 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4',
  wasser: 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z',
  strom: 'M13 2L5 13h6l-1 9 9-12h-6z',
  sonne: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  mond: 'M19 14.5A8 8 0 119.5 5a6.5 6.5 0 009.5 9.5z',
} as const;
const GEFUELLT = new Set<string>(['start', 'pause', 'vorspulen']);

export function Zeichen({ name }: { name: keyof typeof PFADE }) {
  return (
    <svg className="zeichen" viewBox="0 0 24 24" aria-hidden="true" fill={GEFUELLT.has(name) ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
      <path d={PFADE[name]} />
    </svg>
  );
}
