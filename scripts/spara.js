#!/usr/bin/env node
// Tar emot resultatet av en synk (data/synk.json), kontrollerar värdena och uppdaterar data/rates.json + data/rates.js.
// Körs: node scripts/spara.js [sökväg till synkfil]
const fs = require("fs");
const path = require("path");
const { TERMS, monthLabel } = require("../js/workbook");

const ROOT = path.join(__dirname, "..");
const P = (...p) => path.join(ROOT, ...p);
const MAX_JUMP = 1.0; // procentenheter – större hopp än så flaggas och sparas inte

const CHECK_JUMP = 0.4; // hopp från och med detta sparas, men måste kontrolleras mot bankens sida

const banks = JSON.parse(fs.readFileSync(P("banks.json"), "utf8"));
const inputPath = process.argv[2] ? path.resolve(process.argv[2]) : P("data", "synk.json");
const input = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const syncedAt = input.syncedAt || new Date().toISOString();
// partial: true = bara de banker som finns i filen har lästs av (t.ex. en ny bank). Övriga rörs inte.
const partial = input.partial === true;

const dataPath = P("data", "rates.json");
const data = fs.existsSync(dataPath)
  ? JSON.parse(fs.readFileSync(dataPath, "utf8"))
  : { updatedAt: null, order: [], banks: {}, history: [] };

// Det som syns på sidan. Tidpunkter för hämtning räknas inte som en ändring.
const content = (d) => JSON.stringify(d, (k, v) => (["updatedAt", "fetchedAt", "lastError"].includes(k) ? undefined : v));
const before = content(data);
const firstSync = !data.updatedAt;
const termKeys = TERMS.map(([k]) => k);
const label = Object.fromEntries(TERMS);
const fmt = (v) => v.toFixed(2).replace(".", ",") + " %";
const changes = [];
const warnings = [];
const toCheck = [];
let addedMonths = 0;

// Ovanligt stora, men möjliga, förändringar. Flaggas bara när värdet är nytt, inte vid varje synk.
function flagJumps(fresh, base, known, name, url) {
  for (const [k, v] of Object.entries(fresh)) {
    const o = (base || {})[k];
    if (typeof o !== "number" || (known && known[k] === v)) continue;
    const diff = Math.round((v - o) * 100) / 100;
    if (Math.abs(diff) >= CHECK_JUMP) {
      toCheck.push(`${name} ${label[k]}: ${fmt(o)} → ${fmt(v)} (${diff > 0 ? "+" : "−"}${Math.abs(diff).toFixed(2).replace(".", ",")}) – ${url}`);
    }
  }
}

function clean(raw, who, rejected) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!termKeys.includes(k)) { warnings.push(`${who}: okänd bindningstid "${k}" ignorerades`); continue; }
    if (v === null || v === undefined || v === "") continue;
    const n = typeof v === "string" ? parseFloat(v.replace(",", ".").replace("%", "")) : v;
    if (typeof n !== "number" || !isFinite(n) || n <= 0 || n >= 15) {
      warnings.push(`${who} ${label[k]}: orimligt värde "${v}" ignorerades – behåller senast kända värde`);
      rejected.add(k);
      continue;
    }
    out[k] = Math.round(n * 100) / 100;
  }
  return out;
}

// { "3m": { "delta": 0.25, "date": "2026-11-05" } } – bankens egen uppgift om senaste ändring.
function cleanChanges(raw, who) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, c] of Object.entries(raw)) {
    if (!termKeys.includes(k) || !c) continue;
    const d = typeof c.delta === "string" ? parseFloat(c.delta.replace(",", ".").replace("−", "-")) : c.delta;
    if (typeof d !== "number" || !isFinite(d) || Math.abs(d) > MAX_JUMP) {
      warnings.push(`${who} ${label[k]}: orimlig ändring "${c.delta}" ignorerades`);
      continue;
    }
    out[k] = { delta: Math.round(d * 100) / 100, date: /^\d{4}-\d{2}-\d{2}$/.test(c.date || "") ? c.date : null };
  }
  return out;
}

