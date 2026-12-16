# Specifikacija: US-10 – Najbolj prodajane pijače

- **Issue:** #76
- **Stanje:** v pregledu (pregled ob PR)
- **Vloga:** upravitelj

## Uporabniška zgodba

**Kot** upravitelj **želim** videti razvrstitev pijač po prodani količini v izbranem obdobju, **da** vem,
kaj je najbolj priljubljeno.

## Kontekst

Upravitelj danes vidi seznam naročil (US-09) in skupni znesek zaključenih naročil, ne pa, katere pijače
se prodajajo najbolje. Ker se cena ob vsaki prodaji zviša (ADR-0009), mu razvrstitev pomaga pri
nastavljanju osnovnih cen in cenovnih mej (US-08). Podatki že obstajajo: vsaka postavka zaključenega
naročila ima količino in zaklenjeno ceno.

## Sprejemni kriteriji

- **SK-1:** Upravitelj v razdelku Upravljanje odpre zavihek »Najbolj prodajane« in izbere obdobje:
  **danes**, **zadnjih 7 dni** (danes in 6 prejšnjih dni) ali **poljubno** (datum od – do, oba vključno).
  Privzeto je izbrano »danes«.
- **SK-2:** Upoštevana so **samo zaključena** naročila, katerih čas zaključka je v izbranem obdobju.
  Odprta in preklicana naročila ter naročila, zaključena izven obdobja, ne vplivajo na rezultat.
- **SK-3:** Za vsako pijačo, ki je bila v obdobju prodana, so prikazani: mesto, ime, kategorija, prodana
  količina, prihodek (vsota količina × zaklenjena cena postavke, v €) in delež prodaje (delež prodane
  količine glede na vse prodane enote v obdobju, v %).
- **SK-4:** Seznam je razvrščen po prodani količini padajoče; pri enaki količini odloča višji prihodek,
  nato ime po abecedi.
- **SK-5:** Prikazana sta tudi skupna prodana količina in skupni prihodek obdobja. Vsota deležev je 100 %
  (z zaokrožitvijo).
- **SK-6:** Pijača, ki je bila v obdobju prodana in kasneje deaktivirana, ostane v razvrstitvi.
  Pijače brez prodaje v obdobju niso prikazane.
- **SK-7:** Če v obdobju ni prodaje, je prikazano sporočilo »V izbranem obdobju ni zaključenih naročil.«
- **SK-8:** Podatke lahko vidi samo upravitelj: neprijavljen uporabnik dobi 401, natakar 403.
- **SK-9:** Neveljavno obdobje (manjkajoč ali neveljaven datum, začetek ni pred koncem, obdobje daljše
  od 366 dni) je zavrnjeno z napako 400 in opisom napake.

## Robni primeri

- Naročilo, zaključeno natanko ob začetku obdobja, je vključeno; zaključeno natanko ob koncu ni.
- Ista pijača v več postavkah z različnimi zaklenjenimi cenami – prihodek je vsota po postavkah.
- Obdobje v prihodnosti – prazen rezultat (SK-7), ne napaka.

## Izven obsega

- Izvoz v CSV (US-14), grafi trenda prodaje skozi čas, primerjava z drugim obdobjem.
- Razvrstitev po natakarjih ali kategorijah.
- Samodejno osveževanje strani (upravitelj osveži s ponovno izbiro obdobja).

## Odprta vprašanja

- Ali naj »delež prodaje« pomeni delež količine ali prihodka? **Odločeno:** delež količine, ker je
  razvrstitev po količini; prihodek je prikazan v svojem stolpcu.
