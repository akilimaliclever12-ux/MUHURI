// Mapping DWS → champs candidats MUHURI, avec score de confiance.
// Cœur du challenge Nutrient DWS : chaque champ porte une confiance ; les champs
// douteux sont signalés (`flagged`) pour la revue humaine (Phase 3, DWS Viewer).
import type { DwsElement, DwsParseResult } from "@/lib/dws";

export const CONFIDENCE_THRESHOLD = 0.85;

export type FieldKey = "holder_name" | "title" | "issue_date";

export type ExtractedField = {
  key: FieldKey;
  label: string;
  value: string;
  confidence: number; // 0..1
  flagged: boolean; // true = à revoir (confiance faible ou vide)
};

export type ExtractionResult = {
  source: "dws" | "mock";
  fields: ExtractedField[];
};

const LABELS: Record<FieldKey, string> = {
  holder_name: "Titulaire",
  title: "Intitulé",
  issue_date: "Date de délivrance",
};

const FRENCH_MONTHS: Record<string, string> = {
  janvier: "01", fevrier: "02", février: "02", mars: "03", avril: "04",
  mai: "05", juin: "06", juillet: "07", aout: "08", août: "08",
  septembre: "09", octobre: "10", novembre: "11", decembre: "12", décembre: "12",
};

function flag(value: string, confidence: number): boolean {
  return !value || confidence < CONFIDENCE_THRESHOLD;
}

function field(key: FieldKey, value: string, confidence: number): ExtractedField {
  const v = value.trim();
  return { key, label: LABELS[key], value: v, confidence, flagged: flag(v, confidence) };
}

/** Détecte une date (ISO, jj/mm/aaaa, ou "15 juillet 2025") → renvoie ISO aaaa-mm-jj. */
function findDate(text: string): string | null {
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const dmy = text.match(/\b(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\b/);
  if (dmy) {
    const d = dmy[1].padStart(2, "0");
    const m = dmy[2].padStart(2, "0");
    return `${dmy[3]}-${m}-${d}`;
  }

  const fr = text
    .toLowerCase()
    .match(/\b(\d{1,2})\s+(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\s+(\d{4})\b/);
  if (fr) {
    const d = fr[1].padStart(2, "0");
    const m = FRENCH_MONTHS[fr[2]];
    return `${fr[3]}-${m}-${d}`;
  }
  return null;
}

type Line = { text: string; confidence: number; order: number; y: number };

// DWS renvoie parfois un élément multi-ligne : on éclate en lignes distinctes.
function toLines(elements: DwsElement[]): Line[] {
  const out: Line[] = [];
  elements.forEach((e, i) => {
    const conf = typeof e.confidence === "number" ? e.confidence : 0;
    const order = e.readingOrder ?? i;
    (e.text ?? "")
      .split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean)
      .forEach((t, j) =>
        out.push({ text: t, confidence: conf, order: order * 100 + j, y: e.bounds?.y ?? 0 }),
      );
  });
  return out.sort((a, b) => a.order - b.order || a.y - b.y);
}

const CREDENTIAL =
  /(licence|master|dipl[oô]me|brevet|certificat|doctorat|baccalaur[eé]at|attestation|gradu[eé]|ing[eé]nieur)/i;

function isAllCaps(s: string): boolean {
  return s === s.toUpperCase() && /[A-ZÀ-Þ]/.test(s);
}

/** Heuristiques de champ à partir des éléments DWS parsés. */
export function mapElementsToFields(result: DwsParseResult): ExtractedField[] {
  const lines = toLines(result.output?.elements ?? []);

  // Titulaire : « Prénom Nom » (2–4 mots capitalisés, casse mixte → exclut les
  // lignes tout en majuscules type "REPUBLIQUE DEMOCRATIQUE DU CONGO").
  const namePattern = /^([A-ZÀ-Þ][a-zà-ÿ'’-]+)(\s+[A-ZÀ-Þ][a-zà-ÿ'’-]+){1,3}$/;
  const nameLine = lines.find(
    (l) => namePattern.test(l.text) && l.text.length <= 40,
  );

  // Intitulé : ligne contenant un mot-clé de titre (licence, master…), en
  // préférant la casse mixte puis la plus longue (le vrai intitulé plutôt qu'un
  // en-tête tout en majuscules). Repli : plus longue ligne en casse mixte.
  const titleCandidates = lines
    .filter((l) => CREDENTIAL.test(l.text) && l.text !== nameLine?.text)
    .sort(
      (a, b) =>
        Number(isAllCaps(a.text)) - Number(isAllCaps(b.text)) ||
        b.text.length - a.text.length,
    );
  const titleLine =
    titleCandidates[0] ??
    lines
      .filter((l) => !isAllCaps(l.text) && l !== nameLine)
      .sort((a, b) => b.text.length - a.text.length)[0];

  // Date : première ligne contenant une date reconnaissable.
  let dateValue = "";
  let dateConf = 0;
  for (const l of lines) {
    const d = findDate(l.text);
    if (d) {
      dateValue = d;
      dateConf = l.confidence;
      break;
    }
  }

  return [
    field("holder_name", nameLine?.text ?? "", nameLine?.confidence ?? 0),
    field("title", titleLine?.text ?? "", titleLine?.confidence ?? 0),
    field("issue_date", dateValue, dateConf),
  ];
}

/** Extraction simulée quand la clé DWS est absente (démo hors-ligne). */
export function mockExtraction(): ExtractionResult {
  return {
    source: "mock",
    fields: [
      field("holder_name", "Aline Byamungu", 0.94),
      field("title", "Licence en Informatique de Gestion", 0.97),
      field("issue_date", "2025-07-15", 0.72), // sous le seuil → signalé
    ],
  };
}
