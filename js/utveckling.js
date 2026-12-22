// Snitträntornas utveckling, de tolv bankerna.
{
  const { $, esc, num, icon, delta } = Bas, data = RateBook.subset(RATES, "bank"), last = Bas.commonMonth(data), hist = Bas.avgByMonth(data), name = (id) => data.banks[id].name, picked = [], MAX = 5;
  const label = Object.fromEntries(Bas.T6()), ml = RateBook.monthLabel, at = (id, m, k = term) => hist[id]?.[m]?.[k];
  let term = Bas.firstTerm(Bas.T6()), termKey = "", period = "12", v = null, ready = false;
  Bas.start();
  Bas.crosshair($("tabell"));
  Bas.followHead($("tabell"));
  const chart = Bas.lineChart($("graf"), $("nyckel"), { nameOf: name, others: "Övriga banker" });
  const byNow = (a, b) => (at(a, last) ?? 99) - (at(b, last) ?? 99) || name(a).localeCompare(name(b), "sv");

  function render() {
    const [y, m] = last.split("-").map(Number), months = Bas.monthsBack(last, period === "all" ? (y - 2023) * 12 + m : +period), terms = Bas.T6().filter(([k]) => data.order.some((id) => months.some((mo) => typeof at(id, mo, k) === "number")));
    if (!terms.some(([k]) => k === term)) term = "3m";
    if (termKey !== terms.join()) { termKey = terms.join(); Bas.choice($("tider"), "Bindningstid", terms, term, (k) => { term = k; Bas.set("tid", k); render(); }); }
    const t = Bas.trend(hist, data.order, months, term), n = months.length;
    v = { months, ...t };
    for (let i = picked.length - 1; i >= 0; i--) if (!t.shown.includes(picked[i].id)) picked.splice(i, 1);
    $("galler").textContent = `${ml(months[0])} till ${ml(last)}`;
    $("utvrubrik").textContent = `Snittränta på ${label[term]}`;
    $("andring").innerHTML = t.avg ? `<span class="num">${Bas.signed(t.avg[n - 1] - t.avg[0])}</span><p>procentenheter sedan ${ml(months[0])}</p>` : "<p>För få banker har uppgift varje månad för att räkna ett snitt.</p>";
    draw(); pickers();
    const top = t.avg && Math.max(...t.avg), ends = Bas.periodEnds(hist, data.order, months, term), box = (h, big, p, c = "") => `<div class="box stat m6 ${c}" style="--w:3"><h3>${h}</h3><div>${big}<p>${p}</p></div></div>`;
    $("rutor").innerHTML = (t.avg ? box("Snitt nu", `<div class="num">${num(t.avg[n - 1])}<small>%</small></div>`, `${t.full.length} av ${t.shown.length} banker, de med uppgift varje månad`) + box("Högsta snitt", `<div class="num">${num(top)}<small>%</small></div>`, ml(months[t.avg.indexOf(top)])) : "") +
      (ends ? ends.map((b, i) => box(i ? "Högst under perioden" : "Lägst under perioden", `<div class="name">${icon(b.id)}<span>${esc(name(b.id)).replace("Länsförsäkringar", "Läns&shy;försäkringar")}</span></div>`, `${num(b.mean)} % i snitt, ${num(Math.abs(b.diff))} ${i ? "över" : "under"} snittet`, i ? "pink" : "green")).join("") : "");
    thenNow(months); table(months);
    if (ready) Bas.announce(`${label[term]}, ${ml(months[0])} till ${ml(last)}.${t.avg ? ` Snittet gick från ${num(t.avg[0])} till ${num(t.avg[n - 1])} procent.` : ""}`);
    ready = true;
  }
  const draw = () => chart({ ...v, picked, value: (id, m) => at(id, m), label: label[term], tall: 440 });
  function pickers() {
    $("banker").innerHTML = [...v.shown].sort(byNow).map((id) => {
      const p = picked.find((q) => q.id === id), now = at(id, last), first = v.months.find((m) => typeof at(id, m) === "number");
      return `<button data-id="${id}" aria-pressed="${!!p}"${p ? ` style="--c:var(--p${p.slot})"` : ""}>${icon(id)}<span class="nm"><span>${esc(name(id))}</span></span><small>${typeof now === "number" && first !== last ? delta(now - at(id, first)) : ""}</small><b>${typeof now === "number" ? num(now) + " %" : "–"}</b></button>`;
    }).join("");
  }
  $("banker").onclick = (e) => {
    const id = e.target.closest("button")?.dataset.id; if (!id) return;
    const full = picked.length === MAX && !picked.some((p) => p.id === id);
    if (full) picked.shift(); // den som valdes först byts ut
    Bas.toggle(picked, id, MAX); draw(); pickers();
    $("banker").querySelector(`[data-id="${id}"]`).focus({ preventScroll: true });
  };
  function thenNow(months) {
    const a = months[0], mean = (l) => l.reduce((s, x) => s + x, 0) / l.length;
    const rows = Bas.T6().map(([k, l]) => { const ids = data.order.filter((id) => typeof at(id, a, k) === "number" && typeof at(id, last, k) === "number"); return ids.length >= 3 && { k, l, n: ids.length, from: mean(ids.map((id) => at(id, a, k))), to: mean(ids.map((id) => at(id, last, k))) }; }).filter(Boolean);
    const all = rows.flatMap((r) => [r.from, r.to]), lo = Math.min(...all), hi = Math.max(...all), p = (x) => (hi === lo ? 50 : (x - lo) / (hi - lo) * 100);
    $("danu").innerHTML = `<span><i class="sw" style="--c:var(--card);box-shadow:inset 0 0 0 3.5px var(--ink)"></i>${ml(a)}</span><span><i class="sw" style="--c:var(--ink)"></i>${ml(last)}</span>`;
    $("tidrader").innerHTML = rows.map((r) => `<li class="${r.k === term ? "on" : ""}" title="Snitt av ${r.n} banker"><span>${r.l}</span><span class="line" aria-hidden="true"><i class="link" style="left:${Math.min(p(r.from), p(r.to))}%;width:${Math.abs(p(r.to) - p(r.from))}%"></i><i class="pt" style="left:${p(r.from)}%"></i><i class="pt now" style="left:${p(r.to)}%"></i></span><span class="vals"><span>${num(r.from)} <span aria-hidden="true">→</span><span class="sr">till</span> ${num(r.to)} %</span><span>${delta(r.to - r.from)}</span></span></li>`).join("");
  }
  function table(months) {
    const ids = [...v.shown].sort(byNow);
    $("tabrubrik").textContent = `Alla månader, ${label[term]}`;
    $("tabell").innerHTML = `<table class="wide"><caption class="sr">Snittränta i procent per månad och bank, ${label[term]}</caption><thead><tr><th scope="col">Månad</th>${ids.map((id) => `<th scope="col">${icon(id)}${esc(name(id)).replace("Länsförsäkringar", "Läns&shy;försäkringar").replace("Handelsbanken", "Handels&shy;banken").replace("Landshypotek", "Lands&shy;hypotek")}</th>`).join("")}</tr></thead><tbody>${[...months].reverse().map((m) => {
      const vs = ids.map((id) => at(id, m)), have = vs.filter((x) => typeof x === "number"), lo = Math.min(...have), hi = Math.max(...have);
      return `<tr><th scope="row">${ml(m)}</th>${vs.map((x) => { if (typeof x !== "number") return '<td class="none"><span aria-hidden="true">–</span><span class="sr">ingen uppgift</span></td>'; const c = lo === hi ? "" : x === lo ? "lo" : x === hi ? "hi" : ""; return `<td class="${c}"><b>${num(x)}</b>${c ? `<span class="sr">, ${c === "lo" ? "lägst" : "högst"}</span>` : ""}</td>`; }).join("")}</tr>`;
    }).join("")}</tbody></table>`;
  }
  Bas.choice($("perioder"), "Period", [["12", "12 mån"], ["24", "24 mån"], ["all", "Sedan 2023"]], period, (p) => { period = p; render(); });
  Bas.exporter($("export"), `Snitträntor utveckling ${last}`, [["xlsx", "Flikar med översikt, snitt och varje bindningstid", () => XlsxLite.buildXlsx(RateBook.makeTrendSheets(RATES, Bas))], ["csv", "Alla uppgifter i en enkel tabell", () => RateBook.makeTrendCsv(RATES, Bas)]]);
  Bas.stale(data.order, data, "avg");
  render();
}
