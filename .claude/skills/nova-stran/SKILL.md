---
name: nova-stran
description: Dodajanje nove strani ali zavihka v React frontend DrinkExchange (react-router, fetch prek api<T>(), zaščita z RequireRole). Uporabi, ko nastaja nov *Page.tsx, nova pot v App.tsx, nov zavihek v Upravljanju ali nova komponenta, ki bere podatke iz API-ja.
---

# Nova stran v frontendu

Vzorci za posnemanje: `src/pages/OrdersAdminPage.tsx` (filtri + tabela), `src/pages/PriceListPage.tsx`
(osveževanje s `usePolling`), `src/pages/DrinkDetailPage.tsx` (graf z Recharts).

## Koraki

1. **Wireframe in vloga.** Preveri `docs/06-wireframes.md` in kdo sme stran videti. Če stran kliče novo
   API pot, najprej naredi backend (skill `nova-api-tocka`).
2. **Tipi** odgovora v `src/lib/types.ts` (zneski so `string`, časi ISO `string`). Ne uporabljaj `any`.
3. **Stran** `src/pages/<Ime>Page.tsx`, izvožena imenovana funkcija `export function <Ime>Page()`:
   - podatki: `useEffect(() => { api<T>(url).then(setData, setError); }, [deps])`; parametre sestavi z
     `URLSearchParams` v `useMemo` (kot `OrdersAdminPage`);
   - stanja: `null` = nalaganje (`<p className="muted">Nalaganje …</p>`), prazen seznam = prijazno
     sporočilo, napaka = `<FieldErrors error={error} />`;
   - zneski z `formatEur`, datumi z `toLocaleString("sl-SI")`, odstotki z `Intl.NumberFormat("sl-SI", { style: "percent" })`;
   - besedila v slovenščini, brez vgrajenih stilov – uporabi obstoječe razrede iz `styles.css`
     (`card`, `form-grid`, `table-wrap`, `num`, `muted`, `small`, `badge`, `row`, `tabs`); nov razred dodaj
     v `styles.css` samo, če ga res ni;
   - tabela je v `<div className="card table-wrap">`, številski stolpci imajo `className="num"`.
4. **Pot** v `src/App.tsx`:
   - zaščitena stran je ovita v `<RequireRole roles={[...]}>`; zavihek upravitelja je otrok poti
     `upravljanje` (že zaščitena) – dodaj `<Route path="..." element={<XPage />} />`;
   - poti so slovenske, kebab-case (`/upravljanje/najbolj-prodajane`).
5. **Navigacija:** zavihek upravitelja dodaj v `src/pages/ManagerPage.tsx` (`NavLink className="button"`),
   glavno navigacijo v `src/components/Layout.tsx`.
6. **Preveri:** `npm run lint && npm run build`. Hook po urejanju že sproti požene ESLint – napake
   `react-hooks` popravi takoj (manjkajoče odvisnosti v `useEffect`).
7. **Ročno preverjanje** z MCP strežnikom **playwright**: zaženi backend (`npm run dev` v `backend/`) in
   frontend (`npm run dev` v `frontend/`), prijavi se kot ustrezna vloga, odpri stran, preveri glavne
   sprejemne kriterije in zapiši rezultat v `tasks.md` in PR (tabela korak → pričakovano → rezultat).
   - Testni račun: `npm run create-manager -- --email … --name … --password …`; podatke (naročila)
     ustvari prek API-ja, ne neposredno v bazi, da se izvede tudi poslovna logika (npr. dvig cen).
   - `@playwright/mcp` 0.0.87: `browser_navigate` ne vrne posnetka strani – za reference elementov
     pokliči `browser_snapshot`; orodja `browser_click`/`browser_type`/`browser_select_option` sprejmejo
     referenco v parametru `target` (ne `ref`).
   - Posnetek zaslona shrani v mapo specifikacije in ga poveži iz `tasks.md`.

## Pasti

- Frontend skriva strani samo zaradi UX; dovoljenja vedno preveri backend.
- `<input type="date">` vrne lokalni datum – v ISO čas ga pretvori kot `dayRange` v `OrdersAdminPage`.
- Ne kliči API-ja v zanki brez `useEffect` odvisnosti; React Strict Mode zahtevek v razvoju izvede dvakrat.
