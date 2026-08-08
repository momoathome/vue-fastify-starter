# Vue Fastify Starter

Wiederverwendbares TypeScript-Monorepo mit Vue 3, Vite, Tailwind CSS und PrimeVue im Frontend sowie Fastify, Drizzle ORM und SQLite im Backend. Gemeinsame Zod-Schemas im Shared-Workspace dienen gleichzeitig als Validierung, Serialisierung und OpenAPI-Quelle.

## Enthalten

- **Auth** – E-Mail/Passwort über [better-auth](https://better-auth.com) mit Cookie-Sessions, `requireAuth`-Hook, Login-/Register-Views und Router-Guard.
- **Typsichere Routen** – `fastify-type-provider-zod` leitet Body-, Params- und Response-Typen direkt aus den geteilten Schemas ab.
- **OpenAPI** – automatisch aus denselben Schemas erzeugt, Swagger UI unter `/docs`.
- **Tests** – Vitest mit Fastify `.inject()` gegen eine In-Memory-Datenbank, inklusive Ownership- und Fehlerfällen.
- **Einheitliche Fehler** – jede Fehlerantwort hat die Form `{ error: { code, message, issues? } }`.
- **Env-Validation** – `.env` wird beim Start gegen ein Zod-Schema geprüft; fehlende Werte brechen sofort ab.
- **CI & Docker** – GitHub Actions für `npm run check`, Multi-Stage-Dockerfile und Compose-Setup.

## Neues Projekt starten

1. Dieses Repository auf GitHub über **Settings → General → Template repository** als Vorlage markieren.
2. Über **Use this template** ein neues Repository erzeugen.
3. Repository klonen und einrichten:

```bash
npm install
cp .env.example .env
# AUTH_SECRET setzen (mind. 32 Zeichen):
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
npm run dev
```

Web: `http://localhost:5173` · API: `http://localhost:3000` · API-Doku: `http://localhost:3000/docs`

Optional ein Demo-Konto anlegen (`admin@example.com` / `password`):

```bash
npm run db:seed
```

Nach dem Erstellen sollten Projektname, Beschreibung und der Paket-Scope `@vue-fastify-starter/*` an das neue Projekt angepasst werden.

## Struktur

```text
src/
├── api/
│   ├── src/
│   │   ├── modules/     fachliche Module (routes + service je Ressource)
│   │   ├── plugins/     Fastify-Plugins (Auth, Error-Handler)
│   │   ├── db/          Drizzle-Schema, Verbindung, Seed
│   │   ├── app.ts       komponiert die Anwendung (ohne listen)
│   │   ├── config.ts    Env-Validierung
│   │   └── server.ts    Startpunkt inkl. Migrationen und Shutdown
│   └── test/            Vitest-Suites gegen app.inject()
├── shared/              gemeinsame Zod-Schemas und DTO-Typen
└── web/
    ├── src/lib/         API-Client und Auth-Client
    ├── src/views/       Seiten
    └── src/router.ts    Routing inkl. Auth-Guard
```

Neue Ressourcen folgen dem Muster in `src/api/src/modules/todos`: ein Service mit der Fachlogik, eine Routendatei mit den Schemas, registriert in `app.ts`.

## Befehle

```bash
npm run dev           # API und Web parallel starten
npm run test          # Vitest-Suite der API
npm run check         # Typecheck, ESLint, Prettier, Tests und Production-Build
npm run format        # Dateien mit Prettier formatieren
npm run db:generate   # Migration nach einer Schemaänderung erzeugen
npm run db:migrate    # ausstehende Migrationen manuell anwenden
npm run db:seed       # Demo-Konto und Beispiel-Todos anlegen
npm run db:studio     # Drizzle Studio zum Betrachten der Daten
```

## Umgebungsvariablen

Die API liest die Root-Datei `.env`; alle Werte sind in `.env.example` dokumentiert und werden in `src/api/src/config.ts` validiert. `AUTH_SECRET` ist Pflicht und muss mindestens 32 Zeichen haben. `.env` und lokale SQLite-Dateien werden nicht committed.

## Fehlerformat

Alle Fehler verlassen die API in derselben Form, sodass das Frontend genau einen Pfad braucht:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "issues": [
      {
        "path": "title",
        "message": "Too small: expected string to have >=1 characters"
      }
    ]
  }
}
```

Im Frontend wird daraus eine `ApiError` mit `status`, `code` und `issues` (siehe `src/web/src/lib/api.ts`).

## Datenbankänderungen

Das Drizzle-Schema liegt unter `src/api/src/db/schema.ts`. Nach Änderungen erzeugt `npm run db:generate` eine neue Migration. Migrationen unter `src/api/drizzle` gehören ins Repository und werden beim Start der API automatisch angewendet.

Die Tabellen `user`, `session`, `account` und `verification` werden von better-auth vorgegeben – beim Upgrade der Bibliothek mit deren Schema abgleichen.

> **Hinweis zu `better-sqlite3`:** better-auth unterstützt nur v12. Ohne den `overrides`-Eintrag in der Root-`package.json` löst `npm upgrade` auf v13 auf und entfernt das Paket dann ganz, um den Peer-Range zu erfüllen – die API startet danach mit `Cannot find package 'better-sqlite3'` nicht mehr.

### Wechsel auf PostgreSQL

Der Starter nutzt SQLite, damit er ohne Infrastruktur läuft. Für Postgres sind drei Stellen zu ändern: der Treiber in `src/api/src/db/index.ts` (`drizzle-orm/node-postgres` statt `better-sqlite3`), die Spaltentypen in `schema.ts` (`pgTable` statt `sqliteTable`) und `dialect` in `drizzle.config.ts`. Danach die Migrationen neu generieren.

## Deployment

```bash
docker compose up --build
```

Das Image baut alle Workspaces und startet die API; das Frontend liegt als statisches Bundle in `src/web/dist` und wird üblicherweise von einem Reverse Proxy ausgeliefert. `AUTH_SECRET` und `WEB_ORIGIN` müssen für den produktiven Betrieb gesetzt werden.

## Vor dem ersten Commit

- Projekt- und Paketnamen anpassen.
- README-Beschreibung aktualisieren.
- `.env.example` um projektspezifische Konfiguration ergänzen.
- `npm run check` ausführen.
- `package-lock.json` committen, damit Installationen reproduzierbar bleiben.
