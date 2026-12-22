// Skriver HTML-sidorna från delarna här nedanför: node fargladorna/bygg.js
const fs = require("fs"), path = require("path");
const PIL = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V4m0 0L3 8m4-4l4 4M17 4v16m0 0l-4-4m4 4l4-4"/></svg>';
const DECO = '<svg class="deco" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#85ced1" stroke-width="22"><circle cx="58" cy="62" r="34"/><circle cx="146" cy="140" r="34"/><path d="M158 34L46 168" stroke-linecap="round"/></g></svg>';
const STALE = '<p class="stale" id="stale" role="status" hidden></p>';
const EXCEL = ["xlsx"];
function page(file, title, desc, body, scripts, note) {
  fs.writeFileSync(path.join(__dirname, file), `<!DOCTYPE html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="icon" type="image/svg+xml" href="ikon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400..800&family=Unbounded:wght@500..800&display=swap">
<link rel="stylesheet" href="css/stil.css">
<script src="js/bas.js"></script>
</head>
<body>
<main id="main" tabindex="-1"${note ? ` data-note="${note}"` : ""}>
${body.trim()}
</main>
${scripts.length ? ["data/rates.js", "data/icons.js", "js/workbook.js", ...scripts.map((s) => `js/${s}.js`)].map((s) => `<script src="${s}"></script>`).join("\n") : "<script>Bas.start();</script>"}
</body>
</html>
`);
}

const ARROW = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6l6 6-6 6"/></svg>';

page("index.html", "Snitträntor för bolån", "Jämför snitträntor och listräntor för bolån hos 12 svenska banker.", `
${STALE}
<div class="dock"><div id="typer"></div><div id="tider"></div></div>
<div class="grid">
  <section class="box blue answer m12" style="--w:5">${DECO}<h1 id="rubrik"></h1><div class="num big" id="stor"></div><div class="who" id="vem"></div></section>
  <section class="box m12" style="--w:7"><div class="head"><div><h2 id="listrubrik"></h2><p id="galler"></p></div></div><ol class="rank" id="rader"></ol><p class="note" style="margin-top:12px">Längden visar skillnaden mellan bankerna, inte från noll.</p></section>
  <section class="box orange" aria-labelledby="kostrubrik"><div class="money"><div><h2 id="kostrubrik">Vad kostar räntan?</h2><div class="loan"><label for="lan">Ditt lån</label><output class="num" id="lanvisa" for="lan"></output></div><input id="lan" type="range" min="500000" max="8000000" step="100000"><a class="more" href="kalkyl.html">Räkna med avdrag och amortering</a></div><div class="trio" id="svar"></div></div></section>
  <section class="box night m12" style="--w:7"><h2 id="utvrubrik"></h2><div class="lead" id="andring"></div><div class="chart" id="graf"></div><div class="keys" id="nyckel"></div></section>
  <section class="box m12" style="--w:5"><h2>Så långt under listpriset</h2><p class="note">Listräntan minus snitträntan, i procentenheter. Visar ungefär hur mycket rabatt kunderna har fått.</p><ol class="diff" id="skillnad"></ol></section>
  <section class="box"><div class="head"><div><h2 id="tabrubrik"></h2><p id="tabnot"></p></div><div class="tools"><button class="btn" id="pilar" aria-pressed="false">${PIL}Förändring</button><div id="export"></div></div></div><div class="tab rand" id="tabell"></div><div class="legend"><span><i class="sw" style="--c:var(--lo)"></i>Lägst</span><span><i class="sw" style="--c:var(--hi)"></i>Högst</span><span id="andrat"></span></div></section>
</div>`, [...EXCEL, "rantor"]);

