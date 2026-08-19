// Crée un document DÉMO entièrement émis (estampillé QR + hash + archivé + valid)
// via la clé service-role. Permet de démontrer la vérification + le contrôle
// d'intégrité sans passer par l'UI émetteur.
import fs from "node:fs";
import crypto from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

const INSTITUTION = "11111111-1111-1111-1111-111111111111";
const id = "22222222-2222-2222-2222-222222222222";
const shortCode = "MUH-DEMO-2025";
const site = "https://muhuri-lovat.vercel.app";

// 1. Estampille QR + code court
const pdf = await PDFDocument.load(fs.readFileSync("samples/diplome-demo.pdf"));
const page = pdf.getPage(0);
const { width } = page.getSize();
const font = await pdf.embedFont(StandardFonts.Helvetica);
const png = await QRCode.toBuffer(`${site}/verifier/${id}`, { margin: 1, width: 240 });
const img = await pdf.embedPng(png);
const size = 92, x = width - size - 32, yQr = 44;
page.drawRectangle({ x: x - 8, y: yQr - 22, width: size + 16, height: size + 40, color: rgb(1, 1, 1), opacity: 0.9 });
page.drawImage(img, { x, y: yQr, width: size, height: size });
page.drawText("Verifiez sur MUHURI", { x: x - 4, y: yQr + size + 6, size: 7, font, color: rgb(0.25, 0.25, 0.25) });
page.drawText(shortCode, { x, y: yQr - 14, size: 9, font, color: rgb(0.1, 0.1, 0.12) });
const stamped = Buffer.from(await pdf.save());

// 2. Signature Processor API (si clé disponible ; sinon on garde l'estampillé)
let bytesFinal = stamped;
let signed = false;
const signKey = (env.NUTRIENT_PROCESSOR_API_KEY || env.NUTRIENT_DWS_API_KEY || "").trim();
if (signKey) {
  const form = new FormData();
  form.append("file", new Blob([stamped], { type: "application/pdf" }), "doc.pdf");
  form.append("data", JSON.stringify({ signatureType: "cades", cadesLevel: "b-lt" }));
  const r = await fetch("https://api.nutrient.io/sign", {
    method: "POST",
    headers: { Authorization: `Bearer ${signKey}` },
    body: form,
  });
  if (r.ok) {
    bytesFinal = Buffer.from(await r.arrayBuffer());
    signed = true;
    console.log("signé via Processor API ✓");
  } else {
    console.log("signature ignorée (HTTP " + r.status + ")");
  }
}
fs.writeFileSync("samples/diplome-issued.pdf", bytesFinal);

// 3. Hash du fichier final (signé ou estampillé)
const hash = crypto.createHash("sha256").update(bytesFinal).digest("hex");

// 4. Archive dans Storage
const path = `${INSTITUTION}/${id}-issued.pdf`;
const up = await supabase.storage
  .from("documents")
  .upload(path, bytesFinal, { contentType: "application/pdf", upsert: true });
if (up.error) throw up.error;

// 4. Enregistre / met à jour le document émis
const { error } = await supabase.from("document").upsert(
  {
    id,
    short_code: shortCode,
    institution_id: INSTITUTION,
    holder_name: "Aline Byamungu",
    title: "Licence en Informatique de Gestion",
    issue_date: "2025-07-15",
    status: "valid",
    issue_mode: "a_posteriori",
    pdf_path: path,
    pdf_hash: hash,
    signed,
  },
  { onConflict: "id" },
);
if (error) throw error;

console.log("Document démo émis :", shortCode);
console.log("id      :", id);
console.log("sha256  :", hash);
console.log("vérifier:", `${site}/verifier/${shortCode}`);
