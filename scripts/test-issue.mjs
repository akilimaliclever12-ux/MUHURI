// Smoke test réel du pipeline d'émission : estampille QR → signature DWS → SHA-256.
import fs from "node:fs";
import crypto from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

const env = fs.readFileSync(".env.local", "utf8");
// Signature = Processor API → clé Processor si présente, sinon clé d'extraction.
const key = (
  env.match(/^NUTRIENT_PROCESSOR_API_KEY=(.*)$/m)?.[1] ||
  env.match(/^NUTRIENT_DWS_API_KEY=(.*)$/m)?.[1] ||
  ""
).trim();

// 1. Estampille QR + code court
const pdf = await PDFDocument.load(fs.readFileSync("samples/diplome-demo.pdf"));
const page = pdf.getPage(0);
const { width } = page.getSize();
const font = await pdf.embedFont(StandardFonts.Helvetica);
const png = await QRCode.toBuffer("http://localhost:3000/verifier/demo-id", { margin: 1, width: 240 });
const img = await pdf.embedPng(png);
const size = 92, x = width - size - 32, yQr = 44;
page.drawRectangle({ x: x - 8, y: yQr - 22, width: size + 16, height: size + 40, color: rgb(1, 1, 1), opacity: 0.9 });
page.drawImage(img, { x, y: yQr, width: size, height: size });
page.drawText("MUH-DEMO-TEST", { x, y: yQr - 14, size: 9, font });
const stamped = await pdf.save();
fs.writeFileSync("samples/diplome-stamped.pdf", stamped);
console.log("estampillé :", stamped.length, "octets");

// 2. Signature DWS
const form = new FormData();
form.append("file", new Blob([stamped], { type: "application/pdf" }), "stamped.pdf");
form.append("data", JSON.stringify({ signatureType: "cades", cadesLevel: "b-lt" }));
const res = await fetch("https://api.nutrient.io/sign", {
  method: "POST",
  headers: { Authorization: `Bearer ${key}` },
  body: form,
});
console.log("sign HTTP", res.status);
if (res.ok) {
  const signed = new Uint8Array(await res.arrayBuffer());
  fs.writeFileSync("samples/diplome-issued.pdf", signed);
  console.log("signé      :", signed.length, "octets");
  console.log("sha256     :", crypto.createHash("sha256").update(signed).digest("hex"));
} else {
  console.log("BODY:", (await res.text()).slice(0, 400));
}
