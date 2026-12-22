#!/usr/bin/env node
// Läser listräntor för de vanliga bankerna och skriver en ny synkfil (data/synk.json).
//
// 1. Bankens egen sida, där räntorna står direkt i sidan (OWN här nedanför). Den gäller alltid.
// 2. Jämförelsen, för banker vars sida inte går att läsa automatiskt. Den används bara om den är minst lika ny
//    som det vi redan har sparat.
// Skriptet gissar aldrig. Hittas inget värde behåller banken sina senast kända räntor.
const fs = require("fs"), path = require("path");
const { fetchComparison } = require("./jamforelse"), { parseCurrent, parseHistory, get } = require("./sparbanker");

const ROOT = path.join(__dirname, ".."), read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const ENT = { nbsp: " ", amp: "&", quot: '"', aring: "å", auml: "ä", ouml: "ö", Aring: "Å", Auml: "Ä", Ouml: "Ö", minus: "−", ndash: "–" };
const text = (h) => h.replace(/<[^>]+>/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&(\w+);/g, (m, k) => ENT[k] ?? m).replace(/\s+/g, " ").trim();
const tables = (h) => [...h.matchAll(/<table[\s\S]*?<\/table>/g)].map(([t]) => [...t.matchAll(/<tr[\s\S]*?<\/tr>/g)].map(([r]) => [...r.matchAll(/<t[hd][\s\S]*?<\/t[hd]>/g)].map(([c]) => text(c))));
const termOf = (s) => { const m = (s || "").match(/^(\d+) ?(mån|år)/i), k = m && m[1] + (m[2].toLowerCase() === "mån" ? "m" : "y"); return k && (k === "3m" || (/y$/.test(k) && +m[1] <= 10)) ? k : null; };
const rate = (s) => { const m = (s || "").match(/^(\d{1,2}[.,]\d{1,2}) ?%?$/); return m ? parseFloat(m[1].replace(",", ".")) : null; };
const dateOf = (s) => { const iso = (s || "").match(/\d{4}-\d{2}-\d{2}/); if (iso) return iso[0]; const m = (s || "").toLowerCase().match(/(\d{1,2}) ([a-zåäö]+) (20\d\d)/), i = m ? MONTHS.indexOf(m[2]) : -1; return i < 0 ? null : `${m[3]}-${String(i + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`; };

