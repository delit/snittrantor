#!/usr/bin/env node
// Hela synken: node scripts/synka.js          Alla sparbanker, även de som redan är aktuella: node scripts/synka.js --alla
// Läser listräntor och snitträntor, kontrollerar dem och uppdaterar data/rates.json och data/rates.js.
// Snitträntor läses bara den 1–10 varje månad, eller med --snitt. Är alla värden desamma ändras ingen fil.
// Avslutas med felkod om något steg misslyckas. Det som gick att läsa sparas ändå.
const { spawnSync } = require("child_process"), path = require("path");
// Svensk tid med rätt förskjutning, oavsett var skriptet körs.
function swedishTime(d = new Date()) {
  const s = d.toLocaleString("sv-SE", { timeZone: "Europe/Stockholm" }).replace(" ", "T"), h = Math.round((Date.parse(s + "Z") - d) / 36e5);
  return `${s}+${String(h).padStart(2, "0")}:00`;
}
const opts = process.argv.slice(2), now = swedishTime(), avg = +now.slice(8, 10) <= 10 || opts.includes("--snitt") || opts.includes("--alla");
const env = { ...process.env, SYNKTID: now, SNITT: avg ? "1" : "0" }, failed = [];
if (!avg) console.log("Bara listräntor i dag. Snitträntor läses den 1–10 varje månad.");
for (const [title, file, ...args] of [["Listräntor", "listrantor.js"], ["Snitträntor", "jamforelse.js"], ["Sparbanker", "sparbanker.js", ...(opts.includes("--alla") ? ["--alla"] : [])], ["Sparar", "spara.js"]]) {
  if (!avg && ["jamforelse.js", "sparbanker.js"].includes(file)) continue;
  // Gick för få listräntor att läsa sparas inget, så att sidan inte får dagens datum på gamla räntor.
  if (file === "spara.js" && failed.includes("Listräntor")) { console.log("\nInget sparat."); continue; }
  console.log(`\n== ${title} ==`);
  if (spawnSync(process.execPath, [path.join(__dirname, file), ...args], { stdio: "inherit", env }).status) failed.push(title);
}
if (failed.length) { console.error(`\nMISSLYCKADES: ${failed.join(", ")}`); process.exitCode = 1; } else console.log("\nSynken är klar.");
