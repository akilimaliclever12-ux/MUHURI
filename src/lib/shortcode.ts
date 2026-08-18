// Code court lisible : MUH-XXXX-XXXX
// Alphabet sans caractères ambigus (pas de O/0, I/1/l) pour la lecture humaine.
import { randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 symboles, sans O0I1L

function block(len = 4): string {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

/** Génère un code court type "MUH-7K2P-9QX4". Unicité à garantir en base. */
export function generateShortCode(): string {
  return `MUH-${block()}-${block()}`;
}
