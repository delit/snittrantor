// Grafisk profil. Färgkoder kopieras med ett klick. Exemplen visar de riktiga snitträntorna för 3 månader.
{
  const { $, esc, num, icon } = Bas;
  Bas.start();

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = Object.assign(document.createElement("textarea"), { value: text }); t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select();
    try { return document.execCommand("copy"); } catch { return false; } finally { t.remove(); }
  };
  document.querySelectorAll(".prov").forEach((b) => {
    const code = b.querySelector(".kod"), hex = code.textContent; let timer;
    b.onclick = async () => {
      const ok = await copy(hex); b.focus({ preventScroll: true });
      code.textContent = ok ? "Kopierad" : hex; Bas.announce(ok ? `${hex} kopierad` : "Det gick inte att kopiera");
      clearTimeout(timer); timer = setTimeout(() => { code.textContent = hex; }, 1400);
    };
  });

  const all = Bas.inGroup(RATES, "bank").map((id) => ({ id, name: RATES.banks[id].name, v: RATES.banks[id].avg?.rates?.["3m"] })).filter((x) => typeof x.v === "number").sort((a, b) => a.v - b.v);
  const three = [all[0], all[Math.floor(all.length / 2)], all.at(-1)], width = [52, 78, 100];
  const rows = (cls) => three.map((x, i) => `<li class="${cls[i]}"><span class="cap" style="--v:${width[i]}%">${icon(x.id)}${esc(x.name)}</span><b>${num(x.v)}</b></li>`).join("");
  $("staplar").innerHTML = $("ratt").innerHTML = rows(["is-lo", "", "is-hi"]);
  $("fel").innerHTML = rows(["f-orange", "is-hi", "is-lo"]);
  Bas.choice($("piller"), "Exempel på val", [["3m", "3 mån"], ["1y", "1 år"], ["2y", "2 år"]], "3m", () => {});
}
