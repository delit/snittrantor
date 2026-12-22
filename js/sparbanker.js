// Sparbanker: bara snitträntor.
{
  const { $, esc, num, icon } = Bas, data = RateBook.subset(RATES, "sparbank"), big = RateBook.subset(RATES, "bank"), terms = Bas.T6(), month = Bas.commonMonth(data, "sparbank"), hist = Bas.avgByMonth(data), months = Bas.monthsBack(month, 24);
  const label = Object.fromEntries(terms), name = (id) => data.banks[id].name, MAX = 5, picked = [];
  let term = Bas.firstTerm(), sort = { key: term, dir: 1 }, change = false, view = "tabell", ready = false;
  const rate = (id, k = term) => data.banks[id].avg?.rates?.[k];
  Bas.start();
  Bas.crosshair($("tabell"));
  const chart = Bas.lineChart($("graf"), $("nyckel"), { nameOf: name, others: "Enskilda sparbanker" });

  function render() {
    const s = Bas.stat(data.order, (id) => rate(id), name), more = (v) => (s.more(v) ? ` och ${s.more(v)} till` : "");
    $("rubrik").textContent = `Lägsta snitträntan på ${label[term]}`;
    $("stor").innerHTML = `${num(s.lo.v)}<small>%</small>`;
    $("vem").innerHTML = `${icon(s.lo.id)}<span><a href="${esc(Bas.link(data.banks[s.lo.id], "avg"))}" target="_blank" rel="noopener">${esc(s.lo.name)}<span class="sr"> (öppnas i ny flik)</span></a><small>${more(s.lo.v) ? more(s.lo.v).slice(1) + ", " : ""}${num(s.avg - s.lo.v)} under snittet</small></span>`;
    const prev = data.order.map((id) => [rate(id), data.banks[id].avg?.prev?.[term]]).filter(([a, b]) => typeof a === "number" && typeof b === "number"), d = prev.length ? prev.reduce((x, [a, b]) => x + a - b, 0) / prev.length : null;
    const B = Bas.stat(big.order, (id) => big.banks[id].avg?.rates?.[term], (id) => big.banks[id].name), diff = s.avg - B.avg;
    // Storbankerna är bankerna på räntesidan.
    $("rutor").innerHTML = `<div class="box stat"><h2>Snitt för spar&shy;bankerna</h2><div><div class="num">${num(s.avg)}<small>%</small></div><p>${s.rows.length} av ${data.order.length} sparbanker</p></div></div>
      <div class="box stat"><h2>Mot månaden före</h2><div><div class="num">${d === null ? "–" : Bas.signed(d)}</div><p>procentenheter</p></div></div>
      <div class="box stat"><h2>Mot storbankerna</h2><div><div class="num">${Bas.signed(diff)}</div><p>Deras snitt: ${num(B.avg)} %</p></div></div>
      <div class="box stat pink"><h2>Högsta snitt&shy;räntan</h2><div><div class="num">${num(s.hi.v)}<small>%</small></div><p>${esc(s.hi.name)}${more(s.hi.v)}</p></div></div>`;
    list(s); trend();
    if (ready) Bas.announce(`${label[term]}: lägst är ${s.lo.name}, ${num(s.lo.v)} procent.`);
    ready = true;
  }
  function list(s = Bas.stat(data.order, (id) => rate(id), name)) {
    const q = $("sok").value.trim().toLowerCase(), hit = (id) => name(id).toLowerCase().includes(q), isTab = view === "tabell", ids = data.order.filter(hit);
    $("tabell").hidden = !isTab; $("stapel").hidden = isTab; $("pilar").disabled = !isTab; $("andrat").textContent = isTab && change ? "▲▼ mot månaden före" : "";
    $("listrubrik").textContent = isTab ? "Alla sparbanker" : `Alla sparbanker, ${label[term]}`;
    $("ingen").hidden = ids.length > 0;
    if (isTab) {
      $("tabell").innerHTML = Bas.rateTable({ ids: data.order, terms, data, type: "avg", rateOf: rate, sort, change, month, mean: true, places: term });
      // På mobil och surfplatta visar stilen bara vald bindningstid.
      const n = terms.findIndex(([k]) => k === term) + 1; $("tabell").firstElementChild.classList.add("ett");
      $("tabell").querySelectorAll("tr, colgroup").forEach((r) => r.children[n].classList.add("vald"));
      if (q) $("tabell").querySelectorAll("tbody tr").forEach((tr) => { tr.hidden = !tr.querySelector(".t")?.textContent.toLowerCase().includes(q); });
    } else {
      let put = false;
      $("stapel").innerHTML = s.rows.map((r) => {
        const line = !q && !put && r.v > s.avg ? (put = true, `<li class="mean"><span></span><span>Snitt</span><i></i><b>${num(s.avg)}</b></li>`) : "";
        return !hit(r.id) ? "" : `${line}<li class="${s.cls(r.v)}"><span class="no">${r.no}</span><span class="nm">${icon(r.id)}<span title="${esc(r.name)}">${esc(r.name)}</span></span><span class="bar" aria-hidden="true"><i style="--v:${(6 + 94 * s.pos(r.v)).toFixed(1)}%"></i></span><b>${num(r.v)}</b></li>`;
      }).join("");
    }
  }
  function trend() {
    const t = Bas.trend(hist, data.order, months, term, true), ends = Bas.periodEnds(hist, data.order, months, term);
    $("utvrubrik").innerHTML = `<span>Historik 24 månader,</span> <span>${term === "3m" ? "3 månaders" : `${parseInt(term)} års`} bindningstid</span>`;
    $("utvnot").textContent = `Sparbankernas snittränta, ${RateBook.monthLabel(months[0])} till ${RateBook.monthLabel(month)}`;
    $("andring").innerHTML = t.avg ? `<span class="num">${Bas.signed(t.avg[23] - t.avg[0])}</span><p>procentenheter sedan ${RateBook.monthLabel(months[0])}</p>` : "";
    chart({ months, shown: t.shown, avg: t.avg, picked: picked.filter((p) => t.shown.includes(p.id)), value: (id, m) => hist[id]?.[m]?.[term], label: label[term] });
    $("val").querySelectorAll("label").forEach((l) => { const c = l.firstElementChild, none = !t.shown.includes(c.value); c.checked = picked.some((p) => p.id === c.value); c.disabled = !c.checked && (none || picked.length >= MAX); l.classList.toggle("off", c.disabled); l.lastElementChild.textContent = none ? "ingen uppgift" : ""; });
    $("valda").textContent = `${picked.length} av högst ${MAX} valda`; $("rensa").disabled = !picked.length;
    $("perioden").innerHTML = ends ? ends.map((b, i) => `<div class="box stat m-full ${i ? "pink" : "green"}" style="--w:6"><h3>${i ? "Högst" : "Lägst"} ränta under perioden, ${label[term]}</h3><div><div class="name">${icon(b.id)}<span>${esc(name(b.id))}</span></div><p>${num(b.mean)} % i snitt på ${b.n} månader, ${num(Math.abs(b.diff))} ${i ? "över" : "under"} snittet för alla sparbanker</p></div></div>`).join("") : "";
  }
  const go = (k) => { term = k; sort = { key: k, dir: 1 }; Bas.set("tid", k); render(); };
  const showTerm = Bas.choice($("tider"), "Bindningstid", terms, term, go);
  Bas.choice($("vy"), "Visa som", [["tabell", "Tabell"], ["diagram", "Diagram"]], view, (v) => { view = v; list(); });
  $("pilar").onclick = () => { change = !change; $("pilar").setAttribute("aria-pressed", change); list(); };
  $("sok").addEventListener("input", () => { list(); Bas.announce(`${data.order.filter((id) => name(id).toLowerCase().includes($("sok").value.trim().toLowerCase())).length} sparbanker visas.`); });
  $("tabell").addEventListener("click", (e) => { const k = e.target.closest("[data-sort]")?.dataset.sort; if (!k) return; if (sort.key === k) { sort.dir *= -1; list(); } else if (k === "bank") { sort = { key: k, dir: 1 }; list(); } else { showTerm(k); go(k); } $("tabell").querySelector(`[data-sort="${k}"]`).focus({ preventScroll: true }); });
  $("val").innerHTML = [...data.order].sort((a, b) => name(a).localeCompare(name(b), "sv")).map((id) => `<label><input type="checkbox" value="${id}"><span>${esc(name(id))}</span><small></small></label>`).join("");
  const filter = () => { const q = $("valsok").value.trim().toLowerCase(); $("val").querySelectorAll("label").forEach((l) => { l.hidden = !l.children[1].textContent.toLowerCase().includes(q); }); };
  Bas.drop($("valj"), () => { $("valsok").value = ""; filter(); if (matchMedia("(hover: hover)").matches) $("valsok").focus({ preventScroll: true }); });
  $("valsok").addEventListener("input", filter);
  $("val").addEventListener("change", (e) => { Bas.toggle(picked, e.target.value, MAX); trend(); Bas.announce(`${picked.length} av högst ${MAX} valda.`); });
  $("rensa").onclick = () => { picked.length = 0; trend(); ($("valsok").offsetWidth ? $("valsok") : $("val").querySelector("input")).focus({ preventScroll: true }); };
  // Sökfälten finns inte på mobil. En påbörjad sökning nollställs om skärmen blir smal.
  matchMedia("(max-width: 700px)").addEventListener("change", (e) => { if (!e.matches) return; $("sok").value = $("valsok").value = ""; filter(); list(); });
  Bas.exporter($("export"), `Sparbanker snitträntor ${month}`, [["xlsx", "Flikar med snitträntor och historik", () => XlsxLite.buildXlsx(RateBook.makeSheets(data))], ["csv", "Aktuella räntor i en enkel tabell", () => RateBook.makeRatesCsv(data)]]);
  $("galler").textContent = `Snitträntor ${Bas.longMonth(month)}`;
  Bas.stale(data.order, data, "avg");
  render();
}
