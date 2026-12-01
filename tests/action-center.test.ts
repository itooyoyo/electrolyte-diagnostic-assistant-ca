import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildActionCenter, createEmptyActionCenterInput, treatmentSafetyFor } from "../lib/action-center/actionCenterLogic.ts";
import { actionCenterCases as cases } from "./fixtures/actionCenterCases.ts";

const ids = (key: keyof typeof cases) => buildActionCenter(cases[key]).actions.map((item) => item.id);

test("PHPTで緊急高Ca治療を表示せずFHH鑑別を残す", () => {
  const result = buildActionCenter(cases.phpt);
  assert.equal(result.redFlag, false);
  assert.ok(ids("phpt").includes("cccr"));
  assert.ok(!ids("phpt").includes("calcitonin"));
  assert.ok(!ids("phpt").includes("iv-calcium"));
});

test("FHHで手術を自動推奨せずCCCR単独確定を警告する", () => {
  const result = buildActionCenter(cases.fhh);
  assert.ok(result.cautions.some((item) => item.includes("CCCR低値のみ")));
  assert.ok(!result.actions.some((item) => item.label.includes("手術")));
  assert.ok(ids("fhh").includes("fhh-conditions"));
});

test("PTHrP高Caで原因検索と治療を並行表示する", () => {
  const result = buildActionCenter(cases.pthrp);
  assert.ok(ids("pthrp").includes("saline"));
  assert.ok(ids("pthrp").includes("malignancy-search"));
  assert.ok(result.pretreatment.some((item) => item.includes("腎機能")));
});

test("骨髄腫ではSPEP単独にせず軽鎖・免疫固定を表示する", () => {
  assert.ok(ids("myeloma").includes("spep"));
  assert.ok(ids("myeloma").includes("free-light-chain"));
  assert.ok(ids("myeloma").includes("immunofixation"));
  assert.match(buildActionCenter(cases.myeloma).cautions.join(" "), /SPEP単独/);
});

test("1,25(OH)2D高値では感染症評価とステロイド注意を表示する", () => {
  const result = buildActionCenter(cases.calcitriol);
  assert.ok(ids("calcitriol").includes("infection"));
  assert.match(result.cautions.join(" "), /感染症除外前/);
  assert.match(result.cautions.join(" "), /ACE・sIL-2R単独/);
});

test("CKD-MBDで一般PHPT扱いを避け腎臓相談を表示する", () => {
  const result = buildActionCenter(cases.ckdMbd);
  assert.ok(ids("ckdMbd").includes("ckd-trend"));
  assert.ok(ids("ckdMbd").includes("nephrology"));
  assert.ok(!ids("ckdMbd").includes("renal-bone"));
  assert.match(result.cautions.join(" "), /一般的PHPT/);
});

test("低Mg低CaではMg補正を高優先度にする", () => {
  const result = buildActionCenter(cases.lowMg);
  assert.equal(result.actions.find((item) => item.id === "magnesium")?.urgency, "high");
  assert.match(result.characterMessage, /患者評価を優先/);
  assert.match(result.cautions.join(" "), /原発性副甲状腺機能低下症と断定せず/);
});

test("Hungry boneで術後情報・ALP・反復測定を反映する", () => {
  const result = buildActionCenter(cases.hungryBone);
  assert.ok(ids("hungryBone").includes("postop-course"));
  assert.ok(ids("hungryBone").includes("repeat-ca"));
  assert.ok(result.monitoring.some((item) => item.includes("術後")));
});

test("高CaクリーゼではPTH未測定でも緊急Actionを最優先表示する", () => {
  const result = buildActionCenter(cases.hyperCrisis);
  assert.equal(result.urgency, "emergency");
  assert.equal(result.actions[0].id, "patient-first");
  assert.ok(ids("hyperCrisis").includes("pth-parallel"));
  assert.ok(ids("hyperCrisis").includes("calcitonin"));
  assert.ok(!result.actions.some((item) => item.label.includes("ループ利尿")));
  assert.match(result.characterMessage, /皮肉を言う場面ではありません/);
});

