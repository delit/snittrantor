// De tio lägsta snitträntorna bland alla banker och sparbanker.
{
  const { $, esc, num, icon, delta } = Bas, data = RATES, terms = Bas.T6(), month = Bas.commonMonth(data), hist = Bas.avgByMonth(data), months = Bas.monthsBack(month, 12), label = Object.fromEntries(terms), name = (id) => data.banks[id].name;
  let term = Bas.firstTerm(), ready = false;
  Bas.start();
  function render() {
    const at = (id, m) => hist[id]?.[m]?.[term], s = Bas.stat(data.order, (id) => at(id, month), name), [first, ...rest] = s.rows.slice(0, 10), below = s.avg - first.v;
    const since = (id) => { const m = months.slice(0, -1).find((x) => typeof at(id, x) === "number"); return m ? `${delta(at(id, month) - at(id, m))} sedan ${RateBook.monthLabel(m)}` : ""; };
    const line = (id) => Bas.spark(months.map((m) => at(id, m))), href = (id) => esc(Bas.link(data.banks[id], "avg")), same = rest.filter((r) => r.v === first.v).map((r) => r.name);
    $("etta").innerHTML = `${Bas.DECO}<div><h2>Lägsta snitträntan på ${label[term]}</h2><div class="num big">${num(first.v)}<small>%</small></div><div class="who">${icon(first.id)}<span><a href="${href(first.id)}" target="_blank" rel="noopener">${esc(first.name)}<span class="sr"> (öppnas i ny flik)</span></a><small>${since(first.id)}</small></span></div></div>
      <div class="fact">${line(first.id)}<p>${num(below)} procentenheter under snittet på ${num(s.avg)} %. Det är ungefär <b>${Bas.kr(Math.round(below * 100) * 100)}</b> lägre ränta per år för varje lånad miljon.${same.length ? ` Samma ränta har ${esc(same.join(", "))}.` : ""}</p></div>`;
    $("resten").innerHTML = rest.map((r) => `<li class="m6 m-full" style="grid-column:span var(--w);--w:4"><a class="box tile" href="${href(r.id)}" target="_blank" rel="noopener"><span class="nm">${icon(r.id)}<span title="${esc(r.name)}">${esc(r.name)}</span><span class="no"><span class="sr">plats </span>${r.no}</span></span>${line(r.id)}<span class="row"><b class="num">${num(r.v)}</b><span>${since(r.id)}</span></span><span class="sr">(öppnas i ny flik)</span></a></li>`).join("");
    $("not").textContent = `De ${rest.length + 1} lägsta av ${s.rows.length} banker och sparbanker med uppgift för ${RateBook.monthLabel(month)}. Linjen visar de senaste 12 månaderna.`;
    if (ready) Bas.announce(`${label[term]}: lägst är ${first.name} med ${num(first.v)} procent.`);
    ready = true;
  }
  Bas.choice($("tider"), "Bindningstid", terms, term, (k) => { term = k; Bas.set("tid", k); render(); });
  $("galler").textContent = `Snitträntor ${Bas.longMonth(month)}`;
  Bas.stale(data.order, data, "avg");
  render();
}
