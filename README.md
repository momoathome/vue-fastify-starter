# Vue Fastify Starter

Wiederverwendbares TypeScript-Monorepo mit Vue 3, Vite, Tailwind CSS und PrimeVue im Frontend sowie Fastify, Drizzle ORM und SQLite im Backend. Gemeinsame Zod-DTOs liegen im Shared-Workspace.

## Neues Projekt starten

1. Dieses Repository auf GitHub über **Settings → General → Template repository** als Vorlage markieren.
2. Über **Use this template** ein neues Repository erzeugen.
3. Repository klonen und Abhängigkeiten installieren:

```bash
npm install
cp .env.example .env
npm run dev
```

Web: `http://localhost:5173` · API: `http://localhost:3000`

Nach dem Erstellen sollten Projektname, Beschreibung und der Paket-Scope `@vue-fastify-starter/*` an das neue Projekt angepasst werden.

## Struktur

```text
src/
├── api/      Fastify, Drizzle ORM und SQLite
├── shared/   gemeinsame Zod-Schemas und DTO-Typen
└── web/      Vue, Vite, Tailwind CSS und PrimeVue
```

`npm install` im Root installiert die Abhängigkeiten aller Workspaces. Die Root-Skripte koordinieren die einzelnen Pakete.

## Befehle

```bash
npm run dev           # API und Web parallel starten
npm run check         # Typecheck, ESLint, Prettier und Production-Build
npm run format        # Dateien mit Prettier formatieren
npm run db:generate   # Migration nach einer Schemaänderung erzeugen
npm run db:migrate    # ausstehende Migrationen manuell anwenden
```

## Umgebungsvariablen

Die API liest die Root-Datei `.env`. Alle verfügbaren Werte sind in `.env.example` dokumentiert. `.env` und lokale SQLite-Dateien werden nicht committed.

## Datenbankänderungen

Das Drizzle-Schema liegt unter `src/api/src/db/schema.ts`. Nach Änderungen wird mit `npm run db:generate` eine neue Migration erzeugt. Migrationen unter `src/api/drizzle` gehören ins Repository und werden beim Start der API automatisch angewendet.

## Vor dem ersten Commit

- Projekt- und Paketnamen anpassen.
- README-Beschreibung aktualisieren.
- `.env.example` um projektspezifische Konfiguration ergänzen.
- `npm run check` ausführen.
- `package-lock.json` committen, damit Installationen reproduzierbar bleiben.
