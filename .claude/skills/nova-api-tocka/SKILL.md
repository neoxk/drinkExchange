---
name: nova-api-tocka
description: Dodajanje ali spreminjanje REST končne točke v backendu DrinkExchange (Express + zod + Prisma) skupaj z integracijskimi testi. Uporabi vedno, ko nastaja nova pot pod /api, nov router ali servis, ali ko se spremeni vhod/odgovor obstoječe poti.
---

# Nova API končna točka

Backend ima tri sloje: **route** (HTTP, validacija, vloga) → **service** (logika, Prisma, DTO) →
**test** (Supertest proti pravi testni bazi). Vzorec za posnemanje: `src/routes/orders.ts`,
`src/services/orders.ts`, `test/orders.test.ts`.

## Koraki

1. **Pogodba najprej.** Zapiši metodo, pot, vlogo, vhod in obliko odgovora (če obstaja `plan.md`, jo
   vzemi od tam). API poti so angleške in v množini (`/api/drinks`, `/api/orders`, `/api/stats/...`).
2. **Servis** `src/services/<domena>.ts` (kebab-case):
   - izvožena `async` funkcija z JSDoc v slovenščini, ki pove pravilo, ne implementacije;
   - Prisma poizvedbe samo tukaj; za agregacije uporabi `groupBy`/`aggregate` ali `$queryRaw` s
     parametri (`Prisma.sql`), **nikoli** `$queryRawUnsafe` z uporabniškim vhodom;
   - vrača DTO: zneski prek `money()` kot niz `"0.00"`, računanje z `Money` (Decimal), časi `toISOString()`;
   - napake: `notFound("…")`, `badRequest("…")`, `new HttpError(409, "…")` – sporočila v slovenščini.
3. **Route** `src/routes/<domena>.ts`:
   - `export const xRouter = Router();` in `xRouter.use(requireAuth, requireRole("MANAGER"))` za zaščito
     (javne poti brez tega);
   - zod sheme za `req.query`/`req.body`/`req.params` na vrhu datoteke; za query uporabi `z.coerce`;
     `idParam` iz `lib/validation.ts` za `:id`;
   - handler je `async` in samo: `parse` → klic servisa → `res.json(...)` (Express 5 sam ujame napake);
   - **cene in identiteto uporabnika nikoli ne jemlji iz vhoda** – uporabi `currentUser(req)` in podatke iz baze.
4. **Registracija** v `src/app.ts`: `app.use("/api/<pot>", xRouter);` pred 404 handlerjem.
5. **Testi** `test/<domena>.test.ts` po predlogi [templates/endpoint.test.ts](templates/endpoint.test.ts):
   - uspeh z dejanskimi vrednostmi (ne samo `status 200`);
   - `400` za neveljaven vhod (lahko `it.each`), `401` brez seje, `403` za napačno vlogo, `404` kjer smiselno;
   - robni primeri iz specifikacije (prazen rezultat, meje obdobja, neaktivni zapisi …);
   - spreminjajoče zahteve (`POST/PATCH/DELETE`) pošiljajo `X-CSRF-Token`.
6. **Frontend tipi:** če pot kliče frontend, dodaj vmesnik odgovora v `frontend/src/lib/types.ts`.
7. **Preveri:** `npm run lint && npm run typecheck && npx vitest run test/<domena>.test.ts`, na koncu `npm test`.

## Pasti

- Datumske meje: `from` vključno, `to` izključno (`gte`/`lt`), kot v `listOrders`.
- Prisma `groupBy` vrne `_sum` kot `Decimal | null` – pretvori z `money()` in privzetkom 0.
- Testi tečejo zaporedno na isti bazi; vsak `describe` potrebuje `beforeEach(resetDb)`.
- Spremembe `schema.prisma` ali migracij zahtevajo potrditev uporabnika (`AGENTS.md`, Omejitve).
