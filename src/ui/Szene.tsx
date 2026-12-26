import { memo, type CSSProperties } from 'react';
import type { Stimmung, Teilchen } from './stimmung';

/** Farben und Licht als CSS-Werte, damit das gezeichnete Bild selbst unverändert bleibt. */
export function alsStil({ farben: f, helligkeit, schnee, belaubt }: Stimmung): CSSProperties {
  return {
    '--himmel-oben': f.himmelOben, '--himmel-unten': f.himmelUnten, '--ferne': f.ferne, '--mitte': f.mitte,
    '--boden': f.boden, '--vorne': f.vorne, '--laub': f.laub, '--akzent': f.akzent,
    '--hell': helligkeit.toFixed(3), '--schnee': schnee.toFixed(3), '--belaubt': belaubt.toFixed(3),
  } as CSSProperties;
}

export function Szene({ stimmung, bewegt, lagerplatz }: { stimmung: Stimmung; bewegt: boolean; lagerplatz: boolean }) {
  const { art, weg } = stimmung.gestirn;
  const x = 30 + weg * 340;
  const y = 400 - Math.sin(weg * Math.PI) * 250;
  return (
    <div className={bewegt ? 'szene' : 'szene steht'} aria-hidden="true">
      <svg viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice">
        <g className="sterne">
          {STERNE.map(([sx, sy, r], i) => <circle key={i} cx={sx} cy={sy} r={r} />)}
        </g>
        <g className={art} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
          <circle r="58" opacity=".1" /><circle r="36" opacity=".16" /><circle r={art === 'sonne' ? 20 : 14} />
        </g>
        <Landschaft lagerplatz={lagerplatz} />
      </svg>
      <Flug art={stimmung.teilchen} />
    </div>
  );
}

const STERNE = Array.from({ length: 46 }, (_, i) => [(i * 149) % 400, 70 + ((i * 97) % 350), 0.6 + (i % 4) * 0.25] as const);

const FERNE = 'M0 560V430H22V402H42V560H56V350L66 342 74 356 86 350V560H104V408H130V560H146V378L158 384V342H167V308H170V342H179L187 360V560H207V424L231 412V560H249V394H263L269 378 283 388V560H303V414H333V560H347V362L355 372 365 358 377 370V560H400V560z';
const MITTE = 'M0 560v-84h34l6-14 10 8 8-10v36h20v64zM262 560v-96l10-12h8l4 10 12-4v-22h32l10 14 8-6v44h20v-20h34v92z';
const FENSTER = [[8, 488], [22, 488], [8, 506], [22, 506], [42, 488], [272, 474], [272, 494], [304, 454], [318, 454], [304, 474], [318, 474], [304, 494], [332, 474], [332, 494], [374, 486], [386, 486], [374, 504]] as const;
const HUEGEL = 'M0 548c60-18 130-12 200 0s140 6 200-10v262H0z';
const VORNE = 'M0 668c80-22 150-10 220 2s130 4 180-12v240H0z';

const Landschaft = memo(function Landschaft({ lagerplatz }: { lagerplatz: boolean }) {
  return (
    <g transform="translate(0 -85)">
      <defs>
        <linearGradient id="dunst" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--himmel-unten)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--himmel-unten)" stopOpacity=".75" />
        </linearGradient>
        <radialGradient id="schein"><stop offset="0" stopColor="#ffb050" stopOpacity=".6" /><stop offset="1" stopColor="#ff8a30" stopOpacity="0" /></radialGradient>
      </defs>
      <path d={FERNE} fill="var(--ferne)" />
      <rect x="0" y="380" width="400" height="180" fill="url(#dunst)" />

      {/* Strommasten mit gerissener Leitung */}
      <g stroke="var(--mitte)" fill="none" strokeWidth="2.5">
        <path d="M108 556l10-150 10 150M98 424h40M102 440h32M112 500l12 24M124 500l-12 24" />
        <path d="M222 556l9-120 13 118M212 452l38-8M216 466l32-7" />
        <path d="M138 424q40 46 76 27M98 424q-40 40-98 30M250 444q10 50 6 104" strokeWidth="1" />
      </g>
      <path d={MITTE} fill="var(--mitte)" />
      <g fill="var(--ferne)">{FENSTER.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="7" height="10" />)}</g>
      <g className="schnee" fill="none" strokeWidth="4">
        <path d="M0 476h34M296 436h32M368 460h32M262 464l10-12h8" />
      </g>

      <path d={HUEGEL} fill="var(--boden)" />
      <path className="schnee" d="M0 548c60-18 130-12 200 0s140 6 200-10" fill="none" strokeWidth="3" />
      {/* Alte Straße */}
      <path d="M176 545l10 1c-10 40 40 70 10 130l-74-2c60-50 40-90 54-129z" fill="var(--vorne)" opacity=".55" />

      {/* Im Bereich „Basis“ stehen hier die echten Gebäude. */}
      {lagerplatz && <Lagerplatz />}
      <path d={VORNE} fill="var(--vorne)" />
      <path className="schnee" d="M0 668c80-22 150-10 220 2s130 4 180-12" fill="none" strokeWidth="6" />
    </g>
  );
});