// Listräntornas historik per bank: [{ from: "ÅÅÅÅ-MM-DD", rates, prio }], nyast först.
// Källor i prioritetsordning: bankens historiktabell (3) > ändring vi själva sett mellan synkar (2)
// > bankens uppgift om senaste ändring (1 = hela listan gäller från senaste ändringsdatum, 0 = bara de
// bindningstider som ändrades ett tidigare datum).
function buildListHistory(prevHist, raw, stated, rates, ownChanged, syncDate, who) {
  const map = new Map((prevHist || []).map((h) => [h.from, h]));
  const put = (from, r, prio) => {
    if (!from || !Object.keys(r).length) return;
    const ex = map.get(from);
    if (!ex || prio >= ex.prio) map.set(from, { from, rates: sortRates(r), prio });
  };
  const dates = [...new Set(Object.values(stated).map((c) => c.date).filter(Boolean))].sort().reverse();
  dates.forEach((d, i) => {
    if (i === 0) put(d, { ...rates }, 1);
    else put(d, Object.fromEntries(Object.entries(stated).filter(([, c]) => c.date === d).map(([k]) => [k, rates[k]])), 0);
  });
  if (ownChanged) put(syncDate, { ...rates }, 2);
  // Ingen uppgift alls om när listan ändrades: spara den som den såg ut vid synken.
  if (!map.size && syncDate) put(syncDate, { ...rates }, 2);
  if (Array.isArray(raw)) {
    for (const row of raw) {
      if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(row.date || "")) { warnings.push(`${who}: historikrad utan giltigt datum ignorerades`); continue; }
      put(row.date, clean(row.rates, `${who} ${row.date}`, new Set()), 3);
    }
  }
  return [...map.values()].sort((a, b) => (a.from < b.from ? 1 : -1));
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sortRates = (r) => Object.fromEntries(termKeys.filter((k) => k in r).map((k) => [k, r[k]]));

