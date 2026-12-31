import { useState } from 'react';
import { bewegungen, type Bewegung, type Gruppe, type Zeitraum } from '../engine/buch';
import { gebaeude, type Mengen } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Wahl } from './Bausteine';
import { useInfo, type Thema } from './Infos';
import { Pixel, taetigkeitsbild, type Bildname } from './Pixel';
import type { Steuerung } from './steuerung';
import { rezeptName } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
const ZEITRAEUME = [['jetzt', 'Pro Tag'], ['gestern', 'Gestern'], ['woche', '7 Tage']] as const;

export function Zeitraumwahl({ wert, waehle }: { wert: Zeitraum; waehle: (z: Zeitraum) => void }) {
  return <Wahl name="Zeitraum" wert={wert} werte={ZEITRAEUME} waehle={waehle} />;
}

/** Woher etwas kam und wohin es ging. Gruppen klappen auf, jede Zeile führt weiter. */
export function Bilanz({ steuerung, zustand, waren, einheit = '' }: Props & { waren: Mengen; einheit?: string }) {
  const [zeitraum, setZeitraum] = useState<Zeitraum>('jetzt');
  const [auf, setAuf] = useState<string | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const gruppen = bewegungen(s, inhalte, zustand.minute, waren, zeitraum);
  const seite = (titel: string, liste: Gruppe[]) => liste.length > 0 && (
    <>
      <div className="zeile bilanzkopf"><h3>{titel}</h3><strong><Aenderung n={liste.reduce((n, g) => n + g.n, 0)} stellen={1} einheit={einheit} /></strong></div>
      <ul className="lager bilanz">
        {liste.map((g) => (
          <li key={g.schluessel}>
            <button aria-expanded={auf === g.schluessel} onClick={() => setAuf(auf === g.schluessel ? null : g.schluessel)}>
              <span className="mitbild"><Pixel bild={gruppenbild(g)} />{gruppenname(g, inhalte)}</span><span className="wert"><Aenderung n={g.n} stellen={1} einheit={einheit} /><i>›</i></span>
            </button>
            {auf === g.schluessel && <div className="unterzeilen">{g.teile.map((t, i) => <Zeile key={i} steuerung={steuerung} zustand={zustand} t={t} einheit={einheit} />)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <>
      <Zeitraumwahl wert={zeitraum} waehle={setZeitraum} />
      {gruppen.length === 0 && <p className="leise">{zeitraum === 'jetzt' ? 'Keine Veränderung.' : 'Keine Daten im Zeitraum.'}</p>}
      {seite('Zugang', gruppen.filter((g) => g.n > 0))}
      {seite('Abgang', gruppen.filter((g) => g.n < 0))}
      {zeitraum === 'jetzt' && gruppen.length > 0 && <small>Prognose für einen Tag bei unveränderten Einstellungen. Ernte anteilig pro Wachstumstag.</small>}
    </>
  );
}

function gruppenbild(g: Gruppe): Bildname {
  switch (g.art) {
    case 'rezept': return g.station ? taetigkeitsbild(g.station) : 'handwerk';
    case 'ernte': case 'feld': return 'landwirtschaft';
    case 'brunnen': return 'eimer';
    case 'filter': return 'wasser';
    case 'sammeln': return 'ausdauer';
    case 'person': return 'person';
    case 'verdorben': return 'uhr';
    case 'weggeworfen': return 'kiste';
    case 'bau': case 'abriss': return 'bau';
    case 'zier': return 'pinsel';
    case 'privat': return 'tresor';
    case 'feier': case 'belohnung': return 'feier';
  }
}

function gruppenname(g: Gruppe, inhalte: Steuerung['inhalte']): string {
  switch (g.art) {
    case 'rezept': return g.station ? gebaeude(inhalte, g.station).name : 'Herstellung';
    case 'ernte': return 'Ernte';
    case 'feld': return 'Felder bewässern';
    case 'brunnen': return 'Brunnen';
    case 'filter': return 'Wasserfilter';
    case 'sammeln': return 'Sammeln';
    case 'person': return 'Einwohner';
    case 'verdorben': return 'Verdorben';
    case 'weggeworfen': return 'Weggeworfen';
    case 'bau': return 'Bau und Ausbau';
    case 'abriss': return 'Abriss und Bauabbruch';
    case 'zier': return 'Verschönern';
    case 'privat': return 'Privates Abteil';
    case 'feier': return 'Feste und Aktionen';
    case 'belohnung': return 'Festbelohnung';
  }
}

function Zeile({ steuerung, zustand, t, einheit }: Props & { t: Bewegung; einheit: string }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { art, id, platz } = t.quelle;
  const steht = platz !== null ? s.bauplaetze[platz] : null;
  const ort = platz !== null ? `Bauplatz ${platz + 1}` : '';
  const haus = inhalte.gebaeude.find((g) => g.id === id)?.name ?? 'Gebäude';
  // Das Gebäude nur verlinken, wenn dort noch dasselbe steht.
  const amPlatz = (gebaeudeArt: string | undefined): Thema | null => (steht && steht.art === gebaeudeArt ? { art: 'platz', platz: platz! } : null);
  const [name, ziel]: [string, Thema | null] = (() => {
    switch (art) {
      case 'rezept': return [`${rezeptName(id, inhalte)}, ${ort}`, { art: 'rezept', id }];
      case 'ernte': case 'feld': return [`${inhalte.anbau.find((a) => a.id === id)?.name ?? 'Feld'}, ${ort}`, steht?.anbau ? { art: 'platz', platz: platz! } : null];
      case 'brunnen': return [ort, steht && !steht.anbau ? { art: 'platz', platz: platz! } : null];
      case 'filter': {
        const i = s.bauplaetze.findIndex((b) => b && inhalte.gebaeude.some((g) => g.id === b.art && 'filter_tag' in g.werte));
        return ['Schmutzwasser zu Trinkwasser', i >= 0 ? { art: 'platz', platz: i } : null];
      }
      case 'sammeln': return [inhalte.taetigkeiten.find((x) => x.id === id)?.name ?? 'Sammeln', { art: 'taetigkeit', id }];
      case 'person': {
        const p = s.personen.find((x) => x.id === id);
        return [p?.name ?? String(zustand.meldungen.findLast((m) => m.art === 'gestorben' && m.id === id)?.werte.name ?? 'Früherer Einwohner'), p ? { art: 'person', id } : null];
      }
      case 'verdorben': return ['Täglich um Mitternacht', { art: 'text', id: 'verderb' }];
      case 'weggeworfen': return ['Aussortiert', null];
      case 'bau': return [`${haus}, ${ort}`, amPlatz(id)];
      case 'abriss': return [haus, null];
      case 'zier': return [inhalte.zier.find((x) => x.id === id)?.name ?? 'Verschönerung', { art: 'text', id: 'verschoenern' }];
      case 'privat': return ['Umgelagert', { art: 'text', id: 'privat' }];
      case 'feier': return ['Material, Essen und Getränke', { art: 'text', id: 'feste' }];
      case 'belohnung': return ['Festbelohnung', { art: 'text', id: 'feste' }];
    }
  })();
  const wert = <Aenderung n={t.n} stellen={1} einheit={einheit} />;
  return ziel
    ? <button onClick={() => zeige(ziel)}><span className="verweis">{name}</span>{wert}</button>
    : <div><span>{name}</span>{wert}</div>;
}
