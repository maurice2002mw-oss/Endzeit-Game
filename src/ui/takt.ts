/**
 * Rechnet echte Zeit in ganze Spielminuten um. Bruchteile werden bis zum nächsten Schlag
 * aufgehoben und gelangen nie in die Spiellogik. Nach langen Aussetzern (Handy gesperrt)
 * zählt höchstens eine Sekunde, damit nichts ohne den Spieler passiert.
 */
export class Takt {
  private rest = 0;

  schlag(echteMs: number, minutenProSekunde: number): number {
    this.rest += (Math.min(Math.max(echteMs, 0), 1000) / 1000) * minutenProSekunde;
    // Kleiner Zuschlag gegen Rundungsfehler beim Aufsummieren
    const ganze = Math.floor(this.rest + 1e-9);
    this.rest = Math.max(0, this.rest - ganze);
    return ganze;
  }

  zuruecksetzen(): void {
    this.rest = 0;
  }
}
