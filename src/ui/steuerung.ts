import type { Inhalte } from '../content/schema';
import { MINUTEN_PRO_TAG } from '../engine/kalender';
import { entscheide, gleicheAb, neuesSpiel, rueckeVor, type GeladenerZustand, type HaltGrund, type Zustand } from '../engine/spiel';
import { entpacke, packe, type Spielstand } from '../save/format';
import { lies, PLAETZE, schreibe, type Platz } from '../save/speicher';
import { Takt } from './takt';
import { dauerText, meldungText } from './texte';

/** Kurz genug, dass die Uhr bis x30 jede Spielminute einzeln zeigt. */
const SCHLAG_MS = 33;
const SICHERN_ALLE_MS = 30_000;

export type PlatzInfo = { platz: Platz; stand: Spielstand | null; fehler: string | null };
export type Ansicht = {
  phase: 'laedt' | 'spiel' | 'ladefehler';
  zustand: Zustand | null;
  laeuft: boolean;
  tempo: number;
  hinweis: string | null;
  fehler: string | null;
};

const text = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Verbindet Spiellogik, Echtzeit und Speicher. Enthält selbst keine Spielregeln. */
export class Steuerung {
  private ansicht: Ansicht;
  private hoerer = new Set<() => void>();
  private takt = new Takt();
  private letzterSchlag = 0;
  private zuletztGesichert = 0;

  constructor(readonly inhalte: Inhalte) {
    this.ansicht = {
      phase: 'laedt', zustand: null, laeuft: false, tempo: inhalte.zeit.startGeschwindigkeit, hinweis: null, fehler: null,
    };
  }

  abonniere = (f: () => void) => {
    this.hoerer.add(f);
    return () => void this.hoerer.delete(f);
  };
  lese = () => this.ansicht;

  private setze(teil: Partial<Ansicht>): void {
    this.ansicht = { ...this.ansicht, ...teil };
    this.hoerer.forEach((f) => f());
  }

