# snittrantor.se

Sidan och synken i samma mapp. Kräver bara Node.js 20 eller senare, inga paket.

- `node scripts/synka.js` läser alla räntor, kontrollerar dem och uppdaterar `data/`. Tar ungefär 10 sekunder.
- `node scripts/synka.js --alla` läser om även de sparbanker som redan är aktuella.
- `node scripts/synka.js --snitt` läser snitträntor även efter den 10:e.
- `node bygg.js` skriver HTML-sidorna. Behövs bara när mallarna i `bygg.js` ändras.

## Synkens steg

1. `listrantor.js` läser listräntor på bankens egen sida, och annars i jämförelsen.
2. `jamforelse.js` läser snitträntor för de vanliga bankerna.
3. `sparbanker.js` läser snitträntor på sparbankernas egna sidor. Den som redan har förra månadens läses inte igen.
4. `spara.js` kontrollerar och sparar. Värden under 0 eller över 15 %, och hopp på mer än 1 procentenhet, sparas inte.

Går en bank inte att läsa behåller den sina senaste räntor. Misslyckas en hel källa avslutas synken med felkod.
Bankernas adresser står i `banks.json`.

## Automatiskt på GitHub

`.github/workflows/synka.yml` kör synken vardagar kl. 10.00 svensk tid och publicerar sidan med GitHub Pages.
Snitträntor läses den 1–10 varje månad, och därefter bara för banker som saknar förra månadens. Är alla värden desamma sparas och publiceras inget.
Synken kan också startas för hand under Actions, "Synka räntor", "Run workflow".
