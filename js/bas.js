// Gemensamt för alla sidor: tema, sidtopp, sidfot, val, beräkningar och diagram. Laddas i <head>.
window.Bas = (() => {
  const root = document.documentElement, $ = (id) => document.getElementById(id);
  const get = (k) => { try { return localStorage.getItem("fl-" + k); } catch { return null; } };
  const set = (k, v) => { try { localStorage.setItem("fl-" + k, v); } catch {} };
  // Temat följer datorns inställning. Ett eget val med knappen gäller tills den inställningen ändras. Sparas som "valt:datorns".
  const system = matchMedia("(prefers-color-scheme: dark)"), sys = () => (system.matches ? "dark" : "light"), [own, then] = (get("tema") || "").split(":");
  root.dataset.theme = (own === "light" || own === "dark") && then === sys() ? own : sys();

  // ---- Text och tal ----
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (v) => v.toFixed(2).replace(".", ",");
  const kr = (v) => Math.round(v).toLocaleString("sv-SE").replace(/\s/g, "\u00a0") + "\u00a0kr";
  const r2 = (v) => Math.round(v * 100) / 100;
  const signed = (d) => (r2(d) === 0 ? "±0,00" : (d > 0 ? "+" : "−") + num(Math.abs(d)));
  // Ändring med pil. Pilen läses upp som ord.
  const delta = (d) => (r2(d) === 0 ? '<span>±0,00</span>' : `<span class="${d > 0 ? "up" : "down"}"><span aria-hidden="true">${d > 0 ? "▲" : "▼"}</span><span class="sr">${d > 0 ? "upp" : "ned"}</span> ${num(Math.abs(d))}</span>`);
  const svg = (inner) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
  const DECO = '<svg class="deco" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#85ced1" stroke-width="22"><circle cx="58" cy="62" r="34"/><circle cx="146" cy="140" r="34"/><path d="M158 34L46 168" stroke-linecap="round"/></g></svg>';
  let live, timer;
  function announce(text) { if (!live) { live = document.createElement("div"); live.className = "sr"; live.setAttribute("role", "status"); document.body.append(live); } clearTimeout(timer); timer = setTimeout(() => { live.textContent = text; }, 600); }

  // ---- Sidtopp och sidfot ----
  const PAGES = [["index.html", "Räntor"], ["utveckling.html", "Utveckling"], ["kalkyl.html", "Bolånekalkyl"]];
  const MORE = [["lagsta-rantan.html", "Lägsta räntan"], ["sparbanker.html", "Sparbanker"], ["om.html", "Om sidan"]];
  function start() {
    const here = decodeURIComponent(location.pathname.split("/").pop()) || "index.html";
    const link = ([href, text]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${text}</a>`;
    // På dator ligger länkarna bara i sidfoten. Menyn i sidtoppen visas på mobil.
    document.body.insertAdjacentHTML("afterbegin", `<a class="skip" href="#main">Hoppa till innehållet</a><header class="top"><a class="logo" href="index.html"><img src="ikon.svg" alt="">snittrantor.se</a>
      <nav class="nav" id="nav" aria-label="Huvudmeny">${PAGES.map((p) => link(p)).join("")}${MORE.map((p) => link(p)).join("")}</nav>
      <button class="round" id="tema"></button><button class="round" id="menu" aria-expanded="false" aria-controls="nav"></button></header>`);
    const note = document.querySelector("main").dataset.note || "Räntorna är hämtade från offentliga uppgifter och kan vara felaktiga eller inaktuella. Kontrollera alltid med banken. Sidan är fristående från bankerna och är inte finansiell rådgivning.";
    document.querySelector("main").insertAdjacentHTML("afterend", `<footer class="foot"><nav aria-label="Sidfot">${[...PAGES, ...MORE].map((p) => link(p)).join("")}</nav><p>${note}</p></footer>`);
    const theme = () => { const dark = root.dataset.theme === "dark", b = $("tema"); b.innerHTML = svg(dark ? '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>' : '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>'); b.title = dark ? "Ljust läge" : "Mörkt läge"; b.setAttribute("aria-label", b.title); };
    theme();
    $("tema").onclick = () => { root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark"; set("tema", root.dataset.theme === sys() ? "" : `${root.dataset.theme}:${sys()}`); theme(); };
    system.addEventListener("change", () => { set("tema", ""); root.dataset.theme = sys(); theme(); });
    const nav = $("nav"), menu = $("menu");
    const open = (on) => { nav.classList.toggle("open", on); menu.setAttribute("aria-expanded", on); menu.setAttribute("aria-label", on ? "Stäng menyn" : "Meny"); menu.innerHTML = svg(on ? '<path d="M5 5l14 14M19 5L5 19"/>' : '<path d="M4 7h16M4 12h16M4 17h16"/>'); document.body.style.overflow = on ? "hidden" : ""; };
    open(false);
    menu.onclick = () => open(!nav.classList.contains("open"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { open(false); menu.focus(); } });
    nav.addEventListener("focusout", (e) => { if (nav.classList.contains("open") && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== menu) open(false); });
    matchMedia("(min-width: 861px)").addEventListener("change", () => open(false));
  }

  // ---- Val: knappar där en är vald ----
  function choice(box, label, options, value, pick) {
    box.classList.add("pill"); box.setAttribute("role", "group"); box.setAttribute("aria-label", label);
    box.innerHTML = options.map(([k, l]) => `<button data-v="${k}">${l}</button>`).join("");
    const show = (v) => box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v)));
    box.onclick = (e) => { const b = e.target.closest("button"); if (b) { show(b.dataset.v); pick(b.dataset.v); } };
    box.classList.toggle("many", options.length > 6);
    show(value);
    const on = box.querySelector('[aria-pressed="true"]');
    if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.clientWidth / 2;
    return show;
  }
  // Ruta som öppnas under en knapp och stängs med Escape eller ett klick utanför.
  function drop(box, onOpen) {
    const btn = box.querySelector("button"), panel = box.querySelector(".drop-panel");
    const open = (on) => { panel.hidden = !on; btn.setAttribute("aria-expanded", on); if (on) onOpen?.(); };
    open(false);
    btn.onclick = () => open(panel.hidden);
    document.addEventListener("click", (e) => { if (!box.contains(e.target)) open(false); });
    box.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });
    box.addEventListener("focusout", (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget)) open(false); });
    return { open, btn };
  }
  // Lista med ikon och ränta för varje bank. Webbläsarens egen <select> kan inte visa bilder.
  // Fungerar som en vanlig lista: pilar, Home/End, Enter, Esc, Tab och första bokstaven.
  // fill(items, id) fyller listan. items = [{ id, name, sign, note }]
  function bankSelect(box, title, onPick) {
    const uid = box.id + "-lista";
    box.innerHTML = `<button type="button" role="combobox" aria-haspopup="listbox" aria-controls="${uid}" aria-label="${title}"></button><ul class="sel-list" role="listbox" id="${uid}" aria-label="${title}" hidden></ul>`;
    const btn = box.firstElementChild, list = box.lastElementChild;
    let items = [], value = null, at = 0, typed = "", timer = 0;
    const mark = (i, scroll = true) => {
      at = Math.max(0, Math.min(items.length - 1, i));
      [...list.children].forEach((li, n) => li.classList.toggle("at", n === at));
      btn.setAttribute("aria-activedescendant", `${uid}-${at}`);
      if (scroll) list.children[at]?.scrollIntoView({ block: "nearest" });
    };
    const open = (on) => {
      list.hidden = !on; btn.setAttribute("aria-expanded", on); box.classList.toggle("open", on);
      if (on) mark(items.findIndex((x) => x.id === value)); else btn.removeAttribute("aria-activedescendant");
    };
    const choose = (i) => { const id = items[i].id; open(false); if (id !== value) onPick(id); };
    open(false);
    btn.onclick = () => open(list.hidden);
    list.onmousedown = (e) => e.preventDefault(); // fokus stannar på knappen
    list.onclick = (e) => { const li = e.target.closest("li"); if (li) choose([...list.children].indexOf(li)); };
    list.onmousemove = (e) => { const li = e.target.closest("li"); if (li) mark([...list.children].indexOf(li), false); };
    btn.addEventListener("blur", () => open(false));
    btn.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey) return;
      const shut = list.hidden, k = e.key;
      if (k === "Tab") { if (!shut) choose(at); return; }
      if (k === "Escape") { if (!shut) { e.preventDefault(); open(false); } return; }
      if (k === "Enter" || k === " " && !typed) { e.preventDefault(); if (shut) open(true); else choose(at); return; }
      const step = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[k];
      if (step !== undefined) { e.preventDefault(); if (shut) open(true); else mark(step); return; }
      if (k.length !== 1) return;
      e.preventDefault(); if (shut) open(true);
      clearTimeout(timer); typed += k.toLowerCase(); timer = setTimeout(() => { typed = ""; }, 700);
      const hit = items.findIndex((x) => x.name.toLowerCase().startsWith(typed)); if (hit >= 0) mark(hit);
    });
    return (next, id) => {
      items = next; value = id;
      const now = items.find((x) => x.id === id);
      btn.innerHTML = `<span class="i">${now.sign}</span><span class="t">${esc(now.name)}</span>`;
      btn.setAttribute("aria-label", `${title}: ${now.name}`);
      list.innerHTML = items.map((x, i) => `<li role="option" id="${uid}-${i}" aria-selected="${x.id === id}"><span class="i">${x.sign}</span><span class="t">${esc(x.name)}</span><small>${x.note}</small></li>`).join("");
    };
  }

  // files = [["xlsx" | "csv", beskrivning, () => innehåll]]
  function exporter(box, name, files) {
    const KIND = { xlsx: ["Excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], csv: ["CSV", "text/csv;charset=utf-8"] };
    box.classList.add("drop");
    box.innerHTML = `<button class="btn">${svg('<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>')}Exportera</button><div class="drop-panel">${files.map(([k, t]) => `<button data-k="${k}"><b>${KIND[k][0]}</b><span>${t}</span></button>`).join("")}</div>`;
    const d = drop(box);
    box.lastElementChild.onclick = (e) => {
      const f = files.find(([k]) => k === e.target.closest("[data-k]")?.dataset.k);
      if (!f) return;
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([f[2]()], { type: KIND[f[0]][1] })); a.download = `${name}.${f[0]}`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000); d.open(false); d.btn.focus(); announce(`${KIND[f[0]][0]}-filen laddas ned.`);
    };
  }

  // ---- Banker och beräkningar ----
  const link = (b, type) => (type === "list" ? b.listUrl : b.avgUrl && !/clouda\.sebgroup/.test(b.avgUrl) ? b.avgUrl : b.pageUrl || b.avgUrl);
  function icon(id) { const I = window.BANK_ICONS || {}, src = I[id] || (window.RATES?.banks[id]?.group === "sparbank" ? I.sparbank : ""); return src ? `<img class="bico" src="${src}" alt="" width="28" height="28">` : ""; }
  const inGroup = (data, g) => data.order.filter((id) => (data.banks[id].group === "sparbank") === (g === "sparbank"));
  // Den månad som flest banker redovisar. Sparbankerna räknas för sig.
  function commonMonth(data, g) { const n = {}; for (const id of inGroup(data, g)) { const m = data.banks[id].avg?.month; if (m) n[m] = (n[m] || 0) + 1; } return Object.keys(n).sort((a, b) => n[b] - n[a])[0]; }
  // rates[bank][månad] = { "3m": 2.85, … }
  function avgByMonth(data) {
    const rates = {}, seen = {};
    for (const h of data.history || []) if (h.type === "avg" && h.month) { const k = h.bank + h.month; if (!seen[k] || seen[k] <= h.date) { seen[k] = h.date; (rates[h.bank] ??= {})[h.month] = h.rates; } }
    for (const id of data.order) { const a = data.banks[id].avg; if (a?.month) (rates[id] ??= {})[a.month] = a.rates; }
    return rates;
  }
  function monthsBack(last, n) { const [y, m] = last.split("-").map(Number); return Array.from({ length: n }, (_, i) => { const d = new Date(y, m - n + i, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; }); }
  // Snittet räknas på banker som har uppgift alla månader, så att det inte hoppar när en bank tillkommer.
  // every (sparbankerna): varje månads snitt på alla som har uppgift då, minst tre. Annars null, en lucka i linjen.
  function trend(rates, ids, months, term, every) {
    const has = (id, m) => typeof rates[id]?.[m]?.[term] === "number", shown = ids.filter((id) => months.some((m) => has(id, m)));
    const mean = (list, m) => list.reduce((s, id) => s + rates[id][m][term], 0) / list.length;
    if (every) { const avg = months.map((m) => { const l = shown.filter((id) => has(id, m)); return l.length >= 3 ? mean(l, m) : null; }); return { shown, full: shown.filter((id) => has(id, months[months.length - 1])), avg: avg[0] !== null && avg[avg.length - 1] !== null ? avg : null }; }
    const full = shown.filter((id) => months.every((m) => has(id, m)));
    return { shown, full, avg: full.length >= 3 ? months.map((m) => mean(full, m)) : null };
  }
  // Lägst och högst under perioden. Varje bank jämförs med snittet samma månad och måste ha uppgift tre fjärdedelar av tiden.
  function periodEnds(rates, ids, months, term) {
    const { avg } = trend(rates, ids, months, term, true);
    if (!avg) return null;
    const list = ids.map((id) => { const h = months.map((m, i) => [rates[id]?.[m]?.[term], avg[i]]).filter(([v, a]) => typeof v === "number" && a !== null); return { id, n: h.length, mean: h.reduce((s, [v]) => s + v, 0) / h.length, diff: h.reduce((s, [v, a]) => s + v - a, 0) / h.length }; }).filter((b) => b.n >= months.length * 0.75).sort((a, b) => a.diff - b.diff);
    return list.length > 1 ? [list[0], list[list.length - 1]] : null;
  }
  // Bankerna för en bindningstid, lägst först.
  function stat(ids, rateOf, nameOf) {
    const rows = ids.map((id) => ({ id, name: nameOf(id), v: rateOf(id) })).filter((r) => typeof r.v === "number").sort((a, b) => a.v - b.v || a.name.localeCompare(b.name, "sv"));
    if (!rows.length) return null;
    rows.forEach((r) => { r.no = rows.findIndex((q) => q.v === r.v) + 1; });
    const lo = rows[0], hi = rows[rows.length - 1];
    return { rows, lo, hi, avg: rows.reduce((s, r) => s + r.v, 0) / rows.length, pos: (v) => (hi.v === lo.v ? 0.5 : (v - lo.v) / (hi.v - lo.v)), cls: (v) => (hi.v === lo.v ? "" : v === lo.v ? "is-lo" : v === hi.v ? "is-hi" : ""), more: (v) => rows.filter((r) => r.v === v).length - 1 };
  }
  // Synken sparar bara när något har ändrats, så åldern räknas på månaden (snitträntor) eller på senaste ändringen (allt).
  function stale(ids, data, type) {
    const d = new Date(), due = new Date(Date.UTC(d.getFullYear(), d.getMonth() - (d.getDate() > 15 ? 1 : 2), 1)).toISOString().slice(0, 7), el = $("stale");
    const old = type === "avg" ? ids.filter((id) => data.banks[id].avg && data.banks[id].avg.month < due) : [], dead = Date.now() - new Date(data.updatedAt) > 45 * 864e5;
    el.hidden = !old.length && !dead;
    el.textContent = dead ? `Räntorna uppdaterades senast ${RateBook.dateLabel(data.updatedAt).slice(0, 10)} och kan vara inaktuella.` : old.length ? `Nya snitträntor saknas för ${old.length > 3 ? old.length + " banker" : old.map((id) => data.banks[id].name).join(", ")}. Den senaste kända månaden visas.` : "";
  }
  const longMonth = (m) => new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString("sv-SE", { month: "long", year: "numeric" });
  function spark(values) {
    const h = values.map((v, i) => [i, v]).filter(([, v]) => typeof v === "number"), n = Math.max(1, values.length - 1), lo = Math.min(...h.map((x) => x[1])), hi = Math.max(...h.map((x) => x[1]));
    let d = "", prev = -2; for (const [i, v] of h) { d += `${prev === i - 1 ? "L" : "M"}${(i / n * 100).toFixed(1)} ${(hi === lo ? 14 : 26 - (v - lo) / (hi - lo) * 24).toFixed(1)}`; prev = i; }
    return `<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  }

  // ---- Räntetabellen (Räntor och Sparbanker) ----
  // Hårkors: raden markeras i stilen, kolumnen här. Bara med mus, och inte för bankkolumnen.
  // Tabellhuvud som följer med i tabeller som rullas i sidled. Där fungerar inte position: sticky i höjdled,
  // så en kopia av huvudet ligger utanför den rullande rutan, precis ovanpå originalet, och följer med i sidled.
  function followHead(box) {
    const wrap = document.createElement("div"), copy = document.createElement("div");
    wrap.className = "follow"; copy.className = "tab copy"; copy.setAttribute("aria-hidden", "true");
    box.before(wrap); wrap.append(copy, box);
    const slide = () => { copy.scrollLeft = box.scrollLeft; };
    const fit = () => {
      const table = box.querySelector("table"), head = table?.tHead; if (!head) return;
      const t = document.createElement("table"), h = head.cloneNode(true), high = head.getBoundingClientRect().height;
      t.className = table.className; t.style.cssText = `width:${table.getBoundingClientRect().width}px;min-width:0;table-layout:fixed`;
      [...head.rows[0].cells].forEach((c, i) => { const w = c.getBoundingClientRect().width; h.rows[0].cells[i].style.cssText = `width:${w}px;min-width:0;height:${high}px`; });
      t.append(h); copy.replaceChildren(t); copy.style.marginBottom = -high + "px";
      const dock = document.querySelector(".dock"), bar = dock && getComputedStyle(dock).display === "contents" ? $("tider") : dock;
      copy.style.top = bar ? parseFloat(getComputedStyle(bar).top) + bar.offsetHeight + (bar === dock ? 6 : 0) + "px" : 0;
      slide();
    };
    const size = new ResizeObserver(fit), watch = () => { size.disconnect(); size.observe(box); const t = box.querySelector("table"); if (t) size.observe(t); fit(); };
    new MutationObserver(watch).observe(box, { childList: true });
    new MutationObserver(() => box.querySelectorAll("thead th").forEach((c, i) => copy.querySelectorAll("th")[i]?.classList.toggle("col", c.classList.contains("col")))).observe(box, { subtree: true, attributeFilter: ["class"] });
    box.addEventListener("scroll", slide, { passive: true });
    document.fonts?.ready.then(fit); watch();
  }
  function crosshair(box) {
    if (!matchMedia("(hover: hover)").matches) return;
    let at = 0;
    const mark = (n) => { if (n === at && (!n || box.querySelector(".col"))) return; at = n; box.querySelectorAll(".col").forEach((c) => c.classList.remove("col")); if (n) box.querySelectorAll("tr").forEach((r) => r.cells[n]?.classList.add("col")); };
    box.addEventListener("mouseover", (e) => mark(e.target.closest("td, th")?.cellIndex || 0));
    box.addEventListener("mouseleave", () => mark(0));
  }

  // På mobil döljs ordet "Sparbank", så att ortnamnet får plats. Skärmläsare får hela namnet.
  const shortName = (name) => esc(name).replace(/^Sparbanken (i )?| Sparbank(?= |$)/, (ord) => `<span class="ord">${ord}</span>`);

  function rateTable({ ids, terms, data, type, rateOf, sort, change, month, mean, places }) {
    const st = Object.fromEntries(terms.map(([k]) => [k, stat(ids, (id) => rateOf(id, k), (id) => data.banks[id].name)]));
    const by = (a, b) => data.banks[a].name.localeCompare(data.banks[b].name, "sv");
    const list = [...ids].sort((a, b) => { if (sort.key === "bank") return by(a, b) * sort.dir; const x = rateOf(a, sort.key), y = rateOf(b, sort.key); if (typeof x !== "number" || typeof y !== "number") return typeof x === typeof y ? by(a, b) : typeof x === "number" ? -1 : 1; return (x - y) * sort.dir || by(a, b); });
    const th = (k, l) => `<th scope="col" aria-sort="${sort.key === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}"><button data-sort="${k}" title="Sortera">${l}<span class="ar" aria-hidden="true">${sort.dir > 0 ? "▲" : "▼"}</span></button></th>`;
    const diff = (id, k) => (type === "list" ? data.banks[id].list?.changes?.[k]?.delta : typeof data.banks[id].avg?.prev?.[k] === "number" ? data.banks[id].avg.rates[k] - data.banks[id].avg.prev[k] : null);
    const avgRow = mean ? `<tr class="meanrow"><th scope="row">Snitt</th>${terms.map(([k]) => `<td>${st[k] ? `<b>${num(st[k].avg)}</b>` : "–"}</td>`).join("")}</tr>` : "";
    return `<table class="rates"><caption class="sr">${type === "avg" ? "Snitträntor" : "Listräntor"} i procent</caption><colgroup><col>${terms.map(() => "<col>").join("")}</colgroup><thead><tr>${th("bank", "Bank")}${terms.map(([k, l]) => th(k, l)).join("")}</tr></thead><tbody>${avgRow}${list.map((id) => {
      const b = data.banks[id], p = places && st[sort.key === "bank" ? places : sort.key]?.rows.find((r) => r.id === id)?.no;
      const tag = type === "avg" && b.avg?.month && b.avg.month !== month ? `<span class="badge">${RateBook.monthLabel(b.avg.month)}</span>` : "";
      return `<tr><th scope="row"><a class="bankcell" href="${esc(link(b, type))}" target="_blank" rel="noopener" title="${esc(b.name)}">${places ? `<span class="no">${p ?? ""}</span>` : ""}${icon(id)}<span class="t">${places ? shortName(b.name) : esc(b.name)}</span>${tag}<span class="sr"> (öppnas i ny flik)</span></a></th>${terms.map(([k]) => {
        const v = rateOf(id, k);
        if (typeof v !== "number") return '<td class="none"><span aria-hidden="true">–</span><span class="sr">ingen uppgift</span></td>';
        const c = st[k].cls(v).slice(3), d = change && diff(id, k);
        return `<td class="${c}"><b>${num(v)}</b>${c ? `<span class="sr">, ${c === "lo" ? "lägst" : "högst"}</span>` : ""}${change ? `<small>${d && r2(d) ? delta(d) : ""}</small>` : ""}</td>`;
      }).join("")}</tr>`;
    }).join("")}</tbody></table>`;
  }

  // ---- Linjediagram: snittet, alla banker svagt och valda banker i färg ----
  function lineChart(box, keys, { nameOf, avgName = "Snitt", others }) {
    let o = null, at = null, geo = null;
    box.innerHTML = '<svg tabindex="0" role="img"></svg><div class="tipbox" hidden></div>';
    const el = box.firstElementChild, tip = box.lastElementChild;
    function draw(next) {
      if (next) { o = next; at = null; }
      const W = box.clientWidth; if (!o || !W) return;
      const { months, shown, avg, picked, value, label } = o, n = months.length, H = W < 600 ? 270 : o.tall || 360, L = 40, R = 14, T = 34, B = 34;
      const all = [...shown.flatMap((id) => months.map((m) => value(id, m))), ...(avg || [])].filter((v) => typeof v === "number"), a = Math.min(...all), b = Math.max(...all);
      const step = [0.1, 0.2, 0.25, 0.5, 1, 2].find((s) => (b - a) / s <= 5) || 2, lo = Math.floor(a / step + 1e-9) * step, hi = Math.max(lo + step, Math.ceil(b / step - 1e-9) * step);
      const x = (i) => L + (W - L - R) * i / (n - 1), y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
      const path = (vs) => { let d = "", on = false; vs.forEach((v, i) => { if (typeof v !== "number") { on = false; return; } d += `${on ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; on = true; }); return d; };
      const line = (id) => months.map((m) => value(id, m)), every = Math.ceil(n / (W < 600 ? 4 : 8));
      let s = ""; for (let t = lo; t <= hi + 1e-9; t += step) s += `<path class="grid-l" d="M${L} ${y(t)}H${W - R}"/><text x="0" y="${y(t) + 4}">${num(t)}</text>`;
      months.forEach((m, i) => { if ((n - 1 - i) % every === 0) s += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === n - 1 ? "end" : i === 0 ? "start" : "middle"}">${n > 12 ? RateBook.monthLabel(m).replace(/ 20/, " ") : RateBook.monthLabel(m).split(" ")[0]}</text>`; });
      s += shown.filter((id) => !picked.some((p) => p.id === id)).map((id) => `<path class="each" d="${path(line(id))}"/>`).join("");
      if (avg) s += `<path class="avg" d="${path(avg)}"/><circle class="dot" cx="${x(n - 1)}" cy="${y(avg[n - 1])}" r="8" fill="#fff"/>`;
      s += picked.map((p) => `<path class="pick" stroke="var(--p${p.slot})" d="${path(line(p.id))}"/>`).join("");
      if (avg && !picked.length) s += `<text class="val" x="${x(0)}" y="${y(avg[0]) - 16}">${num(avg[0])} %</text><text class="val" x="${x(n - 1)}" y="${y(avg[n - 1]) - 20}" text-anchor="end">${num(avg[n - 1])} %</text>`;
      el.setAttribute("viewBox", `0 0 ${W} ${H}`); el.setAttribute("width", W); el.setAttribute("height", H);
      el.setAttribute("aria-label", `Diagram, snittränta ${label}, ${RateBook.monthLabel(months[0])} till ${RateBook.monthLabel(months[n - 1])}.${avg ? ` Snittet gick från ${num(avg[0])} till ${num(avg[n - 1])} procent.` : ""} Piltangenterna visar månad för månad.`);
      el.innerHTML = s + '<g class="mark"></g>';
      geo = { x, y, W, H, T, B, L, R, n };
      keys.innerHTML = `${avg ? `<span><i class="sw" style="--c:#fff"></i>${avgName}</span>` : ""}${picked.map((p) => `<span><i class="sw" style="--c:var(--p${p.slot})"></i>${esc(nameOf(p.id))}</span>`).join("")}<span><i class="thin"></i>${others}</span>`;
      mark(at);
    }
    function mark(i) {
      at = i; const g = el.querySelector(".mark"); tip.hidden = i === null; if (!g) return; if (i === null) { g.innerHTML = ""; return; }
      const { months, avg, picked, value, shown } = o, m = months[i], { x, y, W, H, T, B } = geo, st = stat(shown, (id) => value(id, m), nameOf);
      const pts = [...(avg && avg[i] !== null ? [{ c: "#fff", name: avgName, v: avg[i] }] : []), ...picked.map((p) => ({ c: `var(--p${p.slot})`, name: nameOf(p.id), v: value(p.id, m) })).filter((p) => typeof p.v === "number")];
      g.innerHTML = `<path class="cross" d="M${x(i)} ${T - 10}V${H - B}"/>` + pts.map((p) => `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="7" fill="${p.c}"/>`).join("");
      const row = (c, name, v) => `<div>${c ? `<i class="sw" style="--c:${c}"></i>` : ""}${esc(name)}<b>${num(v)}</b></div>`;
      tip.innerHTML = `<strong>${RateBook.monthLabel(m)}</strong>${[...pts].sort((a, b) => a.v - b.v).map((p) => row(p.c, p.name, p.v)).join("")}${st && !picked.length ? row("", `Lägst, ${st.lo.name}`, st.lo.v) + row("", `Högst, ${st.hi.name}`, st.hi.v) : ""}`;
      const w = tip.offsetWidth, px = x(i); tip.style.left = Math.max(0, Math.min(W - w, px > W / 2 ? px - w - 16 : px + 16)) + "px";
      if (document.activeElement === el) announce(tip.innerText.replace(/\n/g, " "));
    }
    const find = (e) => { if (!geo) return; const p = e.clientX - el.getBoundingClientRect().left, i = Math.round((p - geo.L) / (geo.W - geo.L - geo.R) * (geo.n - 1)); mark(Math.max(0, Math.min(geo.n - 1, i))); };
    el.addEventListener("pointermove", find); el.addEventListener("pointerdown", find); el.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") mark(null); }); el.addEventListener("blur", () => mark(null));
    document.addEventListener("pointerdown", (e) => { if (at !== null && !box.contains(e.target)) mark(null); });
    el.addEventListener("keydown", (e) => { const to = { ArrowRight: Math.min(geo.n - 1, (at ?? -1) + 1), ArrowLeft: Math.max(0, (at ?? geo.n) - 1), Home: 0, End: geo.n - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); mark(to); } else if (e.key === "Escape") mark(null); });
    let w = 0; new ResizeObserver(() => { if (box.clientWidth !== w) { w = box.clientWidth; draw(); } }).observe(box);
    return draw;
  }
  // Upp till max valda banker. Färgen följer banken så länge den är vald.
  const toggle = (picked, id, max) => { const i = picked.findIndex((p) => p.id === id); if (i >= 0) picked.splice(i, 1); else if (picked.length < max) picked.push({ id, slot: [1, 2, 3, 4, 5].find((s) => !picked.some((p) => p.slot === s)) }); };

  const ALL = () => RateBook.TERMS.map(([k, l]) => [k, l.replace(" ", "\u00a0")]);
  const T6 = () => ALL().slice(0, 6); // 3 mån till 5 år
  const firstTerm = (terms = T6()) => (terms.some(([k]) => k === get("tid")) ? get("tid") : "3m");
  return { $, get, set, esc, num, kr, signed, delta, svg, DECO, announce, start, choice, drop, bankSelect, exporter, link, icon, inGroup, commonMonth, avgByMonth, monthsBack, trend, periodEnds, stat, stale, longMonth, spark, rateTable, crosshair, followHead, lineChart, toggle, T6, ALL, firstTerm };
})();
