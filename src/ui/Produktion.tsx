import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { auftragHindernis, lagerstand } from '../engine/arbeit';
import { gibAuftrag, isstFrueher, loescheAuftrag, wirfWeg, ziehAuftragVor } from '../engine/befehle';
import { fuellwert, gebaeude, item, menge, rezept, type Auftrag } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Balken, Stufenregler, Wahl } from './Bausteine';
import { Dialog } from './Dialog';
import type { Steuerung } from './steuerung';
import { hindernisText, mengenText, rezeptName, vorrat, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
const ARTEN = [['vorrat', 'Vorrat halten'], ['menge', 'Einmal'], ['dauer', 'Dauernd']] as const;
const KATEGORIEN: Record<string, string> = {
  versorgung: 'Versorgung', rohstoff: 'Rohstoffe', zwischenprodukt: 'Material', munition: 'Munition', waffe_nah: 'Nahkampfwaffen',
  waffe_fern: 'Fernkampfwaffen', wurfwaffe: 'Wurfwaffen', werkzeug: 'Werkzeug', medizin: 'Medizin', einrichtung: 'Einrichtung',
  schutz_kopf: 'Schutz: Kopf', schutz_koerper: 'Schutz: Körper', schutz_haende: 'Schutz: Hände', schutz_fuesse: 'Schutz: Füße',
};

export function Produktion({ steuerung, zustand }: Props) {
  const [neu, setNeu] = useState<string | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const stationen = inhalte.taetigkeiten.flatMap((t) => (t.gebaeude && inhalte.rezepte.some((r) => r.station === t.gebaeude) ? [t.gebaeude] : []));
  return (
    <>
      {stationen.map((station) => {
        const auftraege = s.auftraege.filter((a) => rezept(inhalte, a.rezept).station === station);
        const steht = s.bauplaetze.some((b) => b?.art === station && b.stufe > 0);
        return (
          <section key={station}>
            <h2>{gebaeude(inhalte, station).name}</h2>
            {!steht && <p className="leise">Steht noch nicht. Baue das Gebäude im Bereich „Basis“. Aufträge kannst du schon geben.</p>}
            {steht && auftraege.length === 0 && <p className="fehler">Kein Auftrag. Hier wird nichts hergestellt.</p>}
            {auftraege.map((a, i) => <Zeile key={a.nr} steuerung={steuerung} zustand={zustand} a={a} erster={i === 0} />)}
            <button onClick={() => setNeu(station)}>Neuer Auftrag</button>
          </section>
        );
      })}
      <Lager steuerung={steuerung} zustand={zustand} />
      {neu && <AuftragDialog steuerung={steuerung} zustand={zustand} station={neu} zu={() => setNeu(null)} />}
    </>
  );
}

function Zeile({ steuerung, zustand, a, erster }: Props & { a: Auftrag; erster: boolean }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const r = rezept(inhalte, a.rezept);
  const werk = s.bauplaetze.find((b) => b?.werk?.auftrag === a.nr)?.werk;
  const h = auftragHindernis(a, s, inhalte);
  const name = rezeptName(a.rezept, inhalte);
  const ziel = a.art === 'dauer' ? 'dauernd' : a.art === 'menge' ? `${a.erledigt} von ${a.menge} fertig` : `${vorrat(menge(s, r.ergebnis))} von ${a.menge} auf Lager`;
  return (
    <div className="platz">
      <div>
        <strong>{name}</strong>
        <small>{ziel}</small>
        {werk ? <Balken wert={1 - werk.rest / r.arbeitsstunden} name="Fortschritt" />
          : <small className={h && h.art !== 'erfuellt' ? 'fehler' : ''}>{h ? hindernisText(h, inhalte) : 'Wartet auf eine freie Person.'}</small>}
      </div>
      {!erster && <button aria-label={`${name} vorziehen`} onClick={() => steuerung.befehl((z, i) => ziehAuftragVor(z, i, a.nr))}>↑</button>}
      <button aria-label={`${name} löschen`} onClick={() => steuerung.befehl((z) => loescheAuftrag(z, a.nr))}>✕</button>
    </div>
  );
}

function AuftragDialog({ steuerung, zustand, station, zu }: Props & { station: string; zu: () => void }) {
  const [r, setR] = useState<Eintrag<'rezepte'> | null>(null);
  const [art, setArt] = useState<Auftrag['art']>('vorrat');
  const [anzahl, setAnzahl] = useState(0);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const stufe = Math.max(1, ...s.bauplaetze.map((b) => (b?.art === station ? b.stufe : 0)));

  if (r) {
    return (
      <Dialog titel={rezeptName(r.id, inhalte)} schliessen={() => setR(null)} abbrechen="Zurück">
        <p>{mengenText(r.zutaten, inhalte)} ergeben {mengenText({ [r.ergebnis]: r.menge }, inhalte)}.</p>
        <Wahl name="Art des Auftrags" wert={art} werte={ARTEN} waehle={setArt} />
        {art !== 'dauer' && <Stufenregler name="Menge" wert={anzahl} schritt={Math.max(r.menge, 5)} min={r.menge} setze={setAnzahl} />}
        <small>{art === 'vorrat' ? 'Es wird nachproduziert, sobald weniger auf Lager ist.' : art === 'menge' ? 'Danach endet der Auftrag.' : 'Läuft, solange Zutaten da sind.'}</small>
        <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => gibAuftrag(z, i, r.id, art, anzahl)); }}>Auftrag geben</button>
      </Dialog>
    );
  }
  return (
    <Dialog titel="Was soll hergestellt werden?" schliessen={zu}>
      {inhalte.rezepte.filter((x) => x.station === station && !x.forschung && x.groesse <= inhalte.regeln.bau.maxStufe).map((x) => (
        <button key={x.id} className="sorte" disabled={x.groesse > stufe} onClick={() => { setR(x); setAnzahl(Math.max(x.menge, 10)); }}>
          {rezeptName(x.id, inhalte)}
          <small>{mengenText(x.zutaten, inhalte)} → {mengenText({ [x.ergebnis]: x.menge }, inhalte)}{x.groesse > stufe && `, braucht Stufe ${x.groesse}`}</small>
        </button>
      ))}
    </Dialog>
  );
}

