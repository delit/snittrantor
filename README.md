<div align="center">

<a href="https://delit.github.io/snittrantor/"><picture><source media="(prefers-color-scheme: dark)" srcset="bilder/logga-mork.png"><img src="bilder/logga-ljus.png" alt="snittrantor.se" width="420"></picture></a>

**Vad betalar andra för sina bolån?**<br>
Snitträntor och listräntor från svenska banker, samlade på ett ställe.

[![Synka räntor](https://github.com/delit/snittrantor/actions/workflows/synka.yml/badge.svg)](https://github.com/delit/snittrantor/actions/workflows/synka.yml)

### [Öppna sidan](https://delit.github.io/snittrantor/)

</div>

<picture><source media="(prefers-color-scheme: dark)" srcset="bilder/rantor-morkt.png"><img src="bilder/rantor-ljust.png" alt="Startsidan med den lägsta snitträntan och alla banker i ordning"></picture>

## Om sidan

Bankernas **listränta** är priset före förhandling. **Snitträntan** är vad kunderna i genomsnitt har fått under månaden, och därför ett bättre riktmärke när du ska förhandla.

Sidan visar båda för tolv banker, och snitträntor för 55 sparbanker. Räntorna uppdateras automatiskt.

| Sida | Innehåll |
|---|---|
| [Räntor](https://delit.github.io/snittrantor/) | Alla banker i ordning, från 3 månader till 5 år |
| [Utveckling](https://delit.github.io/snittrantor/utveckling.html) | Snitträntorna över tid, sedan 2023 |
| [Bolånekalkyl](https://delit.github.io/snittrantor/kalkyl.html) | Vad ditt lån kostar hos varje bank, med ränteavdrag och amortering |
| [Lägsta räntan](https://delit.github.io/snittrantor/lagsta-rantan.html) | De lägsta snitträntorna bland alla banker och sparbanker |
| [Sparbanker](https://delit.github.io/snittrantor/sparbanker.html) | Sparbankernas snitträntor och historik |

Sidan fungerar på dator, surfplatta och mobil, följer datorns ljusa eller mörka läge och kan exportera räntorna till Excel.

![Räntor, bolånekalkyl och sparbanker i mobilen](bilder/mobil.png)

![Räntornas utveckling med en linje för varje bank](bilder/utveckling.png)

## Källor

Räntorna kommer från bankernas egna sidor och från Konsumenternas Bank- och finansbyrå, [konsumenternasbankochfinansbyra.se](https://konsumenternasbankochfinansbyra.se).

De kan vara felaktiga eller inaktuella, så kontrollera alltid med banken. Sidan är fristående från bankerna och är inte finansiell rådgivning. Bankernas namn och logotyper tillhör respektive bank.

---

## Teknik

Statiska sidor i HTML, CSS och JavaScript, utan ramverk och utan paket att installera. Synken är skriven i Node.js och körs av GitHub Actions. Sidan ligger på GitHub Pages.

```mermaid
flowchart LR
  A[Bankernas sidor] --> C[Synk]
  B[Konsumenternas jämförelse] --> C
  C --> D{Nya värden?}
  D -- Ja --> E[Spara i data/] --> F[GitHub Pages]
  D -- Nej --> G[Inget ändras]
```

### Automatisk synk

[`synka.yml`](.github/workflows/synka.yml) körs vardagar kl. 10.00 svensk tid. GitHub kan starta den något senare.

| Datum | Listräntor | Snitträntor |
|---|---|---|
| 1–10 | Alla banker | De tolv bankerna, och sparbanker som saknar förra månaden |
| Från den 11:e | Alla banker | Bara de som saknar förra månaden |

- Är alla värden desamma sparas och publiceras inget.
- Värden under 0 eller över 15 %, och hopp på mer än 1 procentenhet, sparas inte.
- Går en bank inte att läsa behåller den sina senaste räntor.
- Misslyckas en hel källa markeras körningen som misslyckad.

Starta den för hand under **Actions → Synka räntor → Run workflow**.

### Köra lokalt

Kräver [Node.js](https://nodejs.org) 20 eller senare.

```bash
git clone https://github.com/delit/snittrantor.git
cd snittrantor
node scripts/synka.js
```

Öppna sedan `index.html` i webbläsaren. Ingen server behövs.

| Kommando | Gör |
|---|---|
| `node scripts/synka.js` | Synkar enligt reglerna ovan |
| `node scripts/synka.js --snitt` | Läser snitträntor oavsett datum |
| `node scripts/synka.js --alla` | Läser om allt, även sparbanker som redan är aktuella |
| `node bygg.js` | Skriver HTML-sidorna från mallarna |

### Filer

```text
├── bygg.js             Mallar för alla sidor. Ändra här, inte i HTML-filerna
├── banks.json          Bankerna och adresserna till deras räntesidor
├── css/  js/           Utseende och funktioner
├── data/
│   ├── rates.json      Räntor och historik
│   ├── rates.js        Samma data, läses av sidan
│   └── icons.js        Bankernas ikoner
├── scripts/
│   ├── synka.js        Kör hela synken
│   ├── listrantor.js   Listräntor, och snitträntor från bankernas egna sidor
│   ├── jamforelse.js   Snitträntor och historik från jämförelsen
│   ├── sparbanker.js   Sparbankernas snitträntor och historik
│   └── spara.js        Kontrollerar och sparar
└── bilder/             Bilder till den här filen
```
