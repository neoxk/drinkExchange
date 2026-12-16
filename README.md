# DrinkExchange – borza pijač

DrinkExchange je spletna aplikacija za bar, v katerem se cene pijač spreminjajo glede na povpraševanje, podobno kot borzni tečaji. Gostje na javnem ceniku spremljajo trenutne cene, trend in zgodovino cen, natakarji evidentirajo naročila po trenutno veljavni (zaklenjeni) ceni, upravitelj pa določa ponudbo in dovoljeni cenovni razpon. Cena pijače se zviša takoj ob vsakem zaključenem naročilu, brez prodaje pa se postopoma ohlaja nazaj proti osnovni ceni in počasi pod njo, vedno znotraj dovoljenega razpona.

## Tehnologije

| Del | Tehnologije |
|---|---|
| Frontend | React, Vite, TypeScript, Recharts |
| Backend | Node.js, Express, TypeScript, node-cron |
| Podatkovna baza | PostgreSQL, Prisma ORM |
| Avtentikacija | express-session (strežniške seje), Argon2id |
| Testiranje | Vitest, Supertest |
| Razvojno okolje | Docker Compose, npm, Git |

## Struktura repozitorija

```text
.
├── frontend/            # React + Vite aplikacija
├── backend/             # Express API, cenovno opravilo, Prisma
│   ├── prisma/          # shema, migracije, seed
│   ├── src/
│   └── test/            # Vitest + Supertest
├── docker/              # inicializacija baze
├── docker-compose.yml   # PostgreSQL za lokalni razvoj
└── docs/                # projektna dokumentacija in ADR
```

## Lokalni zagon

### Predpogoji
- Node.js 20.19+ (preizkušeno z Node 26) in npm
- Docker z Docker Compose

### 1. Podatkovna baza
```bash
docker compose up -d
```
PostgreSQL teče na `localhost:5434` (drug port nastaviš z `DB_PORT=5440 docker compose up -d` in ustrezno popraviš `DATABASE_URL`). Ob prvem zagonu se ustvarita bazi `drinkexchange` in `drinkexchange_test`.

### 2. Backend (http://localhost:3000)
```bash
cd backend
cp .env.example .env      # po želji nastavi SESSION_SECRET
npm install
npx prisma migrate dev    # ustvari tabele
npm run seed              # vzorčne pijače
npm run create-manager -- --email upravitelj@bar.si --name "Upravitelj" --password "upravitelj123"
npm run dev
```

### 3. Frontend (http://localhost:5173)
```bash
cd frontend
npm install
npm run dev
```
Cena pijače se zviša takoj ob zaključku naročila, med prodajami pa jo opravilo vsakih 5 sekund ohlaja nazaj proti osnovni ceni. Za ročni zagon ohlajanja zaženi `npm run pricing`.

Prijava zaposlenih je na `/prijava`. Prvega upravitelja ustvari skript `create-manager` (javne registracije ni); upravitelj nato v aplikaciji doda natakarje.

Vite preusmeri zahteve na `/api` na backend (`http://localhost:3000`, spremeniš z `API_URL`).

### Testi in preverjanje kode
```bash
cd backend
npm test          # uporablja bazo drinkexchange_test (.env.test)
npm run lint
npm run typecheck
cd ../frontend && npm run lint && npm run build
```

Isto zaporedje ob vsakem pull requestu v `main` in pushu na `main` požene cevovod [`.github/workflows/ci.yml`](.github/workflows/ci.yml) (backend s PostgreSQL servisom, frontend lint in build).

## Agentno programiranje

