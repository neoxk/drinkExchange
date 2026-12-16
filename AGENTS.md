# AGENTS.md – DrinkExchange

Navodila za kodirne agente. DrinkExchange je spletna »borza pijač« za bar: cena pijače se ob prodaji
takoj zviša, brez prodaje pa se ohlaja proti osnovni ceni. Vloge: gost (javni cenik), natakar
(naročila), upravitelj (ponudba, uporabniki, pregledi). Jezik uporabniškega vmesnika, dokumentacije,
komentarjev in commitov je **slovenščina**; imena v kodi so v angleščini.

## Ukazi

Predpogoji: Node.js 20.19+, npm, Docker. Baza (PostgreSQL 17) teče na `localhost:5434`.

```bash
docker compose up -d                 # baza drinkexchange + drinkexchange_test

# backend (http://localhost:3000)
cd backend
npm install
npx prisma migrate dev               # samo z dovoljenjem uporabnika (glej Omejitve)
npm run seed                         # vzorčne pijače
npm run dev                          # tsx watch
npm run lint                         # ESLint
npm run typecheck                    # tsc --noEmit
npm test                             # Vitest + Supertest na bazi drinkexchange_test (.env.test)
npx vitest run test/orders.test.ts   # en testni modul

# frontend (http://localhost:5173, /api se preusmeri na backend)
cd frontend
npm install
npm run dev
npm run lint
npm run build                        # tsc --noEmit + vite build
```

`backend/.env` ustvari uporabnik sam (`cp .env.example .env`); agent ga ne bere in ne ureja.
Če so porti zasedeni: `PORT=3010 npm run dev` (backend) in `API_URL=http://localhost:3010 npm run dev -- --port 5180`
(frontend). Strežnike v ozadju ustavi po PID (`pgrep -f` → `kill <pid>`), ne s `pkill -f`, ki ujame tudi lastno lupino.
Delaj samo v tem repozitoriju; sosednji projekti na disku niso vzorec – vzorci so navedeni v skillih.

## Struktura

```text
backend/
  prisma/schema.prisma      # podatkovni model (snake_case v bazi prek @map)
  prisma/migrations/        # SQL migracije – ne urejaj brez potrditve
  src/app.ts                # Express aplikacija, registracija routerjev pod /api
  src/routes/*.ts           # HTTP sloj: zod validacija vhoda, avtorizacija, klic servisa
  src/services/*.ts         # poslovna logika in Prisma poizvedbe, vračajo DTO
  src/pricing/              # cenovno pravilo (calculate.ts), dvig ob prodaji (market.ts), opravilo (job.ts)
  src/middleware/           # auth (requireAuth, requireRole), csrf, error handler
  src/lib/                  # HttpError, money (Decimal → "0.00"), validacija, gesla
  test/*.test.ts            # integracijski testi prek Supertest; helpers.ts za podatke in prijavo
frontend/
  src/App.tsx               # vse poti (react-router), RequireRole za zaščitene strani
  src/pages/*Page.tsx       # ena stran = ena komponenta
  src/components/           # ponovno uporabne komponente
  src/lib/api.ts            # fetch ovoj (CSRF žeton, ApiError, formatEur)
  src/lib/types.ts          # tipi DTO-jev iz API-ja
docs/                       # zasnova, model, arhitektura, uporabniške zgodbe, ADR, specifikacije
.claude/                    # nastavitve, hooki in skilli za agenta
```

## Dokumentacija – kdaj jo prebrati

| Kdaj | Kaj |
|---|---|
| Pred delom na novi funkcionalnosti | `docs/05-uporabniske-zgodbe.md` (zgodba in kriteriji), `docs/02-funkcionalnosti-in-obseg.md` (vloge, pravila) |
| Pred spremembo modela ali poizvedb | `docs/03-podatkovni-model.md`, `backend/prisma/schema.prisma` |
| Pred spremembo arhitekture ali cenovnega pravila | `docs/04-arhitektura-in-tehnoloski-sklad.md`, `docs/adr/` (veljavni so ADR s statusom »sprejeto«) |
| Pred delom na UI | `docs/06-wireframes.md` |
| Pri razvoju po specifikaciji | `docs/specs/NNN-ime/` (`spec.md` → `plan.md` → `tasks.md`), skill `specifikacija` |

## Konvencije

- **TypeScript povsod**, ESM (`import ... from "./x.js"` v backendu – s končnico `.js`).
- **Backend sloji:** route validira vhod z `zod` (`schema.parse` – napaka postane 400), preveri vlogo z
  `requireAuth` + `requireRole(...)`, nato kliče funkcijo iz `services/`. Poslovna logika in Prisma
  sta samo v servisih. Napake meči kot `HttpError` (`notFound`, `badRequest`, `new HttpError(409, ...)`).
- **Denar:** v bazi `Decimal(10,2)`, v kodi `Money` (Prisma Decimal), v JSON niz z dvema decimalkama
  prek `money()`. Nikoli ne računaj cen s `number`.
