# Life hub

Übersichts-App für meine Einzel-Apps. Jede App bleibt eigenständig, der Hub ist der Startbildschirm: Kacheln mit Sprungmarken in die Apps und Tageszahlen, die er direkt aus den Apps liest.

Live: https://skircheis-dot.github.io/lifehub/

## Wie der Zugriff funktioniert

Alle Apps laufen unter `skircheis-dot.github.io`. Damit teilen sie sich den Browser-Speicher, und der Hub kann auf demselben Gerät lesen, was die Apps gespeichert haben. Er liest nur, er schreibt nichts.

| App | Speicher-Schlüssel | Was der Hub zeigt |
|---|---|---|
| Promillerechner | `promillerechner` | Gramm pro Woche (4 Wochen), letzter Abend |
| Resteverwerter | `rv-diary`, `rv1` | kcal heute, offene Einkaufsliste |
| Trainingsplan | `trainingsplan_v1` | Einheiten diese Woche |

Neue App: einen Eintrag in `APPS` in `index.html` ergänzen.

## Geplant

Querverbindungen zwischen den Apps (Essen → Promille, Getränke-kcal → Ernährungstagebuch, Training → Kalorienbudget).

## Änderungen

**0.7.0 (30.12.2026)** Optionaler Import von Apple-Health-Exporten (Simple Health Export CSV): Schritte, Schlaf, Ruhepuls, HRV, Gewicht, Workouts in Zahlen und Briefing. Bleibt lokal im Browser.

**0.7.0 (Branch health-import, 30.12.2026)** Optionaler Apple-Health-Import in health.js (ohne externe Skripte, nur Tageswerte lokal unter lifehub_health). Fix: Promillerechner-Zeiten in Minuten, Trainingsplan lokaler Tag, kein Wochenziel.

**0.6.0 (22.12.2026)** Design wie Promillerechner 1.3.15: flache Abschnitte, Leiste unten mit 4 Reitern, Rahmen-Erkennung für die Claude-App (nur Optik)

**0.5.0 (19.12.2026)** iOS-Design nach Vorlage (wie Promillerechner), nur Optik

**0.4.0 (18.12.2026)** Briefing „Heute“ und „Diese Woche“ aus allen Apps (Essen, Trinken, Wochenplan, Alkohol, Training, Gewicht)

**0.3.0 (18.12.2026)** Einstellungen ganz unten mit „Alle Daten löschen“ (nur dieses Gerät, mit Sicherheitsabfrage)

**0.2.0 (18.12.2026)** Ampel je App (grün, gelb, rot) aus den Daten auf dem Gerät

**0.1.0 (17.12.2026)** Erste Konzeptfassung
