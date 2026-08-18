// Empreinte SHA-256 du PDF final exact = source de vérité anti-altération.
// On hashe le FICHIER final (pas seulement des données) pour détecter toute
// modification visuelle du document.
import { createHash } from "node:crypto";

/** SHA-256 (hex) d'un contenu binaire. */
export function sha256Hex(data: Uint8Array | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}
