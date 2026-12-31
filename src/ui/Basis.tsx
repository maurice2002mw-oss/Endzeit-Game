import { useMemo, useRef, useState } from 'react';
import { arbeitstempo, baustelle, ernteMenge, gebaeudeHindernis, type Hindernis } from '../engine/arbeit';
import * as befehl from '../engine/befehle';
import { platzbilanz, type Zeitraum } from '../engine/buch';
import { betten, gebaeude, gebaeudewert, hatAnfuehrerplatz, item, menge, schicht, zierstufe, type Bauwerk } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { ausbaufaehig, gelaende, zierVon } from '../engine/zier';
import { Baustelle } from './Baustelle';
import { Abschnitt, Aenderung, Balken, Klappe, Stufenregler } from './Bausteine';
import { PLATZ } from './bauten';
import { Bauwerkbild } from './Bauwerkbild';
import { Zeitraumwahl } from './Bilanz';
import { Dialog, type Rahmen } from './Dialog';
import { Spaziergang } from './figuren';
import { Anfuehrerplatz } from './Eigenarbeit';
import { Beschreibung, InfoKnopf, useInfo, Waren } from './Infos';
import { gelaendeHoehe, gesamthoehe, lageplan, maleGelaende, maleLeben, zierecke, type Figur, type Platzbild, type Zierstelle } from './karte';
import { Lager } from './Lager';
import { KORN, Leinwand } from './Leinwand';
import { Auftraege } from './Betrieb';
import { Personenzeile, Tempowert } from './Personenzeile';
import { Pixel, taetigkeitsbild, taetigkeitsfarbe, warenbild } from './Pixel';
import { quellen } from './Quelle';
import type { Steuerung } from './steuerung';
import type { Stimmung } from './stimmung';
import { bauhindernisText, hindernisText, mengenText, tageText, zahl, zierName } from './texte';
import { wegenetz, type Punkt } from './wege';
import type { Stift } from './zeichnen';

type Props = { steuerung: Steuerung; zustand: Zustand };

/** Nur was der Spieler ändern sollte, bekommt ein Ausrufezeichen. */
export const istProblem = (h: Hindernis | null) => h !== null && h.art !== 'erfuellt' && h.art !== 'winter';

