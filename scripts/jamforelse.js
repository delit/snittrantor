#!/usr/bin/env node
// Hämtar snitträntor från Konsumenternas Bank- och finansbyrås jämförelse (alla banker utom sparbankerna,
// månad för månad sedan januari 2023) och fyller på synkfilen med dem.
//
// Körs före spara.js:   node scripts/jamforelse.js (fyller på data/synk.json)
// Bara äldre månader:   node scripts/jamforelse.js --historik fil.json   (skriver en egen synkfil)
//
// Värden som redan står i synkfilen (lästa på bankens egen sida) skrivs aldrig över. Skillnader skrivs ut.
// Listräntorna jämförs bara: jämförelsen uppdateras mer sällan än bankernas egna sidor.
const fs = require("fs");
const path = require("path");

const URL = "https://konsumenternasbankochfinansbyra.se/konsumentstod/jamforelser/lan--betalningar/lan/jamfor-borantor";
const ROOT = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const MONTHS = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

function parseTables(html, banks) {
  const idOf = (name) => (banks.find((b) => b.group !== "sparbank" && name.startsWith(b.name)) || {}).id;
  const out = { list: null, listDate: (html.match(/senast uppdaterade (\d{4}-\d{2}-\d{2})/) || [])[1] || null, avg: {} };
  for (const [table] of html.matchAll(/<table[\s\S]*?<\/table>/g)) {
    const caption = text((table.match(/<caption[\s\S]*?<\/caption>/) || [""])[0]);
    const m = caption.match(/^Genomsnittsräntor ([a-zåäö]+) (\d{4})$/i);
    const isList = /^Aktuella listräntor/.test(caption);
    if (!m && !isList) continue;
    const rows = [...table.matchAll(/<tr[\s\S]*?<\/tr>/g)].map(([r]) => [...r.matchAll(/<t[hd][\s\S]*?<\/t[hd]>/g)].map(([c]) => text(c)));
    const keys = rows[0].map((h) => { const k = h.match(/^(\d+)[ -]?(mån|år)/); return k ? k[1] + (k[2] === "mån" ? "m" : "y") : null; });
    const res = {};
    for (const row of rows.slice(1)) {
      const id = idOf(row[0]);
      if (!id) continue;
      res[id] = {};
      row.forEach((c, i) => { if (keys[i] && /^\d+[.,]\d+$/.test(c)) res[id][keys[i]] = parseFloat(c.replace(",", ".")); });
    }
    if (isList) out.list = res;
    else out.avg[`${m[2]}-${String(MONTHS.indexOf(m[1].toLowerCase()) + 1).padStart(2, "0")}`] = res;
  }
  return out;
}

// { list, listDate, avg } för de vanliga bankerna.
async function fetchComparison(banks) {
  const res = await fetch(URL, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`Sidan svarade ${res.status}`);
  const k = parseTables(await res.text(), banks);
  if (!k.list || Object.keys(k.avg).length < 12) throw new Error("Sidan ser annorlunda ut: tabellerna hittades inte");
  return k;
}

async function main() {
  const banks = read(path.join(ROOT, "banks.json"));
  const data = read(path.join(ROOT, "data", "rates.json"));
  const onlyHistory = process.argv[2] === "--historik";
  const file = path.resolve(process.argv[onlyHistory ? 3 : 2] || path.join(ROOT, "data", "synk.json"));

  const k = await fetchComparison(banks);
  const months = Object.keys(k.avg).sort().reverse();

  const sync = onlyHistory ? { syncedAt: new Date().toISOString(), partial: true, banks: {} } : read(file);
  const fmt = (v) => (v === undefined ? "–" : v.toFixed(2).replace(".", ","));
  const diffs = [], listDiffs = [], filled = [], missing = [];
  let added = 0;

  for (const bank of banks) {
    if (bank.group === "sparbank") continue;
    const id = bank.id, month = months.find((m) => Object.keys(k.avg[m][id] || {}).length);
    if (!month) { missing.push(bank.name); continue; }
    const saved = data.banks[id]?.avg || {};
    const known = new Map((data.history || []).filter((h) => h.bank === id && h.type === "avg").map((h) => [h.month, h.rates]));
    if (saved.month) known.set(saved.month, saved.rates);
    const older = months.filter((m) => m < month && !known.has(m) && Object.keys(k.avg[m][id] || {}).length).map((m) => ({ month: m, rates: k.avg[m][id] }));

    if (onlyHistory) {
      if (older.length) sync.banks[id] = { avgHistory: older };
      added += older.length;
      continue;
    }
    const b = sync.banks[id];
    if (b?.onlyList) continue; // har redan förra månadens snitträntor
    if (!b) { if (sync.partial) continue; missing.push(`${bank.name} (saknas i synkfilen)`); continue; }
    if (!b.avg || !Object.keys(b.avg).length) {
      // Känner vi redan till månaden behålls de sparade värdena, och jämförelsen fyller bara luckor.
      if (saved.month && saved.month > month) missing.push(`${bank.name} (${saved.month} finns inte i jämförelsen än)`);
      else {
        b.avg = { ...k.avg[month][id], ...(saved.month === month ? saved.rates : {}) };
        b.avgMonth = month;
        filled.push(`${bank.name} ${month}`);
      }
    }
    if (b.avg && b.avgMonth) {
      const other = k.avg[b.avgMonth]?.[id] || {};
      for (const [t, v] of Object.entries(b.avg)) if (other[t] !== undefined && other[t] !== v) diffs.push(`${bank.name} ${t} ${b.avgMonth}: ${fmt(v)} i synken, ${fmt(other[t])} i jämförelsen`);
      const prev = months.find((m) => m < b.avgMonth);
      if (!b.avgPrev && prev && (known.get(prev) || Object.keys(k.avg[prev][id] || {}).length)) { b.avgPrev = known.get(prev) || k.avg[prev][id]; b.avgPrevMonth = prev; }
      const have = new Set((b.avgHistory || []).map((h) => h.month));
      const extra = older.filter((h) => h.month < b.avgMonth && h.month !== b.avgPrevMonth && !have.has(h.month));
      if (extra.length) { b.avgHistory = [...(b.avgHistory || []), ...extra]; added += extra.length; }
    }
    for (const [t, v] of Object.entries(b.list || {})) { const o = k.list[id]?.[t]; if (o !== undefined && o !== v) listDiffs.push(`${bank.name} ${t}: ${fmt(v)} hos banken, ${fmt(o)} i jämförelsen`); }
  }

  fs.writeFileSync(file, JSON.stringify(sync, null, 2) + "\n");
  console.log(`Jämförelsen läst: ${months.length} månader, senast ${months[0]}. Listräntor uppdaterade där ${k.listDate || "okänt datum"}.`);
  if (filled.length) console.log("\nSnitträntor hämtade: " + filled.join(", "));
  if (added) console.log(`\nÄldre månader som saknades: ${added} rader.`);
  if (missing.length) console.log("\nLäs på bankens egen sida:\n- " + missing.join("\n- "));
  if (diffs.length) console.log("\nKONTROLLERA snitträntor som skiljer sig:\n- " + diffs.join("\n- "));
  if (listDiffs.length) console.log("\nListräntor som skiljer sig (banken kan ha ändrat efter jämförelsens datum – bankens sida gäller):\n- " + listDiffs.join("\n- "));
}
module.exports = { fetchComparison };
if (require.main === module) main().catch((e) => { console.error("Kunde inte läsa jämförelsen: " + e.message); process.exitCode = 1; });
