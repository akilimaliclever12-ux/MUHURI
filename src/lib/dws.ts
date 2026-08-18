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

/** Clé DWS nettoyée (tolère un espace parasite dans .env.local). */
function dwsKey(): string | undefined {
  return process.env.NUTRIENT_DWS_API_KEY?.trim() || undefined;
}

/** Vrai si la clé DWS est configurée (sinon on bascule en mode démo/mock). */
export function dwsConfigured(): boolean {
  return Boolean(dwsKey());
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
  const key = dwsKey();
  if (!key) throw new Error("NUTRIENT_DWS_API_KEY manquant.");

  const form = new FormData();
  form.append(
    "file",
    new Blob([pdf as BlobPart], { type: "application/pdf" }),
    "document.pdf",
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