export function Basis({ steuerung, zustand, stimmung, bewegt }: Props & { stimmung: Stimmung; bewegt: boolean }) {
  const [offen, setOffen] = useState<number | null>(null);
  const [mass, setMass] = useState({ b: 0, h: 0 });
  const zeige = useInfo();
  const spaziergang = useRef<Spaziergang>(null);
  spaziergang.current ??= new Spaziergang();
  const grund = useRef<{ schluessel: string; blatt: HTMLCanvasElement } | null>(null);
  const figuren = useRef<Figur[]>([]);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const g = gelaende(inhalte, zustand.gebiet);
  const anzahl = s.bauplaetze.length;
  const netz = useMemo(() => wegenetz(g, anzahl), [g, anzahl]);
  const hoehe = gelaendeHoehe(g, anzahl);

  const lage = (b: number, h: number) => lageplan(b, h, hoehe);
  const stellen = inhalte.taetigkeiten.filter((t) => t.gebaeude || t.art === 'bauen').flatMap((t) => quellen(t, steuerung, zustand));
  const plaetze = s.bauplaetze.map((b, i): Platzbild | null => b && {
    art: b.art, stufe: b.stufe, imBau: b.bau !== null, wachstum: b.anbau ? Math.round(b.anbau.fortschritt * 12) / 12 : null,
    laeuft: stellen.some((q) => q.platz === i && q.leute.length > 0) || (s.eigenarbeit?.platz === i && s.personen.some((p) => p.taetigkeit === 'eigenarbeit')),
  });
  const bautOrt = baustelle(s);
  const zier = g.zier.map((ort): Zierstelle & { laeuft: boolean } => {
    const x = zierVon(s, ort.id, ort.art);
    return { id: ort.id, art: ort.art, ort, fertig: x.fertig, imBau: x.bau !== null, laeuft: bautOrt === ort.id && stellen.some((q) => q.t.art === 'bauen' && q.leute.length > 0) };
  });
  /** Wo jemand steht, der im Freien arbeitet, gemessen im Hof */
  const punkt = (q: (typeof stellen)[number]): Punkt | null => {
    if (q.platz !== null) return { x: g.plaetze[q.platz]![0], y: g.plaetze[q.platz]![1] };
    const o = g.zier.find((x) => x.id === q.zier);
    if (!o) return null;
    const e = zierecke(o, hoehe);
    return { x: e.x + o.ort[2] / 2, y: e.y + o.ort[3] / 2 + 8 };
  };
  // Bauen, Feldarbeit und Wasser holen geschehen draußen und sind deshalb zu sehen.
  const orte = new Map(stellen.flatMap((q) => {
    const wo = q.t.art === 'bauen' || q.t.draussen || (q.platz !== null && s.bauplaetze[q.platz]?.art === 'brunnen') ? punkt(q) : null;
    return wo ? q.leute.map((p) => [p.id, wo] as const) : [];
  }));

  const zeichne = (c: Stift, b: number, h: number, zeit: number, vergangen: number) => {
    const l = lage(b, h);
    const schluessel = JSON.stringify([b, h, stimmung.tag, stimmung.schnee.toFixed(1), stimmung.belaubt.toFixed(1), plaetze.map((p) => p && [p.art, p.stufe, p.imBau, p.wachstum]), zier.map((x) => [x.fertig, x.imBau])]);
    if (grund.current?.schluessel !== schluessel) {
      const blatt = document.createElement('canvas');
      blatt.width = b;
      blatt.height = h;
      maleGelaende(blatt.getContext('2d')!, g, netz, plaetze, zier, stimmung, l);
      grund.current = { schluessel, blatt };
      if (mass.b !== b || mass.h !== h) setMass({ b, h });
    }
    figuren.current = spaziergang.current!.figuren(s, inhalte, g, netz, orte, zeit, vergangen);
    c.drawImage(grund.current.blatt, 0, 0);
    maleLeben(c, g, plaetze, zier, figuren.current, stimmung, l, zeit);
  };
  const { ox, oy } = lage(mass.b, mass.h);
  const aufWeg = (x: number, y: number) => netz.nachbarn.some((liste, a) => liste.some((n) => {
    const [p, q] = [netz.punkte[a]!, netz.punkte[n]!];
    return x > Math.min(p.x, q.x) - 6 && x < Math.max(p.x, q.x) + 6 && y > Math.min(p.y, q.y) - 6 && y < Math.max(p.y, q.y) + 6;
  }));
  const tippe = (x: number, y: number) => {
    const nah = figuren.current.map((f) => ({ id: f.id, weit: Math.hypot(f.x + ox - x, f.y + oy - 3 - y) })).sort((a, b) => a.weit - b.weit)[0];
    if (nah && nah.weit < 12) return zeige({ art: 'person', id: nah.id });
    const ziel = g.zier.find((o) => { const e = zierecke(o, hoehe); return x >= ox + e.x && x < ox + e.x + o.ort[2] && y >= oy + e.y && y < oy + e.y + o.ort[3]; })
      ?? (aufWeg(x - ox, y - oy) ? g.zier.find((o) => o.art === 'wege') : undefined);
    if (ziel) zeige({ art: 'zier', id: ziel.id });
  };
  return (
    <>
      <div className="gelaende" style={{ minHeight: gesamthoehe(hoehe) * KORN }}>
        <Leinwand klasse="gelaendebild" male={zeichne} bewegt={bewegt} tippe={tippe} />
        {mass.b > 0 && s.bauplaetze.map((b, i) => {
          const [px, py] = g.plaetze[i]!;
          const ort = { left: (ox + px - PLATZ / 2) * KORN, top: (oy + py - PLATZ / 2) * KORN, width: PLATZ * KORN };
          if (!b) return <button key={i} style={ort} className="bauplatz leerer-platz" aria-label={`Freier Bauplatz ${i + 1}, ${bereichName(g.bereiche[i]!, inhalte)}`} onClick={() => setOffen(i)}><span>+</span><small className={`bereich farbe-${BEREICHSFARBEN[g.bereiche[i]!] ?? 'grau'}`}>{bereichName(g.bereiche[i]!, inhalte)}</small></button>;
          const name = gebaeude(inhalte, b.art).name.split(' und ')[0]!;
          const h = b.stufe > 0 && arbeitet(b, inhalte) ? gebaeudeHindernis(b, s, inhalte, zustand.minute) : null;
          const anteil = b.bau ? b.bau.erledigt / inhalte.regeln.bau.stufen[b.stufe]!.arbeitsstunden : b.anbau?.fortschritt;
          return (
            <button key={i} style={ort} className="bauplatz" onClick={() => zeige({ art: 'platz', platz: i })}>
              {istProblem(h) && <b className="problem" aria-label="Problem">!</b>}
              <span className="schild">{name}{b.stufe > 1 && ` ${b.stufe}`}{anteil !== undefined && <Balken wert={anteil} name="Fortschritt" />}</span>
            </button>
          );
        })}
        {mass.b > 0 && zier.map((x) => {
          const e = zierecke(x.ort, hoehe);
          const bau = s.zier[x.id]?.bau;
          if (!bau && !ausbaufaehig(zierVon(s, x.id, x.art), inhalte)) return null;
          const [, , b, h] = x.ort.ort;
          // Neben dem Bild, damit es sichtbar bleibt. Leere Flächen und lange Streifen tragen das Zeichen in der Mitte.
          const rand = x.ort.lage === 'hof' || x.ort.art.endsWith('ruine') ? { left: (ox + e.x + b - 5) * KORN, top: (oy + e.y + h - 6) * KORN } : { left: (ox + e.x + b / 2) * KORN, top: (oy + e.y + Math.min(h / 2, 10)) * KORN };
          return (
            <button key={x.id} className={bau ? 'ziermarke im-bau' : 'ziermarke'} style={rand} aria-label={`${zierName(x.id, inhalte)} verschönern`} onClick={() => zeige({ art: 'zier', id: x.id })}>
              <Pixel bild={bau ? 'bau' : 'pinsel'} />{bau && <Balken wert={bau.erledigt / zierstufe(inhalte, bau.ziel).stunden} name="Fortschritt" />}
            </button>
          );
        })}
      </div>
      {offen !== null && !s.bauplaetze[offen] && <BauDialog steuerung={steuerung} zustand={zustand} platz={offen} zu={() => setOffen(null)} />}
    </>
  );
}

