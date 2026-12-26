import type { ReactNode } from 'react';

// Platzhalter-Grafiken, austauschbar über die Kennung des Gebäudes. Fenster leuchten nachts, Dächer tragen im Winter Schnee.
type Bild = { bau: ReactNode; licht?: string; schnee?: string };

const BILDER: Record<string, Bild> = {
  hauptgebaeude: {
    bau: <><path d="M8 54V24h48v30z" fill="#8c7a5e" /><path d="M4 26L32 8l28 18z" fill="#6b3f2e" /><path d="M27 54V40h10v14z" fill="#3a2f24" /><path d="M50 16V2M50 3l10 3-10 4z" fill="#b5543a" stroke="#4a4238" strokeWidth="1.5" /></>,
    licht: 'M14 32h8v8h-8zM42 32h8v8h-8z', schnee: 'M4 26L32 8l28 18',
  },
  unterkunft: {
    bau: <><path d="M6 54V32h52v22z" fill="#7a6c57" /><path d="M2 33l10-13h40l10 13z" fill="#5d6257" /><path d="M46 54V41h8v13z" fill="#3a2f24" /></>,
    licht: 'M12 38h7v7h-7zM23 38h7v7h-7zM34 38h7v7h-7z', schnee: 'M12 20h40',
  },
  kueche: {
    bau: <><path d="M10 54V30h40v24z" fill="#97765a" /><path d="M43 24V8h7v18z" fill="#6d6a63" /><path d="M6 31l24-14 24 14z" fill="#7d4d36" /><path d="M16 54V41h9v13z" fill="#3a2f24" /></>,
    licht: 'M32 37h12v8H32z', schnee: 'M6 31l24-14 24 14',
  },
  brunnen: {
    bau: <><path d="M16 54V38h32v16z" fill="#85857d" /><path d="M16 38h32v5H16z" fill="#5f6f78" /><path d="M20 38V18M44 38V18M32 20v14" stroke="#5a4633" strokeWidth="3" /><path d="M28 32h8v7h-8z" fill="#5a4633" /><path d="M12 20l20-11 20 11z" fill="#6f5238" /></>,
    schnee: 'M12 20l20-11 20 11',
  },
  werkstatt: {
    bau: <><path d="M6 54V26l14-8v8l14-8v8l14-8v8h10v28z" fill="#717469" /><path d="M36 54V36h16v18z" fill="#4a4237" /><path d="M36 41h16M36 46h16M36 51h16" stroke="#5e5648" /></>,
    licht: 'M12 34h7v7h-7zM23 34h7v7h-7z', schnee: 'M6 26l14-8v8l14-8v8l14-8v8h10',
  },
};
const ALLGEMEIN: Bild = { bau: <><path d="M10 54V28h44v26z" fill="#7a7263" /><path d="M6 29l26-13 26 13z" fill="#565a50" /></>, licht: 'M18 36h8v8h-8zM38 36h8v8h-8z', schnee: 'M6 29l26-13 26 13' };

export function Bauwerkbild({ art, stufe, imBau, wachstum }: { art: string; stufe: number; imBau: boolean; wachstum: number | null }) {
  const bild = BILDER[art] ?? ALLGEMEIN;
  const steht = stufe > 0;
  return (
    <svg className="bauwerk" viewBox="0 0 64 58" aria-hidden="true">
      <ellipse cx="32" cy="54" rx="30" ry="3.5" fill="#000" opacity=".25" />
      {steht && wachstum !== null && <Feld wachstum={wachstum} />}
      {steht && wachstum === null && (
        <>
          <g className="wand">{bild.bau}</g>
          {bild.licht && <path className="fenster" d={bild.licht} />}
          {bild.schnee && <path className="schnee" d={bild.schnee} fill="none" strokeWidth="3" strokeLinejoin="round" />}
        </>
      )}
      {imBau && (
        <g className="wand" stroke="#b08a56" strokeWidth="2" fill="none">
          <path d="M8 54V20M32 54V20M56 54V20M4 32h56M4 44h56M4 20h56" /><path d="M8 44l24-12M32 44l24-12" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}

function Feld({ wachstum }: { wachstum: number }) {
  const h = 2 + wachstum * 11;
  return (
    <g className="wand">
      <path d="M8 26h48l8 28H0z" fill="#5c4630" />
      {[0, 1, 2].map((r) => Array.from({ length: 8 }, (_, i) => {
        const y = 33 + r * 9;
        const x = 32 + (i - 3.5) * (6 + r * 0.9);
        return <path key={`${r}-${i}`} d={`M${x} ${y}v${-h}M${x} ${y - h * 0.4}l2.5 -2.5M${x} ${y - h * 0.4}l-2.5 -2.5`} stroke={wachstum > 0.75 ? '#cda94c' : '#7f9a4a'} strokeWidth="1.7" />;
      }))}
    </g>
  );
}
