// Bolånekalkyl. Sparbankerna är inte med här.
{
  const { $, esc, num, kr, icon } = Bas, data = RateBook.subset(RATES, "bank"), label = Object.fromEntries(Bas.T6()), MAX = 5e7;
  let terms = [], term = Bas.firstTerm(), loan = Math.min(MAX, +Bas.get("lan") || 2e6), ready = false, pair = [];
  const o = { type: "avg", amort: "1", avdrag: "0", own: null }, pick = { sum: null, a: null, b: null }; // null = välj automatiskt
  const whole = (v) => Math.round(v).toLocaleString("sv-SE").replace(/\s/g, "\u00a0");
  // Ränteavdrag per år: 30 % av räntan upp till 100 000 kr per person, 21 % på resten.
  const deduction = (i) => { const l = 1e5 * +o.avdrag; return l ? Math.min(i, l) * 0.3 + Math.max(0, i - l) * 0.21 : 0; };
  const monthly = (rate) => { const i = loan * rate / 100; return (i - deduction(i)) / 12; };
  const rateOf = (id, k = term) => (id === "_own" ? o.own || undefined : data.banks[id][o.type]?.rates?.[k]);
  const name = (id) => (id === "_own" ? "Din ränta i dag" : data.banks[id].name), sign = (id) => (id === "_own" ? '<span class="me" aria-hidden="true"><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.500 20a7.500 7.500 0 0115 0"/></svg></span>' : icon(id));
  Bas.start();
  Bas.crosshair($("tabell"));
  Bas.followHead($("tabell"));
  const swap = (i) => (id) => { const ids = [...pair]; if (id === ids[1 - i]) ids[1 - i] = ids[i]; ids[i] = id; [pick.a, pick.b] = ids; render(); }; // samma bank på båda sidor: de byter plats
  const lists = { sum: Bas.bankSelect($("sumbank"), "Bank i sammanställningen", (id) => { pick.sum = id; render(); }), va: Bas.bankSelect($("va"), "Första banken", swap(0)), vb: Bas.bankSelect($("vb"), "Andra banken", swap(1)) };

  function render() {
    const ids = data.order.filter((id) => o.type === "avg" || !data.banks[id].noList), used = Bas.T6().filter(([k]) => ids.some((id) => typeof data.banks[id][o.type]?.rates?.[k] === "number"));
    if (!used.some(([k]) => k === term)) term = "3m";
    if (used.join() !== terms.join()) { terms = used; Bas.choice($("tider"), "Bindningstid", terms, term, (k) => { term = k; Bas.set("tid", k); render(); }); }
    const s = Bas.stat(ids, (id) => rateOf(id), name), after = o.avdrag === "0" ? "" : ", efter ränteavdrag";
    const rows = s.rows.map((r) => ({ ...r, cost: monthly(r.v) })), lo = rows[0], hi = rows[rows.length - 1], own = o.own && { id: "_own", name: name("_own"), v: o.own, cost: monthly(o.own) }, all = own ? [...rows, own].sort((a, b) => a.v - b.v) : rows;
    $("galler").textContent = o.type === "avg" ? `Med snitträntor för ${Bas.longMonth(Bas.commonMonth(data))}` : "Med bankernas listräntor";
    summary(all, lo);
    const per = (hi.cost - lo.cost) * 12, d = own ? own.cost - lo.cost : 0, more = Math.round(d) > 0, same = Math.round(d) === 0, box = (h, b, p, c = "", w = 4) => `<div class="box stat m-full ${c}" style="--w:${w}"><h3>${h}</h3><div><div class="num">${b}</div><p>${p}</p></div></div>`;
    $("rutor").innerHTML = (own ? box(`Du jämfört med ${esc(lo.name)}`, same ? "Lika" : `${more ? "+" : "−"}${kr(Math.abs(d))}`, same ? "Du betalar lika mycket" : `i månaden, ${kr(Math.abs(d) * 12)} ${more ? "mer" : "mindre"} per år`, "night", 12) : "") +
      box("Lägst", kr(lo.cost), `i månaden, ${esc(lo.name)}${s.more(lo.v) ? ` och ${s.more(lo.v)} till` : ""}`, "green") + box("Högst", kr(hi.cost), `i månaden, ${esc(hi.name)}${s.more(hi.v) ? ` och ${s.more(hi.v)} till` : ""}`, "pink") + box("Skillnad på ett år", kr(per), "mellan lägst och högst");
    $("kostrubrik").textContent = `Räntekostnad per månad, ${label[term]}`;
    $("kostnot").textContent = `Utan amortering${after}. Staplarna börjar på noll.`;
    const max = Math.max(...all.map((r) => r.cost)) || 1;
    $("rader").innerHTML = all.map((r) => `<li class="${r.id === "_own" ? "mine" : s.cls(r.v)}"><span class="nm">${sign(r.id)}<span>${esc(r.name)}</span></span><span class="bar" aria-hidden="true"><i style="--v:${r.cost / max * 100}%"></i></span><span class="val"><small>${num(r.v)} %</small><b>${kr(r.cost)}</b></span></li>`).join("");
    const none = ids.filter((id) => typeof rateOf(id) !== "number").map(name);
    $("saknas").textContent = none.length ? `Ingen uppgift för ${label[term]}: ${none.join(", ")}.` : "";
    duel(all, lo, hi, after);
    $("tabnot").textContent = `Räntekostnad i kronor per månad${after}`;
    const st = Object.fromEntries(terms.map(([k]) => [k, Bas.stat(ids, (id) => rateOf(id, k), name)])), order = [...ids].sort((a, b) => (rateOf(a) ?? 99) - (rateOf(b) ?? 99) || name(a).localeCompare(name(b), "sv"));
    $("tabell").innerHTML = `<table class="rates kr"><caption class="sr">Räntekostnad i kronor per månad</caption><colgroup><col>${terms.map(() => "<col>").join("")}</colgroup><thead><tr><th scope="col">Bank</th>${terms.map(([, l]) => `<th scope="col">${l}</th>`).join("")}</tr></thead><tbody>${order.map((id) => `<tr><th scope="row"><span class="bankcell">${icon(id)}<span class="t">${esc(name(id))}</span></span></th>${terms.map(([k]) => { const v = rateOf(id, k); if (typeof v !== "number") return '<td class="none"><span aria-hidden="true">–</span><span class="sr">ingen uppgift</span></td>'; const c = st[k].cls(v).slice(3); return `<td class="${c}"><b>${whole(monthly(v))}</b>${c ? `<span class="sr">, ${c === "lo" ? "lägst" : "högst"}</span>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table>`;
    Bas.stale(ids, data, o.type);
    if (ready) Bas.announce(`${label[term]}: från ${kr(lo.cost)} per månad hos ${lo.name} till ${kr(hi.cost)} hos ${hi.name}.`);
    ready = true;
  }
  const chosen = (rows, id, auto) => rows.find((r) => r.id === id) || rows.find((r) => r.id === auto);
  const fill = (set, rows, id) => set([...rows].sort((a, b) => (a.id === "_own" ? -1 : b.id === "_own" ? 1 : 0)).map((r) => ({ id: r.id, name: r.name, sign: sign(r.id), note: num(r.v) + " %" })), id);
  function summary(rows, lo) {
    const r = chosen(rows, pick.sum, o.own ? "_own" : lo.id), gross = loan * r.v / 100, back = deduction(gross), net = gross - back, am = loan * +o.amort / 100, sum = net + am, share = sum ? net / sum * 100 : 0;
    fill(lists.sum, rows, r.id);
    $("summa").textContent = kr(sum / 12); $("sumnot").textContent = `${kr(sum)} per år, varav ${kr(net)} är ränta`;
    const [a, b] = $("delar").children; a.style.setProperty("--v", share + "%"); b.style.setProperty("--v", 100 - share + "%"); a.hidden = !net; b.hidden = !am;
    // Vit och turkos bubbla hör till stapeln ovanför, de andra är genomskinliga.
    const line = (c, d, t, v) => `<div><i class="bub" aria-hidden="true"${c ? ` style="--c:${c};color:var(--dark)"` : ""}><svg class="ic" viewBox="0 0 24 24">${d}</svg></i><dt>${t}</dt><dd>${v}</dd></div>`;
    $("poster").innerHTML = line("#fff", '<path d="M18 6L6 18"/><circle cx="7.500" cy="7.500" r="2.500"/><circle cx="16.500" cy="16.500" r="2.500"/>', `Ränta ${num(r.v)} %`, kr(gross / 12)) +
      (back ? line("", '<path d="M6 12h12"/>', "Ränteavdrag", "−" + kr(back / 12)) : "") +
      line("#85ced1", '<path d="M12 5v13M6.500 12.500L12 18l5.500-5.500"/>', `Amortering ${o.amort} %`, kr(am / 12)) +
      line("", '<path d="M4 11.500L12 5l8 6.500M6.500 10v9h11v-9"/>', "Lån kvar om 5 år", kr(loan - am * 5)) +
      line("", '<path d="M4 17l5.500-5.500 3.500 3.500L20 8M14.500 8H20v5.500"/>', "Om räntan stiger 1 procentenhet", `+${kr(monthly(r.v + 1) - monthly(r.v))}`);
  }
  function duel(rows, lo, hi, after) {
    let a = chosen(rows, pick.a, o.own ? "_own" : lo.id), b = chosen(rows, pick.b, o.own ? lo.id : hi.id);
    if (a.id === b.id) { const other = rows.find((r) => r.id === [lo.id, hi.id, ...rows.map((x) => x.id)].find((id) => id !== a.id)); if (other) { if (pick.b && !pick.a) a = other; else b = other; } }
    pair = [a.id, b.id];
    [["va", a], ["vb", b]].forEach(([el, r]) => { fill(lists[el], rows, r.id); const c = $(el).closest(".duel > div"); c.querySelector(".num").textContent = kr(r.cost); c.querySelector("p").textContent = `i månaden med ${num(r.v)} %`; });
    const d = b.cost - a.cost, [low, high] = d >= 0 ? [a, b] : [b, a], who = (r) => (r.id === "_own" ? "din ränta i dag" : esc(r.name));
    $("dom").innerHTML = Math.round(d) === 0 ? "Båda kostar lika mycket." : `Med ${who(low)} betalar du <b>${kr(Math.abs(d))} mindre per månad</b> än med ${who(high)}${after}. Det blir <b>${kr(Math.abs(d) * 12)} per år</b>.`;
    const list = terms.map(([k, l]) => ({ k, l, a: rateOf(a.id, k), b: rateOf(b.id, k) })).filter((t) => typeof t.a === "number" && typeof t.b === "number").map((t) => ({ ...t, a: monthly(t.a), b: monthly(t.b) }));
    const all = list.flatMap((t) => [t.a, t.b]), min = Math.min(...all), max = Math.max(...all), p = (v) => (max === min ? 50 : (v - min) / (max - min) * 100);
    $("domnyckel").innerHTML = `<span><i class="sw" style="--c:var(--ink)"></i>${esc(a.name)}</span><span><i class="sw" style="--c:var(--card);box-shadow:inset 0 0 0 3.5px var(--ink)"></i>${esc(b.name)}</span>`;
    $("domrader").innerHTML = list.map((t) => { const x = Math.round(t.b - t.a); return `<li class="${t.k === term ? "on" : ""}"><span>${t.l}</span><span class="line" aria-hidden="true"><i class="link" style="left:${Math.min(p(t.a), p(t.b))}%;width:${Math.abs(p(t.a) - p(t.b))}%"></i><i class="pt now" style="left:${p(t.a)}%"></i><i class="pt" style="left:${p(t.b)}%"></i></span><span class="vals"><span><span class="sr">${esc(a.name)} </span>${whole(t.a)} <span aria-hidden="true">/</span><span class="sr">, ${esc(b.name)}</span> ${whole(t.b)}</span><span><span class="sr">skillnad </span>${x > 0 ? "+" : x < 0 ? "−" : "±"}${kr(Math.abs(x))}</span></span></li>`; }).join("");
  }
  const input = $("lan"), range = $("reglage");
  const slide = () => { range.value = Math.min(1e7, Math.max(1e5, loan)); range.style.setProperty("--p", `${(range.value - 1e5) / 99e3}%`); range.setAttribute("aria-valuetext", kr(loan)); Bas.set("lan", loan || ""); };
  input.addEventListener("input", () => { // mellanslag läggs in medan man skriver och markören stannar vid samma siffra
    const right = input.value.slice(input.selectionStart).replace(/\D/g, "").length; loan = Math.min(+input.value.replace(/\D/g, "") || 0, MAX); input.value = loan ? whole(loan) : "";
    let p = input.value.length; for (let n = right; n > 0 && p > 0; p--) if (/\d/.test(input.value[p - 1])) n--;
    input.setSelectionRange(p, p); slide(); render();
  });
  input.addEventListener("focus", () => input.select()); input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); });
  range.addEventListener("input", () => { loan = +range.value; input.value = whole(loan); slide(); render(); });
  $("egen").addEventListener("input", (e) => { const v = /^\d{1,2}([.,]\d{0,2})?$/.test(e.target.value.trim()) ? parseFloat(e.target.value.replace(",", ".")) : 0; o.own = v > 0 && v < 20 ? v : null; render(); });
  const showType = Bas.choice($("typer"), "Räntetyp", [["avg", "Snitträntor"], ["list", "Listräntor"]], o.type, (v) => { o.type = v; render(); });
  // På mobil finns bara snitträntor. Blir fönstret smalt medan listräntor visas byter sidan tillbaka.
  matchMedia("(max-width: 700px)").addEventListener("change", (e) => { if (e.matches && o.type !== "avg") { o.type = "avg"; showType("avg"); render(); } });
  Bas.choice($("amort"), "Amortering per år", [["0", "0 %"], ["1", "1 %"], ["2", "2 %"], ["3", "3 %"]], o.amort, (v) => { o.amort = v; render(); });
  Bas.choice($("avdrag"), "Ränteavdrag", [["0", "Utan"], ["1", "1 person"], ["2", "2 personer"]], o.avdrag, (v) => { o.avdrag = v; render(); });
  input.value = whole(loan); slide(); render();
}
