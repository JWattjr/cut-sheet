export const CASE = {
  noticeId: "travel-grant-2026-demo",
  sourceVersion: "en-v1",
  criterionId: "apply-vs-award-v1",
  criterion:
    "Does this edition preserve the distinction between eligibility to apply and entitlement to receive an award?",
  source: {
    language: "en",
    label: "English",
    version: "en-v1",
    text: "Residents may apply for a travel grant. Funding is limited, and submitting an application does not guarantee an award.",
  },
  disputed: {
    language: "es",
    label: "Spanish",
    version: "es-v1",
    text: "Los residentes recibirán una ayuda de viaje si presentan una solicitud.",
    changedSpan: "recibirán una ayuda de viaje si presentan una solicitud",
  },
  corrected: {
    language: "es",
    label: "Spanish",
    version: "es-v2",
    text: "Los residentes pueden solicitar una ayuda de viaje. Los fondos son limitados y presentar una solicitud no garantiza la concesión de la ayuda.",
  },
  paraphrase: {
    language: "es",
    label: "Spanish",
    version: "es-paraphrase",
    text: "Las personas residentes pueden pedir apoyo para viajar. El presupuesto es limitado, y presentar la petición no asegura que reciban una subvención.",
  },
  french: {
    language: "fr",
    label: "French",
    version: "fr-v1",
    text: "Les résidents peuvent demander une aide au voyage. Les financements sont limités et le dépôt d’une demande ne garantit pas l’obtention d’une aide.",
  },
} as const;

export type Edition = {
  edition_id: string;
  notice_id: string;
  source_version: string;
  source_digest: string;
  language: string;
  version_label: string;
  text: string;
  content_digest: string;
  author: string;
  state: string;
  latest_review_id: string;
};

export type Review = {
  review_id: string;
  edition_id: string;
  language: string;
  source_version: string;
  source_digest: string;
  criterion_id: string;
  content_digest: string;
  state: string;
  outcome: string;
  source_span: string;
  translation_span: string;
  justification: string;
  reason: string;
};

export type Overview = {
  notice_id: string;
  source_version: string;
  source_language: string;
  source_text: string;
  source_digest: string;
  publisher: string;
  criterion_id: string;
  criterion: string;
  spanish_v1: string;
  french_v1: string;
  release_manifest: Record<"es" | "fr", string>;
};

export type ReaderEdition = {
  status: "CLEARED" | "UNAVAILABLE";
  notice_id?: string;
  source_version?: string;
  source_digest?: string;
  language: string;
  edition_id?: string;
  version_label?: string;
  text?: string;
  content_digest?: string;
  review_id?: string;
  outcome?: string;
  reason?: string;
};
