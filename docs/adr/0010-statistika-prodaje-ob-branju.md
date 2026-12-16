---
status: predlagano
date: 2026-12-16
---

# Statistika prodaje se izračuna ob branju z agregacijo v SQL

## Kontekst in opis problema

US-10 zahteva, da upravitelj za poljubno obdobje vidi razvrstitev pijač po prodani količini, prihodek in delež prodaje. Vsi potrebni podatki že obstajajo v postavkah zaključenih naročil (količina in zaklenjena cena, ADR-0003) in v času zaključka naročila. Ali naj statistiko hranimo vnaprej izračunano ali jo izračunamo ob vsaki zahtevi?

## Obravnavane možnosti

* Izračun ob branju z eno SQL agregacijo (`order_items ⋈ orders ⋈ drinks`, `GROUP BY` pijača)
* Dnevna tabela s seštevki po pijači, ki jo posodobi zaključek naročila
* Materializiran pogled v PostgreSQL, ki ga periodično osvežuje cenovno opravilo

## Izid odločitve

Izbrana možnost: »Izračun ob branju z eno SQL agregacijo«, ker je rezultat vedno točen in usklajen z naročili, ne potrebuje migracije in ne podaljša transakcije zaključka naročila, ki že zvišuje cene (ADR-0009). Pri enem baru (ADR-0006) je zaključenih postavk največ nekaj tisoč na dan, obstoječi indeks `orders(status, completed_at)` pa omeji poizvedbo na izbrano obdobje.

Pravila (`backend/src/services/stats.ts`, `GET /api/stats/top-drinks`):

* upoštevajo se samo naročila s statusom `COMPLETED` in `from <= completed_at < to`;
* prihodek je vsota `quantity × unit_price` po postavkah, torej po zaklenjenih cenah;
* delež je delež prodane količine v obdobju, zaokrožen na 4 decimalke;
* obdobje je omejeno na 366 dni, meje dni določi odjemalec v svojem časovnem pasu.

Dnevna tabela bi zahtevala sinhronizacijo z vsako spremembo statusa in odprla možnost razhajanja s postavkami; materializiran pogled bi prikazoval zastarele podatke in dodal delo opravilu, ki teče vsakih 5 sekund.

### Posledice

* Dobro, ker ni nove tabele, migracije ali ozadnega opravila in je statistika takoj po zaključku naročila točna.
* Dobro, ker ista poizvedba kasneje služi izvozu poročila (US-14).
* Slabo, ker je poizvedba napisana v SQL (`$queryRaw`), saj Prisma `groupBy` ne zna sešteti produkta stolpcev; ob spremembi sheme jo je treba ročno uskladiti.
* Slabo, ker bi pri več lokalih ali več letih podatkov za dolga obdobja potrebovali predizračun – takrat nov ADR, ki ta nadomesti.
