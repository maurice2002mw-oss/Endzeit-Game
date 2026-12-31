import { useState, type ReactNode } from 'react';
import { anforderung, arbeitstempo, tempoTeile } from '../engine/arbeit';
import { item, rezept } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { BauwerkDialog } from './Basis';
import { Dialog, type Rahmen } from './Dialog';
import { gelaende } from '../engine/zier';
import { ZierDialog } from './Zier';
import { InfoKontext, ItemInfo, RezeptInfo, type Thema } from './Infos';
import { TaetigkeitDialog } from './Arbeit';
import { MoralDialog } from './Moral';
import { PersonDialog } from './Person';
import { faehigkeitsbild, Pixel, taetigkeitsbild, warenbild, type Bildname } from './Pixel';
import type { Steuerung } from './steuerung';
import { faehigkeitName, rezeptName, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
const HOECHSTENS = 12;
const schluessel = (t: Thema) => (t.art === 'platz' ? [t.art, t.platz] : [t.art, t.id]);

/** Alle Fenster, die sich von überall und ineinander öffnen lassen. „Zurück“ führt immer eins zurück. */
export function Fenster({ steuerung, zustand, children }: Props & { children: ReactNode }) {
  const [stapel, setStapel] = useState<Thema[]>([]);
  // Was es nicht mehr gibt, etwa ein abgerissenes Haus, verschwindet von selbst.
  const offen = stapel.filter((t) => gibtEs(t, steuerung, zustand));
  return (
    <InfoKontext value={(t) => setStapel((s) => [...s, t].slice(-HOECHSTENS))}>
      {children}
      {/* Alle bleiben offen, damit nach „Zurück“ noch dasselbe aufgeklappt ist. */}
      {offen.map((thema, i) => (
        <Inhalt key={`${i}${JSON.stringify(schluessel(thema))}`} steuerung={steuerung} zustand={zustand} thema={thema} schliessen={() => setStapel(offen.slice(0, i))} />
      ))}
    </InfoKontext>
  );
}

function gibtEs(t: Thema, { inhalte }: Steuerung, z: Zustand): boolean {
  switch (t.art) {
    case 'person': case 'moral': case 'tempo': return z.siedlung.personen.some((p) => p.id === t.id);
    case 'platz': return z.siedlung.bauplaetze[t.platz] != null;
    case 'zier': return gelaende(inhalte, z.gebiet).zier.some((o) => o.id === t.id);
    case 'item': return inhalte.items.some((i) => i.id === t.id);
    case 'rezept': return inhalte.rezepte.some((r) => r.id === t.id);
    case 'taetigkeit': return inhalte.taetigkeiten.some((x) => x.id === t.id);
    case 'text': return true;
  }
}

function Inhalt({ steuerung, zustand, thema, schliessen }: Props & { thema: Thema } & Rahmen) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const welt = { steuerung, zustand };
  const rahmen = { schliessen };
  switch (thema.art) {
    case 'item': return <ItemInfo {...welt} id={thema.id} rahmen={rahmen} />;
    case 'person': return <PersonDialog {...welt} p={s.personen.find((p) => p.id === thema.id)!} rahmen={rahmen} />;
    case 'moral': return <MoralDialog {...welt} p={s.personen.find((p) => p.id === thema.id)!} rahmen={rahmen} />;
    case 'taetigkeit': return <TaetigkeitDialog {...welt} t={inhalte.taetigkeiten.find((t) => t.id === thema.id)!} rahmen={rahmen} />;
    case 'platz': return <BauwerkDialog {...welt} platz={thema.platz} b={s.bauplaetze[thema.platz]!} rahmen={rahmen} />;
    case 'zier': return <ZierDialog {...welt} id={thema.id} rahmen={rahmen} />;
    case 'rezept': return <Dialog titel={rezeptName(thema.id, inhalte)} bild={<Pixel bild={warenbild(item(inhalte, rezept(inhalte, thema.id).ergebnis))} />} farbe="orange" {...rahmen}><RezeptInfo {...welt} id={thema.id} ausfuehrlich /></Dialog>;
    case 'tempo': return <TempoInfo {...welt} person={thema.id} taetigkeit={thema.taetigkeit} rahmen={rahmen} />;
    case 'text': {
      const info = inhalte.infos.find((i) => i.id === thema.id);
      return (
        <Dialog titel={info?.name ?? 'Info'} bild={<Pixel bild={infobild(thema.id)} />} {...rahmen}>
          {thema.stand && <p className="gross">{thema.stand}</p>}
          <p>{info?.text ?? 'Keine Erklärung vorhanden.'}</p>
          {thema.zeilen && <table className="tabelle"><tbody>{thema.zeilen.map(([was, n]) => <tr key={was}><td>{was}</td><td>{n}</td></tr>)}</tbody></table>}
        </Dialog>
      );
    }
  }
}

const INFOBILDER: Record<string, Bildname> = {
  nahrung_wert: 'nahrung', wasser_wert: 'wasser', prioritaet: 'regler', hoechstens: 'person', schicht: 'uhr', feste_aufgabe: 'person', essensregeln: 'gericht',
  pinnwand: 'zettel', lager: 'kiste', laschen: 'lasche', bauen: 'bau', bereiche: 'haus', verschoenern: 'pinsel', verderb: 'uhr',
  moral: 'moral', dringlichkeit: 'uhr', privat: 'tresor', anfuehrerplatz: 'stern', feste: 'feier',
};
const infobild = (id: string) => INFOBILDER[id] ?? faehigkeitsbild(id);

/** Rechnet vor, wie das Arbeitstempo zustande kommt. */
function TempoInfo({ steuerung, zustand, person, taetigkeit, rahmen }: Props & { person: string; taetigkeit: string; rahmen: Rahmen }) {
  const { inhalte } = steuerung;
  const p = zustand.siedlung.personen.find((x) => x.id === person)!;
  const t = inhalte.taetigkeiten.find((x) => x.id === taetigkeit)!;
  const teile = tempoTeile(p, t, inhalte);
  const { haupt } = anforderung(t, inhalte);
  return (
    <Dialog titel={`${p.name}: ${t.name}`} bild={<Pixel bild={taetigkeitsbild(t.id)} />} farbe="gruen" {...rahmen}>
      <p className="gross">Tempo {zahl(arbeitstempo(p, t, inhalte) * 100)} %</p>
      <table className="tabelle">
        <tbody>
          <tr><td>Grundtempo</td><td>100 %</td></tr>
          {teile.zuschlaege.map((x) => <tr key={x.id}><td><Pixel bild={faehigkeitsbild(x.id)} /> {faehigkeitName(x.id)}, Stufe {zahl(x.stufe, 2)}{x.id === haupt && ' (Hauptfähigkeit)'}</td><td className={x.plus > 0 ? 'plus' : 'null'}>+{zahl(x.plus * 100)} %</td></tr>)}
          {teile.muede < 1 && <tr><td>Müde</td><td className="minus">× {zahl(teile.muede * 100)} %</td></tr>}
          {teile.moral < 1 && <tr><td>Niedrige Moral</td><td className="minus">× {zahl(teile.moral * 100)} %</td></tr>}
          {teile.schwung > 1 && <tr><td>Arbeitsschub</td><td className="plus">× {zahl(teile.schwung * 100)} %</td></tr>}
          {teile.schwach < 1 && <tr><td>Geschwächt</td><td className="minus">× {zahl(teile.schwach * 100)} %</td></tr>}
        </tbody>
      </table>
      {t.draussen && <small>Nachts im Freien: × {zahl(inhalte.regeln.tempoNachtsDraussen * 100)} %.</small>}
    </Dialog>
  );
}
