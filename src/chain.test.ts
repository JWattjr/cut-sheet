import { describe, expect, it } from "vitest";
import { sha256Hex, verifyCutSheetOverview, verifyReaderEdition } from "./chain";
import { CASE, type ReaderEdition } from "./data";

const text = "Los residentes pueden solicitar una ayuda de viaje.";
async function clearedEdition(overrides: Partial<ReaderEdition> = {}): Promise<ReaderEdition> {
  const sourceDigest = await sha256Hex(CASE.source.text);
  const contentDigest = await sha256Hex(text);
  const editionId = await sha256Hex([CASE.noticeId, CASE.source.version, "es", "es-v2", contentDigest].join("|"));
  return {
    status: "CLEARED",
    notice_id: CASE.noticeId,
    source_version: CASE.source.version,
    source_digest: sourceDigest,
    language: "es",
    edition_id: editionId,
    version_label: "es-v2",
    text,
    content_digest: contentDigest,
    review_id: "review-2",
    outcome: "PRESERVED",
    ...overrides,
  };
}

describe("reader verification", () => {
  it("returns only an exact cleared edition with a matching digest", async () => {
    const record = await clearedEdition();
    const result = await verifyReaderEdition(record, "es", CASE.source.version, record.source_digest!);
    expect(result).toEqual({ ok: true, edition: record });
  });

  it("never treats an unavailable manifest as reader text", async () => {
    const record: ReaderEdition = { status: "UNAVAILABLE", language: "es", reason: "NO_RELEASE" };
    const result = await verifyReaderEdition(record, "es", CASE.source.version, "");
    expect(result).toEqual({ ok: false, reason: "The contract manifest has no cleared edition for this language." });
  });

  it("rejects altered bytes even when the contract says CLEARED", async () => {
    const record = await clearedEdition({ text: `${text} Edited` });
    const result = await verifyReaderEdition(record, "es", CASE.source.version, record.source_digest!);
    expect(result).toEqual({ ok: false, reason: "The on-chain text does not match its content digest." });
  });

  it("rejects stale source bindings, the wrong language, and non-preserved outcomes", async () => {
    const base = await clearedEdition();
    expect(await verifyReaderEdition({ ...base, source_version: "en-v0" }, "es", CASE.source.version, base.source_digest!)).toMatchObject({ ok: false });
    expect(await verifyReaderEdition(base, "fr", CASE.source.version, base.source_digest!)).toMatchObject({ ok: false });
    expect(await verifyReaderEdition({ ...base, outcome: "CHANGED" }, "es", CASE.source.version, base.source_digest!)).toMatchObject({ ok: false });
  });

  it("rejects a self-consistent response from a different or altered notice", async () => {
    const base = await clearedEdition();
    expect(await verifyReaderEdition({ ...base, notice_id: "other-notice" }, "es", CASE.source.version, base.source_digest!)).toMatchObject({ ok: false });
    expect(await verifyReaderEdition({ ...base, edition_id: "forged-id" }, "es", CASE.source.version, base.source_digest!)).toMatchObject({ ok: false });
  });

  it("binds the configured overview to the frozen source and criterion", async () => {
    const sourceDigest = await sha256Hex(CASE.source.text);
    const overview = {
      notice_id: CASE.noticeId, source_version: CASE.source.version, source_language: "en",
      source_text: CASE.source.text, source_digest: sourceDigest, publisher: `0x${"1".repeat(40)}`,
      criterion_id: CASE.criterionId, criterion: CASE.criterion, spanish_v1: "es-v1", french_v1: "fr-v1",
      release_manifest: { es: "", fr: "" },
    };
    expect(await verifyCutSheetOverview(overview)).toBe(true);
    expect(await verifyCutSheetOverview({ ...overview, criterion_id: "other" })).toBe(false);
  });
});
