<div align="center">

<a href="https://delit.github.io/snittrantor/"><picture><source media="(prefers-color-scheme: dark)" srcset="bilder/logga-mork.png"><img src="bilder/logga-ljus.png" alt="snittrantor.se" width="420"></picture></a>

**Vad betalar andra för sina bolån?**<br>
Snitträntor och listräntor från svenska banker, samlade på ett ställe.

[![Synka räntor](https://github.com/delit/snittrantor/actions/workflows/synka.yml/badge.svg)](https://github.com/delit/snittrantor/actions/workflows/synka.yml)

### [Öppna sidan](https://delit.github.io/snittrantor/)

</div>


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

## Grafisk profil

Stora färgade lådor, stora siffror och lite text. Varje färg har en uppgift, så att det går att se vad en låda handlar om innan man läser den.

### Färger

![Färgerna med namn, uppgift och färgkod, för ljust och mörkt läge](bilder/profil-farger.png)

| Färg | Används till | Ljust läge | Mörkt läge | Text ovanpå |
|---|---|---|---|---|
| Turkos | Bakgrund | `#85CED1` | `#062A33` | Natt, vit i mörkt läge |
| Vit | Uppgifter: listor och tabeller | `#FFFFFF` | `#0F3F4A` | Natt, vit i mörkt läge |
| Dimma | Staplar och knappar | `#E3F0F1` | `#1B5562` | Natt, vit i mörkt läge |
| Blå | Svaret: den lägsta räntan | `#2A35E8` | Samma | Vit |
| Natt | Utveckling över tid, och all mörk text | `#0A1440` | `#0D1959` | Vit |
| Orange | Pengar: vad lånet kostar | `#FF8A4C` | Samma | Natt |
| Grön | Lägst | `#7ED68D` | Samma | Natt |
| Rosa | Högst | `#FFA6D0` | Samma | Natt |

### Typsnitt

![Unbounded för rubriker och stora tal, Figtree för text, knappar och tabeller](bilder/profil-typ.png)

| Typsnitt | Används till | Vikt | Storlek |
|---|---|---|---|
| [Unbounded](https://fonts.google.com/specimen/Unbounded) | Logga, rubriker och stora tal | 700 | Rubriker 16–42 px, största talet upp till 170 px |
| [Figtree](https://fonts.google.com/specimen/Figtree) | Text, knappar och tabeller | 500, 700 och 800 | 13–17 px, namn upp till 25 px |

Båda är gratis och hämtas från Google Fonts. Unbounded sätts tätt: −3,5 % mellan bokstäverna i rubriker och −5,5 % i stora tal. Siffror i tabeller är lika breda, så att de står rakt under varandra.

### Logga

![Loggan på ljus och mörk bakgrund, med frizon och minsta storlek](bilder/profil-logga.png)

Lämna luft runt loggan, minst halva symbolens höjd åt alla håll. Där det är trångt räcker symbolen.

| Fil | Används till |
|---|---|
| [`ikon.svg`](ikon.svg) | Symbolen, i alla storlekar |
| [`logga-ljus.png`](bilder/logga-ljus.png) | Hela loggan på ljus bakgrund |
| [`logga-mork.png`](bilder/logga-mork.png) | Hela loggan på mörk bakgrund |

### Former

![Blå låda med lägsta räntan, färgade lådor, valknappar och staplar](bilder/profil-former.png)

- **Lådor** har 38 px rundning, 28 px luft inuti och 14 px mellanrum. På mobil är måtten 30, 20 och 10 px.
- **Svaret** har ett större nedre högra hörn, 190 px på dator, samma form som symbolen. Det stora procenttecknet finns bara i blå lådor.
- **Knappar och staplar** är helt runda i ändarna. Det valda är alltid mörkt.
- **Bankernas ikoner** ligger på en vit rund platta, så att de syns på alla färger.

### Gör så här

![Tre exempel på rätt och fel: textfärg, färgernas betydelse och loggan](bilder/profil-guide.png)

1. Välj färg efter vad lådan handlar om, inte efter vad som ser bra ut bredvid.
2. Använd högst en blå låda per sida. Den ska ge svaret direkt.
3. Skriv vit text bara på blått och natt, eller i mörkt läge. Kontrasten ska vara minst 4,5:1.
4. Visa aldrig något bara med färg. Skriv alltid ut siffran eller namnet också.

Färger och mått ligger som variabler överst i [`css/stil.css`](css/stil.css). Ändra dem där, så följer hela sidan med.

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