data.order = banks.map((b) => b.id);
for (const bank of banks) {
  const prevBank = data.banks[bank.id] || {};
  const b = (data.banks[bank.id] = {
    ...prevBank,
    name: bank.name,
    listUrl: bank.listUrl,
    avgUrl: bank.avgUrl,
    pageUrl: bank.pageUrl || bank.listUrl,
    group: bank.group || "bank",
    ...(bank.noList ? { noList: true } : {}),
  });
  if (bank.noList) delete b.list; // t.ex. sparbankerna: bara snitträntor visas
  if (partial && !(input.banks || {})[bank.id]) continue;
  const inp = (input.banks || {})[bank.id] || {};
  if (inp.skipped || (input.onlyList && bank.noList)) continue; // redan aktuell, eller lästes inte den här gången

  if (inp.error) {
    b.lastError = { message: inp.error, at: syncedAt };
    warnings.push(`${bank.name}: ${inp.error}`);
  }
  let gotSomething = false;

  for (const type of bank.noList ? ["avg"] : input.onlyList ? ["list"] : ["list", "avg"]) {
    const name = `${bank.name} ${type === "list" ? "listränta" : "snittränta"}`;
    const old = b[type];
    const rejected = new Set();
    const fresh = clean(inp[type], name, rejected);

    // Skydd mot felavläsningar: stora hopp sparas inte.
    if (old && old.rates) {
      for (const k of Object.keys(fresh)) {
        const o = old.rates[k];
        if (typeof o === "number" && Math.abs(fresh[k] - o) > MAX_JUMP) {
          warnings.push(`${name} ${label[k]}: ${fmt(o)} → ${fmt(fresh[k])} är ett för stort hopp – kontrollera sidan. Behåller ${fmt(o)}.`);
          rejected.add(k);
          delete fresh[k];
        }
      }
      // Avvisade värden ersätts med senast kända värde (bara om det är samma månad för snitträntor).
      const sameMonth = type === "list" || old.month === (inp.avgMonth || null);
      if (sameMonth && Object.keys(fresh).length) {
        for (const k of rejected) if (typeof old.rates[k] === "number") fresh[k] = old.rates[k];
      }
    }

    if (!Object.keys(fresh).length) {
      // Äldre sparad data utan historik: bygg den från de sparade ändringarna.
      if (type === "list" && old && old.rates && !old.history) {
        b.list = { ...old, history: buildListHistory(null, null, old.changes || {}, old.rates, false, (old.changedAt || syncedAt).slice(0, 10), name) };
      }
      if (!inp.error) warnings.push(`${name}: inga värden hittades – behåller senaste kända värden`);
      continue;
    }
    gotSomething = true;
    if (type === "list") flagJumps(fresh, old && old.rates, null, name, bank.listUrl);
    else {
      // Snitträntor jämförs med månaden innan: bankens egen historik i första hand.
      const sameMonth = old && old.month === (inp.avgMonth || null);
      const before = { ...(old ? (sameMonth ? old.prev : old.rates) : {}), ...clean(inp.avgPrev, name, new Set()) };
      flagJumps(fresh, before, sameMonth ? old.rates : null, name, bank.avgUrl);
    }
    const rates = sortRates(fresh);

    if (type === "list") {
      // Senaste ränteändring per bindningstid: bankens egen uppgift i första hand,
      // annars det vi själva ser mellan två synkar, annars den tidigare kända ändringen.
      const stated = cleanChanges(inp.listChanges, name);
      const own = {};
      if (old) {
        for (const k of termKeys) {
          if (rates[k] !== old.rates[k] && (k in rates || k in old.rates)) {
            changes.push(`${bank.name} listränta ${label[k]}: ${k in old.rates ? fmt(old.rates[k]) : "–"} → ${k in rates ? fmt(rates[k]) : "–"}`);
            if (typeof rates[k] === "number" && typeof old.rates[k] === "number") {
              own[k] = { delta: Math.round((rates[k] - old.rates[k]) * 100) / 100, date: syncedAt.slice(0, 10) };
            }
          }
        }
      }
      const rateChanges = {};
      for (const k of Object.keys(rates)) {
        const kept = old && old.rates[k] === rates[k] && old.changes ? old.changes[k] : undefined;
        const c = stated[k] || own[k] || kept;
        if (c) rateChanges[k] = c;
      }
      if (!old || !same(old.rates, rates)) {
        b.list = { rates, changes: rateChanges, changedAt: syncedAt, fetchedAt: syncedAt };
        data.history.push({ date: syncedAt, bank: bank.id, type: "list", rates });
      } else {
        b.list = { ...old, changes: rateChanges, fetchedAt: syncedAt };
        delete b.list.prev;
      }
      b.list.history = buildListHistory(old && old.history, inp.listHistory, stated, rates,
        Object.keys(own).length > 0, syncedAt.slice(0, 10), name);
    } else {
      const month = inp.avgMonth || null;
      if (!month) warnings.push(`${name}: månad saknas`);
      if (!old || old.month !== month) {
        if (old) changes.push(`${bank.name}: nya snitträntor för ${monthLabel(month)}`);
        b.avg = { rates, month, prev: old ? old.rates : null, prevMonth: old ? old.month : null, fetchedAt: syncedAt };
        data.history.push({ date: syncedAt, bank: bank.id, type: "avg", month, rates });
      } else {
        if (!same(old.rates, rates)) {
          changes.push(`${bank.name}: snitträntorna för ${monthLabel(month)} har korrigerats`);
          const h = [...data.history].reverse().find((x) => x.bank === bank.id && x.type === "avg" && x.month === month);
          if (h) h.rates = rates;
        }
        b.avg = { ...old, rates, fetchedAt: syncedAt };
      }
      // Föregående månads snitträntor direkt från bankens historik, om synken hämtade dem.
      const prevRates = sortRates(clean(inp.avgPrev, `${name} (föregående månad)`, new Set()));
      if (Object.keys(prevRates).length && inp.avgPrevMonth && inp.avgPrevMonth !== month) {
        b.avg.prev = prevRates;
        b.avg.prevMonth = inp.avgPrevMonth;
        const h = data.history.find((x) => x.bank === bank.id && x.type === "avg" && x.month === inp.avgPrevMonth);
        if (h) h.rates = prevRates;
        else data.history.push({ date: syncedAt, bank: bank.id, type: "avg", month: inp.avgPrevMonth, rates: prevRates });
      }
    }
  }
  if (gotSomething && !inp.error) b.lastError = null;

  // Äldre snitträntor från bankens egen historik: [{ month: "ÅÅÅÅ-MM", rates }]. Den aktuella månaden rörs inte.
  for (const row of Array.isArray(inp.avgHistory) ? inp.avgHistory : []) {
    if (!row || !/^\d{4}-(0[1-9]|1[0-2])$/.test(row.month || "")) { warnings.push(`${bank.name}: historikrad utan giltig månad ignorerades`); continue; }
    if (b.avg && row.month >= b.avg.month) continue;
    const r = sortRates(clean(row.rates, `${bank.name} ${row.month}`, new Set()));
    if (!Object.keys(r).length) continue;
    const h = data.history.find((x) => x.bank === bank.id && x.type === "avg" && x.month === row.month);
    if (h) h.rates = r;
    else { data.history.push({ date: syncedAt, bank: bank.id, type: "avg", month: row.month, rates: r }); addedMonths++; }
  }
}

const changed = content(data) !== before;
if (changed) {
  if (!partial || firstSync) data.updatedAt = syncedAt;
  fs.mkdirSync(P("data"), { recursive: true });
  fs.writeFileSync(dataPath, JSON.stringify(data) + "\n");
  fs.writeFileSync(P("data", "rates.js"), "// Genereras av scripts/spara.js – redigera inte för hand.\nwindow.RATES = " + JSON.stringify(data) + ";\n");
}
console.log(changed ? `Synk sparad ${syncedAt}` : "Alla värden är desamma. Inget sparat.");
if (firstSync) console.log("\nFörsta synken – alla banker sparade.");
else console.log(changes.length ? "\nFörändringar:\n- " + changes.join("\n- ") : "\nInga förändringar sedan förra synken.");
if (addedMonths) console.log(`\nÄldre snitträntor: ${addedMonths} nya månadsrader sparade.`);
if (toCheck.length) console.log("\nKONTROLLERA – ovanligt stora hopp (sparade, men läs av bankens sida igen):\n- " + toCheck.join("\n- "));
if (warnings.length) console.log("\nVarningar:\n- " + warnings.join("\n- "));
