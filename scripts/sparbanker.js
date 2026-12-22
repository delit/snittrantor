#!/usr/bin/env node
// Hämtar snitträntor (aktuell månad och historik) från alla sparbankers egna sidor och fyller på synkfilen.
//
// Körs före spara.js:   node scripts/sparbanker.js            (fyller på data/synk.json, hoppar över banker som redan är aktuella)
// Läs om alla:          node scripts/sparbanker.js --alla
// Bara sparbankerna:    node scripts/sparbanker.js --bara     (skriver en egen synkfil som bara rör sparbankerna)
//
// Adresserna står i banks.json: avgUrl (aktuell månad) och historyAvg (en rad per månad, saknas för några få).
// Skriptet gissar aldrig: hittas inte tabell och månad får banken "error" och behåller sina senaste värden.
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const FROM = "2023-01"; // äldre månader än så visas inte på sidan
const ENT = { nbsp: " ", amp: "&", aring: "å", auml: "ä", ouml: "ö", Aring: "Å", Auml: "Ä", Ouml: "Ö" };
const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&(\w+);/g, (m, k) => ENT[k] ?? m).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/\s+/g, " ").trim();

function monthOf(s) {
  const m = [...s.toLowerCase().matchAll(/(?:^|[^a-zåäö\d])(\d{1,2} )?(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)[a-zåäö]*\.? (20\d\d)/g)].filter((x) => !x[1]); // "5 november 2026" är ett ändringsdatum
  if (!m.length) return null;
  const [, , mon, year] = m[m.length - 1];
  return `${year}-${String(MONTHS.indexOf(mon) + 1).padStart(2, "0")}`;
}
const termOf = (s) => { const m = s.match(/^(\d+) ?(mån|år)/i); if (!m) return null; const k = m[1] + (m[2].toLowerCase() === "mån" ? "m" : "y"); return k === "3m" || (/y$/.test(k) && +m[1] <= 10) ? k : null; };
const rate = (s) => { const m = (s || "").match(/^(\d{1,2}[.,]\d{1,2}) ?%?$/); return m ? parseFloat(m[1].replace(",", ".")) : null; };

function tables(html) {
  let end = 0;
  return [...html.matchAll(/<table[\s\S]*?<\/table>/g)].map((m) => {
    const before = text(html.slice(end, m.index)).slice(-400);
    end = m.index + m[0].length;
    return { before, rows: [...m[0].matchAll(/<tr[\s\S]*?<\/tr>/g)].map(([r]) => [...r.matchAll(/<t[hd][\s\S]*?<\/t[hd]>/g)].map(([c]) => text(c))) };
  });
}

// Tabellen med en rad per bindningstid. Kolumnen med snittränta känns igen på rubriken.
function parseCurrent(html) {
  for (const { before, rows } of tables(html)) {
    if (rows.length < 4 || termOf(rows[0][1] || "")) continue;
    let col = rows[0].findIndex((c) => /snitt/i.test(c));
    // Sparbanken Spira: rubriken är bara "Ränta", och avsnittet ovanför heter Snitträntor.
    if (col < 0 && rows[0].length === 2 && /^ränta$/i.test(rows[0][1]) && /snittränt/i.test(before)) col = 1;
    if (col < 0) continue;
    const month = monthOf(rows[0][col]) || monthOf((rows[1] || [])[col] || "") || monthOf(before);
    const rates = {};
    for (const r of rows) { const k = termOf(r[0] || ""), v = rate(r[col]); if (k && v !== null) rates[k] = v; }
    if (month && Object.keys(rates).length) return { month, rates };
  }
  return null;
}
// Tabellen med en rad per månad.
function parseHistory(html) {
  const out = {};
  for (const { rows } of tables(html)) {
    const keys = (rows[0] || []).map((c) => termOf(c));
    if (keys.filter(Boolean).length < 4) continue;
    for (const r of rows.slice(1)) {
      const month = monthOf(r[0] || "");
      if (!month || month < FROM) continue;
      const rates = {};
      keys.forEach((k, i) => { const v = rate(r[i]); if (k && v !== null) rates[k] = v; });
      if (Object.keys(rates).length) out[month] ??= rates;
    }
  }
  return out;
}

