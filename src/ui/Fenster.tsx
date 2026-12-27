import { useState, type ReactNode } from 'react';
import { anforderung, arbeitstempo, tempoTeile } from '../engine/arbeit';
import type { Zustand } from '../engine/spiel';
import { BauwerkDialog } from './Basis';
import { Dialog, type Rahmen } from './Dialog';
import { InfoKontext, ItemInfo, RezeptInfo, type Thema } from './Infos';
import { PersonDialog, TaetigkeitDialog } from './Leute';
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
  const zu = () => setStapel(offen.slice(0, -1));
  return (
    <InfoKontext value={(t) => setStapel((s) => [...s, t].slice(-HOECHSTENS))}>
      {children}
      {/* Alle bleiben offen, damit nach „Zurück“ noch dasselbe aufgeklappt ist. */}
      {offen.map((thema, i) => (
        <Inhalt key={`${i}${JSON.stringify(schluessel(thema))}`} steuerung={steuerung} zustand={zustand} thema={thema} zu={zu} abbrechen={i > 0 ? 'Zurück' : 'Schließen'}
          alleZu={i > 0 ? () => setStapel([]) : undefined} />
      ))}
    </InfoKontext>
  );
}

function gibtEs(t: Thema, { inhalte }: Steuerung, z: Zustand): boolean {
  switch (t.art) {
    case 'person': case 'tempo': return z.siedlung.personen.some((p) => p.id === t.id);
    case 'platz': return z.siedlung.bauplaetze[t.platz] != null;
    case 'item': return inhalte.items.some((i) => i.id === t.id);
    case 'rezept': return inhalte.rezepte.some((r) => r.id === t.id);
    case 'taetigkeit': return inhalte.taetigkeiten.some((x) => x.id === t.id);
    case 'text': return true;
  }
}

function Inhalt({ steuerung, zustand, thema, ...fenster }: Props & { thema: Thema; zu: () => void; abbrechen: string; alleZu?: () => void }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const welt = { steuerung, zustand };
  const rahmen = { schliessen: fenster.zu, abbrechen: fenster.abbrechen, alleZu: fenster.alleZu };
  switch (thema.art) {
    case 'item': return <ItemInfo {...welt} id={thema.id} rahmen={rahmen} />;
    case 'person': return <PersonDialog {...welt} p={s.personen.find((p) => p.id === thema.id)!} rahmen={rahmen} />;
    case 'taetigkeit': return <TaetigkeitDialog {...welt} t={inhalte.taetigkeiten.find((t) => t.id === thema.id)!} rahmen={rahmen} />;
    case 'platz': return <BauwerkDialog {...welt} platz={thema.platz} b={s.bauplaetze[thema.platz]!} rahmen={rahmen} />;
    case 'rezept': return <Dialog titel={rezeptName(thema.id, inhalte)} {...rahmen}><RezeptInfo {...welt} id={thema.id} ausfuehrlich /></Dialog>;
    case 'tempo': return <TempoInfo {...welt} person={thema.id} taetigkeit={thema.taetigkeit} rahmen={rahmen} />;
    case 'text': {
      const info = inhalte.infos.find((i) => i.id === thema.id);
      return (
        <Dialog titel={info?.name ?? 'Info'} {...rahmen}>
          {thema.stand && <p className="gross">{thema.stand}</p>}
          <p>{info?.text ?? 'Dazu gibt es noch keine Erklärung.'}</p>
          {thema.zeilen && <table className="tabelle"><tbody>{thema.zeilen.map(([was, n]) => <tr key={was}><td>{was}</td><td>{n}</td></tr>)}</tbody></table>}
        </Dialog>
      );
    }
  }
}

/** Rechnet vor, wie das Arbeitstempo zustande kommt. */
function TempoInfo({ steuerung, zustand, person, taetigkeit, rahmen }: Props & { person: string; taetigkeit: string; rahmen: Rahmen }) {
  const { inhalte } = steuerung;
  const p = zustand.siedlung.personen.find((x) => x.id === person)!;
  const t = inhalte.taetigkeiten.find((x) => x.id === taetigkeit)!;
  const teile = tempoTeile(p, t, inhalte);
  const { haupt } = anforderung(t, inhalte);
  return (
    <Dialog titel={`${p.name}: ${t.name}`} {...rahmen}>
      <p className="gross">Tempo {zahl(arbeitstempo(p, t, inhalte) * 100)} %</p>
      <table className="tabelle">
        <tbody>
          <tr><td>Grundtempo</td><td>100 %</td></tr>
          {teile.zuschlaege.map((x) => <tr key={x.id}><td>{faehigkeitName(x.id)}, Stufe {x.stufe}{x.id === haupt && ' (wichtigste)'}</td><td className={x.plus > 0 ? 'plus' : 'null'}>+{zahl(x.plus * 100)} %</td></tr>)}
          {teile.muede < 1 && <tr><td>Müde</td><td className="minus">× {zahl(teile.muede * 100)} %</td></tr>}
          {teile.schwach < 1 && <tr><td>Geschwächt</td><td className="minus">× {zahl(teile.schwach * 100)} %</td></tr>}
        </tbody>
      </table>
      {t.draussen && <small>Nachts im Freien sind es nur {zahl(inhalte.regeln.tempoNachtsDraussen * 100)} % davon.</small>}
    </Dialog>
  );
}
