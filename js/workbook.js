// Gemensam logik för hemsidan och Excel-filen: bindningstider, etiketter och arbetsbokens flikar.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RateBook = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const TERMS = [
    ["3m", "3 mån"], ["1y", "1 år"], ["2y", "2 år"], ["3y", "3 år"], ["4y", "4 år"],
    ["5y", "5 år"], ["6y", "6 år"], ["7y", "7 år"], ["8y", "8 år"], ["9y", "9 år"], ["10y", "10 år"],
  ];
  const MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

  function monthLabel(ym) {
    if (!ym) return "";
    const [y, m] = ym.split("-").map(Number);
    return `${MONTHS[m - 1]} ${y}`;
  }

  function shortDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getDate()} ${MONTHS[d.getMonth()]} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  function dateLabel(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // Bindningstider som minst en bank har ett värde för.
  function usedTerms(data, type, ids) {
    return TERMS.filter(([k]) => (ids || data.order).some((id) => {
      const r = data.banks[id] && data.banks[id][type] && data.banks[id][type].rates;
      return r && typeof r[k] === "number";
    }));
  }

  function extremePerTerm(data, type, terms, pick, ids) {
    const out = {};
    for (const [k] of terms) {
      const vals = (ids || data.order).map((id) => data.banks[id]?.[type]?.rates?.[k]).filter((v) => typeof v === "number");
      if (vals.length) out[k] = pick(...vals);
    }
    return out;
  }
  // Lägsta värdet markeras inte när alla banker har samma ränta – då är ingen lägst.
  function lowestPerTerm(data, type, terms, ids) {
    const low = extremePerTerm(data, type, terms, Math.min, ids);
    const high = extremePerTerm(data, type, terms, Math.max, ids);
    for (const k of Object.keys(low)) {
      const n = (ids || data.order).filter((id) => typeof data.banks[id]?.[type]?.rates?.[k] === "number").length;
      if (n > 1 && low[k] === high[k]) delete low[k];
    }
    return low;
  }
  // Högsta värdet markeras bara när minst två banker har ett värde och de skiljer sig åt.
  function highestPerTerm(data, type, terms, ids) {
    const high = extremePerTerm(data, type, terms, Math.max, ids);
    const low = lowestPerTerm(data, type, terms, ids);
    for (const k of Object.keys(high)) if (!(k in low) || high[k] === low[k]) delete high[k];
    return high;
  }

  // Bara de vanliga bankerna eller bara sparbankerna, för exporten på respektive sida.
  function subset(data, group) {
    const order = data.order.filter((id) => (data.banks[id].group === "sparbank") === (group === "sparbank"));
    return { ...data, order, banks: Object.fromEntries(order.map((id) => [id, data.banks[id]])), history: data.history.filter((h) => order.includes(h.bank)) };
  }

  // Excel: Snitträntor, Listräntor (alla banker i bokstavsordning; lägsta/högsta jämförs bara mellan
  // de vanliga bankerna, sparbankerna markeras inte), Sparbanker (bara snitträntor, jämförda sinsemellan)
  // och historiken i två flikar.
  function makeSheets(data) {
    const H = (v) => ({ v, s: 1 });
    const G = (v) => ({ v, s: 4 });
    const coll = new Intl.Collator("sv");
    const byName = (ids) => [...ids].sort((a, b) => coll.compare(data.banks[a].name, data.banks[b].name));
    const isSpar = (id) => data.banks[id] && data.banks[id].group === "sparbank";
    const nameOf = (id) => (data.banks[id] && data.banks[id].name) || id;
    const sheets = [];

    function rateSheet(title, type, ids, markIds) {
      const terms = usedTerms(data, type, ids);
      const low = lowestPerTerm(data, type, terms, markIds);
      const high = highestPerTerm(data, type, terms, markIds);
      const marked = new Set(markIds);
      const head = [H("Bank"), ...terms.map(([, l]) => H(l))];
      if (type === "avg") head.push(H("Månad"));
      head.push(H("Senast hämtad"), H("Bankens sida"));
      const rows = [head];
      for (const id of byName(ids)) {
        const b = data.banks[id];
        const part = b[type] || {};
        const row = [b.name];
        for (const [k] of terms) {
          const v = part.rates?.[k];
          if (typeof v !== "number") { row.push(null); continue; }
          const s = !marked.has(id) ? 2 : v === low[k] ? 3 : v === high[k] ? 5 : 2;
          row.push({ v, s });
        }
        if (type === "avg") row.push(monthLabel(part.month));
        row.push(G(dateLabel(part.fetchedAt)), G(type === "list" ? b.listUrl : b.avgUrl));
        rows.push(row);
      }
      const cols = [22, ...terms.map(() => 9), ...(type === "avg" ? [12] : []), 17, 60];
      sheets.push({ name: title, cols, rows });
    }

    const banks = data.order.filter((id) => !isSpar(id));
    const spar = data.order.filter(isSpar);
    const withList = data.order.filter((id) => !data.banks[id].noList);
    rateSheet("Snitträntor", "avg", data.order, banks.length ? banks : spar);
    if (withList.length) rateSheet("Listräntor", "list", withList, banks.filter((id) => !data.banks[id].noList));
    if (spar.length && banks.length) rateSheet("Sparbanker snitträntor", "avg", spar, spar);

    // Historik: en rad per bank och månad (snitt) eller per sparad ändring (list), bank för bank.
    const hist = data.history || [];
    const histTerms = (type) => TERMS.filter(([k]) => hist.some((h) => h.type === type && typeof h.rates[k] === "number"));
    const cells = (h, terms) => terms.map(([k]) => (typeof h.rates[k] === "number" ? { v: h.rates[k], s: 2 } : null));
    const sortHist = (list, key) => list.sort((a, b) => coll.compare(nameOf(a.bank), nameOf(b.bank)) || (b[key] > a[key] ? 1 : b[key] < a[key] ? -1 : 0));

    const latest = new Map(); // senaste sparade värdet per bank och månad
    for (const h of hist) if (h.type === "avg" && h.month) {
      const key = h.bank + "|" + h.month;
      if (!latest.has(key) || latest.get(key).date <= h.date) latest.set(key, h);
    }
    const avgTerms = histTerms("avg");
    const avgRows = [[H("Bank"), H("Månad"), ...avgTerms.map(([, l]) => H(l))]];
    for (const h of sortHist([...latest.values()], "month")) avgRows.push([nameOf(h.bank), monthLabel(h.month), ...cells(h, avgTerms)]);
    sheets.push({ name: "Historik snitträntor", cols: [22, 12, ...avgTerms.map(() => 9)], rows: avgRows });

    // Listräntor: en rad per bank och datum då listan ändrades. Röd text = höjning, grön = sänkning
    // jämfört med bankens närmast äldre rad.
    const SOURCE = { 3: "Bankens historik", 2: "Sparad vid synk", 1: "Bankens senaste ändring", 0: "Bankens senaste ändring" };
    const listIds = data.order.filter((id) => (data.banks[id].list?.history || []).length);
    const listTerms = TERMS.filter(([k]) => listIds.some((id) => data.banks[id].list.history.some((h) => typeof h.rates[k] === "number")));
    const listRows = [[H("Bank"), H("Gäller från"), ...listTerms.map(([, l]) => H(l)), H("Uppgift")]];
    for (const id of byName(listIds)) {
      const hist = data.banks[id].list.history; // nyast först
      hist.forEach((h, i) => {
        const row = [nameOf(id), h.from];
        for (const [k] of listTerms) {
          const v = h.rates[k];
          if (typeof v !== "number") { row.push(null); continue; }
          const older = hist.slice(i + 1).find((o) => typeof o.rates[k] === "number");
          const c = data.banks[id].list.changes?.[k];
          const d = older ? Math.round((v - older.rates[k]) * 100) / 100 : c && c.date === h.from ? c.delta : 0;
          row.push({ v, s: d > 0 ? 6 : d < 0 ? 7 : 2 });
        }
        row.push(G(SOURCE[h.prio] || ""));
        listRows.push(row);
      });
    }
    if (listIds.length) sheets.push({ name: "Historik listräntor", cols: [22, 12, ...listTerms.map(() => 9), 22], rows: listRows });
    return sheets;
  }

  // ---- Export från Utveckling: snitträntor per månad, utan sparbanker ----
  // calc är beräkningarna i assets/sida.js (avgByMonth, monthsBack, trend, commonMonth), så att filen och sidan alltid visar samma snitt.
  const TREND_START = "2023-01";
  function trendData(data, calc) {
    const ids = data.order.filter((id) => data.banks[id].group !== "sparbank").sort((a, b) => new Intl.Collator("sv").compare(data.banks[a].name, data.banks[b].name));
    const rates = calc.avgByMonth(data), last = calc.commonMonth(data);
    const [y, m] = last.split("-").map(Number), [sy, sm] = TREND_START.split("-").map(Number);
    const months = calc.monthsBack(last, (y - sy) * 12 + m - sm + 1); // äldst först
    const val = (id, mo, k) => { const v = rates[id]?.[mo]?.[k]; return typeof v === "number" ? v : null; };
    const terms = TERMS.filter(([k]) => ids.some((id) => months.some((mo) => val(id, mo, k) !== null)));
    return { ids, rates, last, months, val, terms, name: (id) => data.banks[id].name };
  }

  function makeTrendSheets(data, calc) {
    const { ids, rates, last, months, val, terms, name } = trendData(data, calc);
    const H = (v) => ({ v, s: 1 }), B = (v) => ({ v, s: 13 });
    const pct = (v, s = 2) => (v === null || v === undefined ? null : { v: Math.round(v * 10000) / 10000, s });
    // Månaden som riktigt datum (den första i månaden), så att den går att sortera och göra diagram av.
    const month = (ym) => { const [y, m] = ym.split("-").map(Number); return { v: Date.UTC(y, m - 1, 1) / 864e5 + 25569, s: 11 }; };
    const newest = [...months].reverse();
    const all = Object.fromEntries(terms.map(([k]) => [k, calc.trend(rates, ids, months, k)]));
    const sheets = [];

    const change = (k, n) => {
      const { avg } = calc.trend(rates, ids, calc.monthsBack(last, n), k);
      if (!avg) return null;
      const d = Math.round((avg[avg.length - 1] - avg[0]) * 100) / 100;
      return { v: d, s: d > 0 ? 8 : d < 0 ? 9 : 10 };
    };
    const over = [["Bindningstid", "Snitt nu", "Banker", "Lägst nu", "Bank med lägst", "Högst nu", "Bank med högst", "Ändring 12 mån", "Ändring 24 mån", "Ändring sedan 2023", "Högsta snitt", "Månad (högsta)", "Lägsta snitt", "Månad (lägsta)"].map(H)];
    for (const [k, l] of terms) {
      const year = calc.trend(rates, ids, calc.monthsBack(last, 12), k), { avg } = all[k];
      const now = ids.map((id) => [name(id), val(id, last, k)]).filter(([, v]) => v !== null);
      const lo = Math.min(...now.map(([, v]) => v)), hi = Math.max(...now.map(([, v]) => v));
      const who = (v) => now.filter(([, x]) => x === v).map(([n]) => n).join(", ");
      const top = avg && Math.max(...avg), low = avg && Math.min(...avg);
      over.push([B(l), year.avg ? pct(year.avg[11], 12) : null, year.avg ? year.full.length : null,
        now.length ? pct(lo) : null, now.length ? who(lo) : null, now.length ? pct(hi) : null, now.length ? who(hi) : null,
        change(k, 12), change(k, 24), change(k, months.length),
        avg ? pct(top) : null, avg ? month(months[avg.indexOf(top)]) : null, avg ? pct(low) : null, avg ? month(months[avg.indexOf(low)]) : null]);
    }
    sheets.push({ name: "Översikt", cols: [14, 11, 9, 11, 22, 11, 22, 17, 17, 21, 15, 17, 15, 17], rows: over, freezeCols: 1 });

    const withAvg = terms.filter(([k]) => all[k].avg);
    sheets.push({ name: "Snitt per månad", cols: [12, ...withAvg.map(() => 10)], freezeCols: 1,
      rows: [[H("Månad"), ...withAvg.map(([, l]) => H(l))], ...newest.map((mo) => [month(mo), ...withAvg.map(([k]) => pct(all[k].avg[months.indexOf(mo)]))])] });

    // En flik per bindningstid: månader nedåt, banker åt höger. Grön = lägst, röd = högst den månaden.
    for (const [k, l] of terms) {
      const cols = ids.filter((id) => months.some((mo) => val(id, mo, k) !== null)), { avg } = all[k];
      const rows = [[H("Månad"), ...(avg ? [H("Snitt")] : []), ...cols.map((id) => H(name(id)))]];
      for (const mo of newest) {
        const vs = cols.map((id) => val(id, mo, k)), some = vs.filter((v) => v !== null);
        if (!some.length) continue;
        const lo = Math.min(...some), hi = Math.max(...some);
        rows.push([month(mo), ...(avg ? [pct(avg[months.indexOf(mo)], 12)] : []), ...vs.map((v) => pct(v, lo === hi ? 2 : v === lo ? 3 : v === hi ? 5 : 2))]);
      }
      sheets.push({ name: l, cols: [12, ...(avg ? [10] : []), ...cols.map((id) => Math.max(11, name(id).length + 4))], rows, freezeCols: avg ? 2 : 1 });
    }

    sheets.push({ name: "Alla uppgifter", cols: [12, 20, ...terms.map(() => 10)], freezeCols: 2,
      rows: [[H("Månad"), H("Bank"), ...terms.map(([, l]) => H(l))], ...trendRows(data, calc).map(([mo, bank, vs]) => [month(mo), bank, ...vs.map((v) => pct(v))])] });

    sheets.push({ name: "Om uppgifterna", cols: [24, 110], filter: false, rows: [
      [H("Om uppgifterna"), H("")],
      [B("Period"), `${monthLabel(months[0])} – ${monthLabel(last)}`],
      [B("Senast uppdaterad"), dateLabel(data.updatedAt)],
      [B("Snittränta"), "Vad bankens kunder i genomsnitt har fått under månaden, i procent."],
      [B("Ändring"), "Snittets ändring i procentenheter från periodens första månad till den senaste."],
      [B("Snitt"), "Räknas bara på banker som har uppgift alla månader i perioden, så att snittet inte hoppar när en bank tillkommer."],
      ["", "Snitt nu och Ändring 12 mån gäller de senaste 12 månaderna. Högsta och lägsta snitt, Snitt per månad och Snitt i flikarna gäller hela perioden."],
      ["", "Därför kan samma månad ha lite olika snitt i olika flikar. Tom ruta betyder att färre än tre banker har uppgift alla månader."],
      [B("Banker i hela perioden"), terms.map(([k, l]) => `${l}: ${all[k].full.length}`).join(", ")],
      [B("Färger"), "Grön bakgrund = lägsta ränta den månaden, röd = högsta."],
      [B("Observera"), "Räntorna är hämtade från offentliga uppgifter och kan vara felaktiga eller inaktuella. Kontrollera alltid med banken."],
    ] });
    return sheets;
  }

  // En rad per månad och bank, nyast först: [månad, bank, [ränta per bindningstid]]
  function trendRows(data, calc) {
    const { ids, months, val, terms, name } = trendData(data, calc);
    return [...months].reverse().flatMap((mo) => ids.map((id) => [mo, name(id), terms.map(([k]) => val(id, mo, k))])).filter(([, , vs]) => vs.some((v) => v !== null));
  }

  // Svensk CSV: semikolon och decimalkomma, med BOM så att Excel läser å, ä och ö rätt.
  function csv(rows) {
    const cell = (v) => (v === null || v === undefined ? "" : typeof v === "number" ? v.toFixed(2).replace(".", ",") : /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    return "\ufeff" + rows.map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
  }

  function makeTrendCsv(data, calc) {
    const { terms } = trendData(data, calc);
    return csv([["Månad", "Bank", ...terms.map(([, l]) => l)], ...trendRows(data, calc).map(([mo, bank, vs]) => [mo, bank, ...vs])]);
  }

  // Aktuella räntor från räntesidan: en rad per bank och räntetyp.
  function makeRatesCsv(data) {
    const coll = new Intl.Collator("sv"), ids = [...data.order].sort((a, b) => coll.compare(data.banks[a].name, data.banks[b].name));
    const terms = TERMS.filter(([k]) => ["avg", "list"].some((t) => ids.some((id) => typeof data.banks[id][t]?.rates?.[k] === "number")));
    const rows = [["Bank", "Räntetyp", "Månad", "Hämtad", ...terms.map(([, l]) => l)]];
    for (const [type, label] of [["avg", "Snittränta"], ["list", "Listränta"]]) for (const id of ids) {
      const part = data.banks[id][type];
      if (!part?.rates || (type === "list" && data.banks[id].noList)) continue;
      rows.push([data.banks[id].name, label, type === "avg" ? part.month : "", dateLabel(part.fetchedAt), ...terms.map(([k]) => part.rates[k])]);
    }
    return csv(rows);
  }

  return { subset, makeRatesCsv, makeTrendSheets, makeTrendCsv, TERMS, monthLabel, dateLabel, shortDate, usedTerms, lowestPerTerm, highestPerTerm, makeSheets };
});
