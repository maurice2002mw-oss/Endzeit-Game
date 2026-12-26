/** Einfacher Zugriff auf IndexedDB. Die Plätze enthalten ungeprüfte Daten, siehe format.ts. */
export const PLAETZE = ['auto', 'platz1', 'platz2', 'platz3'] as const;
export type Platz = (typeof PLAETZE)[number];

const LAGER = 'spielstaende';
let verbindung: Promise<IDBDatabase> | null = null;

function oeffne(): Promise<IDBDatabase> {
  verbindung ??= new Promise<IDBDatabase>((ok, fehler) => {
    const anfrage = indexedDB.open('endzeit', 1);
    anfrage.onupgradeneeded = () => anfrage.result.createObjectStore(LAGER);
    anfrage.onsuccess = () => {
      // Das Handy darf die Verbindung jederzeit schließen, dann wird sie neu geöffnet.
      anfrage.result.onclose = () => (verbindung = null);
      ok(anfrage.result);
    };
    anfrage.onerror = () => fehler(anfrage.error);
  }).catch((e) => {
    verbindung = null;
    throw e;
  });
  return verbindung;
}

export async function schreibe(platz: Platz, daten: unknown): Promise<void> {
  const db = await oeffne();
  await new Promise<void>((ok, fehler) => {
    const t = db.transaction(LAGER, 'readwrite');
    t.objectStore(LAGER).put(daten, platz);
    t.oncomplete = () => ok();
    t.onerror = t.onabort = () => fehler(t.error);
  });
}

export async function lies(platz: Platz): Promise<unknown> {
  const db = await oeffne();
  return new Promise((ok, fehler) => {
    const a = db.transaction(LAGER).objectStore(LAGER).get(platz);
    a.onsuccess = () => ok(a.result);
    a.onerror = () => fehler(a.error);
  });
}