test("症候性低CaではECGと静注Ca候補を最優先表示する", () => {
  const result = buildActionCenter(cases.symptomaticHypo);
  assert.equal(result.urgency, "emergency");
  assert.ok(ids("symptomaticHypo").includes("ecg-monitor"));
  assert.ok(ids("symptomaticHypo").includes("iv-calcium"));
  assert.match(result.pretreatment.join(" "), /施設プロトコル/);
  assert.match(result.monitoring.join(" "), /血管外漏出/);
});

test("Red Flag時は皮肉を停止しAction Summaryを6件以内にする", () => {
  const result = buildActionCenter(cases.hyperCrisis);
  assert.ok(result.summary.length >= 3 && result.summary.length <= 6);
  assert.doesNotMatch(result.characterMessage, /趣味|当然です/);
});

test("測定済み項目を不足情報へ重複表示しない", () => {
  const result = buildActionCenter(cases.pthrp);
  assert.ok(!result.missing.includes("PTH"));
  assert.ok(!result.missing.includes("Cr／eGFR"));
});

test("初期対応の要約・全件・開始前後チェックを維持する", () => {
  const result = buildActionCenter(cases.symptomaticHypo);
  assert.ok(result.summary.length < result.actions.length);
  assert.ok(result.pretreatment.length);
  assert.ok(result.monitoring.length);
  assert.equal(result.summary[0].id, "patient-first");
});

test("新しい症例の初期値はチェック状態と患者情報を保持しない", () => {
  const empty = createEmptyActionCenterInput();
  assert.deepEqual(empty.completed, []);
  assert.equal(empty.differential.totalCalcium, "");
  assert.deepEqual(empty.symptoms, []);
});

test("Treatment Guideの薬剤注意事項を共通参照する", () => {
  assert.ok(treatmentSafetyFor("iv-calcium").some((item) => item.includes("単一の標準自動処方")));
  assert.ok(treatmentSafetyFor("antiresorptive").some((item) => item.includes("腎機能")));
});

test("PHPTの理由へ高Ca・PTH非抑制・低Pを反映する", () => {
  const card = buildActionCenter(cases.phpt).diagnoses.find((item) => item.id === "phpt")!;
  assert.match(card.reason, /高Ca血症/); assert.match(card.reason, /PTH/); assert.match(card.reason, /Pが低値/);
  assert.ok(card.supports.some((item) => item.includes("11.8")));
});

test("FHHの理由と支持所見へ尿Ca・CCCR・家族歴を反映する", () => {
  const card = buildActionCenter(cases.fhh).diagnoses.find((item) => item.id === "fhh")!;
  assert.match(card.reason, /尿中Ca排泄低下/);
  assert.ok(card.supports.some((item) => item.includes("CCCR 0.008")));
  assert.ok(card.supports.some((item) => item.includes("家族")));
  assert.match(card.caution!, /CCCR低値のみでFHHを確定せず/);
});

test("PTHrP・骨髄腫の理由へ入力された具体所見を反映する", () => {
  const pthrp = buildActionCenter(cases.pthrp).diagnoses.find((item) => item.id === "pthrp")!;
  assert.match(pthrp.reason, /PTHが抑制/); assert.match(pthrp.reason, /PTHrPが高値/); assert.match(pthrp.reason, /体重減少/);
  const mm = buildActionCenter(cases.myeloma).diagnoses.find((item) => item.id === "myeloma")!;
  assert.match(mm.reason, /高Ca、貧血、腎障害、骨痛、異常蛋白所見/);
  assert.ok(mm.supports.some((item) => item.includes("Hb 8.8")));
});

test("VitD分岐の理由と感染症除外注意を表示する", () => {
  const toxic = buildActionCenter(cases.vitaminD).diagnoses.find((item) => item.id === "vitd-toxic")!;
  assert.match(toxic.reason, /25\(OH\)Dが高値/);
  const calcitriol = buildActionCenter(cases.calcitriol).diagnoses.find((item) => item.id === "calcitriol")!;
  assert.match(calcitriol.reason, /リンパ腫や肉芽腫性疾患/);
  assert.match(calcitriol.caution!, /感染症除外前/);
});

