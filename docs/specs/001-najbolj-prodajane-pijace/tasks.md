# Naloge: US-10 – Najbolj prodajane pijače

- **Načrt:** [plan.md](plan.md)

Vsaka naloga je en commit. Po nalogi: lint + testi paketa, nato `- [x]`.

- [x] **T1 – ADR-0010 izračun statistike prodaje ob branju**
  - Datoteke: `docs/adr/0010-…md`, `README.md` (kazalo ADR)
  - Skill: `pisanje-adr`
  - Končano, ko: ADR ima vsaj dve možnosti in posledice, vrstica v kazalu.
- [x] **T2 – Servis in končna točka `GET /api/stats/top-drinks` s testi**
  - Datoteke: `backend/src/services/stats.ts`, `backend/src/routes/stats.ts`, `backend/src/app.ts`,
    `backend/test/stats.test.ts`
  - Skill: `nova-api-tocka`
  - Pokrije: SK-2, SK-3, SK-4, SK-5, SK-6, SK-7 (API), SK-8, SK-9
  - Končano, ko: `npm run lint && npm run typecheck && npm test` v `backend/` uspe.
- [x] **T3 – Stran »Najbolj prodajane« v Upravljanju**
  - Datoteke: `frontend/src/lib/types.ts`, `frontend/src/pages/TopDrinksPage.tsx`, `frontend/src/App.tsx`,
    `frontend/src/pages/ManagerPage.tsx`
  - Skill: `nova-stran`
  - Pokrije: SK-1, SK-3, SK-5, SK-7 (UI)
  - Končano, ko: `npm run lint && npm run build` v `frontend/` uspe.
- [x] **T4 – Ročno preverjanje in dokumentacija**
  - Playwright MCP: prijava kot upravitelj, zavihek, obdobja danes / 7 dni / poljubno, prazno obdobje.
  - Datoteke: `docs/05-uporabniske-zgodbe.md` (US-10 izvedena), ta datoteka
  - Končano, ko: celotna kontrola iz `AGENTS.md` uspe, rezultat ročnega preverjanja zapisan v PR.

## Rezultat ročnega preverjanja (Playwright MCP, 2026-12-16)

Podatki: 3 zaključena naročila in 1 preklicano (9 enot), ustvarjena prek API-ja na razvojni bazi.

| Korak | Pričakovano | Rezultat |
|---|---|---|
| Upravljanje → »Najbolj prodajane« | privzeto »danes« (SK-1) | ✔ |
| Danes | 4 pijače, 10 enot, 30,52 €, deleži 50/30/10/10 %, preklicano ni šteto (SK-2–SK-5) | ✔ ([posnetek](rocno-preverjanje-danes.png)) |
| Coca-Cola v dveh naročilih | prihodek 10,12 € po različnih zaklenjenih cenah (SK-3) | ✔ |
| Zadnjih 7 dni | isti seštevek (vsa prodaja je bila danes) | ✔ |
| Poljubno 1.–31. 1. 2030 | »V izbranem obdobju ni zaključenih naročil.« (SK-7) | ✔ |
| Poljubno od 1. 2. do 31. 1. 2030 | napaka »Začetek obdobja mora biti pred koncem« (SK-9) | ✔ |
| Konzola brskalnika | brez napak | ✔ |

Dostop natakarja (SK-8) v brskalniku ni bil preverjen; pokrivata ga test `natakar dobi 403` in
obstoječi `RequireRole roles={["MANAGER"]}` na celotnem razdelku Upravljanje.
