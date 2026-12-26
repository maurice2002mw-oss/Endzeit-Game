# So startest du

1. In der Claude-App den Bereich **Code** öffnen und eine neue Sitzung beginnen.
2. Das Projekt `Endzeit-Game` und den Modus **Plan** auswählen.
3. Diesen Text einfügen:

> Lies CLAUDE.md und BAUPLAN.md vollständig, danach docs/01, docs/02 und docs/12. Prüfe das Konzept auf Widersprüche, die Etappe 1 betreffen, und stelle mir höchstens fünf Fragen dazu. Zeige mir dann einen kurzen Plan für Etappe 1. Baue erst, wenn ich ihn freigebe, und nur Etappe 1. Erkläre mir am Ende in einfachen Worten, wie ich sie auf meinem Handy teste.

**Für jede weitere Etappe:**

> Etappe [Nummer] aus BAUPLAN.md. Lies STAND.md und die dort genannten Konzeptdateien, zeige mir einen kurzen Plan und warte auf meine Freigabe.

**Wenn dir beim Spielen etwas nicht gefällt:**

> Beim Testen ist mir aufgefallen: [Beschreibung]. Erkläre mir, woran es liegt, schlage eine Lösung vor und passe nach meiner Freigabe Code, Daten und Konzept an.

**Tipps**

- Pro Etappe eine neue Sitzung beginnen.
- Nach jeder fertigen und getesteten Etappe den Stand in den Hauptzweig übernehmen lassen („Übernimm die Etappe nach main“). Sonst fehlt sie in der nächsten Sitzung.
- Neue Ideen zuerst in das Konzept schreiben lassen, dann bauen.
