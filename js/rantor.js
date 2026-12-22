// Räntor: de tolv bankerna.
{
  const { $, esc, num, kr, icon } = Bas, data = RateBook.subset(RATES, "bank"), terms = Bas.T6(), month = Bas.commonMonth(data), hist = Bas.avgByMonth(data), months = Bas.monthsBack(month, 12);
  const label = Object.fromEntries(terms), name = (id) => data.banks[id].name, long = Bas.longMonth(month);
  let term = Bas.firstTerm(), type = "avg", sort = { key: term, dir: 1 }, change = false, loan = Math.min(8e6, Math.max(5e5, +Bas.get("lan") || 2e6)), ready = false;
  const rate = (id, k = term, t = type) => data.banks[id][t]?.rates?.[k];
  const ids = () => data.order.filter((id) => type === "avg" || !data.banks[id].noList);
  Bas.start();
  Bas.crosshair($("tabell"));
  const chart = Bas.lineChart($("graf"), $("nyckel"), { nameOf: name, others: "Enskilda banker" });

  // Listräntan som gällde sista dagen i snittets månad, så att de går att jämföra.
  const end = `${month}-31`;
  const listThen = (id) => { const h = data.banks[id].list?.history?.find((x) => x.from <= end && typeof x.rates[term] === "number"); return h ? h.rates[term] : rate(id, term, "list"); };

  function render() {
    const s = Bas.stat(ids(), (id) => rate(id), name), w = type === "avg" ? "snittränta" : "listränta", b = data.banks[s.lo.id], more = s.more(s.lo.v);
    document.title = `${type === "avg" ? "Snitträntor" : "Listräntor"} för bolån, ${long}`;
    $("rubrik").textContent = `Lägsta ${w}n på ${label[term]}`;
    $("stor").innerHTML = `${num(s.lo.v)}<small>%</small>`;
    $("vem").innerHTML = `${icon(s.lo.id)}<span><a href="${esc(Bas.link(b, type))}" target="_blank" rel="noopener">${esc(s.lo.name)}<span class="sr"> (öppnas i ny flik)</span></a><small>${more ? `och ${more} till, ` : ""}${num(s.avg - s.lo.v)} under snittet</small></span>`;
    $("listrubrik").textContent = `${type === "avg" ? "Snittränta" : "Listränta"} ${label[term]}`;
    $("galler").textContent = type === "avg" ? long[0].toUpperCase() + long.slice(1) : `Senast ändrad ${data.order.flatMap((id) => Object.values(data.banks[id].list?.changes || {}).map((c) => c.date || "")).sort().pop()}`;
    $("rader").innerHTML = s.rows.map((r) => {
      return `<li class="${s.cls(r.v)}"><span class="no">${r.no}</span><span class="cap" style="--v:${(42 + 58 * s.pos(r.v)).toFixed(1)}%">${icon(r.id)}${esc(r.name)}</span><b>${num(r.v)}</b></li>`;
    }).join("");
    money(s);
    // Utvecklingen gäller alltid snitträntan, även när listräntor visas.
    const t = Bas.trend(hist, data.order, months, term);
    $("utvrubrik").textContent = `Snitträntan på ${label[term]} det senaste året`;
    $("andring").innerHTML = t.avg ? `<span class="num">${Bas.signed(t.avg[11] - t.avg[0])}</span><p>procentenheter sedan ${RateBook.monthLabel(months[0])}</p>` : "<p>För få banker har uppgift varje månad för att räkna ett snitt.</p>";
    chart({ months, shown: t.shown, avg: t.avg, picked: [], value: (id, m) => hist[id]?.[m]?.[term], label: label[term] });
    const d = data.order.map((id) => ({ id, d: typeof listThen(id) === "number" && typeof rate(id, term, "avg") === "number" && !data.banks[id].noList ? listThen(id) - rate(id, term, "avg") : null })).filter((x) => x.d !== null).sort((a, b) => b.d - a.d), top = Math.max(...d.map((x) => x.d), 0.01);
    $("skillnad").innerHTML = d.map((x) => `<li><span class="nm">${icon(x.id)}<span title="${esc(name(x.id))}">${esc(name(x.id))}</span></span><span class="bar" aria-hidden="true"><i style="--v:${Math.max(0, x.d / top * 100).toFixed(1)}%"></i></span><b>${x.d < 0 ? "−" : ""}${num(Math.abs(x.d))}</b></li>`).join("");
    table();
    Bas.stale(ids(), data, type);
    if (ready) Bas.announce(`${label[term]}: lägst ${w} har ${s.lo.name}, ${num(s.lo.v)} procent.`);
    ready = true;
  }
  function money(s = Bas.stat(ids(), (id) => rate(id), name)) {
    const c = (v) => loan * v / 1200, l = $("lan");
    l.value = loan; l.style.setProperty("--p", `${(loan - 5e5) / 75e3}%`); l.setAttribute("aria-valuetext", kr(loan)); $("lanvisa").textContent = kr(loan);
    $("svar").innerHTML = `<div><span>${esc(s.lo.name)}</span><span class="num">${kr(c(s.lo.v))}</span><span>i månaden, lägst</span></div><div><span>${esc(s.hi.name)}</span><span class="num">${kr(c(s.hi.v))}</span><span>i månaden, högst</span></div><div class="key"><span>Skillnad</span><span class="num">${kr((s.hi.v - s.lo.v) * loan / 100)}</span><span>på ett år</span></div>`;
  }
  function table() {
    $("tabell").innerHTML = Bas.rateTable({ ids: ids(), terms, data, type, rateOf: (id, k) => rate(id, k), sort, change, month, mean: true });
    $("tabrubrik").textContent = `Alla ${type === "avg" ? "snitträntor" : "listräntor"}`;
    $("tabnot").textContent = type === "list" ? `Listräntan är priset före rabatt. ${data.order.filter((id) => data.banks[id].noList).map(name).join(" och ")} har ingen listränta.` : "";
    $("andrat").textContent = change ? `▲▼ ${type === "avg" ? "mot månaden före" : "bankens senaste ändring"}` : "";
  }
  const go = (k) => { term = k; sort = { key: k, dir: 1 }; Bas.set("tid", k); render(); };
  const showTerm = Bas.choice($("tider"), "Bindningstid", terms, term, go);
  Bas.choice($("typer"), "Räntetyp", [["avg", "Snitträntor"], ["list", "Listräntor"]], type, (v) => { type = v; render(); });
  $("lan").addEventListener("input", (e) => { loan = +e.target.value; Bas.set("lan", loan); money(); });
  $("pilar").onclick = () => { change = !change; $("pilar").setAttribute("aria-pressed", change); table(); };
  $("tabell").addEventListener("click", (e) => {
    const k = e.target.closest("[data-sort]")?.dataset.sort; if (!k) return;
    if (sort.key === k) { sort.dir *= -1; table(); } else if (k === "bank") { sort = { key: k, dir: 1 }; table(); } else { showTerm(k); go(k); }
    $("tabell").querySelector(`[data-sort="${k}"]`).focus({ preventScroll: true });
  });
  Bas.exporter($("export"), `Bolåneräntor ${month}`, [["xlsx", "Flikar med snitträntor, listräntor och historik", () => XlsxLite.buildXlsx(RateBook.makeSheets(data))], ["csv", "Aktuella räntor i en enkel tabell", () => RateBook.makeRatesCsv(data)]]);
  render();
}
