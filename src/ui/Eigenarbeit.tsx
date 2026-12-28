import { useState } from 'react';
import type { Eintrag } from '../content/schema';
import { arbeitstempo, eigenarbeitHindernis } from '../engine/arbeit';
import { beendeEigenarbeit, beginneEigenarbeit } from '../engine/befehle';
import { item, rezept, type Ablage } from '../engine/siedlung';
import type { Zustand } from '../engine/spiel';
import { Abschnitt, Balken, Stufenregler, Wahl } from './Bausteine';
import { Dialog } from './Dialog';
import { InfoKnopf, RezeptInfo, useInfo } from './Infos';
import { Pixel, warenbild } from './Pixel';
import type { Steuerung } from './steuerung';
import { hindernisText, mengenText, rezeptName, zahl } from './texte';

type Props = { steuerung: Steuerung; zustand: Zustand };
export const ABLAGEN = [['privat', 'Privates Abteil'], ['lager', 'Allgemeines Lager']] as const;

/** Was der Anführer gerade an seinem Platz tut. */
export function eigenarbeitText({ inhalte }: Steuerung, z: Zustand): string {
  const s = z.siedlung;
  const p = s.personen.find((x) => x.anfuehrer);
  if (p?.taetigkeit === 'eigenarbeit') return `Arbeitet, noch ${zahl(p.energie)} Energie`;
  if (s.eigenarbeit?.ruht) return `Schläft sich aus, Energie ${zahl(p?.energie ?? 0)}`;
  const h = eigenarbeitHindernis(s, inhalte);
  return h ? hindernisText(h, inhalte) : p?.taetigkeit === 'frei' ? 'Fängt gleich an' : 'Gerade nicht möglich';
}

/** Der eigene Arbeitsplatz des Anführers in einem Gebäude. */
export function Anfuehrerplatz({ steuerung, zustand, platz }: Props & { platz: number }) {
  const zeige = useInfo();
  const [neu, setNeu] = useState(false);
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const p = s.personen.find((x) => x.anfuehrer);
  const e = s.eigenarbeit;
  const hier = e?.platz === platz;
  const r = hier ? rezept(inhalte, e.rezept) : null;
  return (
    <Abschnitt titel="Anführerplatz" bild="stern" farbe="gelb" rechts={<InfoKnopf id="anfuehrerplatz" name="Anführerplatz" />}>
      {hier && r ? (
        <>
          <button className="textknopf mitbild" onClick={() => zeige({ art: 'rezept', id: r.id })}><Pixel bild={warenbild(item(inhalte, r.ergebnis))} /><strong>{rezeptName(r.id, inhalte)}</strong></button>
          <small>{e.menge > 0 ? `${zahl(e.erledigt)} von ${zahl(e.menge)} fertig` : `${zahl(e.erledigt)} fertig, läuft weiter`}, kommt ins {e.ablage === 'privat' ? 'private Abteil' : 'allgemeine Lager'}</small>
          <Balken wert={e.rest === null ? 0 : 1 - e.rest / r.arbeitsstunden} name="Fortschritt" />
          <small>{p?.name}: {eigenarbeitText(steuerung, zustand)}</small>
          <div className="reihe"><button onClick={() => setNeu(true)}>Etwas anderes</button><button onClick={() => steuerung.befehl((z, i) => beendeEigenarbeit(z, i))}>Beenden</button></div>
        </>
      ) : (
        <>
          <p className="leise">{e ? `${p?.name} arbeitet gerade auf Bauplatz ${e.platz + 1}.` : 'Frei. Der Anführer kann hier selbst etwas herstellen.'}</p>
          <button className="breit" onClick={() => setNeu(true)}>{e ? 'Hierher wechseln' : 'Selbst herstellen'}</button>
        </>
      )}
      {neu && <Herstellen steuerung={steuerung} zustand={zustand} platz={platz} zu={() => setNeu(false)} />}
    </Abschnitt>
  );
}

function Herstellen({ steuerung, zustand, platz, zu }: Props & { platz: number; zu: () => void }) {
  const { inhalte } = steuerung;
  const s = zustand.siedlung;
  const b = s.bauplaetze[platz]!;
  const [r, setR] = useState<Eintrag<'rezepte'> | null>(null);
  const [art, setArt] = useState<'menge' | 'dauer'>('menge');
  const [anzahl, setAnzahl] = useState(1);
  const [ablage, setAblage] = useState<Ablage>('privat');
  const p = s.personen.find((x) => x.anfuehrer);
  const t = inhalte.taetigkeiten.find((x) => x.gebaeude === b.art);
  if (!r) return <Rezeptwahl steuerung={steuerung} station={b.art} stufe={b.stufe} zu={zu} waehle={(x) => { setR(x); setAnzahl(x.menge); }} />;
  const tempo = p && t ? arbeitstempo(p, t, inhalte) * inhalte.regeln.bau.stufen[b.stufe - 1]!.leistung : 1;
  return (
    <Dialog titel={rezeptName(r.id, inhalte)} bild={<Pixel bild={warenbild(item(inhalte, r.ergebnis))} />} farbe="gelb" schliessen={() => setR(null)} ganzZu={zu}>
      <RezeptInfo steuerung={steuerung} zustand={zustand} id={r.id} />
      <Wahl name="Wie lange" wert={art} werte={[['menge', 'Feste Menge'], ['dauer', 'Ohne Ende']]} waehle={setArt} />
      {art === 'menge' && <><Stufenregler name="Menge" wert={anzahl} schritt={r.menge} min={r.menge} setze={setAnzahl} /><small>Dauert etwa {zahl(((anzahl / r.menge) * r.arbeitsstunden) / tempo, 1)} Stunden reine Arbeit.</small></>}
      <h3>Wohin damit?</h3>
      <Wahl name="Ablage" wert={ablage} werte={ABLAGEN} waehle={setAblage} />
      <button className="haupt" onClick={() => { zu(); steuerung.befehl((z, i) => beginneEigenarbeit(z, i, platz, r.id, art === 'menge' ? anzahl : 0, ablage)); }}>Anfangen</button>
    </Dialog>
  );
}

/** Liste aller Rezepte einer Station. */
export function Rezeptwahl({ steuerung, station, stufe, zu, waehle }: { steuerung: Steuerung; station: string; stufe: number; zu: () => void; waehle: (r: Eintrag<'rezepte'>) => void }) {
  const { inhalte } = steuerung;
  return (
    <Dialog titel="Was soll hergestellt werden?" bild={<Pixel bild="zettel" />} farbe="orange" schliessen={zu}>
      {inhalte.rezepte.filter((x) => x.station === station && !x.forschung && x.groesse <= inhalte.regeln.bau.maxStufe).map((x) => (
        <button key={x.id} className="sorte rezept" disabled={x.groesse > stufe} onClick={() => waehle(x)}>
          <Pixel bild={warenbild(item(inhalte, x.ergebnis))} />
          <span>{rezeptName(x.id, inhalte)}<small>{mengenText(x.zutaten, inhalte)} → {mengenText({ [x.ergebnis]: x.menge }, inhalte)}{x.groesse > stufe && `, braucht Stufe ${x.groesse}`}</small></span>
        </button>
      ))}
    </Dialog>
  );
}
