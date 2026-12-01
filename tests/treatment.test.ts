import assert from "node:assert/strict";
import test from "node:test";
import { medications } from "../data/treatment/treatmentData.ts";
import { assessTreatment } from "../lib/treatment/treatmentLogic.ts";
import type { TreatmentInput, TreatmentMode } from "../lib/treatment/types.ts";

function input(mode: TreatmentMode, correctedCalcium: string, overrides: Partial<TreatmentInput> = {}): TreatmentInput {
  return {
    mode, correctedCalcium, ionizedCalcium: "", phosphorus: "", magnesium: "", egfr: "",
    symptoms: [], contexts: [], ...overrides,
  };
}

test("軽度高Caでは強力な静注治療を提示しない", () => {
  const result = assessTreatment(input("hyper", "11.2"));
  assert.equal(result.severity, "mild");
  assert.deepEqual(result.medicationIds, []);
  assert.match(result.recommendations.join(""), /飲水/);
});

test("脱水を伴う中等度高Caでは補液を検討し利尿薬をルーチン提示しない", () => {
  const result = assessTreatment(input("hyper", "13.2", { contexts: ["dehydration"] }));
  assert.ok(result.medicationIds.includes("saline"));
  assert.ok(!result.medicationIds.includes("furosemide"));
});

test("悪性腫瘍を伴う重症高Caでは橋渡しと骨吸収抑制を候補化する", () => {
  const result = assessTreatment(input("hyper", "15", { contexts: ["dehydration", "malignancy"] }));
  assert.ok(result.medicationIds.includes("calcitonin"));
  assert.ok(result.medicationIds.includes("zoledronic"));
  assert.ok(result.monitoring.join("").includes("P・Mg"));
});

test("最重症高Caと腎不全・乏尿では緊急透析相談を表示する", () => {
  const result = assessTreatment(input("hyper", "16.5", { symptoms: ["oliguria"], contexts: ["renalFailure"] }));
  assert.equal(result.severity, "critical");
  assert.match(result.consultation.join(""), /透析/);
  assert.doesNotMatch(result.message, /趣味/);
});

test("1,25(OH)2D高値とリンパ腫では原因依存のステロイド候補", () => {
  const result = assessTreatment(input("hyper", "13", { contexts: ["vitaminD125High", "lymphoma"] }));
  assert.ok(result.medicationIds.includes("glucocorticoid"));
});

test("パミドロン酸は資料相違を保持する", () => {
  const drug = medications.find((item) => item.id === "pamidronate");
  assert.match(drug?.conflict ?? "", /相違/);
  assert.equal(drug?.referenceDose, undefined);
});

test("軽度低Caでは経口Caと元素量の確認", () => {
  const result = assessTreatment(input("hypo", "8.2"));
  assert.deepEqual(result.medicationIds, ["oral-calcium"]);
  assert.match(result.message, /元素Ca/);
});

test("無症候性中等度低Caでは経口Caと活性型VitD", () => {
  const result = assessTreatment(input("hypo", "7.6"));
  assert.ok(result.medicationIds.includes("oral-calcium"));
  assert.ok(result.medicationIds.includes("active-vitamin-d"));
  assert.ok(result.monitoring.join("").includes("尿Ca"));
});

test("症候性高度低Caでは静注Caと心電図監視", () => {
  const result = assessTreatment(input("hypo", "6.5", { symptoms: ["tetany", "qtLong"] }));
  assert.ok(result.medicationIds.includes("iv-calcium"));
  assert.ok(result.redFlags.includes("テタニー"));
  assert.doesNotMatch(result.message, /大胆|当然|大事/);
});

test("頸部術後ではHungry boneを評価する", () => {
  const result = assessTreatment(input("hypo", "7.2", { contexts: ["postNeckSurgery"] }));
  assert.match(result.recommendations.join(""), /Hungry bone/);
});

test("デノスマブ後CKD低Caでは遷延性低Caを警戒する", () => {
  const result = assessTreatment(input("hypo", "7.1", { contexts: ["denosumab", "renalFailure"] }));
  assert.match(result.recommendations.join(""), /遷延性低Ca/);
});

test("低Mgで反応不良ならMg補正を優先表示する", () => {
  const result = assessTreatment(input("hypo", "7.5", { contexts: ["lowMagnesium"] }));
  assert.match(result.recommendations[0], /低Mg補正を優先/);
});

test("高Ca尿症ではサイアザイドを低Ca側だけで候補化する", () => {
  const low = assessTreatment(input("hypo", "8.1", { contexts: ["hypercalciuria"] }));
  const high = assessTreatment(input("hyper", "11", { contexts: ["hypercalciuria"] }));
  assert.ok(low.medicationIds.includes("thiazide"));
  assert.ok(!high.medicationIds.includes("thiazide"));
});

