import { useState } from 'react';
import { moralziel, wirkungen } from '../engine/moral';
import { type Mengen, type Person, type Wochenbericht } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Aenderung, Balken, type Farbe } from './Bausteine';
import { Dialog, type Rahmen } from './Dialog';
import { InfoKnopf, useInfo } from './Infos';
import { Personenzeile } from './Personenzeile';
import { Pixel } from './Pixel';
import type { Steuerung } from './steuerung';
import { zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };

export const moralfarbe = (n: number): Farbe => (n < 40 ? 'rot' : n < 60 ? 'gelb' : 'gruen');
const STIMMUNG: [number, string][] = [[80, 'begeistert'], [60, 'zufrieden'], [40, 'geht so'], [20, 'unzufrieden'], [0, 'will gehen']];
export const stimmungsText = (n: number) => STIMMUNG.find(([ab]) => n >= ab)![1];
const tageBis = (minute: number, woche: number) => woche - (Math.floor(minute / 1440) % woche);

/** Gründe mit ihrer Wirkung, die stärksten zuerst. */
function Gruende({ steuerung, gruende }: { steuerung: Steuerung; gruende: Mengen }) {
  const { inhalte } = steuerung;
  const liste = Object.entries(gruende).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  return (
    <table className="tabelle"><tbody>
      <tr><td>Ausgangswert</td><td>{inhalte.regeln.moral.grund}</td></tr>
      {liste.map(([id, n]) => <tr key={id}><td>{inhalte.moralgruende.find((g) => g.id === id)?.name ?? id}</td><td><Aenderung n={n} stellen={1} /></td></tr>)}
    </tbody></table>
  );
}

/** Warum die Moral einer Person steigt oder sinkt. */
export function MoralDialog({ steuerung, zustand, p, rahmen }: Props & { p: Person; rahmen: Rahmen }) {
  const { inhalte } = steuerung;
  const { moral } = inhalte.regeln;
  const ziel = moralziel(p, inhalte);
  const erwartet = p.moral + (ziel - p.moral) * moral.anteilProWoche;
  const letzter = zustand.siedlung.wochen.at(-1);
  const alt = letzter?.personen.find((x) => x.id === p.id);
  const ueber = inhalte.dringlichkeit.flatMap((d) => (p.woche[`ueberstunden:${d.id}`] ? [`${zahl(p.woche[`ueberstunden:${d.id}`]!, 1)} Std. ${d.name.toLowerCase()}`] : []));
  return (
    <Dialog titel={`Moral von ${p.name}`} bild={<Pixel bild="moral" />} farbe="rot" {...rahmen}>
      <div className="kennzahlen">
        <div><small>Moral</small><strong>{zahl(p.moral)}</strong></div>
        <div><small>Nächster Bericht</small><strong>{zahl(erwartet)}</strong></div>
        <div><small>In</small><strong>{tageBis(zustand.minute, moral.wocheTage)} {tageBis(zustand.minute, moral.wocheTage) === 1 ? 'Tag' : 'Tagen'}</strong></div>
      </div>
      <Balken wert={p.moral / 100} name="Moral" farbe={moralfarbe(p.moral)} />
      <Abschnitt titel="Diese Woche bisher" bild="moral" farbe="gruen" rechts={<InfoKnopf id="moral" name="Moral" />}>
        <Gruende steuerung={steuerung} gruende={Object.fromEntries(wirkungen(p, inhalte).map((w) => [w.grund.id, w.punkte]))} />
        <p className="leise">Ziel {zahl(ziel)}. Die Moral geht {moral.anteilProWoche === 0.5 ? 'die Hälfte' : `${zahl(moral.anteilProWoche * 100)} %`} des Wegs dorthin.</p>
        {ueber.length > 0 && <small>Überstunden: {ueber.join(', ')}</small>}
      </Abschnitt>
      <Abschnitt titel="Wirkung" bild="tempo" farbe="gelb">
        <table className="tabelle"><tbody>
          {[...moral.tempo].sort((a, b) => b.unter - a.unter).map((x) => <tr key={x.unter}><td>Moral unter {x.unter}</td><td>{zahl(x.faktor * 100)} % Tempo</td></tr>)}
          {!p.anfuehrer && <tr><td>{moral.gehtNachWochen} Berichte unter {moral.gehtUnter}</td><td>verlässt die Siedlung</td></tr>}
        </tbody></table>
        {p.tief > 0 && !p.anfuehrer && <p className="fehler">Schon {p.tief} {p.tief === 1 ? 'Bericht' : 'Berichte'} unter {moral.gehtUnter}!</p>}
        {p.schwung > 0 && <p className="plus">Frischer Schwung: noch {p.schwung} Tage {zahl((moral.schwungTempo - 1) * 100)} % schneller.</p>}
      </Abschnitt>
      {alt && <Abschnitt titel="Letzte Woche" bild="uhr" farbe="grau"><p>{zahl(alt.alt)} → {zahl(alt.neu)}</p><Gruende steuerung={steuerung} gruende={alt.gruende} /></Abschnitt>}
    </Dialog>
  );
}

/** Die Wochenberichte zum Durchblättern. */
export function Wochenberichte({ steuerung, zustand }: Props) {
  const zeige = useInfo();
  const [zurueck, setZurueck] = useState(0);
  const { wochen, personen } = zustand.siedlung;
  const { wocheTage } = steuerung.inhalte.regeln.moral;
  const b: Wochenbericht | undefined = wochen.at(-1 - zurueck);
  if (!b) return <p className="leise">Der erste Wochenbericht kommt in {tageBis(zustand.minute, wocheTage)} Tagen.</p>;
  return (
    <>
      <p className="leise">Tag {b.tag - wocheTage + 1} bis {b.tag}</p>
      <div>
        {b.personen.map((x) => {
          const da = personen.find((p) => p.id === x.id);
          const stark = Object.entries(x.gruende).sort((a, c) => Math.abs(c[1]) - Math.abs(a[1])).slice(0, 2).map(([id]) => steuerung.inhalte.moralgruende.find((g) => g.id === id)?.name).filter(Boolean).join(', ');
          const wert = <>{zahl(x.neu)} <Aenderung n={x.neu - x.alt} /></>;
          return da
            ? <Personenzeile key={x.id} p={da} inhalte={steuerung.inhalte} text={stark} rechts={wert} tippe={() => zeige({ art: 'moral', id: x.id })} />
            : <div key={x.id} className="personenzeile"><span><strong>{x.name}</strong><small>{x.gegangen ? 'hat die Siedlung verlassen' : 'ist nicht mehr da'}</small></span><strong className="wert">{wert}</strong></div>;
        })}
      </div>
      {wochen.length > 1 && <div className="reihe">
        <button disabled={zurueck >= wochen.length - 1} onClick={() => setZurueck(zurueck + 1)}>Woche davor</button>
        <button disabled={zurueck === 0} onClick={() => setZurueck(zurueck - 1)}>Woche danach</button>
      </div>}
    </>
  );
}
