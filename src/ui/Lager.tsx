import { lagerstand } from '../engine/arbeit';
import { menge } from '../engine/siedlung';
import { proTag } from '../engine/prognose';
import type { Zustand } from '../engine/spiel';
import { Aenderung, Balken, Klappe } from './Bausteine';
import { InfoKnopf, useInfo } from './Infos';
import { kategoriebild, Pixel, warenbild } from './Pixel';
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
  const privat = inhalte.items.filter((i) => (s.privat[i.id] ?? 0) >= 1);
  return (
    <>
      <div className="titelzeile"><span>{zahl(kg)} von {zahl(max)} kg belegt</span><InfoKnopf id="lager" name="Lager" /></div>
      <Balken wert={kg / max} warn={kg / max > 0.95} name="Lager" />
      <Klappe titel={`Privates Abteil (${privat.length})`} bild="tresor" farbe="gelb" offen={privat.length > 0}>
        <div className="titelzeile"><span className="leise">{privat.length > 0 ? 'Nur für dich. Antippen zum Umlagern.' : 'Leer. Tippe auf eine Ware, um sie hierher zu legen.'}</span><InfoKnopf id="privat" name="Privates Abteil" /></div>
        <div className="kacheln">
          {privat.map((i) => <button key={i.id} className="kachel" onClick={() => zeige({ art: 'item', id: i.id })}><Pixel bild={warenbild(i)} /><span>{i.name}<strong>{vorrat(s.privat[i.id]!)}</strong></span></button>)}
        </div>
      </Klappe>
      {[...new Set(da.map((i) => i.kategorie))].map((g) => {
        const waren = da.filter((i) => i.kategorie === g);
        return (
          <Klappe key={g} titel={`${KATEGORIEN[g] ?? g.charAt(0).toUpperCase() + g.slice(1)} (${waren.length})`} bild={kategoriebild(g)} farbe={g === 'versorgung' ? 'orange' : 'braun'} offen={g === 'versorgung'}>
            <div className="kacheln">
              {waren.map((i) => (
                <button key={i.id} className="kachel" onClick={() => zeige({ art: 'item', id: i.id })}>
                  <Pixel bild={warenbild(i)} /><span>{i.name}<strong>{vorrat(menge(s, i.id))} <Aenderung n={proTag(s, inhalte, zustand.minute, i.id)} /></strong></span>
                </button>
              ))}
            </div>
          </Klappe>
        );
      })}
      <ul className="lager"><li><button onClick={() => zeige({ art: 'text', id: 'laschen', stand: `${zahl(s.laschen)} Laschen` })}><span className="mitbild"><Pixel bild="lasche" />Laschen in der Kasse</span><strong>{zahl(s.laschen)}</strong></button></li></ul>
    </>
  );
}
