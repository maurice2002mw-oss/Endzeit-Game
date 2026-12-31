import { z } from 'zod';
import { BEREICHE } from './bausteine';

// Bausteine für Zellen
const text = z.string().min(1);
const zahl = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, 'keine Zahl')
  .transform(Number);
const nichtNegativ = zahl.refine((n) => n >= 0, 'darf nicht negativ sein');
const ganz = nichtNegativ.refine((n) => Number.isInteger(n), 'muss eine ganze Zahl sein');
const liste = z.string().transform((s) => (s === '' ? [] : s.split('|').map((t) => t.trim())));
const optional = z.string().transform((s) => (s === '' ? null : s));

/** `holz=30|bretter=40` */
const mengen = liste.transform((teile, ctx) => {
  const ergebnis: Record<string, number> = {};
  for (const teil of teile) {
    const [id, menge, ...rest] = teil.split('=');
    const n = Number(menge);
    if (!id || !menge || rest.length > 0 || !(n > 0)) {
      ctx.addIssue({ code: 'custom', message: `ungültige Mengenangabe „${teil}“` });
    } else if (id in ergebnis) {
      ctx.addIssue({ code: 'custom', message: `„${id}“ doppelt angegeben` });
    } else ergebnis[id] = n;
  }
  return ergebnis;
});

/** `schaden=12|munition=pfeil`: Zahlen werden Zahlen, alles andere bleibt Text. */
const werte = liste.transform((teile, ctx) => {
  const ergebnis: Record<string, number | string> = {};
  for (const teil of teile) {
    const [name, wert, ...rest] = teil.split('=');
    if (!name || !wert || rest.length > 0) {
      ctx.addIssue({ code: 'custom', message: `ungültige Wertangabe „${teil}“` });
    } else ergebnis[name] = /^-?\d+(\.\d+)?$/.test(wert) ? Number(wert) : wert;
  }
  return ergebnis;
});

const spanne = z
  .string()
  .regex(/^\d+(-\d+)?$/, 'keine Spanne wie „2-5“')
  .transform((s) => {
    const [min, max] = s.split('-').map(Number);
    return { min: min!, max: max ?? min! };
  })
  .refine((s) => s.min <= s.max, 'Spanne verkehrt herum');

/** `8-12|13-17` */
const uhrzeiten = liste.transform((teile, ctx) => teile.map((teil): [number, number] => {
  const [von, bis] = teil.split('-').map(Number);
  if (!/^\d+-\d+$/.test(teil) || von! > 23 || bis! > 24 || von === bis) ctx.addIssue({ code: 'custom', message: `ungültige Uhrzeit „${teil}“` });
  return [von!, bis!];
}));

/**
 * Eine Tabelle je Dateiname. Spalten mit Beschreibungen in Satzform (funktion, wirkung,
 * besonderheit, bedingung ...) sind bewusst Text. Sie werden in der jeweils zuständigen
 * Etappe durch feste Wirkungsbausteine ergänzt.
 */