page("sparbanker.html", "Sparbankernas snitträntor", "Jämför snitträntor för bolån hos 55 sparbanker.", `
<div class="title"><h1>Sparbankernas snitträntor</h1><p id="galler"></p></div>
${STALE}
<div class="dock"><div id="tider"></div></div>
<div class="grid">
  <section class="box blue answer m12" style="--w:5">${DECO}<h2 id="rubrik"></h2><div class="num big" id="stor"></div><div class="who" id="vem"></div></section>
  <div class="grid m12" id="rutor" style="grid-column:span var(--w);--w:7;grid-template-columns:1fr 1fr"></div>
  <section class="box"><div class="head"><div><h2 id="listrubrik"></h2></div><div class="tools"><input class="search" type="search" id="sok" placeholder="Sök sparbank" aria-label="Sök sparbank" autocomplete="off" style="flex:1 1 190px"><div id="vy" style="background:var(--track)"></div><button class="btn" id="pilar" aria-pressed="false">${PIL}Förändring</button><div id="export"></div></div></div><div class="tab rand" id="tabell"></div><ol class="rank slim" id="stapel" hidden></ol><p id="ingen" hidden style="padding:24px 8px">Ingen sparbank hittades.</p><div class="legend"><span><i class="sw" style="--c:var(--lo)"></i>Lägst</span><span><i class="sw" style="--c:var(--hi)"></i>Högst</span><span id="andrat"></span></div></section>
  <section class="box night"><div class="head"><div><h2 id="utvrubrik"></h2><p id="utvnot"></p></div><div class="tools"><div class="drop" id="valj"><button class="btn">Välj sparbanker</button><div class="drop-panel"><input class="search" type="search" id="valsok" placeholder="Sök sparbank" aria-label="Sök sparbank att visa i diagrammet" autocomplete="off"><div class="drop-info"><span id="valda"></span><button class="btn" id="rensa" style="min-height:38px">Rensa</button></div><div class="opts" id="val" role="group" aria-label="Sparbanker i diagrammet"></div></div></div></div></div><div class="lead" id="andring"></div><div class="chart" id="graf"></div><div class="keys" id="nyckel"></div></section>
  <div class="grid" id="perioden" style="grid-column:1/-1"></div>
  <section class="box"><h2>Vad är en sparbank?</h2><p class="prose">En lokal bank som ska göra nytta för sin bygd, inte ge vinst till enskilda ägare.</p><div class="three"><div><h3>Lokal</h3><p>Varje sparbank har eget huvudkontor och egen styrelse, och finns nära sina kunder.</p></div><div><h3>Överskott till bygden</h3><p>En del av överskottet går till bland annat idrott, utbildning och kultur på orten.</p></div><div><h3>Samarbetar med Swedbank</h3><p>Fristående banker som delar bland annat it-system med Swedbank.</p></div></div></section>
</div>`, [...EXCEL, "sparbanker"], "Räntorna är hämtade från sparbankernas egna sidor och kan vara felaktiga eller inaktuella. I en liten bank med få nya lån kan snittet svänga mycket mellan månaderna. Kontrollera alltid med banken. Sidan är fristående från bankerna och är inte finansiell rådgivning.");

page("utveckling.html", "Bolåneräntornas utveckling sedan 2023", "Se hur bankernas snitträntor för bolån har ändrats månad för månad sedan 2023.", `
<div class="title"><h1>Räntornas utveckling</h1><p id="galler"></p></div>
${STALE}
<div class="dock"><div id="tider"></div><div id="perioder"></div></div>
<div class="grid">
  <section class="box night m12" style="--w:8"><h2 id="utvrubrik"></h2><div class="lead" id="andring"></div><div class="chart" id="graf"></div><div class="keys" id="nyckel"></div></section>
  <section class="box m12" style="--w:4"><h2>Visa banker</h2><p class="note" id="valnot">Välj upp till fem. Ändringen gäller perioden.</p><div class="pickers" id="banker" role="group" aria-label="Banker i diagrammet"></div></section>
  <div class="grid" id="rutor" style="grid-column:1/-1"></div>
  <section class="box"><div class="head"><div><h2>Då och nu för varje bindningstid</h2></div><div class="legend" id="danu" style="margin:0"></div></div><ol class="db" id="tidrader"></ol></section>
  <section class="box"><div class="head"><div><h2 id="tabrubrik"></h2><p>Snittränta i procent, nyast först</p></div><div class="tools"><div id="export"></div></div></div><div class="tab rand" id="tabell" tabindex="0" role="region" aria-label="Alla månader, går att rulla i sidled"></div><div class="legend"><span><i class="sw" style="--c:var(--lo)"></i>Lägst den månaden</span><span><i class="sw" style="--c:var(--hi)"></i>Högst den månaden</span></div></section>
</div>`, [...EXCEL, "utveckling"], "Snitträntan är vad bankens kunder i genomsnitt har fått under månaden. Räntorna är hämtade från offentliga uppgifter och kan vara felaktiga eller inaktuella. Sidan är fristående från bankerna och är inte finansiell rådgivning.");

