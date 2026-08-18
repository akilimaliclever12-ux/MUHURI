// Smoke test réel de l'extraction DWS sur samples/diplome-demo.pdf.
// Affiche les éléments (confiance | type | texte) pour valider le mapper.
import fs from "node:fs";

const env = fs.readFileSync(".env.local", "utf8");
const key = (env.match(/^NUTRIENT_DWS_API_KEY=(.*)$/m)?.[1] ?? "").trim();
if (!key) throw new Error("NUTRIENT_DWS_API_KEY introuvable dans .env.local");

const file = fs.readFileSync("samples/diplome-demo.pdf");
const form = new FormData();
form.append("file", new Blob([file], { type: "application/pdf" }), "diplome-demo.pdf");
form.append(
  "instructions",
  JSON.stringify({ mode: "understand", output: { format: "spatial" } }),
);

const res = await fetch("https://api.nutrient.io/extraction/parse", {
  method: "POST",
  headers: { Authorization: `Bearer ${key}` },
  body: form,
});

console.log("HTTP", res.status);
const json = await res.json();
const els = json.output?.elements ?? [];
console.log("éléments:", els.length);
for (const e of els) {
  const c = typeof e.confidence === "number" ? e.confidence.toFixed(2) : "—";
  console.log(`${c} | ${e.type ?? ""}${e.role ? "/" + e.role : ""} | ${(e.text ?? "").slice(0, 70)}`);
}

// ── Réplique des heuristiques du mapper (src/lib/extraction.ts) pour valider ──
const lines = [];
els.forEach((e) => {
  const conf = typeof e.confidence === "number" ? e.confidence : 0;
  (e.text ?? "").split(/\r?\n/).map((t) => t.trim()).filter(Boolean)
    .forEach((t) => lines.push({ text: t, confidence: conf }));
});
const CRED = /(licence|master|dipl[oô]me|brevet|certificat|doctorat|baccalaur[eé]at|attestation)/i;
const isCaps = (s) => s === s.toUpperCase() && /[A-ZÀ-Þ]/.test(s);
const namePat = /^([A-ZÀ-Þ][a-zà-ÿ'’-]+)(\s+[A-ZÀ-Þ][a-zà-ÿ'’-]+){1,3}$/;
const findDate = (t) => {
  const fr = t.toLowerCase().match(/\b(\d{1,2})\s+(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\s+(\d{4})\b/);
  const M = { janvier:"01",février:"02",fevrier:"02",mars:"03",avril:"04",mai:"05",juin:"06",juillet:"07",août:"08",aout:"08",septembre:"09",octobre:"10",novembre:"11",décembre:"12",decembre:"12" };
  return fr ? `${fr[3]}-${M[fr[2]]}-${fr[1].padStart(2,"0")}` : null;
};
const name = lines.find((l) => namePat.test(l.text) && l.text.length <= 40);
const title = lines.filter((l) => CRED.test(l.text) && l.text !== name?.text)
  .sort((a, b) => Number(isCaps(a.text)) - Number(isCaps(b.text)) || b.text.length - a.text.length)[0];
let date = null;
for (const l of lines) { const d = findDate(l.text); if (d) { date = d; break; } }
console.log("\n── Champs mappés ──");
console.log("Titulaire :", name?.text ?? "(vide)");
console.log("Intitulé  :", title?.text ?? "(vide)");
console.log("Date      :", date ?? "(vide)");