export const tabellen = {
  items: z.strictObject({
    id: text, name: text, kategorie: text, gewicht_kg: nichtNegativ, gebiet: ganz, preis: nichtNegativ, werte,
  }),
  rezepte: z.strictObject({
    ergebnis: text, menge: ganz, zutaten: mengen, station: text, groesse: ganz,
    arbeitsstunden: nichtNegativ, strom_kwh: nichtNegativ, wasser_l: nichtNegativ, forschung: optional,
    /** Kennung des Rezepts. `name` nur, wenn es anders heißt als das Ergebnis. */
    id: text, name: optional,
  }),
  gebaeude: z.strictObject({
    id: text, name: text, gruppe: text, bereich: z.enum(BEREICHE), kosten_stufe1: mengen, kw: nichtNegativ, arbeitsplaetze: ganz,
    haupt: optional, neben: liste, funktion: text, forschung: optional,
    /** Ausgewertete Leistung: `name=100` gilt je Stufe mal Leistung, `name=6/9/12/16/20` nennt jede Stufe einzeln. */
    werte,
  }),
  anbau: z.strictObject({
    id: text, name: text, nahrung_m2: nichtNegativ, tage: nichtNegativ, wasser_m2: nichtNegativ,
  }),
  taetigkeiten: z.strictObject({
    id: text, name: text, art: z.enum(['station', 'bauen', 'sammeln', 'feier']), gebaeude: optional,
    belastung: z.enum(['leicht', 'mittel', 'schwer']), haupt: optional, neben: liste, ertrag_h: mengen,
    prioritaet: ganz.refine((n) => n <= 3, 'höchstens 3'),
    draussen: z.enum(['ja', 'nein']).transform((s) => s === 'ja'),
    /** Bei dringenden Aufträgen werden Leute nur von unwichtiger Arbeit abgezogen. */
    wichtig: z.enum(['ja', 'nein']).transform((s) => s === 'ja'),
  }),
  /** Uhrzeiten als Spannen ganzer Stunden, `21-1` geht über Mitternacht. Die erste Schicht ist der Standard. */
  schichten: z.strictObject({ id: text, name: text, arbeit: uhrzeiten, schlaf: uhrzeiten }),
  /** `bedingung` ist einer der festen Bausteine aus engine/pinnwand.ts, mit `:` und Angaben. */
  pinnwand: z.strictObject({
    id: text, art: z.enum(['aufgabe', 'wunsch']), bedingung: text, titel: text, text, bereich: z.enum(['basis', 'einwohner', 'stationen', 'lager']),
  }),
  infos: z.strictObject({ id: text, name: text, text }),
  /** Erzählende Texte zu Waren, Gebäuden und Rezepten, `id` ist deren Kennung. Alle anderen Texte im Spiel sind sachlich und knapp. */
  beschreibungen: z.strictObject({ id: text, text }),
  /** Wie dringend ein Auftrag ist, von unten nach oben immer dringender. Die erste Zeile ist der Standard. */
  dringlichkeit: z.strictObject({
    id: text, name: text, ueberstunden: nichtNegativ, helfer: ganz, unfall_h: nichtNegativ, moral_h: nichtNegativ, frei_h: nichtNegativ,
    zieht_ab: z.enum(['ja', 'nein']).transform((s) => s === 'ja'), text,
  }),
  /** taeglich: Durchschnitt der Woche, einmalig: je Vorfall, punkte: der Vorfall bringt seine Punkte selbst mit */
  moralgruende: z.strictObject({ id: text, name: text, art: z.enum(['taeglich', 'einmalig', 'punkte']), wert: zahl }),
  /** jahreszeit 0 = immer. speisen gilt je Person. */
  anlaesse: z.strictObject({ id: text, name: text, jahreszeit: ganz, moral: nichtNegativ, speisen: mengen, text }),
  aufwand: z.strictObject({ id: text, name: text, punkte: nichtNegativ, stunden: nichtNegativ, material: mengen, speisen: nichtNegativ, gebaeude: optional }),
  belohnungen: z.strictObject({ id: text, name: text, art: z.enum(['faehigkeit', 'schwung', 'laschen', 'waren']), wert: nichtNegativ, waren: mengen, text }),
  aktionen: z.strictObject({
    id: text, name: text, art: z.enum(['essen', 'ruhetag', 'lernen']), abstand_tage: ganz, moral: nichtNegativ, energie: nichtNegativ, wert: nichtNegativ, kosten: mengen, text,
  }),
  startleute: z.strictObject({
    id: text, name: text, alter: ganz, anfuehrer: z.enum(['ja', 'nein']).transform((s) => s === 'ja'),
    verbrauch: nichtNegativ, faehigkeiten: mengen,
    /** Steckbrief, `aussehen` siehe ui/Pixel.tsx */
    frueher: text, geschichte: text, aussehen: mengen,
  }),
  /** Was sich verschönern lässt. Wo es liegt, steht im Lageplan des Gebiets. */
  zier: z.strictObject({ id: text, name: text, text }),
  /**
   * Ausbaustufen dazu. Mehrere Zeilen mit derselben Stufe sind eine Auswahl, erlaubt nur ganz am Ende.
   * `ertrag` fällt beim Aufräumen an. `werte` wirken wie bei Gebäuden, z. B. `lager_kg` oder `betten`.
   */
  zierstufen: z.strictObject({
    id: text, zier: text, stufe: ganz, name: text, material: mengen, ertrag: mengen, stunden: nichtNegativ, schoenheit: nichtNegativ, werte,
  }),
  forschung: z.strictObject({
    id: text, name: text, zweig: text, gebiet: ganz, punkte: ganz, voraussetzungen: liste, wirkung: text,
  }),
  gegner: z.strictObject({
    id: text, name: text, gruppe: text, gebiet: ganz, gesundheit: ganz, schaden: nichtNegativ,
    praezision: nichtNegativ, angriff_s: nichtNegativ, reichweite_m: z.union([z.literal('fern'), nichtNegativ]),
    schutz: nichtNegativ, gruppengroesse: spanne, besonderheit: z.string(),
  }),
  orte: z.strictObject({
    id: text, name: text, grundrisse: ganz, felder_max: ganz, lage: text, raeume_spezifisch: liste,
  }),
  ereignisse: z.strictObject({
    id: text, name: text, typ: z.enum(['A', 'B', 'C']), bedingung: z.string(), aktionen: liste,
    moegliche_folgen: z.string(),
  }),
  skills_anfuehrer: z.strictObject({
    faehigkeit: text, stufe: ganz, name: text,
    raenge: z.union([z.literal('endlos'), ganz]), wirkung: text,
  }),
  testereignisse: z.strictObject({
    id: text, name: text, text, abstand_min_h: ganz, abstand_max_h: ganz,
    unterbricht: z.enum(['ja', 'nein']).transform((s) => s === 'ja'), aktionen: liste,
  }),
} as const;