Projekt je pripravljen za delo s kodirnim agentom **[Claude Code](https://docs.claude.com/en/docs/claude-code/overview)** (Anthropic). Agent v repozitoriju najde navodila, kontekst, ponovljive postopke, povratne informacije (lint, testi, hooki) in dostop do GitHuba ter brskalnika prek MCP.

### Zagon

```bash
npm install -g @anthropic-ai/claude-code     # enkratna namestitev
export GITHUB_PERSONAL_ACCESS_TOKEN=...      # za MCP github (fine-grained token, dostop do tega repozitorija)
docker compose up -d                         # baza za teste
cd /pot/do/drinkExchange && claude
```

Ob prvem zagonu Claude Code vpraša za odobritev MCP strežnikov iz `.mcp.json` (stanje preveriš z `claude mcp list` ali `/mcp`). Za razvoj nove funkcionalnosti agentu reci npr. *»Naredi US-11 po specifikacijskem toku«* – skill `specifikacija` ga vodi skozi `spec.md` → `plan.md` → `tasks.md` → implementacijo, po vsaki fazi pa počaka na tvoj pregled.

### Datoteke za agenta

| Datoteka | Namen |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Glavna navodila: ukazi, struktura, kdaj brati dokumentacijo, konvencije, obvezno preverjanje pred oddajo, omejitve in varnost |
| [`CLAUDE.md`](CLAUDE.md) | Za Claude Code samo uvozi `AGENTS.md` (`@AGENTS.md`) |
| [`.claude/settings.json`](.claude/settings.json) | Dovoljenja: `allow` (lint, testi, build, branje gita), `ask` (push, PR, migracije, CI, okolje), `deny` (`.env`, ključi, `rm -rf`, `git push --force` …) in hooki |
| [`.claude/hooks/varovalka.mjs`](.claude/hooks/varovalka.mjs) | `PreToolUse`: zavrne nevarne ukaze in dostop do skrivnosti, tudi ko pravila `deny` ne ujamejo ukaza |
| [`.claude/hooks/lint-po-urejanju.mjs`](.claude/hooks/lint-po-urejanju.mjs) | `PostToolUse`: po vsakem urejanju `.ts/.tsx` požene `eslint --fix` in agentu vrne preostale napake |
| [`.claude/skills/specifikacija/`](.claude/skills/specifikacija/SKILL.md) | Specifikacijski tok s predlogami `spec.md`, `plan.md`, `tasks.md` |
| [`.claude/skills/nova-api-tocka/`](.claude/skills/nova-api-tocka/SKILL.md) | Route + servis + integracijski testi, s predlogo testa |
| [`.claude/skills/nova-stran/`](.claude/skills/nova-stran/SKILL.md) | Nova React stran ali zavihek, ročno preverjanje s Playwright |
| [`.claude/skills/pisanje-adr/`](.claude/skills/pisanje-adr/SKILL.md) | ADR po predlogi MADR, skripta za naslednjo številko |
| [`.mcp.json`](.mcp.json) | MCP strežnika **github** (issueji, PR, checki; token iz `GITHUB_PERSONAL_ACCESS_TOKEN`) in **playwright** (brskalnik za ročno preverjanje UI) |
| [`docs/specs/`](docs/specs/) | Specifikacije funkcionalnosti, razvitih z agentom (`NNN-ime/spec.md`, `plan.md`, `tasks.md`) |

## Dokumentacija

- [01 – Zasnova rešitve](docs/01-zasnova-resitve.md)
- [02 – Funkcionalnosti in obseg](docs/02-funkcionalnosti-in-obseg.md)
- [03 – Podatkovni model](docs/03-podatkovni-model.md)
- [04 – Arhitektura in tehnološki sklad](docs/04-arhitektura-in-tehnoloski-sklad.md)
- [05 – Uporabniške zgodbe](docs/05-uporabniske-zgodbe.md)
- [06 – Wireframes](docs/06-wireframes.md)

### Arhitekturne odločitve (ADR)

Odločitve so zapisane po predlogi [MADR](https://adr.github.io/madr/) ([predloga](docs/adr/adr-template.md)). Nova pomembna odločitev dobi nov ADR; če se sprejeta odločitev spremeni, nov ADR v glavi navede, katerega nadomešča, staremu pa se status spremeni v »nadomeščeno«.

| # | Odločitev | Status |
|---|---|---|
| [0001](docs/adr/0001-locen-react-frontend-in-rest-api.md) | Ločen React frontend in REST API na strežniku | sprejeto |
| [0002](docs/adr/0002-relacijska-baza-postgresql.md) | Relacijska podatkovna baza PostgreSQL s Prisma ORM | sprejeto |
| [0003](docs/adr/0003-zaklenjena-cena-postavke.md) | Zaklepanje cene na postavki naročila | sprejeto |
| [0004](docs/adr/0004-strezniski-izracun-cen-s-periodicnim-opravilom.md) | Strežniški izračun cen s periodičnim opravilom na 30 minut | nadomeščeno z 0008 |
| [0005](docs/adr/0005-seje-v-piskotkih-in-rbac.md) | Strežniške seje v piškotkih in preverjanje vlog na strežniku | sprejeto |
| [0006](docs/adr/0006-ena-instanca-backenda-v-mvp.md) | Ena instanca backenda z vgrajenim cenovnim opravilom v MVP | sprejeto |
| [0007](docs/adr/0007-periodicno-osvezevanje-cenika.md) | Periodično osveževanje javnega cenika namesto sprotnih povezav | sprejeto |
| [0008](docs/adr/0008-kratka-obdobja-in-zvezno-cenovno-pravilo.md) | 30-sekundna obdobja in zvezno cenovno pravilo s padajočim donosom | nadomeščeno z 0009 |
| [0009](docs/adr/0009-takojsen-dvig-ob-prodaji-in-eksponentno-ohlajanje.md) | Takojšen dvig cene ob prodaji in eksponentno ohlajanje | sprejeto |
| [0010](docs/adr/0010-statistika-prodaje-ob-branju.md) | Statistika prodaje se izračuna ob branju z agregacijo v SQL | predlagano |
