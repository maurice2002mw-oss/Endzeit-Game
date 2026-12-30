import { useMemo, useRef, useState } from 'react';
import { arbeitstempo, baustelle, ernteMenge, gebaeudeHindernis, type Hindernis } from '../engine/arbeit';
import * as befehl from '../engine/befehle';
import { platzbilanz, type Zeitraum } from '../engine/buch';
import { betten, gebaeude, gebaeudewert, hatAnfuehrerplatz, item, menge, schicht, type Bauwerk } from '../engine/siedlung';
import { fertigUm, prognose } from '../engine/prognose';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Aenderung, Balken, Klappe, Stufenregler } from './Bausteine';
import { PLATZ } from './bauten';
import { Bauwerkbild } from './Bauwerkbild';
import { Zeitraumwahl } from './Bilanz';
import { Dialog, type Rahmen } from './Dialog';
import { Spaziergang } from './figuren';
import { Anfuehrerplatz } from './Eigenarbeit';
import { Beschreibung, useInfo, Waren } from './Infos';
import { GELAENDE_BREITE, gelaendeHoehe, maleGelaende, maleLeben, type Figur, type Lage, type Platzbild } from './karte';
import { Lager } from './Lager';
import { KORN, Leinwand } from './Leinwand';
import { Auftraege } from './Betrieb';
import { Personenzeile, Tempowert } from './Personenzeile';
import { Pixel, taetigkeitsbild, taetigkeitsfarbe, warenbild } from './Pixel';
import { quellen } from './Quelle';
import { stundenText } from './Tagesband';
import type { Steuerung } from './steuerung';
import type { Stimmung } from './stimmung';
import { bauhindernisText, hindernisText, mengenText, tageText, uhrzeit, zahl } from './texte';
import { wegenetz } from './wege';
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
  const g = (inhalte.gebiete.find((x) => x.nr === zustand.gebiet)?.gelaende ?? inhalte.gebiete[0]!.gelaende)!;
  const anzahl = s.bauplaetze.length;
  const netz = useMemo(() => wegenetz(g, anzahl), [g, anzahl]);
  const hoehe = gelaendeHoehe(g, anzahl);

  const lage = (b: number, h: number): Lage => ({ b, h, hoehe, ox: Math.floor((b - GELAENDE_BREITE) / 2), oy: Math.max(6, Math.floor((h - hoehe) / 2)) });
  const stellen = inhalte.taetigkeiten.filter((t) => t.gebaeude || t.art === 'bauen').flatMap((t) => quellen(t, steuerung, zustand));
  const plaetze = s.bauplaetze.map((b, i): Platzbild | null => b && {
    art: b.art, stufe: b.stufe, imBau: b.bau !== null, wachstum: b.anbau ? Math.round(b.anbau.fortschritt * 12) / 12 : null,
    laeuft: stellen.some((q) => q.platz === i && q.leute.length > 0) || (s.eigenarbeit?.platz === i && s.personen.some((p) => p.taetigkeit === 'eigenarbeit')),
  });
  // Bauen, Feldarbeit und Wasser holen geschehen draußen und sind deshalb zu sehen.
  const orte = new Map(stellen.flatMap((q) => (q.platz !== null && (q.t.art === 'bauen' || q.t.draussen || s.bauplaetze[q.platz]?.art === 'brunnen') ? q.leute.map((p) => [p.id, q.platz!] as const) : [])));

  const zeichne = (c: Stift, b: number, h: number, zeit: number, vergangen: number) => {
    const l = lage(b, h);
    const schluessel = JSON.stringify([b, h, stimmung.tag, stimmung.schnee.toFixed(1), stimmung.belaubt.toFixed(1), plaetze.map((p) => p && [p.art, p.stufe, p.imBau, p.wachstum])]);
    if (grund.current?.schluessel !== schluessel) {
      const blatt = document.createElement('canvas');
      blatt.width = b;
      blatt.height = h;
      maleGelaende(blatt.getContext('2d')!, g, netz, plaetze, stimmung, l);
      grund.current = { schluessel, blatt };
      if (mass.b !== b || mass.h !== h) setMass({ b, h });
    }
    figuren.current = spaziergang.current!.figuren(s, inhalte, g, netz, orte, zeit, vergangen);
    c.drawImage(grund.current.blatt, 0, 0);
    maleLeben(c, g, plaetze, figuren.current, stimmung, l, zeit);
  };
  const { ox, oy } = lage(mass.b, mass.h);
  const tippe = (x: number, y: number) => {
    const nah = figuren.current.map((f) => ({ id: f.id, weit: Math.hypot(f.x + ox - x, f.y + oy - 3 - y) })).sort((a, b) => a.weit - b.weit)[0];
    if (nah && nah.weit < 12) zeige({ art: 'person', id: nah.id });
  };
  return (
    <>
      <div className="gelaende" style={{ minHeight: (hoehe + 12) * KORN }}>
        <Leinwand klasse="gelaendebild" male={zeichne} bewegt={bewegt} tippe={tippe} />
        {mass.b > 0 && s.bauplaetze.map((b, i) => {
          const [px, py] = g.plaetze[i]!;
          const ort = { left: (ox + px - PLATZ / 2) * KORN, top: (oy + py - PLATZ / 2) * KORN, width: PLATZ * KORN };
          if (!b) return <button key={i} style={ort} className="bauplatz leerer-platz" aria-label={`Freier Bauplatz ${i + 1}`} onClick={() => setOffen(i)}><span>+</span></button>;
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
      </div>
      {offen !== null && !s.bauplaetze[offen] && <BauDialog steuerung={steuerung} zustand={zustand} platz={offen} zu={() => setOffen(null)} />}
    </>
  );
}

const arbeitet = (b: Bauwerk, inhalte: Steuerung['inhalte']) => gebaeude(inhalte, b.art).arbeitsplaetze > 0;

function BauDialog({ steuerung, zustand, platz, zu }: Props & { platz: number; zu: () => void }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  return (
    <Dialog titel="Gebäude wählen" schliessen={zu}>
      <ul className="karten">
        {inhalte.regeln.bau.verfuegbar.map((art) => {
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
      {b.bau && <Baustelle steuerung={steuerung} zustand={zustand} platz={platz} b={b} zu={zu} />}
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

/** Eine Baustelle: wie weit, bis wann und wer hier baut. */
function Baustelle({ steuerung, zustand, platz, b, zu }: Props & { platz: number; b: Bauwerk; zu: () => void }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const t = inhalte.taetigkeiten.find((x) => x.art === 'bauen')!;
  const stunden = inhalte.regeln.bau.stufen[b.stufe]!.arbeitsstunden;
  const dran = baustelle(s) === b;
  const ende = fertigUm(s, inhalte, zustand.minute, platz);
  const tage = ende === null ? 0 : Math.floor(ende / 1440) - Math.floor(zustand.minute / 1440);
  const { plan } = prognose(s, inhalte, zustand.minute);
  const leute = dran ? s.personen.filter((p) => p.taetigkeit === t.id || plan[p.id]!.includes(t.id)) : [];
  return (
    <>
      <div className="karte">
        <strong>{b.stufe > 0 ? `Ausbau auf Stufe ${b.stufe + 1}` : 'Neubau'}</strong>
        <Balken wert={b.bau!.erledigt / stunden} name="Baufortschritt" />
        <small>{zahl(b.bau!.erledigt)} von {stunden} Arbeitsstunden</small>
        <small>{ende === null ? 'Fertigstellung nicht absehbar.' : `Fertigstellung ${tage === 0 ? 'heute' : tage === 1 ? 'morgen' : `in ${tage} Tagen`} gegen ${uhrzeit(ende, inhalte)} Uhr`}</small>
      </div>
      <Abschnitt titel="Bautrupp" bild="bau" farbe="gelb">
        {!dran && <p className="leise">Wartend. Andere Baustelle hat Vorrang.</p>}
        {dran && leute.length === 0 && <p className="fehler">Nächste 24 Stunden: niemand.</p>}
        {leute.map((p) => <Personenzeile key={p.id} p={p} inhalte={inhalte} text={p.taetigkeit === t.id ? 'im Einsatz' : stundenText(plan[p.id]!, (x) => x === t.id)} rechts={<Tempowert n={arbeitstempo(p, t, inhalte)} />} tippe={() => zeige({ art: 'person', id: p.id })} />)}
        <button className="haupt breit" onClick={() => zeige({ art: 'taetigkeit', id: t.id })}>Schichtplan: Bauen</button>
      </Abschnitt>
      <div className="reihe">
        {!dran && <button onClick={() => steuerung.befehl((z) => befehl.baueZuerst(z, platz))}>Zuerst bauen</button>}
        <button onClick={() => { if (b.stufe === 0) zu(); steuerung.befehl((z, i) => befehl.brichBauAb(z, i, platz)); }}>Bau abbrechen</button>
      </div>
    </>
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
