# Načrt: US-10 – Najbolj prodajane pijače

- **Specifikacija:** [spec.md](spec.md)
- **Stanje:** v pregledu (pregled ob PR)

## Povzetek pristopa

Nova končna točka za upravitelja izračuna razvrstitev ob branju z eno SQL agregacijo nad
`order_items ⋈ orders ⋈ drinks` (samo `COMPLETED`, filter po `completed_at`). Ne dodajamo tabele s
statistiko in ne potrebujemo migracije – obstoječi indeks `orders(status, completed_at)` pokrije filter.
Frontend dobi nov zavihek v Upravljanju, ki obdobje (danes / 7 dni / poljubno) pretvori v lokalne
meje dneva in pokliče API.

## API pogodba

`GET /api/stats/top-drinks?from=<ISO>&to=<ISO>` – vloga: **MANAGER**

| Parameter | Tip | Obvezen | Opis |
|---|---|---|---|
| `from` | ISO datum/čas | da | začetek obdobja, vključno (`completed_at >= from`) |
| `to` | ISO datum/čas | da | konec obdobja, izključno (`completed_at < to`) |

Primer odgovora `200`:

```json
{
  "from": "2026-12-15T23:00:00.000Z",
  "to": "2026-12-16T23:00:00.000Z",
  "totalQuantity": 8,
  "totalRevenue": "25.40",
  "drinks": [
    { "rank": 1, "drinkId": "…", "name": "Pivo", "category": "Pivo", "active": true,
      "quantity": 5, "revenue": "15.90", "share": 0.625 },
    { "rank": 2, "drinkId": "…", "name": "Mojito", "category": "Koktajl", "active": false,
      "quantity": 3, "revenue": "9.50", "share": 0.375 }
  ]
}
```

- `revenue`/`totalRevenue`: niz z dvema decimalkama (`money()`), `share`: število 0–1, zaokroženo na 4 decimalke.
- Napake: `400` (zod – manjkajoč/neveljaven datum, `from >= to`, obdobje > 366 dni), `401` brez seje,
  `403` natakar.

## Podatki in poizvedbe

```sql
SELECT d.id, d.name, d.category, d.active,
       SUM(oi.quantity)::int               AS quantity,
       SUM(oi.quantity * oi.unit_price)    AS revenue
FROM order_items oi
JOIN orders o ON o.id = oi.order_id
JOIN drinks d ON d.id = oi.drink_id
WHERE o.status = 'COMPLETED' AND o.completed_at >= $from AND o.completed_at < $to
GROUP BY d.id
ORDER BY quantity DESC, revenue DESC, d.name ASC
```

Izvedeno s `prisma.$queryRaw` in `Prisma.sql` (parametri, brez lepljenja nizov). Prisma `groupBy` ne zna
sešteti produkta `quantity × unit_price`, zato surova poizvedba. Migracija **ni** potrebna.

## Spremembe po datotekah

| Datoteka | Sprememba |
|---|---|
| `backend/src/services/stats.ts` | nova: `topDrinks(from, to)` – poizvedba, seštevki, deleži, DTO |
| `backend/src/routes/stats.ts` | nova: `statsRouter`, `requireAuth` + `requireRole("MANAGER")`, zod shema obdobja |
| `backend/src/app.ts` | registracija `app.use("/api/stats", statsRouter)` |
| `backend/test/stats.test.ts` | nova: integracijski testi |
| `frontend/src/lib/types.ts` | `TopDrink`, `TopDrinksReport` |
| `frontend/src/pages/TopDrinksPage.tsx` | nova stran: izbira obdobja, povzetek, tabela |
| `frontend/src/App.tsx`, `frontend/src/pages/ManagerPage.tsx` | pot `upravljanje/najbolj-prodajane` in zavihek |
| `docs/adr/0010-…`, `README.md`, `docs/05-uporabniske-zgodbe.md` | ADR, kazalo ADR, oznaka zgodbe kot izvedene |

## Odločitve in alternative

- **Izračun ob branju** namesto vnaprej izračunane tabele ali materializiranega pogleda: podatkov je malo
  (en bar), rezultat je vedno svež, brez dodatnega pisanja v transakciji zaključka naročila. → ADR-0010.
- **Meje obdobja določi frontend** (lokalni dnevi uporabnika), API sprejme poljubna `from`/`to` – enako kot
  filter po datumu v `OrdersAdminPage`. Zavrnjeno: parameter `period=today|7d` na strežniku, ker bi strežnik
  moral poznati časovni pas bara.
- **Delež po količini** (glej spec, odprto vprašanje).

## Testna strategija

| Kriterij | Test (`backend/test/stats.test.ts`) |
|---|---|
| SK-2 | upošteva samo zaključena naročila v obdobju; meja `from` vključno, `to` izključno |
| SK-3 | prihodek po zaklenjenih cenah več postavk, delež po količini |
| SK-4 | razvrstitev po količini, nato prihodku, nato imenu |
| SK-5 | `totalQuantity`, `totalRevenue`, vsota deležev = 1 |
| SK-6 | deaktivirana pijača ostane, neprodana ni prikazana |
| SK-7 | prazno obdobje vrne prazen seznam in ničle |
| SK-8 | 401 brez seje, 403 natakar |
| SK-9 | `it.each` neveljavnih obdobij → 400 |
| SK-1, SK-7 (UI) | ročno s Playwright MCP (frontend nima testnega ogrodja) |

## Tveganja

- Časovni pasovi: »danes« je lokalni dan brskalnika; API dobi UTC meje – pokrito z vzorcem `dayRange`.
- Zaokroževanje deležev: vsota zaokroženih vrednosti je lahko 0,9999 – test preveri z `toBeCloseTo`.