- **Čas:** v bazi `timestamptz`, v JSON ISO niz (`toISOString()`).
- **Poimenovanje:** datoteke v backendu `kebab-case.ts`, React strani `PascalCasePage.tsx`,
  funkcije in spremenljivke `camelCase`, tabele in stolpci v bazi `snake_case`.
  Poti v frontendu so slovenske (`/upravljanje/narocila`), API poti angleške (`/api/orders`).
- **Sporočila za uporabnika** (napake API, besedila v UI) so v slovenščini.
- **Komentarji:** kratki, v slovenščini, razložijo *zakaj*. JSDoc `/** ... */` nad izvoženimi funkcijami servisov.
- **Testi:** `describe`/`it` opisi v slovenščini, vsak `describe` ima `beforeEach(resetDb)`, podatke
  pripravi s `createDrink`/`createUser`, prijavo z `loginAs`. Pokrij uspeh, 400, 401, 403 in 404.
- **Frontend:** podatki prek `api<T>()`, napake prikaži s `FieldErrors`, zneske s `formatEur`.
  Tipe odgovorov dodaj v `lib/types.ts`. Stili v `styles.css` (obstoječi razredi `card`, `table-wrap`, `num`, `muted`).
- **Commiti:** Conventional Commits v slovenščini (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `ci:`),
  z oznako zgodbe ali issueja, npr. `feat: API za najbolj prodajane pijače (US-10)`.
- **Veje in PR:** nikoli neposredno na `main`; veja `feat/…`, `fix/…`, `docs/…`, `chore/…`, PR v `main`
  z `Closes #N`. Cevovod `.github/workflows/ci.yml` mora biti zelen.

## Pred oddajo spremembe (obvezno)

Agent sam zažene in popravi, dokler vse ne uspe:

```bash
cd backend && npm run lint && npm run typecheck && npm test
cd frontend && npm run lint && npm run build
```

Če test pade zaradi nedosegljive baze, zaženi `docker compose up -d` in poskusi znova. Ne izklapljaj
testov (`it.skip`), ne dodajaj `eslint-disable` in ne zmanjšuj preverjanj, da bi bil cevovod zelen.
Nova funkcionalnost ali popravek napake dobi test.

## Omejitve – samo z izrecno potrditvijo uporabnika

- `backend/prisma/migrations/**` in `backend/prisma/schema.prisma` (migracije so nespremenljive;
  nova migracija samo prek `npx prisma migrate dev --name ...` po dogovoru).
- `.github/workflows/**` (cevovod CI).
- `docker-compose.yml`, `docker/`, `backend/.env.example`, `backend/.env.test` (konfiguracija okolja).
- `.claude/settings.json`, `.claude/hooks/**` (varnostne nastavitve agenta).
- `package.json` (odvisnosti) – nove knjižnice samo po dogovoru.
- Obstoječi sprejeti ADR-ji v `docs/adr/` – odločitve se ne prepisujejo, temveč nadomestijo z novim ADR.
- Cenovno pravilo v `backend/src/pricing/` – sprememba zahteva nov ADR.

## Varnost

Nastavljeno v `.claude/settings.json` in hookih v `.claude/hooks/`:

- **Prepovedano branje/urejanje skrivnosti:** `.env`, `.env.local`, `.env.production`, `*.pem`, `*.key`,
  `~/.ssh`, `~/.aws` (pravila `deny` + hook `varovalka.mjs`). `.env.example` in `.env.test` sta dovoljena.
- **Prepovedani ukazi** (hook `varovalka.mjs` zavrne z izhodom 2): `rm -rf`, `git push --force`,
  `git push` na `main`, `git reset --hard`, `git clean -f`, `prisma migrate reset`, `prisma db push`,
  `docker compose down -v`, `DROP/TRUNCATE` v ukazni vrstici, `curl … | sh`.
- **Z vprašanjem** (`ask`): `git push`, `gh pr create/merge`, `npm install`, `prisma migrate dev`, urejanje
  datotek iz razdelka Omejitve.
- **Brez vprašanja** (`allow`): lint, typecheck, testi, build, `git status/diff/log`, branje PR in issuejev.
- **Hook po urejanju** `lint-po-urejanju.mjs` požene `eslint --fix` na spremenjeni datoteki in agentu vrne
  napake, ki jih ni mogel popraviti.
- Tokeni za MCP so samo v okoljskih spremenljivkah (`GITHUB_PERSONAL_ACCESS_TOKEN`), nikoli v datotekah.

## MCP strežniki (`.mcp.json`)

- **github** – issueji, PR-ji in stanje cevovoda za `neoxk/drinkExchange`. Uporabi ga za branje issueja
  zgodbe pred delom in preverjanje checkov PR.
- **playwright** – ročno preverjanje UI v brskalniku (frontend in backend morata teči).

## Skilli (`.claude/skills/`)

| Skill | Kdaj |
|---|---|
| `specifikacija` | Nova uporabniška zgodba: spec.md → plan.md → tasks.md v `docs/specs/` |
| `nova-api-tocka` | Nova ali spremenjena REST končna točka (route + servis + testi) |
| `nova-stran` | Nova stran ali zavihek v React frontendu |
| `pisanje-adr` | Pomembna arhitekturna ali domenska odločitev |
