// Client Nutrient DWS — Data Extraction API (SERVEUR UNIQUEMENT).
// Endpoint documenté : POST https://api.nutrient.io/extraction/parse
//   Auth   : Authorization: Bearer pdf_live_...
//   Body   : multipart → file (PDF) + instructions (JSON)
//   Réponse: output.elements[] { id, type, role, text, confidence(0-1), bounds, page }
import "server-only";

const DWS_ENDPOINT = "https://api.nutrient.io/extraction/parse";

export type DwsElement = {
  id: string;
  type: string;
  role?: string;
  text?: string;
  confidence?: number; // 0..1
  readingOrder?: number;
  bounds?: { x: number; y: number; width: number; height: number };
  page?: { pageIndex: number; pageNumber: number };
};

export type DwsParseResult = {
  status?: number;
  requestId?: string;
  output?: { elements?: DwsElement[] };
};

// Nutrient DWS = 2 produits séparés, chacun sa clé/ses crédits :
//  - Data Extraction API (extraction/parse)  → NUTRIENT_DWS_API_KEY
//  - Processor API (sign, build…)            → NUTRIENT_PROCESSOR_API_KEY
// La signature retombe sur la clé d'extraction si aucune clé Processor n'est
// fournie (utile si votre compte n'expose qu'une seule clé pour les 2 produits).

/** Clé Data Extraction (tolère un espace parasite dans .env.local). */
function dwsKey(): string | undefined {
  return process.env.NUTRIENT_DWS_API_KEY?.trim() || undefined;
}

/** Clé Processor API (signature). Retombe sur la clé d'extraction. */
function signingKey(): string | undefined {
  return process.env.NUTRIENT_PROCESSOR_API_KEY?.trim() || dwsKey();
}

/** Vrai si la clé d'extraction est configurée (sinon mode démo/mock). */
export function dwsConfigured(): boolean {
  return Boolean(dwsKey());
}

/** Vrai si une clé de signature (Processor) est disponible. */
export function signingConfigured(): boolean {
  return Boolean(signingKey());
}

/** Parse un document via DWS (mode "understand", sortie spatiale avec confiances). */
export async function parseDocument(file: Blob): Promise<DwsParseResult> {
  const key = dwsKey();
  if (!key) throw new Error("NUTRIENT_DWS_API_KEY manquant.");

  const form = new FormData();
  form.append("file", file, "document.pdf");
  form.append(
    "instructions",
    JSON.stringify({ mode: "understand", output: { format: "spatial" } }),
  );

  const res = await fetch(DWS_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`DWS ${res.status}: ${body.slice(0, 300)}`);
  }
  return (await res.json()) as DwsParseResult;
}

/**
 * Signe numériquement un PDF via DWS (POST /sign, certificat Nutrient).
 * Renvoie les octets du PDF signé. Lève en cas d'échec (le caller peut dégrader).
 */
export async function signDocument(pdf: Uint8Array): Promise<Uint8Array> {
  const key = signingKey();
  if (!key) throw new Error("Clé de signature (Processor) manquante.");

  const form = new FormData();
  form.append(
    "file",
    new Blob([pdf as BlobPart], { type: "application/pdf" }),
    "document.pdf",
  );
  // Le Processor API exige un champ `data` décrivant la signature (PAdES/CAdES B-LT).
  form.append(
    "data",
    JSON.stringify({ signatureType: "cades", cadesLevel: "b-lt" }),
  );

  const res = await fetch("https://api.nutrient.io/sign", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`DWS sign ${res.status}: ${body.slice(0, 300)}`);
  }
  return new Uint8Array(await res.arrayBuffer());
}