// head = rubrikraden som bara listräntetabellen har. col = kolumnen med räntan. date = när den ändrades.
// change = ändringen, bara hos banker som skriver ut minus vid sänkning (det gör inte Nordea).
const table = (head, col, date, change) => (html) => {
  const t = tables(html).find((rows) => rows.length > 3 && head.test((rows[0] || []).join(" | ")));
  if (!t) return null;
  const at = (re) => (re ? t[0].findIndex((c) => re.test(c)) : -1), c = at(col), d = at(date), ch = at(change), out = { list: {}, dates: {}, deltas: {} };
  for (const r of t.slice(1)) {
    const k = termOf(r[0]), v = rate(r[c]);
    if (!k || v === null) continue;
    out.list[k] = v;
    if (d > 0 && dateOf(r[d])) out.dates[k] = dateOf(r[d]);
    const m = ch > 0 && (r[ch] || "").replace(/[−–]/g, "-").replace(/\s/g, "").match(/^([+-]?)(\d+[.,]\d+)%?$/);
    if (m) out.deltas[k] = (m[1] === "-" ? -1 : 1) * parseFloat(m[2].replace(",", "."));
  }
  return out;
};
const OWN = {
  swedbank: table(/Snittränta.*\| Listränta/, /^Listränta/),
  nordea: table(/^Bindningstid.*\| Ränta \| Ändring \| Senast ändrad/, /^Ränta$/, /^Senast ändrad/),
  sbab: table(/^Bindningstid \| Listränta/, /^Listränta/, /^Senast ändrad/),
  lansforsakringar: table(/^Bindningstid \| Ränta \| Ändring \| Datum/, /^Ränta$/, /^Datum/, /^Ändring/),
  danske: table(/^Bindningstid \| Senaste ändring \| Förändring \| Ränta/, /^Ränta$/, /^Senaste ändring/, /^Förändring/),
  landshypotek: table(/Effektiv ränta \| Ändrad \| Förändring/, /^Ränta$/, /^Ändrad/, /^Förändring/),
  // Räntorna står i kalkylatorns lista: "id":"3;3,80","text":"3 månader (ordinarie ränta 3,80 %)"
  skandia: (html) => { const list = {}; for (const m of text(html.replace(/<[a-z][^>]*?data-props="([^"]*)"[^>]*>/gi, "$1").replace(/[<>]/g, " ")).matchAll(/(\d+) (månader|år) \(ordinarie ränta (\d+,\d+) %\)/g)) { const k = termOf(`${m[1]} ${m[2]}`); if (k) list[k] = rate(m[3]); } return { list, dates: {}, deltas: {} }; },
};
const OWN_AVG = ["swedbank", "danske", "lansforsakringar", "landshypotek"]; // snitträntan står på samma sida

async function main() {
  const banks = read("banks.json").filter((b) => b.group !== "sparbank"), data = read("data/rates.json"), now = process.env.SYNKTID || new Date().toISOString();
  // Snitträntor läses för alla den 1–10, och därefter bara för banker som saknar förra månadens.
  const wantAvg = (b) => process.env.SNITT !== "0" || !(data.banks[b.id]?.avg?.month >= process.env.MANAD), sync = { syncedAt: now, banks: {} }, from = { own: [], other: [] }, notes = [];
  const cmp = await fetchComparison(banks).catch((e) => { notes.push(`Jämförelsen kunde inte läsas (${e.message})`); return null; });
  await Promise.all(banks.map(async (b) => {
    const withAvg = wantAvg(b), e = (sync.banks[b.id] = withAvg ? {} : { onlyList: true }), saved = data.banks[b.id]?.list, other = cmp?.list?.[b.id] || {};
    if (OWN[b.id]) {
      try {
        const html = await get(b.listUrl), r = OWN[b.id](html);
        if (!r || Object.keys(r.list).length < 4) throw new Error("tabellen med listräntor hittades inte");
        e.list = r.list; from.own.push(b.name);
        for (const k of Object.keys(r.list)) {
          const old = saved?.rates?.[k], delta = r.deltas[k] ?? (typeof old === "number" && old !== r.list[k] ? Math.round((r.list[k] - old) * 100) / 100 : null);
          if (delta && r.dates[k]) (e.listChanges ??= {})[k] = { delta, date: r.dates[k] };
          if (other[k] !== undefined && other[k] !== r.list[k]) notes.push(`${b.name} ${k}: ${r.list[k]} hos banken, ${other[k]} i jämförelsen (bankens gäller)`);
        }
        if (withAvg && OWN_AVG.includes(b.id)) { const a = parseCurrent(html); if (a) { e.avg = a.rates; e.avgMonth = a.month; } }
      } catch (x) { notes.push(`${b.name}: ${x.message} – använder jämförelsen`); }
    }
    if (withAvg && b.id === "stabelo") { // saknar listränta, och jämförelsen saknar ofta bindningstider
      try { const h = parseHistory(await get(b.avgUrl)), m = Object.keys(h).sort().reverse(); if (!m.length) throw new Error("tabellen hittades inte"); Object.assign(e, { avg: h[m[0]], avgMonth: m[0], avgPrev: h[m[1]], avgPrevMonth: m[1] }); }
      catch (x) { notes.push(`${b.name}: snitträntorna kunde inte läsas (${x.message})`); }
    }
    if (!e.list && !b.noList) {
      const fresh = cmp?.listDate && cmp.listDate >= (saved?.fetchedAt || "").slice(0, 10);
      if (fresh && Object.keys(other).length >= 4) { e.list = other; from.other.push(b.name); }
      else notes.push(`${b.name}: ingen nyare uppgift om listräntan, behåller den sparade`);
    }
  }));
  fs.writeFileSync(path.join(ROOT, "data", "synk.json"), JSON.stringify(sync, null, 2) + "\n");
  console.log(`Listräntor från bankens egen sida: ${from.own.join(", ") || "inga"}\nListräntor från jämförelsen (${cmp?.listDate || "–"}): ${from.other.join(", ") || "inga"}`);
  if (notes.length) console.log("\nAtt känna till:\n- " + notes.join("\n- "));
  if (from.own.length + from.other.length < banks.filter((b) => !b.noList).length / 2) throw new Error("Färre än hälften av bankernas listräntor kunde läsas");
}
module.exports = { OWN };
if (require.main === module) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
