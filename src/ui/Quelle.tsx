import type { Eintrag } from '../content/schema';
import { baustelle, belegung, ernteMenge, feierstunden, gebaeudeHindernis } from '../engine/arbeit';
import { platzbilanz } from '../engine/buch';
import { arbeitsbilanz } from '../engine/prognose';
import { gebaeude, item, menge, rezept, sorte, tank, type Person } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Balken } from './Bausteine';
import { bauvorhaben } from './Baustelle';
import { istProblem } from './Basis';
import { Tagesmengen, useInfo } from './Infos';
import { Gesicht } from './Personenzeile';
import { Pixel, taetigkeitsbild, taetigkeitsfarbe, warenbild } from './Pixel';
import type { Steuerung } from './steuerung';
import { hindernisText, rezeptName, tageText, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export type Quelle = { t: Eintrag<'taetigkeiten'>; platz: number | null; /** Ort, der gerade verschönert wird */ zier: string | null; leute: Person[] };

/** Alle Orte, an denen eine Tätigkeit etwas liefert, mit den Leuten, die gerade dort sind. */
export function quellen(t: Eintrag<'taetigkeiten'>, { inhalte }: Steuerung, z: Zustand): Quelle[] {
  const s = z.siedlung;
  const leute = s.personen.filter((p) => p.taetigkeit === t.id);
  if (!t.gebaeude) {
    const ort = t.art === 'bauen' ? baustelle(s) : null;
    return [{ t, platz: typeof ort === 'number' ? ort : null, zier: typeof ort === 'string' ? ort : null, leute }];
  }
  const orte = belegung(t, s, inhalte, z.minute);
  return s.bauplaetze.flatMap((b, platz) => (b && b.art === t.gebaeude && b.stufe > 0 ? [{ t, platz, zier: null, leute: orte.get(platz) ?? [] }] : []));
}

/** Eine Produktionsstelle auf einen Blick: wer, woran, wie weit und was es am Tag bringt. */
export function Quellenkarte({ steuerung, zustand, quelle: q, ziel }: Props & { quelle: Quelle; ziel?: 'taetigkeit' }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { t } = q;
  const b = q.platz !== null ? s.bauplaetze[q.platz] ?? null : null;
  const amTag = t.gebaeude && q.platz !== null ? platzbilanz(s, inhalte, zustand.minute, q.platz, 'jetzt') : t.art === 'sammeln' ? arbeitsbilanz(s, inhalte, zustand.minute, t) : {};
  const h = b && t.gebaeude ? gebaeudeHindernis(b, s, inhalte, zustand.minute) : null;
  const ort = q.zier ?? q.platz;
  const vorhaben = t.art === 'bauen' && ort !== null ? bauvorhaben(s, inhalte, ort) : null;
  const anklickbar = ziel === 'taetigkeit' || ort !== null;

  const laeuft = (() => {
    if (t.art === 'feier') {
      if (!s.feier) return <small>Kein Fest geplant.</small>;
      const stunden = feierstunden(s.feier, inhalte);
      return <><small>{zahl(Math.min(stunden, s.feier.erledigt), 1)} von {zahl(stunden, 1)} Arbeitsstunden</small><Balken wert={s.feier.erledigt / stunden} name="Vorbereitung" /></>;
    }
    if (t.art === 'bauen') {
      if (!vorhaben) return <small>Keine Baustelle.</small>;
      return <><small>{vorhaben.name}: {vorhaben.was}, noch {zahl(Math.max(1, Math.ceil(vorhaben.stunden - vorhaben.erledigt)))} Arbeitsstunden</small><Balken wert={vorhaben.erledigt / vorhaben.stunden} name="Baufortschritt" /></>;
    }
    if (b?.werk) {
      const r = rezept(inhalte, b.werk.rezept);
      return (
        <>
          <span className="umwandlung">
            {Object.entries(r.zutaten).map(([id, n]) => <span key={id}><Pixel bild={warenbild(item(inhalte, id))} />{zahl(n, 1)}</span>)}
            <b>→</b><span><Pixel bild={warenbild(item(inhalte, r.ergebnis))} />{zahl(r.menge, 1)}</span><small>{rezeptName(r.id, inhalte)}</small>
          </span>
          <Balken wert={1 - b.werk.rest / r.arbeitsstunden} name="Fortschritt" />
        </>
      );
    }
    if (b?.anbau) {
      const ernte = ernteMenge(b, inhalte, zustand.minute);
      const wachstum = (amTag.nahrung ?? 0) / Math.max(1, ernte);
      return (
        <>
          <small>{sorte(inhalte, b.anbau.sorte).name}: {zahl(ernte)} Rohnahrung{wachstum > 0 && b.anbau.fortschritt < 1 && ` in ${tageText((1 - b.anbau.fortschritt) / wachstum)}`}</small>
          <Balken wert={b.anbau.fortschritt} name="Wachstum" farbe="gruen" />
        </>
      );
    }
    if (b && t.gebaeude && tank(s, inhalte) > 0 && 'tank_l' in gebaeude(inhalte, b.art).werte) {
      return <><small>Tank: {zahl(menge(s, 'schmutzwasser'))} von {zahl(tank(s, inhalte))} l</small><Balken wert={menge(s, 'schmutzwasser') / tank(s, inhalte)} name="Tank" farbe="blau" /></>;
    }
    return null;
  })();

  return (
    <button className={q.leute.length > 0 ? `karte quelle farbe-${taetigkeitsfarbe(t.id)}` : 'karte quelle ruht'} disabled={!anklickbar} onClick={() => (ziel !== 'taetigkeit' && q.zier !== null ? zeige({ art: 'zier', id: q.zier }) : ziel === 'taetigkeit' || q.platz === null ? zeige({ art: 'taetigkeit', id: t.id }) : zeige({ art: 'platz', platz: q.platz }))}>
      <Pixel bild={taetigkeitsbild(t.id)} />
      <span className="quelle-text">
        <span className="zeile"><strong>{t.gebaeude ? gebaeude(inhalte, t.gebaeude).name : t.name}</strong><small>{vorhaben ? vorhaben.ort : b ? `Bauplatz ${q.platz! + 1}` : t.art === 'feier' ? 'Hof' : 'Umgebung der Basis'}</small></span>
        <small className="leute-zeile">{q.leute.length > 0 ? <><span className="gesichter">{q.leute.map((p) => <Gesicht key={p.id} p={p} inhalte={inhalte} />)}</span>{q.leute.map((p) => p.name + (p.ueberstunden ? ' (Überstunden)' : '')).join(', ')}</> : 'unbesetzt'}</small>
        {laeuft}
        {h && <small className={istProblem(h) ? 'fehler' : ''}>{hindernisText(h, inhalte)}</small>}
        {Object.keys(amTag).length > 0 && <span className="amtag"><small>Pro Tag</small><Tagesmengen mengen={amTag} inhalte={inhalte} /></span>}
      </span>
    </button>
  );
}