async function get(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error(`sidan svarade ${r.status}`);
      return await r.text();
    } catch (e) { if (i) throw new Error(e.name === "TimeoutError" ? "sidan svarade inte" : e.message); }
  }
}

async function main() {
  const only = process.argv[2] === "--bara";
  const banks = read(path.join(ROOT, "banks.json")).filter((b) => b.group === "sparbank");
  const file = path.join(ROOT, "data", only ? "synk-sparbanker.json" : "synk.json");
  const sync = only ? { syncedAt: new Date().toISOString(), partial: true, banks: {} } : read(file);
  const notes = [], failed = [], months = {};
  // Snitträntor kommer en gång i månaden. Har banken redan förra månadens läses den inte igen.
  const saved = read(path.join(ROOT, "data", "rates.json")).banks, d = new Date(), last = process.env.MANAD || new Date(Date.UTC(d.getFullYear(), d.getMonth() - 1, 1)).toISOString().slice(0, 7);
  const done = (b) => !only && process.argv[2] !== "--alla" && saved[b.id]?.avg?.month >= last;
  const queue = banks.filter((b) => !done(b)), skipped = banks.length - queue.length;
  banks.filter(done).forEach((b) => { sync.banks[b.id] = { skipped: true }; });
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let b; (b = queue.shift());) {
      const e = (sync.banks[b.id] ??= {});
      try {
        const page = await get(b.avgUrl);
        const now = parseCurrent(page);
        if (!now) throw new Error("tabellen med snitträntor hittades inte");
        const hist = b.historyAvg ? parseHistory(await get(b.historyAvg).catch((x) => { notes.push(`${b.name}: historiken kunde inte läsas (${x.message})`); return ""; })) : parseHistory(page);
        const same = hist[now.month];
        for (const k of Object.keys(now.rates)) if (same && same[k] !== undefined && same[k] !== now.rates[k]) notes.push(`${b.name} ${k} ${now.month}: ${now.rates[k]} på huvudsidan men ${same[k]} i historiken`);
        const older = Object.keys(hist).filter((m) => m < now.month).sort().reverse();
        const [y, m] = now.month.split("-").map(Number), prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
        Object.assign(e, { avg: now.rates, avgMonth: now.month });
        delete e.error;
        if (hist[prev]) Object.assign(e, { avgPrev: hist[prev], avgPrevMonth: prev });
        e.avgHistory = older.map((x) => ({ month: x, rates: hist[x] }));
        months[now.month] = (months[now.month] || 0) + 1;
      } catch (x) { e.error = x.message; failed.push(`${b.name}: ${x.message} – ${b.avgUrl}`); }
    }
  }));
  fs.writeFileSync(file, JSON.stringify(sync, null, 2) + "\n");
  console.log(`Sparbanker: ${banks.length - skipped - failed.length} av ${banks.length - skipped} lästa${skipped ? `, ${skipped} redan aktuella` : ""}. Månad: ${Object.entries(months).map(([m, n]) => `${m} (${n})`).join(", ") || "–"}`);
  if (failed.length) console.log("\nKunde inte läsas:\n- " + failed.join("\n- "));
  if (notes.length) console.log("\nAtt kontrollera:\n- " + notes.join("\n- "));
  console.log(only ? "\nKör sedan: node scripts/spara.js data/synk-sparbanker.json" : "\nKör sedan: node scripts/spara.js");
  if (failed.length > 10) process.exitCode = 1; // enstaka fel behåller sina värden, många tyder på att något är trasigt
}

module.exports = { parseCurrent, parseHistory, get };
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
