# Naloge: US-10 – Najbolj prodajane pijače

- **Načrt:** [plan.md](plan.md)

Vsaka naloga je en commit. Po nalogi: lint + testi paketa, nato `- [x]`.

- [ ] **T1 – ADR-0010 izračun statistike prodaje ob branju**
  - Datoteke: `docs/adr/0010-…md`, `README.md` (kazalo ADR)
  - Skill: `pisanje-adr`
  - Končano, ko: ADR ima vsaj dve možnosti in posledice, vrstica v kazalu.
- [ ] **T2 – Servis in končna točka `GET /api/stats/top-drinks` s testi**
  - Datoteke: `backend/src/services/stats.ts`, `backend/src/routes/stats.ts`, `backend/src/app.ts`,
    `backend/test/stats.test.ts`
  - Skill: `nova-api-tocka`
  - Pokrije: SK-2, SK-3, SK-4, SK-5, SK-6, SK-7 (API), SK-8, SK-9
  - Končano, ko: `npm run lint && npm run typecheck && npm test` v `backend/` uspe.
- [ ] **T3 – Stran »Najbolj prodajane« v Upravljanju**
  - Datoteke: `frontend/src/lib/types.ts`, `frontend/src/pages/TopDrinksPage.tsx`, `frontend/src/App.tsx`,
    `frontend/src/pages/ManagerPage.tsx`
  - Skill: `nova-stran`
  - Pokrije: SK-1, SK-3, SK-5, SK-7 (UI)
  - Končano, ko: `npm run lint && npm run build` v `frontend/` uspe.
- [ ] **T4 – Ročno preverjanje in dokumentacija**
  - Playwright MCP: prijava kot upravitelj, zavihek, obdobja danes / 7 dni / poljubno, prazno obdobje;
    natakar ne vidi zavihka.
  - Datoteke: `docs/05-uporabniske-zgodbe.md` (US-10 izvedena), ta datoteka
  - Končano, ko: celotna kontrola iz `AGENTS.md` uspe, rezultat ročnega preverjanja zapisan v PR.
