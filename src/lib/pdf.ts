// Estampille QR + code court sur un PDF (SERVEUR UNIQUEMENT).
// Le QR encode l'URL de vérification (avec l'id imprévisible) ; le code court
// est imprimé en toutes lettres à côté (saisie humaine + repère anti-sosie).
import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

export async function stampQrOnPdf(
  input: Uint8Array,
  opts: { url: string; shortCode: string },
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(input);
  const page = pdf.getPage(0);
  const { width } = page.getSize();
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  const png = await QRCode.toBuffer(opts.url, { margin: 1, width: 240 });
  const img = await pdf.embedPng(png);

  const size = 92;
  const x = width - size - 32;
  const yQr = 44;

  // Cartouche blanc pour lisibilité du QR sur fond quelconque.
  page.drawRectangle({
    x: x - 8,
    y: yQr - 22,
    width: size + 16,
    height: size + 40,
    color: rgb(1, 1, 1),
    opacity: 0.9,
  });
  page.drawImage(img, { x, y: yQr, width: size, height: size });
  page.drawText("Verifiez sur MUHURI", {
    x: x - 4,
    y: yQr + size + 6,
    size: 7,
    font,
    color: rgb(0.25, 0.25, 0.25),
  });
  page.drawText(opts.shortCode, {
    x,
    y: yQr - 14,
    size: 9,
    font,
    color: rgb(0.1, 0.1, 0.12),
  });

  return await pdf.save();
}