test("CKD-MBD・低Mg・Hungry boneの理由へ具体条件を反映する", () => {
  const ckd = buildActionCenter(cases.ckdMbd).diagnoses.find((item) => item.id === "ckd-mbd")!;
  assert.match(ckd.reason, /高度腎機能低下、高P、PTH高値、高Ca/);
  assert.ok(ckd.supports.some((item) => item.includes("eGFR 16")));
  const mg = buildActionCenter(cases.lowMg).diagnoses.find((item) => item.id === "low-mg")!;
  assert.match(mg.reason, /PTH反応が低Caに対して不十分/);
  assert.match(mg.caution!, /断定しません/);
  const hungry = buildActionCenter(cases.hungryBone).diagnoses.find((item) => item.id === "hungry-bone")!;
  assert.match(hungry.reason, /副甲状腺手術後早期/);
  assert.ok(hungry.supports.some((item) => item.includes("ALP 850")));
});

test("未入力値を支持所見へ使わず不足情報を重複させない", () => {
  const cards = buildActionCenter(cases.phpt).diagnoses;
  assert.ok(cards.every((card) => card.supports.every(Boolean)));
  for (const card of cards) for (const group of Object.values(card.missing)) assert.equal(new Set(group).size, group.length);
});

test("鑑別結果に理由を含み星表示を使わない", () => {
  const card = buildActionCenter(cases.lowMg).diagnoses[0];
  assert.match(card.name, /低Mg血症関連低Ca血症/);
  assert.ok(card.reason);
  assert.doesNotMatch(JSON.stringify(card), /★/);
});

test("診療画面からWorkflow・Action Center・重複Treatment Guideを除外する", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const actionUi = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(page, /ClinicalWorkflow|DifferentialNavigator|TreatmentGuide/);
  assert.doesNotMatch(actionUi, /Workflow Progress|Action Summary|Action Center/);
  assert.match(actionUi, /現在の重症度から考える初期対応/);
  assert.match(actionUi, /原因別治療方針/);
});

test("安定PHPTの初期対応には緊急薬を含めず原因別治療へFHH除外を表示する", () => {
  const result = buildActionCenter(cases.phpt);
  assert.doesNotMatch(result.actions.filter(item => ["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"].includes(item.category)).map(item => item.label).join(" "), /カルシトニン|静注Ca|骨吸収抑制薬/);
  assert.match(JSON.stringify(result.causePlans), /FHH除外/);
  assert.match(JSON.stringify(result.causePlans), /手術適応/);
});

test("症候性高度低Caの初期対応を原因確定より優先する", () => {
  const result = buildActionCenter(cases.symptomaticHypo);
  const text = result.actions.filter(item => ["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"].includes(item.category)).map(item => item.label).join(" ");
  assert.match(text, /ABCDE評価/);
  assert.match(text, /心電図モニター/);
  assert.match(text, /静注Caの適応を検討/);
  assert.doesNotMatch(text, /原発巣検索|家族歴|遺伝学的/);
});

test("代表病態ごとに原因別治療・追加検査・相談・フォローを返す", () => {
  const expectations: [keyof typeof cases, string][] = [
    ["phpt", "手術適応"], ["fhh", "遺伝学的検査"], ["pthrp", "原発巣検索"], ["myeloma", "血液内科"],
    ["vitaminD", "VitD・Ca製剤"], ["calcitriol", "感染症評価後"], ["ckdMbd", "透析条件"],
    ["lowMg", "Mg補正"], ["hungryBone", "頻回再検"], ["symptomaticHypo", "原因確定前に緊急補正"],
  ];
  for (const [name, expected] of expectations) assert.match(JSON.stringify(buildActionCenter(cases[name]).causePlans), new RegExp(expected));
});