function Lager({ steuerung, zustand }: Props) {
  const [offen, setOffen] = useState<string | null>(null);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const { kg, max } = lagerstand(s, inhalte);
  const da = inhalte.items.filter((i) => menge(s, i.id) >= 1);
  const gruppen = [...new Set(da.map((i) => i.kategorie))];
  const fuellung = (id: string) => {
    const n = fuellwert(inhalte, id, 'nahrung');
    const w = fuellwert(inhalte, id, 'wasser');
    return w > 0 && id !== 'wasser' ? `füllt ${zahl(menge(s, id) * w, 1)} Wasser` : n > 0 && w === 0 && id !== 'nahrung' ? `füllt ${zahl(menge(s, id) * n)} Nahrung` : null;
  };
  return (
    <section>
      <h2>Lager</h2>
      <p><Balken wert={kg / max} warn={kg / max > 0.95} name="Lager" /> {zahl(kg)} von {zahl(max)} kg, {zahl(s.laschen)} Laschen in der Kasse</p>
      {gruppen.map((g) => (
        <div key={g}>
          <h3>{KATEGORIEN[g] ?? g.charAt(0).toUpperCase() + g.slice(1)}</h3>
          <ul className="lager">
            {da.filter((i) => i.kategorie === g).map((i) => (
              <li key={i.id}><button onClick={() => setOffen(i.id)}><span>{i.name}{fuellung(i.id) && <small> ({fuellung(i.id)})</small>}</span><strong>{vorrat(menge(s, i.id))}</strong></button></li>
            ))}
          </ul>
        </div>
      ))}
      <h3>Was wird zuerst gegessen?</h3>
      {s.essen.map((id, n) => (
        <div className="platz" key={id}>
          <div>{n + 1}. {item(inhalte, id).name}</div>
          {n > 0 && <button aria-label={`${item(inhalte, id).name} früher essen`} onClick={() => steuerung.befehl((z) => isstFrueher(z, id))}>↑</button>}
        </div>
      ))}
      {offen && <ItemDialog steuerung={steuerung} zustand={zustand} id={offen} zu={() => setOffen(null)} />}
    </section>
  );
}

function ItemDialog({ steuerung, zustand, id, zu }: Props & { id: string; zu: () => void }) {
  const { inhalte } = steuerung;
  const i = item(inhalte, id);
  const da = Math.floor(menge(zustand.siedlung, id));
  const [n, setN] = useState(Math.min(10, da));
  const verderb = inhalte.regeln.verderbProTag[id];
  return (
    <Dialog titel={i.name} schliessen={zu} abbrechen="Schließen">
      <p>{zahl(da)} auf Lager, zusammen {zahl(da * i.gewicht_kg, 1)} kg.{verderb !== undefined && ` Davon verderben ${zahl(verderb * 100, 1)} % am Tag.`}</p>
      <h3>Wegwerfen, um Platz zu schaffen</h3>
      <Stufenregler name="Menge" wert={Math.min(n, da)} schritt={10} min={0} setze={(x) => setN(Math.min(x, da))} />
      <button disabled={Math.min(n, da) <= 0} onClick={() => { zu(); steuerung.befehl((z) => wirfWeg(z, id, Math.min(n, da))); }}>Endgültig wegwerfen</button>
    </Dialog>
  );
}