const BEREICHE: Record<string, string> = { wohnen: 'Wohnen', versorgung: 'Versorgung', handwerk: 'Handwerk', tor: 'Tor', frei: 'Frei' };
const BEREICHSFARBEN: Record<string, string> = { wohnen: 'orange', versorgung: 'gruen', handwerk: 'lila', tor: 'blau' };
/** Name eines Bereichs, bei fest vergebenen Plätzen der Name des Gebäudes */
const bereichName = (id: string, inhalte: Steuerung['inhalte']) => BEREICHE[id] ?? gebaeude(inhalte, id).name;

const arbeitet = (b: Bauwerk, inhalte: Steuerung['inhalte']) => gebaeude(inhalte, b.art).arbeitsplaetze > 0;

function BauDialog({ steuerung, zustand, platz, zu }: Props & { platz: number; zu: () => void }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const bereich = gelaende(inhalte, zustand.gebiet).bereiche[platz]!;
  const passend = inhalte.regeln.bau.verfuegbar.filter((art) => befehl.passtIn(inhalte, bereich, art));
  return (
    <Dialog titel="Gebäude wählen" schliessen={zu}>
      <div className="titelzeile"><span>Bauplatz {platz + 1}, Bereich: <strong>{bereichName(bereich, inhalte)}</strong></span><InfoKnopf id="bereiche" name="Bereiche" /></div>
      {passend.length === 0 && <p className="leise">Derzeit kein passendes Gebäude verfügbar.</p>}
      <ul className="karten">
        {passend.map((art) => {
          const h = befehl.bauhindernis(s, inhalte, art);
          const vorhanden = s.bauplaetze.filter((b) => b?.art === art).length;
          return (
            <li key={art} className="karte bauwahl">
              <Bauwerkbild art={art} stufe={1} imBau={false} wachstum={art === 'feld' ? 0.8 : null} />
              <div>
                <strong>{gebaeude(inhalte, art).name}</strong>{vorhanden > 0 && <small> ({vorhanden} vorhanden)</small>}
                <p>{nutzen(art, 1, inhalte)}</p>
                {h && <small className="fehler">{bauhindernisText(h, inhalte)}</small>}
              </div>
              <Waren mengen={befehl.baukosten(inhalte, art, 1)} inhalte={inhalte} lager={s.lager} />
              <button className="haupt" disabled={h !== null} onClick={() => { zu(); steuerung.befehl((z, i) => befehl.baue(z, i, platz, art)); }}>Bauen</button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

/** Was ein Gebäude auf einer Stufe leistet, aus den Inhaltsdaten abgeleitet. */
function nutzen(art: string, stufe: number, inhalte: Steuerung['inhalte']): string {
  const w = (name: string) => gebaeudewert(inhalte, art, stufe, name);
  const teile = [
    w('lager_kg') > 0 && `Lagerplatz ${zahl(w('lager_kg'))} kg`,
    w('betten') > 0 && `${w('betten')} Betten`,
    w('flaeche_m2') > 0 && `${zahl(w('flaeche_m2'))} m² Anbaufläche`,
    w('wasser_tag') > 0 && `${zahl(w('wasser_tag'))} l Schmutzwasser pro Tag, Filter ${zahl(w('filter_tag'))} l pro Tag`,
    art === inhalte.regeln.bau.hauptgebaeude && `${inhalte.regeln.bau.stufen[stufe - 1]!.bauplaetze} Bauplätze, Höchststufe anderer Gebäude ${stufe}`,
  ].filter(Boolean);
  if (teile.length > 0) return `${teile.join(', ')}.`;
  return stufe === 1 ? `${gebaeude(inhalte, art).funktion}.` : `Leistung +${zahl((inhalte.regeln.bau.stufen[stufe - 1]!.leistung - 1) * 100)} %.`;
}

export function BauwerkDialog({ steuerung, zustand, platz, b, rahmen }: Props & { platz: number; b: Bauwerk; rahmen: Rahmen }) {
  const zeige = useInfo();
  const zu = rahmen.schliessen;
  const [abriss, setAbriss] = useState(false);
  const { inhalte } = steuerung;
  const { bau } = inhalte.regeln;
  const s = zustand.siedlung;
  const g = gebaeude(inhalte, b.art);
  const leute = s.personen.filter((p) => inhalte.taetigkeiten.some((t) => t.id === p.taetigkeit && t.gebaeude === b.art));
  const h = b.stufe > 0 && arbeitet(b, inhalte) ? gebaeudeHindernis(b, s, inhalte, zustand.minute) : null;
  const taetigkeit = inhalte.taetigkeiten.find((t) => t.gebaeude === b.art);
  const farbe = taetigkeit ? taetigkeitsfarbe(taetigkeit.id) : 'braun';
  const hatRezepte = inhalte.rezepte.some((r) => r.station === b.art);
  const ziel = b.stufe + 1;
  const ausbau = befehl.bauhindernis(s, inhalte, b.art, b);
  const zurueck = mengenText(befehl.abrissErtrag(s, inhalte, b), inhalte);

  if (abriss) {
    return (
      <Dialog titel={`Abriss: ${g.name}`} schliessen={() => setAbriss(false)} ganzZu={zu} abbrechen="Abbrechen">
        <p>Rückgewinnung: {zurueck || 'keine'}.</p>
        <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => befehl.reisseAb(z, i, platz)); }}>Abreißen</button>
      </Dialog>
    );
  }
  return (
    <Dialog titel={b.stufe > 0 ? `${g.name}, Stufe ${b.stufe}` : `${g.name} (Baustelle)`} bild={<Pixel bild={taetigkeit ? taetigkeitsbild(taetigkeit.id) : 'haus'} />} farbe={farbe} {...rahmen}>
      <div className="hausbild"><Bauwerkbild art={b.art} stufe={b.stufe} imBau={b.bau !== null} wachstum={b.anbau ? b.anbau.fortschritt : null} /></div>
      <Beschreibung inhalte={inhalte} id={b.art} />
      {b.stufe > 0 && <p>{nutzen(b.art, b.stufe, inhalte)}</p>}
      {h && <p className={istProblem(h) ? 'fehler' : 'leise'}>{hindernisText(h, inhalte)}</p>}

      {h?.art === 'material' && <button className="breit" onClick={() => zeige({ art: 'item', id: h.fehlt })}>{item(inhalte, h.fehlt).name} ansehen</button>}
      {b.bau && <Baustelle steuerung={steuerung} zustand={zustand} ort={platz} zu={zu} />}
      {taetigkeit && b.stufe > 0 && (
        <Abschnitt titel="Besetzung" bild="person" farbe={farbe}>
          {leute.map((p) => <Personenzeile key={p.id} p={p} inhalte={inhalte} text={p.ueberstunden ? 'Überstunden' : schicht(inhalte, p.schicht).name} rechts={<Tempowert n={arbeitstempo(p, taetigkeit, inhalte)} />} tippe={() => zeige({ art: 'person', id: p.id })} />)}
          {leute.length === 0 && <p className="leise">niemand</p>}
          <button className="breit" onClick={() => zeige({ art: 'taetigkeit', id: taetigkeit.id })}><Pixel bild="uhr" /> Zum Schichtplan</button>
        </Abschnitt>
      )}
      {hatRezepte && b.stufe > 0 && <Klappe titel="Aufträge" bild="zettel" farbe="orange" offen><Auftraege steuerung={steuerung} zustand={zustand} station={b.art} /></Klappe>}
      {hatAnfuehrerplatz(inhalte, b.art) && b.stufe > 0 && <Anfuehrerplatz steuerung={steuerung} zustand={zustand} platz={platz} />}
      {taetigkeit && b.stufe > 0 && <Klappe titel="Leistung" bild="bilanz" farbe="gruen" offen><Leistung steuerung={steuerung} zustand={zustand} platz={platz} /></Klappe>}

      {b.anbau && b.stufe > 0 && (
        <>
          <h3>Anbau</h3>
          <p><Balken wert={b.anbau.fortschritt} name="Wachstum" /> {zahl(b.anbau.fortschritt * 100)} % Wachstum. Ernte: {zahl(ernteMenge(b, inhalte, zustand.minute))} Rohnahrung</p>
          {inhalte.anbau.map((a) => (
            <button key={a.id} aria-pressed={a.id === b.anbau!.sorte} className={a.id === b.anbau!.sorte ? 'sorte gewaehlt' : 'sorte'} onClick={() => steuerung.befehl((z, i) => befehl.waehleSorte(z, i, platz, a.id))}>
              {a.name}<small>{tageText(a.tage)}, {zahl(a.nahrung_m2, 1)} Rohnahrung und {a.wasser_m2} l je m²</small>
            </button>
          ))}
          <small>Sortenwechsel: bisheriges Wachstum verloren.</small>
        </>
      )}

      {gebaeudewert(inhalte, b.art, b.stufe, 'filter_tag') > 0 && (
        <>
          <h3>Trinkwasser: Zielmenge</h3>
          <Stufenregler name="Zielmenge Trinkwasser" wert={s.trinkwasserZiel} schritt={25} min={0} einheit=" l" setze={(n) => steuerung.befehl((z) => befehl.setzeTrinkwasserZiel(z, n))} />
          <small>Lager: {zahl(menge(s, 'wasser'))} l Trinkwasser, {zahl(menge(s, 'schmutzwasser'))} l Schmutzwasser. Vorrang: Trinkwasser, danach Felder und Produktion.</small>
        </>
      )}
      {gebaeudewert(inhalte, b.art, b.stufe, 'lager_kg') > 0 && <Klappe titel="Lager" bild="kiste" farbe="braun"><Lager steuerung={steuerung} zustand={zustand} /></Klappe>}
      {gebaeudewert(inhalte, b.art, b.stufe, 'betten') > 0 && <p>Betten gesamt: {betten(s, inhalte)}. Einwohner: {s.personen.length}.</p>}

      {!b.bau && ziel <= bau.maxStufe && (
        <div className="karte">
          <strong>Ausbau auf Stufe {ziel}</strong>
          <p>{nutzen(b.art, ziel, inhalte)}</p>
          <Waren mengen={befehl.baukosten(inhalte, b.art, ziel)} inhalte={inhalte} lager={s.lager} />
          <small>{bau.stufen[ziel - 1]!.arbeitsstunden} Arbeitsstunden. Leistung während des Ausbaus: {zahl(bau.tempoImAusbau * 100)} %.</small>
          {ausbau && <small className="fehler">{bauhindernisText(ausbau, inhalte)}</small>}
          <button className="haupt" disabled={ausbau !== null} onClick={() => steuerung.befehl((z, i) => befehl.baueAus(z, i, platz))}>Ausbauen</button>
        </div>
      )}
      {b.art !== bau.hauptgebaeude && b.stufe > 0 && <button onClick={() => setAbriss(true)}>Abreißen</button>}
    </Dialog>
  );
}

/** Was dieses eine Gebäude geliefert und verbraucht hat. */
function Leistung({ steuerung, zustand, platz }: Props & { platz: number }) {
  const zeige = useInfo();
  const [zeitraum, setZeitraum] = useState<Zeitraum>('jetzt');
  const liste = Object.entries(platzbilanz(zustand.siedlung, steuerung.inhalte, zustand.minute, platz, zeitraum)).filter(([, n]) => Math.abs(n) >= 0.05).sort((x, y) => y[1] - x[1]);
  return (
    <>
      <Zeitraumwahl wert={zeitraum} waehle={setZeitraum} />
      {liste.length === 0 && <p className="leise">Keine Daten im Zeitraum.</p>}
      <ul className="lager">
        {liste.map(([id, n]) => <li key={id}><button onClick={() => zeige({ art: 'item', id })}><span className="mitbild"><Pixel bild={warenbild(item(steuerung.inhalte, id))} /><span className="verweis">{item(steuerung.inhalte, id).name}</span></span><strong><Aenderung n={n} stellen={1} /></strong></button></li>)}
      </ul>
    </>
  );
}