export type Tabelle = keyof typeof tabellen;
/** `herkunft` ist der Inhaltsordner, aus dem ein Eintrag stammt. */
export type Eintrag<T extends Tabelle> = z.output<(typeof tabellen)[T]> & { herkunft: string };

const positiv = z.number().positive();
const stunde = z.number().int().min(0).max(23);
export const zeitSchema = z
  .strictObject({
    minutenProSekunde: positiv,
    geschwindigkeiten: z.array(positiv).min(1),
    startGeschwindigkeit: positiv,
    startStunde: stunde,
    tagAbStunde: stunde,
    nachtAbStunde: stunde,
    tageProJahreszeit: positiv.int(),
    jahreszeiten: z.array(z.string().min(1)).min(1),
    vorspulTage: z.array(positiv.int()).min(1),
    /** So weit wird höchstens nach dem nächsten Ereignis gesucht. */
    vorspulGrenzeTage: positiv.int(),
    maxMeldungen: positiv.int(),
  })
  .refine((z) => z.geschwindigkeiten.includes(z.startGeschwindigkeit), 'startGeschwindigkeit fehlt in geschwindigkeiten')
  .refine((z) => z.tagAbStunde < z.nachtAbStunde, 'Tag muss vor der Nacht beginnen');
export type Zeitregeln = z.output<typeof zeitSchema>;

const anteil = z.number().min(0).max(1);
const jeBelastung = z.strictObject({ leicht: positiv, mittel: positiv, schwer: positiv });
const jeVorrat = z.strictObject({ nahrung: positiv, wasser: positiv });
const mengenJson = z.record(z.string(), positiv);