function Lagerplatz() {
  return (
    <>
      {/* Wachturm */}
      <g stroke="var(--vorne)" strokeWidth="4" fill="none">
        <path d="M312 656l8-92M356 656l-8-92M316 612l36 34M352 612l-36 34" />
        <path d="M308 564h52M312 564v-22M356 564v-22" />
      </g>
      <path d="M304 542l30-20 30 20z" fill="var(--vorne)" />
      <path className="schnee" d="M304 541l30-20 30 20" fill="none" strokeWidth="4" />

      {/* Zelt und Lagerfeuer */}
      <circle className="feuerschein" cx="188" cy="640" r="105" fill="url(#schein)" />
      <path d="M212 652l38-54 40 54z" fill="var(--vorne)" />
      <path className="zeltlicht" d="M240 652l10-40 12 40z" />
      <path className="schnee" d="M230 626l20-28 21 28" fill="none" strokeWidth="4" />
      <g className="feuer">
        <path d="M178 652c-6-12 6-16 6-30 10 8 16 20 10 30z" fill="#e8772e" />
        <path d="M183 652c-3-6 3-9 3-16 5 5 7 11 4 16z" fill="#ffd27a" />
      </g>
      <path d="M170 654l32-5M172 649l30 6" stroke="var(--vorne)" strokeWidth="4" strokeLinecap="round" />

      {/* Baum: kahl oder belaubt */}
      <g stroke="var(--vorne)" fill="none" strokeLinecap="round">
        <path d="M62 664c4-40-2-66 4-112" strokeWidth="9" />
        <path d="M64 610c-12-16-26-20-32-38M65 590c14-12 24-22 28-42M66 556c-2-14-12-22-14-34M67 560c4-14 10-20 10-34" strokeWidth="4" />
        <path d="M42 588l-20-4M86 570l18-6M56 536l-10-4" strokeWidth="2.5" />
      </g>
      <g fill="var(--laub)" style={{ opacity: 'var(--belaubt)' }}>
        <path d="M14 584c-8-14 6-26 18-22 6-14 26-10 26 4 6 14-8 24-20 20-8 6-20 6-24-2z" />
        <path d="M78 566c-6-14 6-24 16-22 8-10 24-2 22 10 6 14-8 24-18 20-8 4-18 0-20-8z" />
        <path d="M34 538c-8-14 4-28 18-26 8-14 30-10 32 4 14 6 10 26-4 26-10 10-24 8-28 0-8 4-16 2-18-4z" />
      </g>

      {/* Zaun */}
      <g stroke="var(--mitte)" fill="none" strokeWidth="3">
        <path d="M14 688v-38M54 682v-40M300 694l5-42M344 690v-42M388 684v-42" />
        <path d="M0 658q30 10 54-8M300 662q24 10 44-6t56 0M0 672q30 8 54-10M302 678q22 6 42-8t56 0" strokeWidth="1.2" />
      </g>
    </>
  );
}

const Flug = memo(function Flug({ art }: { art: Teilchen }) {
  return (
    <div className={`flug ${art}`}>
      {Array.from({ length: 18 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 61) % 100}%`, animationDelay: `${-((i * i * 53 + i * 29) % 197) / 10}s`, animationDuration: `${12 + (i % 5) * 2.5}s` }} />
      ))}
    </div>
  );
});
