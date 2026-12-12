# Kotten lagar mat

Ett bildrecept för förskoleklass–åk 2: följ receptet steg för steg och skriv sedan receptet själv.
Kotten guidar med inspelad röst. Del av [skolappar.org](https://www.skolappar.org/app/lilla-koket).

**Lgr22:** HKK.1-6.1.3 (enkla recept, läsa och följa), HKK.1-6.1.6 (hygien),
MA.1-3.2.4 (entydiga stegvisa instruktioner).

## Fyra nivåer
1. **Följ receptet** – nästa steg lyser; dra saken till rätt plats.
2. **Läs receptet** – inget lyser; barnet läser kortet själv.
3. **Kom ihåg** – kortet vänds; Kotten visar det igen efter två miss.
4. **Skriv receptet** – lägg stegkorten i rätt ordning och tryck Laga.

Sju rätter (tomatmacka, morotsstavar, stekt ägg, bullar, fruktsallad, äggröra, pannkakor),
fyra per runda. Alla börjar med att tvätta händerna.

## Filer
- `index.html`, `style.css`, `app.js` – appen, inga beroenden
- `recept.js` – platser, saker, recept, nivåer och repliker
- `bilder/` – bilder ritade med Shipholms `draw`; `kotten/` – Kottens officiella figurer
- `ljud/` – repliker inspelade med OmniVoice (CC BY-NC); `ljud/lines.json` id → text
- `verify.cjs` – spelar alla nivåer i Playwright (`node verify.cjs`, server på port 8765)

Statisk sajt, byggs av Shipholm från `Dockerfile` (nginx).
