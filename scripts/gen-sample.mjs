// Génère un PDF de diplôme de démonstration → samples/diplome-demo.pdf
// Sert de document de test pour l'extraction DWS (Phase 2) et la démo.
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";

const doc = await PDFDocument.create();
const page = doc.addPage([595, 842]); // A4
const bold = await doc.embedFont(StandardFonts.HelveticaBold);
const reg = await doc.embedFont(StandardFonts.Helvetica);

const ink = rgb(0.1, 0.1, 0.12);
function center(text, y, size, font) {
  const w = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: (595 - w) / 2, y, size, font, color: ink });
}

center("REPUBLIQUE DEMOCRATIQUE DU CONGO", 770, 12, reg);
center("Universite Demo de Bukavu", 745, 16, bold);
center("DIPLOME DE LICENCE", 690, 26, bold);
center("Le present diplome est decerne a", 640, 13, reg);
center("Aline Byamungu", 600, 22, bold);
center("pour avoir acheve avec succes le cycle de", 560, 13, reg);
center("Licence en Informatique de Gestion", 530, 18, bold);
center("Delivre a Bukavu, le 15 juillet 2025", 470, 13, reg);

const bytes = await doc.save();
const outDir = path.resolve("samples");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "diplome-demo.pdf"), bytes);
console.log("Écrit: samples/diplome-demo.pdf (" + bytes.length + " octets)");
