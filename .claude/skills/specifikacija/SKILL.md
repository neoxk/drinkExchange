---
name: specifikacija
description: Razvoj nove uporabniške zgodbe po specifikacijskem toku (spec.md → plan.md → tasks.md → implementacija) v docs/specs/NNN-ime/. Uporabi, ko uporabnik reče "naredi US-xx", "pripravi specifikacijo/načrt/naloge" ali začne novo funkcionalnost, ki še nima mape v docs/specs/.
---

# Specifikacijski tok za novo funkcionalnost

Vsaka nova funkcionalnost gre skozi štiri faze. Po vsaki fazi se **ustavi in počakaj na potrditev
uporabnika**, razen če je izrecno rekel, da nadaljuješ brez ustavljanja. Popravke uporabnika vnesi v
dokument, preden greš naprej. Polje »Stanje« (`potrjeno`, `pregledano`) nastavi samo po dejanski potrditvi
uporabnika; do takrat `osnutek` ali `v pregledu (pregled ob PR)`.

## 0. Priprava

1. Poišči zgodbo v `docs/05-uporabniske-zgodbe.md` in funkcionalnost v `docs/02-funkcionalnosti-in-obseg.md`.
2. Prek MCP strežnika **github** preberi pripadajoči issue (iskanje po `[US-xx]`) – številko potrebuješ za commite in `Closes #N`.
3. Določi naslednjo številko mape: `ls docs/specs/` → `NNN` je naslednje trimestno število (`001`, `002`, …).
   Ime mape: `NNN-kratko-ime-v-kebab-case`.
4. Ustvari vejo `feat/us-xx-kratko-ime` iz posodobljenega `main`.

## 1. Specifikacija – `spec.md` (KAJ in ZAKAJ)

Kopiraj [templates/spec.md](templates/spec.md). Brez tehničnih podrobnosti (ni imen datotek, tabel, knjižnic).

- Zgodba v obliki *Kot … želim … da …* in povezava na issue.
- Sprejemni kriteriji so **preverljivi** (konkretne številke, statusne kode, robni primeri) in oštevilčeni
  `SK-1`, `SK-2`, … – nanje se sklicujejo naloge in testi.
- Izrecno navedi, kaj je **izven obsega**.
- Odprta vprašanja zapiši na konec; ne ugibaj potihoma.

## 2. Načrt – `plan.md` (KAKO)

Kopiraj [templates/plan.md](templates/plan.md). Pred pisanjem preberi `AGENTS.md`, `docs/03-podatkovni-model.md`,
relevantne ADR-je in obstoječo kodo, ki jo boš razširil (podoben route, servis, stran).

- API pogodba: metoda, pot, vloga, parametri, primer odgovora, statusne kode.
- Spremembe po datotekah (nove / spremenjene). Ponovno uporabi obstoječe pomočnike (`money`, `HttpError`, `api`, `FieldErrors`).
- Ali je potrebna migracija? Če da – ustavi se in vprašaj (glej Omejitve v `AGENTS.md`).
- Ali odločitev zasluži ADR? Če da – skill `pisanje-adr`.
- Testna strategija: kateri testi pokrijejo kateri `SK-n`.
- Tveganja in alternative, ki si jih zavrnil.

## 3. Naloge – `tasks.md`

Kopiraj [templates/tasks.md](templates/tasks.md). Naloge so majhne (ena naloga ≈ en commit), urejene po
odvisnostih, vsaka navaja datoteke in kriterije `SK-n`, ki jih pokrije. Testi so del naloge, ne ločena faza na koncu.

## 4. Implementacija

- Naloge izvajaj po vrsti; za API uporabi skill `nova-api-tocka`, za UI skill `nova-stran`.
- Po vsaki nalogi: lint in testi za ta paket, nato označi `- [x]` v `tasks.md` in commitaj
  (`feat: … (US-xx)`), da je zgodovina berljiva po nalogah.
- Na koncu celotna kontrola iz `AGENTS.md` (»Pred oddajo spremembe«).
- Če med delom ugotoviš, da je načrt napačen, najprej popravi `plan.md`/`tasks.md` (in to omeni v PR).

## 5. Pull request

PR v `main` z `Closes #N`. Opis vsebuje: povzetek, povezavo do `docs/specs/NNN-…/`, tabelo `SK-n` → test,
kako je bilo ročno preverjeno, uporabljene skille, posege uporabnika in kaj je bilo zaradi tega dodano v
`AGENTS.md` ali skille.