page("kalkyl.html", "Räkna på ditt bolån", "Räkna ut vad ditt bolån kostar i månaden hos olika banker, med ränteavdrag och amortering.", `
<div class="title"><h1>Räkna på ditt bolån</h1><p id="galler"></p></div>
${STALE}
<div class="dock"><div id="typer"></div><div id="tider"></div></div>
<div class="grid">
  <section class="box orange m12" style="--w:7" aria-label="Ditt lån"><div class="field" style="margin-top:0"><label for="lan">Ditt bolån</label><div class="inp xl"><input id="lan" type="text" inputmode="numeric" autocomplete="off" maxlength="12"><span>kr</span></div></div><input id="reglage" type="range" min="100000" max="10000000" step="50000" aria-label="Bolån, reglage">
    <div class="fields"><div class="field"><span>Amortering per år</span><div id="amort"></div></div><div class="field"><span>Ränteavdrag</span><div id="avdrag"></div></div></div>
    <div class="field"><label for="egen">Din ränta i dag (valfritt)</label><div class="inp"><input id="egen" type="text" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="t.ex. 3,25"><span>%</span></div></div></section>
  <section class="box blue total m12" style="--w:5"><h2>Att betala per månad</h2><div class="sel" id="sumbank" style="margin-top:14px"></div><div class="num big" id="summa"></div><p id="sumnot"></p><div class="split" id="delar" aria-hidden="true"><i></i><i></i></div><dl class="lines" id="poster"></dl></section>
  <div class="grid" id="rutor" style="grid-column:1/-1"></div>
  <section class="box cost"><div class="head"><div><h2 id="kostrubrik"></h2><p id="kostnot"></p></div></div><ol class="rank" id="rader"></ol><p class="note" id="saknas" style="margin-top:12px"></p></section>
  <section class="box"><h2>Jämför två banker</h2><div class="duel"><div><div class="sel" id="va"></div><div class="num"></div><p></p></div><div><div class="sel" id="vb"></div><div class="num"></div><p></p></div></div><p class="verdict" id="dom"></p><div class="legend" id="domnyckel" style="margin-top:22px"></div><ol class="db" id="domrader"></ol></section>
  <section class="box"><div class="head"><div><h2>Alla bindningstider</h2><p id="tabnot"></p></div></div><div class="tab rand" id="tabell" tabindex="0" role="region" aria-label="Räntekostnad per bindningstid, går att rulla i sidled på mobil"></div><div class="legend"><span><i class="sw" style="--c:var(--lo)"></i>Lägst</span><span><i class="sw" style="--c:var(--hi)"></i>Högst</span></div></section>
</div>`, ["kalkyl"], "Beräkningen är ett räkneexempel, inte ett erbjudande. Din ränta kan bli högre eller lägre. Ränteavdraget räknas med 30 % upp till 100 000 kr i ränta per person och år och 21 % på resten. Räntorna är hämtade från offentliga uppgifter och kan vara felaktiga eller inaktuella. Sidan är fristående från bankerna och är inte finansiell rådgivning.");

