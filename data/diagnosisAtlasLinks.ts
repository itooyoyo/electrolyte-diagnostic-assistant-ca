export type AtlasExplanationLink = { path: string; label: string };

// Educational references for existing candidate IDs; never modifies diagnosis or urgency.
export const diagnosisAtlasLinks: Readonly<Record<string, readonly AtlasExplanationLink[]>> = {
  phpt: [{ path: "ca/phpt", label: "PHPTの解釈" }, { path: "ca/fhh", label: "CaSR・CCCRとFHHの鑑別" }, { path: "combined/pth", label: "PTHの作用" }],
  fhh: [{ path: "ca/fhh", label: "CaSR・CCCRとFHHの鑑別" }, { path: "combined/pth", label: "PTHの作用" }],
  pthrp: [{ path: "ca/malignancy", label: "PTHrP・骨吸収の機序" }],
  myeloma: [{ path: "ca/malignancy", label: "局所骨融解と悪性腫瘍関連高Ca" }],
  "low-mg": [{ path: "combined/magnesium", label: "MgとPTH" }],
  "hungry-bone": [{ path: "ca/hungry-bone", label: "術後の骨への取り込み" }],
  hypopara: [{ path: "ca/hypopara", label: "副甲状腺機能低下症" }],
};

export function linksForDiagnosis(id: string): readonly AtlasExplanationLink[] {
  return Object.hasOwn(diagnosisAtlasLinks, id) ? diagnosisAtlasLinks[id] : [];
}

export function showPolyuriaExplanation(status: string, symptoms: readonly string[]): boolean {
  return status === "high" && symptoms.includes("polyuria");
}
