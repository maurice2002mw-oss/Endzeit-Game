import { createContext, useContext, useState } from 'react';
import { baukosten, lagereUm, wirfWeg } from '../engine/befehle';
import { rezeptMenge, type Zeitraum } from '../engine/buch';
import { fuellwert, gebaeude, gebaeudewert, item, menge, rezept, type Mengen } from '../engine/siedlung';
import { proTag } from '../engine/prognose';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Klappe, Stufenregler } from './Bausteine';
import { Bilanz } from './Bilanz';
import { Dialog, type Rahmen } from './Dialog';
import { Pixel, warenbild } from './Pixel';
import type { Steuerung } from './steuerung';
import { rezeptName, vorrat, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export type Thema =
  | { art: 'text'; id: string; stand?: string; zeilen?: (readonly [string, string])[] }
  | { art: 'item'; id: string }
  | { art: 'rezept'; id: string }
  | { art: 'person'; id: string }
  | { art: 'moral'; id: string }
  | { art: 'taetigkeit'; id: string }
  | { art: 'platz'; platz: number }
  /** Ort im Lageplan zum Verschönern */
  | { art: 'zier'; id: string }
  /** `id` ist die Person */
  | { art: 'tempo'; id: string; taetigkeit: string };

export const InfoKontext = createContext<(t: Thema) => void>(() => {});
/** Öffnet von überall ein Fenster, siehe Fenster.tsx. */
export const useInfo = () => useContext(InfoKontext);

/** Kurze Geschichte zu einer Ware oder einem Gebäude. Steht nur in dessen eigenem Fenster. */
export function Beschreibung({ inhalte, id }: { inhalte: Steuerung['inhalte']; id: string }) {
  const text = inhalte.beschreibungen.find((b) => b.id === id)?.text;
  return text ? <p className="beschreibung">{text}</p> : null;
}

/** Kleiner Knopf „i“ neben einer Überschrift. */
export function InfoKnopf({ id, name }: { id: string; name: string }) {
  const zeige = useInfo();
  return <button className="info" aria-label={`Erklärung: ${name}`} onClick={() => zeige({ art: 'text', id })}><i>i</i></button>;
}

/** Waren als antippbare Schilder. Mit `lager` steht dabei, ob genug da ist. */
export function Waren({ mengen, inhalte, lager }: { mengen: Mengen; inhalte: Steuerung['inhalte']; lager?: Mengen }) {
  const zeige = useInfo();
  return (
    <span className="waren">
      {Object.entries(mengen).map(([id, n]) => {
        const da = lager?.[id] ?? 0;
        return (
          <button key={id} className={lager && da < n ? 'fehlt' : ''} onClick={() => zeige({ art: 'item', id })}>
            <Pixel bild={warenbild(item(inhalte, id))} />{zahl(n, 1)} {item(inhalte, id).name}{lager && <small> ({vorrat(da)} vorhanden)</small>}
          </button>
        );
      })}
    </span>
  );
}

/** Was pro Tag dazukommt und weggeht, als kleine Schilder. */
export function Tagesmengen({ mengen, inhalte }: { mengen: Mengen; inhalte: Steuerung['inhalte'] }) {
  const teile = Object.entries(mengen).filter(([, n]) => Math.abs(n) >= 0.05).sort((x, y) => y[1] - x[1]);
  if (teile.length === 0) return null;
  return (
    <span className="tagesmengen">
      {teile.map(([id, n]) => <span key={id}><Pixel bild={warenbild(item(inhalte, id))} /><Aenderung n={n} stellen={Math.abs(n) < 10 ? 1 : 0} /><small>{item(inhalte, id).name}</small></span>)}
    </span>
  );
}

/** Zutaten, Ergebnis und Wirkung eines Rezepts. */
export function RezeptInfo({ steuerung, zustand, id, ausfuehrlich = false }: Props & { id: string; ausfuehrlich?: boolean }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const r = rezept(inhalte, id);
  const roh = Object.entries(r.zutaten).reduce((n, [z, m]) => n + m * fuellwert(inhalte, z, 'nahrung'), 0);
  const fertig = r.menge * fuellwert(inhalte, r.ergebnis, 'nahrung');
  const s = zustand.siedlung;
  const haeuser = s.bauplaetze.flatMap((b, i) => (b?.art === r.station ? [{ b, i }] : []));
  const menge24 = (z: Zeitraum) => zahl(rezeptMenge(s, inhalte, zustand.minute, id, z), 1);
  return (
    <>
      {ausfuehrlich && r.id !== r.ergebnis && <Beschreibung inhalte={inhalte} id={r.id} />}
      <h3>Zutaten</h3>
      <Waren mengen={r.zutaten} inhalte={inhalte} lager={zustand.siedlung.lager} />
      <h3>Ergebnis</h3>
      <Waren mengen={{ [r.ergebnis]: r.menge }} inhalte={inhalte} />
      <p>
        {gebaeude(inhalte, r.station).name}{r.groesse > 1 && ` ab Stufe ${r.groesse}`}, {zahl(r.arbeitsstunden, 2)} Arbeitsstunden{r.wasser_l > 0 && `, ${zahl(r.wasser_l, 1)} l Schmutzwasser`}.
        {fertig > 0 && roh > 0 && ` Nahrungswert ${zahl(roh, 1)} → ${zahl(fertig, 1)}.`}
      </p>
      {ausfuehrlich && (
        <>
          <h3>Hergestellt</h3>
          <div className="kennzahlen">
            <div><small>Pro Tag</small><strong>{menge24('jetzt')}</strong></div>
            <div><small>Gestern</small><strong>{menge24('gestern')}</strong></div>
            <div><small>7 Tage</small><strong>{menge24('woche')}</strong></div>
          </div>
          <h3>Standort</h3>
          {haeuser.length === 0 && <p className="leise">{gebaeude(inhalte, r.station).name} fehlt.</p>}
          <span className="waren">{haeuser.map(({ b, i }) => <button key={i} onClick={() => zeige({ art: 'platz', platz: i })}><Pixel bild="haus" />{gebaeude(inhalte, b.art).name}, Bauplatz {i + 1}</button>)}</span>
        </>
      )}
    </>
  );
}

export function ItemInfo({ steuerung, zustand, id, rahmen }: Props & { id: string; rahmen: Rahmen }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const { regeln } = inhalte;
  const s = zustand.siedlung;
  const i = item(inhalte, id);
  const da = Math.floor(menge(s, id) + 1e-6);
  const [n, setN] = useState(Math.min(10, da));
  const weg = Math.min(n, da);
  const privat = Math.floor((s.privat[id] ?? 0) + 1e-6);
  const [um, setUm] = useState(10);
  const lagere = (x: number) => steuerung.befehl((z) => lagereUm(z, id, x));
  const fuellt = [
    fuellwert(inhalte, id, 'nahrung') > 0 && `${zahl(fuellwert(inhalte, id, 'nahrung'), 1)} Nahrung`,
    fuellwert(inhalte, id, 'wasser') > 0 && `${zahl(fuellwert(inhalte, id, 'wasser'), 1)} l Wasser`,
  ].filter(Boolean).join(' und ');
  const verderb = regeln.verderbProTag[id];
  const machbar = inhalte.rezepte.filter((r) => !r.forschung && r.groesse <= regeln.bau.maxStufe && regeln.bau.verfuegbar.includes(r.station));
  const herkunft = machbar.filter((r) => r.ergebnis === id);
  const nutzen = machbar.filter((r) => id in r.zutaten);
  const bauten = regeln.bau.verfuegbar.filter((art) => id in baukosten(inhalte, art, 1));
  const quellen = [
    ...inhalte.taetigkeiten.filter((t) => id in t.ertrag_h).map((t) => t.name),
    ...(id === 'nahrung' ? ['Ernte'] : []),
    ...(id === 'schmutzwasser' ? ['Brunnen'] : []),
    ...(id === 'wasser' ? regeln.bau.verfuegbar.filter((g) => gebaeudewert(inhalte, g, 1, 'filter_tag') > 0).map((g) => `Filter (${gebaeude(inhalte, g).name})`) : []),
  ];
  const wozu = [
    ...(id === 'schmutzwasser' ? ['Felder, Küche, Trinkwasser'] : []),
    ...(inhalte.zierstufen.some((x) => id in x.material) ? ['Verschönern'] : []),
    ...(bauten.length > 0 ? [`Bauen: ${bauten.map((b) => gebaeude(inhalte, b).name).join(', ')}`] : []),
  ];
  const rezepte = (liste: typeof machbar) => (
    <span className="waren">{liste.map((r) => <button key={r.id} onClick={() => zeige({ art: 'rezept', id: r.id })}><Pixel bild={warenbild(item(inhalte, r.ergebnis))} />{rezeptName(r.id, inhalte)}</button>)}</span>
  );
  return (
    <Dialog titel={i.name} bild={<Pixel bild={warenbild(i)} />} farbe={i.kategorie === 'versorgung' ? 'orange' : 'braun'} {...rahmen}>
      <Beschreibung inhalte={inhalte} id={id} />
      <div className="kennzahlen">
        <div><small>Auf Lager</small><strong>{zahl(da)}</strong></div>
        <div><small>Pro Tag</small><strong><Aenderung n={proTag(s, inhalte, zustand.minute, id)} stellen={1} /></strong></div>
        <div><small>Gewicht</small><strong>{zahl(da * i.gewicht_kg, 1)} kg</strong></div>
      </div>
      <Klappe titel="Zugang und Abgang" bild="bilanz" farbe="gruen" offen><Bilanz steuerung={steuerung} zustand={zustand} waren={{ [id]: 1 }} /></Klappe>
      {fuellt && <p>Wert pro Stück: <strong>{fuellt}</strong>.</p>}
      {verderb !== undefined && <p>Verderb: {zahl(verderb * 100, 1)} % pro Tag.</p>}
      {(quellen.length > 0 || herkunft.length > 0) && <h3>Herkunft</h3>}
      {quellen.length > 0 && <p>{quellen.join(', ')}</p>}
      {herkunft.length > 0 && rezepte(herkunft)}
      {(wozu.length > 0 || nutzen.length > 0) && <h3>Verwendung</h3>}
      {wozu.map((w) => <p key={w}>{w}</p>)}
      {nutzen.length > 0 && rezepte(nutzen)}
      {!fuellt && wozu.length === 0 && nutzen.length === 0 && <p className="leise">Derzeit keine Verwendung.</p>}
      {(da > 0 || privat > 0) && (
        <Klappe titel={`Privates Abteil (${zahl(privat)})`} bild="tresor" farbe="gelb" offen={privat > 0}>
          <div className="titelzeile"><span>Lager {zahl(da)}, privat {zahl(privat)}</span><InfoKnopf id="privat" name="Privates Abteil" /></div>
          <Stufenregler name="Umlagern" wert={um} schritt={10} min={1} setze={setUm} />
          <div className="reihe">
            <button disabled={da < 1} onClick={() => lagere(Math.min(um, da))}>Ins private Abteil</button>
            <button disabled={privat < 1} onClick={() => lagere(-Math.min(um, privat))}>Ins Lager</button>
          </div>
        </Klappe>
      )}
      {da > 0 && (
        <Klappe titel="Wegwerfen" bild="kiste" farbe="grau">
          <Stufenregler name="Menge" wert={weg} schritt={10} min={0} setze={(x) => setN(Math.min(x, da))} />
          <button className="breit" disabled={weg <= 0} onClick={() => { rahmen.schliessen(); steuerung.befehl((z) => wirfWeg(z, id, weg)); }}>Endgültig wegwerfen</button>
        </Klappe>
      )}
    </Dialog>
  );
}