page("lagsta-rantan.html", "Lägsta bolåneräntan", "De tio lägsta snitträntorna för bolån bland banker och sparbanker.", `
<div class="title"><h1>Lägsta bolåneräntan</h1><p id="galler"></p></div>
${STALE}
<div class="dock"><div id="tider"></div></div>
<section class="box blue answer winner" id="etta"></section>
<ol class="grid" id="resten" style="margin-top:var(--gap)"></ol>
<p class="note" id="not" style="margin:16px 4px 0;color:inherit"></p>`, ["lagsta"], "Snitträntan är vad bankens kunder i genomsnitt har fått under månaden. Din ränta kan bli högre eller lägre. Räntorna är hämtade från offentliga uppgifter och kan vara felaktiga eller inaktuella. Sidan är fristående från bankerna och är inte finansiell rådgivning.");

page("om.html", "Om snittrantor.se", "Vad sidan visar, skillnaden mellan snittränta och listränta och var räntorna kommer ifrån.", `
<div class="grid om">
  <section class="box blue answer about m12" style="--w:7"><svg class="deco" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#85ced1" stroke-width="22"><circle cx="58" cy="62" r="34"/><circle cx="146" cy="140" r="34"/><path d="M158 34L46 168" stroke-linecap="round"/></g></svg><h1>Om sidan</h1><div><p class="claim">Se vad kunderna faktiskt betalar</p><p class="intro">Bankens listränta är bara utgångsläget. Här jämför du den med snitträntan, hos <span id="n1"></span> banker och <span id="n2"></span> sparbanker.</p></div></section>
  <section class="box m12" style="--w:5"><h2>Listränta eller snittränta?</h2><div id="jamfor"></div><p class="cmp-sum" id="skillnad"></p><p class="note" id="underlag"></p></section>

  <a class="box go green m-full" style="--w:4" href="lagsta-rantan.html"><h2>Hitta den lägsta räntan</h2><p>De tio lägsta snitträntorna för varje bindningstid.</p>${ARROW}</a>
  <a class="box go orange m-full" style="--w:4" href="kalkyl.html"><h2>Räkna på ditt bolån</h2><p>Se vad ditt lån kostar hos varje bank.</p>${ARROW}</a>
  <a class="box go night m-full" style="--w:4" href="utveckling.html"><h2>Följ utvecklingen</h2><p>Snitträntorna månad för månad sedan 2023.</p>${ARROW}</a>

  <section class="box m12" style="--w:7"><h2>Bankerna på sidan</h2><ul class="chips" id="banker"></ul><p class="prose">Sparbankerna finns på <a href="sparbanker.html">en egen sida</a>, med snitträntor.</p></section>
  <section class="box m12" style="--w:5"><h2>Så aktuella är räntorna</h2><dl class="facts"><div><dt>Senast ändrade</dt><dd id="datum"></dd></div><div><dt>Snitträntor för</dt><dd id="manad"></dd></div><div><dt>Historik från</dt><dd>2023</dd></div></dl></section>

  <section class="box"><h2>Frågor och svar</h2><div class="faq">
    <details><summary>Var kommer räntorna ifrån?</summary><p>Från bankernas egna sidor och från Konsumenternas Bank- och finansbyrå, <a href="https://konsumenternasbankochfinansbyra.se" target="_blank" rel="noopener">konsumenternasbankochfinansbyra.se<span class="sr"> (öppnas i ny flik)</span></a>. Orimligt stora hopp sparas inte.</p></details>
    <details><summary>Hur ofta uppdateras de?</summary><p>Listräntorna kontrolleras varje vardag. Nya snitträntor kommer en gång i månaden, när bankerna har publicerat dem.</p></details>
    <details><summary>Varför får jag en annan ränta?</summary><p>Räntan beror bland annat på lånets storlek, belåningsgraden och vad du förhandlar fram. Snitträntan är ett bra riktmärke i det samtalet.</p></details>
    <details><summary>Varför står det ett streck hos en bank?</summary><p>Då finns ingen uppgift. Banken kanske inte erbjuder bindningstiden, eller redovisar inget snitt för den.</p></details>
  </div></section>
</div>`, ["om"]);