/** Zahlen für Versorgung, Arbeit und Bau. Alles Startwerte fürs Balancing. */
export const regelnSchema = z.strictObject({
  schrittMinuten: positiv.int(),
  bedarf: z.strictObject({
    nahrungProTag: positiv, wasserProTag: positiv, tageBisLeer: jeVorrat, tageBisTod: jeVorrat,
    essenAb: z.number().min(0).max(99), belastung: jeBelastung, heilungProTag: positiv,
  }),
  essen: z.array(z.string()).min(1),
  trinken: z.array(z.string()).min(1),
  verderbProTag: z.record(z.string(), anteil),
  energie: z.strictObject({
    proArbeitsstunde: jeBelastung, schlafProStunde: positiv, faktorOhneBett: anteil, muedeUnter: z.number(), tempoMuede: anteil,
  }),
  gesundheit: z.strictObject({ schwachUnter: z.number(), tempoSchwach: anteil, bettlaegerigUnter: z.number() }),
  anfuehrerAusfallTage: positiv,
  /** Arbeitsstunden, auf die sich Tagesleistungen von Feld und Brunnen beziehen */
  schichtStunden: positiv,
  tempoNachtsDraussen: anteil,
  /** Wählbare Rationen als Anteil des Bedarfs, 1 = satt */
  rationen: z.array(anteil).min(1),
  bonus: z.strictObject({ haupt: positiv, neben: positiv }),
  bau: z.strictObject({
    maxLeute: positiv.int(), teamExponent: anteil, tempoImAusbau: anteil,
    abrissGrund: anteil, abrissProHandwerk: anteil, abrissMax: anteil,
    maxStufe: positiv.int(), verfuegbar: z.array(z.string()), hauptgebaeude: z.string(),
    stufen: z.array(z.strictObject({
      leistung: positiv, material: positiv, arbeitsstunden: positiv, bauplaetze: positiv.int(), einwohner: z.number().int().min(0),
    })).min(1),
  }),
  jahreszeiten: z.array(z.strictObject({
    wachstum: z.number().min(0), ernte: positiv, wasserbedarf: positiv, regenanteil: anteil,
  })),
  ueberstundenAbEnergie: z.number().min(0),
  anfuehrerWeiterAbEnergie: z.number().min(1).max(100),
  unfall: z.strictObject({ schadenMin: positiv.int(), schadenMax: positiv.int() }),
  moral: z.strictObject({
    start: z.number(), grund: z.number(), anteilProWoche: anteil, wocheTage: positiv.int(),
    tempo: z.array(z.strictObject({ unter: z.number(), faktor: anteil })),
    gehtUnter: z.number(), gehtNachWochen: positiv.int(), maxBerichte: positiv.int(), schwungTempo: positiv, hungerUnter: z.number(),
  }),
  feier: z.strictObject({
    abstandTage: positiv.int(), stunde, maxHelfer: positiv.int(),
    vorbereitung: z.array(z.strictObject({ tage: positiv.int(), punkte: z.number().min(0), arbeit: positiv })).min(1),
    /** Aufsteigend nach `ab`. `belohnung` 0 = keine, sonst Faktor auf den Wert der Belohnung. */
    noten: z.array(z.strictObject({ ab: z.number().min(0), name: z.string(), moral: z.number(), belohnung: z.number().min(0) })).min(1),
  }),
  /** Schönheit hebt Moral und Festpunkte, jeweils bis zur Obergrenze. */
  verschoenerung: z.strictObject({ moralJePunkt: positiv, moralMax: positiv, festJePunkt: positiv, festMax: positiv }),
  hoechsteFaehigkeit: positiv.int(),
  lagerFreiBeimSammeln: anteil,
  warnungTage: jeVorrat,
  maxBerichte: positiv.int(),
});
export type Regeln = z.output<typeof regelnSchema>;

export const startSchema = z.strictObject({
  vorrat: mengenJson, laschen: z.number().min(0), gebaeude: z.array(z.string()), trinkwasserZiel: z.number().min(0),
});
export type Startzustand = z.output<typeof startSchema>;

const mass = z.number().int().nonnegative();
const punkt = z.tuple([mass, mass]);
/** `lage`: oben = Streifen nördlich des Zauns, hof = im Zaun, unten = ab dem unteren Zaun. `ort`: links, oben, Breite, Höhe. */
const zierort = z.strictObject({
  id: text, art: text, name: text.optional(), lage: z.enum(['oben', 'hof', 'unten']), ort: z.tuple([z.number().int(), z.number().int(), mass, mass]),
});
export type Zierort = z.output<typeof zierort>;
/**
 * Lageplan der Basis in Bildpunkten, 160 breit. `plaetze` sind die Mitten der Bauplätze, `hauptwege` senkrechte Wege.
 * `bereiche` nennt je Bauplatz einen Bereich, `frei` oder ein bestimmtes Gebäude.
 */
export const gelaendeSchema = z.strictObject({
  hauptwege: z.array(mass).min(1), feuerstelle: punkt, plaetze: z.array(punkt).min(1), bereiche: z.array(text), zier: z.array(zierort),
});
export type Gelaende = z.output<typeof gelaendeSchema>;
/** Ohne eigenes `gelaende` gilt der Lageplan des ersten Gebiets. */
export const gebietSchema = z.strictObject({ nr: z.number().int().positive(), name: z.string().min(1), gelaende: gelaendeSchema.optional() });
export type Gebiet = z.output<typeof gebietSchema> & { ordner: string };

export type Inhalte = { [T in Tabelle]: Eintrag<T>[] } & { zeit: Zeitregeln; regeln: Regeln; start: Startzustand; gebiete: Gebiet[] };
