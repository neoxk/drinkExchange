---
name: pisanje-adr
description: Pisanje arhitekturnega zapisa odločitve (ADR) po predlogi MADR v docs/adr/. Uporabi, ko se odločaš o arhitekturi, podatkovnem modelu, cenovnem pravilu, varnosti, novi knjižnici ali ko nova odločitev spremeni oz. nadomesti obstoječi ADR.
---

# Pisanje ADR

ADR-ji so v `docs/adr/NNNN-kratek-naslov.md`, predloga je `docs/adr/adr-template.md` (MADR, slovensko).
Kazalo je v `README.md` (razdelek »Arhitekturne odločitve (ADR)«).

## Kdaj je ADR potreben

- nova knjižnica ali storitev, sprememba sloja ali načina komunikacije;
- sprememba podatkovnega modela, ki vpliva na več funkcionalnosti;
- sprememba cenovnega pravila (`backend/src/pricing/`);
- odločitev, pri kateri je bilo več smiselnih možnosti in bi jo kdo kasneje lahko vprašal »zakaj tako?«.

Ni potreben za drobne implementacijske izbire znotraj obstoječih vzorcev.

## Koraki

1. Naslednja številka: `bash .claude/skills/pisanje-adr/next-adr.sh` (izpiše npr. `0010`).
2. Ime datoteke: `docs/adr/<številka>-<kratek-naslov-v-kebab-case-brez-šumnikov>.md`.
3. Kopiraj `docs/adr/adr-template.md` in izpolni:
   - frontmatter: `status: predlagano` (dokler uporabnik ne potrdi, nato `sprejeto`), `date:` današnji datum `LLLL-MM-DD`;
   - **naslov** pove problem in izbrano rešitev;
   - **kontekst** v 2–4 stavkih, s sklicem na uporabniško zgodbo (`US-xx`) ali obstoječi ADR;
   - **vsaj dve resnični možnosti**, ne slamnatih;
   - **izid** z utemeljitvijo in konkretnimi pravili (številke, meje, datoteke, kjer je izvedeno);
   - **posledice**: dobre *in* slabe.
4. Odstrani komentarje predloge (`# ...`, `{...}`, `<!-- -->`).
5. Če nadomešča obstoječi ADR: v novem dodaj `nadomešča: [ADR-XXXX](XXXX-ime.md)`, v starem spremeni
   `status: nadomeščeno z [ADR-YYYY](YYYY-ime.md)` – vsebine starega ne prepisuj (to je edina dovoljena
   sprememba sprejetega ADR, potrebna je potrditev uporabnika).
6. Dodaj vrstico v tabelo ADR v `README.md`; pri nadomeščenem spremeni stolpec »Status«.
7. Commit: `docs: ADR-NNNN <kratek opis> (US-xx)`.
