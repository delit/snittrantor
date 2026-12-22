// Om sidan. Skillnaden mellan listränta och snittränta räknas på bankerna som har båda, för 3 månader.
{
  const { $, esc, num, kr, icon } = Bas, banks = Bas.inGroup(RATES, "bank"), month = Bas.commonMonth(RateBook.subset(RATES, "bank")), end = month + "-31", TERM = "3m", LOAN = 2e6;
  Bas.start();
  $("n1").textContent = banks.length; $("n2").textContent = Bas.inGroup(RATES, "sparbank").length;

  // Listräntan som gällde när snittmånaden var slut, precis som på räntesidan.
  const listThen = (b) => { const h = b.list?.history?.find((x) => x.from <= end && typeof x.rates[TERM] === "number"); return h ? h.rates[TERM] : b.list?.rates?.[TERM]; };
  const both = banks.map((id) => RATES.banks[id]).map((b) => ({ list: listThen(b), avg: b.avg?.rates?.[TERM] })).filter((x) => typeof x.list === "number" && typeof x.avg === "number");
  const mean = (k) => both.reduce((s, x) => s + x[k], 0) / both.length, list = mean("list"), avg = mean("avg"), year = Math.round((list - avg) / 100 * LOAN / 1000) * 1000;
  const row = (name, text, v, c) => `<div class="cmp ${c}"><div><h3>${name}</h3><p>${text}</p></div><div class="num">${num(v)}<small>%</small></div><span class="bar" aria-hidden="true"><i style="--v:${v / list * 100}%"></i></span></div>`;
  $("jamfor").innerHTML = row("Listränta", "Bankens pris före rabatt", list, "") + row("Snittränta", "Vad kunderna i genomsnitt har fått", avg, "low");
  $("skillnad").innerHTML = `På ett lån på 2 miljoner kronor är skillnaden ungefär <b>${kr(year)}</b> i ränta per år.`;
  $("underlag").textContent = `3 mån, ${Bas.longMonth(month)}. Snitt av ${both.length} banker som har båda räntorna.`;

  $("banker").innerHTML = [...banks].sort((a, b) => RATES.banks[a].name.localeCompare(RATES.banks[b].name, "sv")).map((id) => `<li>${icon(id)}${esc(RATES.banks[id].name)}</li>`).join("");
  $("datum").textContent = RateBook.dateLabel(RATES.updatedAt).slice(0, 10); $("manad").textContent = Bas.longMonth(month);
}
