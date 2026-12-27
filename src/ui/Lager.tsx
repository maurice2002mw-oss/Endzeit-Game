import { lagerstand } from '../engine/arbeit';
import { aenderung24h, menge } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Balken, Klappe } from './Bausteine';
import { InfoKnopf, useInfo } from './Infos';
import type { Steuerung } from './steuerung';
import { vorrat, zahl } from './texte';

const KATEGORIEN: Record<string, string> = {
  versorgung: 'Versorgung', rohstoff: 'Rohstoffe', zwischenprodukt: 'Material', munition: 'Munition', waffe_nah: 'Nahkampfwaffen',
  waffe_fern: 'Fernkampfwaffen', wurfwaffe: 'Wurfwaffen', werkzeug: 'Werkzeug', medizin: 'Medizin', einrichtung: 'Einrichtung',
  schutz_kopf: 'Schutz: Kopf', schutz_koerper: 'Schutz: Körper', schutz_haende: 'Schutz: Hände', schutz_fuesse: 'Schutz: Füße',
};

export function Lager({ steuerung, zustand }: { steuerung: Steuerung; zustand: Zustand }) {
  const zeige = useInfo();
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { kg, max } = lagerstand(s, inhalte);
  const da = inhalte.items.filter((i) => menge(s, i.id) >= 1);
  return (
    <>
      <div className="titelzeile"><span>{zahl(kg)} von {zahl(max)} kg belegt</span><InfoKnopf id="lager" name="Lager" /></div>
      <Balken wert={kg / max} warn={kg / max > 0.95} name="Lager" />
      {[...new Set(da.map((i) => i.kategorie))].map((g) => {
        const waren = da.filter((i) => i.kategorie === g);
        return (
          <Klappe key={g} titel={`${KATEGORIEN[g] ?? g.charAt(0).toUpperCase() + g.slice(1)} (${waren.length})`} offen={g === 'versorgung'}>
            <ul className="lager">
              {waren.map((i) => <li key={i.id}><button onClick={() => zeige({ art: 'item', id: i.id })}><span>{i.name}</span><span className="wert"><Aenderung n={aenderung24h(s, zustand.minute, i.id)} /><strong>{vorrat(menge(s, i.id))}</strong></span></button></li>)}
            </ul>
          </Klappe>
        );
      })}
      <ul className="lager"><li><button onClick={() => zeige({ art: 'text', id: 'laschen', stand: `${zahl(s.laschen)} Laschen` })}><span>Laschen in der Kasse</span><strong>{zahl(s.laschen)}</strong></button></li></ul>
    </>
  );
}