  async starte(): Promise<void> {
    try {
      const roh = await lies('auto');
      if (roh === undefined) this.uebernimm(neuesSpiel(this.inhalte, zufaelligerStartwert()));
      else this.uebernimm(entpacke(roh).zustand);
    } catch (e) {
      // Der alte Stand bleibt unangetastet, bis der Spieler selbst entscheidet.
      this.setze({ phase: 'ladefehler', fehler: text(e) });
    }
    setInterval(() => this.schlage(), SCHLAG_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.pausiere();
        void this.sichere();
      }
    });
  }

  private uebernimm(zustand: GeladenerZustand, hinweis: string | null = null): void {
    this.takt.zuruecksetzen();
    this.setze({ phase: 'spiel', zustand: gleicheAb(zustand, this.inhalte), laeuft: false, hinweis, fehler: null });
    void this.sichere();
  }

  /** Einzige Stelle, an der ein weitergerechneter Zustand übernommen wird. */
  private nachVorruecken(alt: Zustand, neu: Zustand, teil: Partial<Ansicht> = {}): void {
    this.setze({ zustand: neu, ...(neu.entscheidung ? { laeuft: false } : {}), ...teil });
    const neuerTag = Math.floor(alt.minute / MINUTEN_PRO_TAG) !== Math.floor(neu.minute / MINUTEN_PRO_TAG);
    if (neuerTag || neu.entscheidung) void this.sichere();
  }

  private schlage(): void {
    const jetzt = performance.now();
    const vergangen = jetzt - this.letzterSchlag;
    this.letzterSchlag = jetzt;
    const { zustand, laeuft, tempo } = this.ansicht;
    if (!zustand || !laeuft) return;
    const minuten = this.takt.schlag(vergangen, tempo * this.inhalte.zeit.minutenProSekunde);
    if (minuten > 0) {
      const { zustand: neu, grund } = rueckeVor(zustand, this.inhalte, zustand.minute + minuten, { haltBeiWarnung: true });
      this.nachVorruecken(zustand, neu, grund === 'ziel' ? {} : { laeuft: false, hinweis: this.haltText(neu, grund) });
    }
    if (jetzt - this.zuletztGesichert > SICHERN_ALLE_MS) void this.sichere();
  }

  weiter(tempo = this.ansicht.tempo): void {
    if (this.ansicht.zustand?.entscheidung || this.ansicht.zustand?.siedlung.verloren) return;
    if (!this.ansicht.laeuft) this.letzterSchlag = performance.now();
    this.setze({ tempo, laeuft: true, hinweis: null });
  }

  pausiere(): void {
    if (this.ansicht.laeuft) this.setze({ laeuft: false });
  }

  /** Text zu einem Halt. Entscheidung und Spielende zeigen einen eigenen Dialog. */
  private haltText(z: Zustand, grund: HaltGrund): string | null {
    const letzte = z.meldungen.at(-1);
    return grund === 'entscheidung' || grund === 'verloren' || !letzte ? null : meldungText(letzte, this.inhalte);
  }

  spuleVor(wohin: { tage: number } | 'ereignis' | 'aufgabe'): void {
    const alt = this.ansicht.zustand;
    if (!alt || alt.entscheidung || alt.siedlung.verloren) return;
    const { vorspulGrenzeTage } = this.inhalte.zeit;
    const ziel = alt.minute + (typeof wohin === 'object' ? wohin.tage : vorspulGrenzeTage) * MINUTEN_PRO_TAG;
    const { zustand, grund } = rueckeVor(alt, this.inhalte, ziel, {
      haltBeiWarnung: true, haltBeiEreignis: wohin === 'ereignis', haltBeiAufgabe: wohin === 'aufgabe',
    });
    const dauer = dauerText(zustand.minute - alt.minute);
    const text = this.haltText(zustand, grund);
    this.nachVorruecken(alt, zustand, {
      laeuft: false,
      hinweis: grund !== 'ziel' ? `${dauer} vergangen.${text ? ` ${text}` : ''}`
        : typeof wohin === 'object' ? `${dauer} vorgespult.` : `${dauer} vergangen, nichts davon ist passiert.`,
    });
  }

  /** Führt einen Befehl des Spielers aus und sichert danach. */
  befehl(tun: (z: Zustand, inhalte: Inhalte) => Zustand): void {
    const { zustand } = this.ansicht;
    if (!zustand || zustand.siedlung.verloren) return;
    try {
      this.setze({ zustand: tun(zustand, this.inhalte) });
      void this.sichere();
    } catch (e) {
      this.setze({ hinweis: text(e) });
    }
  }

  entscheide(aktion: string): void {
    const { zustand } = this.ansicht;
    if (!zustand) return;
    this.setze({ zustand: entscheide(zustand, this.inhalte, aktion), hinweis: null });
    void this.sichere();
  }

  neu(startwert = zufaelligerStartwert()): void {
    this.uebernimm(neuesSpiel(this.inhalte, startwert), 'Neues Spiel begonnen.');
  }

  schliesseHinweis(): void {
    this.setze({ hinweis: null });
  }

  /** Schreibt den automatischen Platz oder einen eigenen. Meldet, ob es geklappt hat. */
  async sichere(platz: Platz = 'auto'): Promise<boolean> {
    const { zustand } = this.ansicht;
    if (!zustand) return false;
    if (platz === 'auto') this.zuletztGesichert = performance.now();
    try {
      await schreibe(platz, packe(zustand, new Date()));
      return true;
    } catch {
      this.setze({ hinweis: 'Speichern fehlgeschlagen. Sichere deinen Stand unter „Mehr“ als Datei.' });
      return false;
    }
  }

  lade(stand: Spielstand): void {
    this.uebernimm(stand.zustand, 'Spielstand geladen.');
  }

  async plaetze(): Promise<PlatzInfo[]> {
    return Promise.all(
      PLAETZE.map(async (platz) => {
        try {
          const roh = await lies(platz);
          return { platz, stand: roh === undefined ? null : entpacke(roh), fehler: null };
        } catch (e) {
          return { platz, stand: null, fehler: text(e) };
        }
      }),
    );
  }

  exportiere(): void {
    const { zustand } = this.ansicht;
    if (zustand) alsDatei(packe(zustand, new Date()));
  }

  /** Sichert auch einen Stand, der sich nicht mehr laden lässt. */
  async exportiereRohdaten(): Promise<void> {
    try {
      alsDatei(await lies('auto'));
    } catch (e) {
      this.setze({ fehler: text(e) });
    }
  }
}

function zufaelligerStartwert(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

function alsDatei(daten: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(daten)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `endzeit-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
