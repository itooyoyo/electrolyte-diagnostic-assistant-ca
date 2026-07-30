import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildActionCenter, createEmptyActionCenterInput } from "../lib/action-center/actionCenterLogic.ts";
import { buildPhptAdvancedPlan } from "../lib/specialistTreatmentLogic.ts";
import { diagnostic } from "./fixtures/calciumCases.ts";
import type { ActionCenterInput } from "../lib/action-center/types.ts";

const phptInput = (overrides: Partial<ActionCenterInput["differential"]> = {}, findings: string[] = []): ActionCenterInput => {
  const input = createEmptyActionCenterInput();
  input.differential = diagnostic({
    totalCalcium: "11.8", albumin: "4", pth: "high",
    phosphorus: "2.2", phosphorusPattern: "low", findings, ...overrides,
  });
  input.pthValue = "82";
  input.symptoms = ["noSymptoms"];
  return input;
};

const phptPlan = (input: ActionCenterInput) => buildActionCenter(input).causePlans.find((plan) => plan.diagnosisId === "phpt");

test("手術可能PHPTは手術評価を第一に表示しエボカルセトをroutine表示しない", () => {
  const plan = phptPlan(phptInput());
  assert.ok(plan);
  assert.match(plan.treatmentPosition, /副甲状腺摘出術.*根治/);
  assert.equal(plan.medications.some((item) => item.id === "evocalcet"), false);
});

test("手術不能PHPTではエボカルセト候補を表示する", () => {
  const plan = phptPlan(phptInput({}, ["surgeryInfeasible"]));
  assert.ok(plan?.medications.some((item) => item.id === "evocalcet"));
  assert.match(plan?.rationale.join(" ") ?? "", /手術不能/);
});

test("術後再発PHPTでは再手術評価とエボカルセト候補を表示する", () => {
  const plan = phptPlan(phptInput({}, ["postoperativeRecurrence"]));
  assert.ok(plan?.medications.some((item) => item.id === "evocalcet"));
  assert.match(plan?.rationale.join(" ") ?? "", /術後再発/);
});

test("手術不能PHPTかつCa 12.6では添付文書の開始時注意を表示する", () => {
  const plan = phptPlan(phptInput({ totalCalcium: "12.6" }, ["surgeryInfeasible"]));
  const medication = plan?.medications.find((item) => item.id === "evocalcet");
  assert.match(medication?.referenceDose?.join(" ") ?? "", /12\.5 mg\/dL超.*2 mg.*1日2回/);
  assert.match(medication?.referenceDose?.join(" ") ?? "", /自動|患者用量ではありません/);
});

test("副甲状腺癌疑いは癌確定とせず外科評価・高Ca管理を表示する", () => {
  const plan = phptPlan(phptInput({}, ["neckMassRapidGrowth", "recurrentLaryngealPalsy"]));
  assert.match(plan?.definitiveTreatment.join(" ") ?? "", /副甲状腺癌を疑う.*画像だけで確定せず/);
  assert.ok(plan?.medications.some((item) => item.id === "evocalcet"));
});

test("腎結石を伴うPHPTは手術を積極評価する", () => {
  const plan = phptPlan(phptInput({}, ["kidneyStone"]));
  assert.match(plan?.definitiveTreatment.join(" ") ?? "", /症候性所見：腎結石.*積極的/);
});

test("骨密度低下を伴うPHPTは手術評価項目として表示する", () => {
  const plan = phptPlan(phptInput({}, ["osteoporosis"]));
  assert.match(plan?.definitiveTreatment.join(" ") ?? "", /T-score −2\.5以下/);
});

test("eGFR低下PHPTは手術評価と尿Ca解釈注意を表示する", () => {
  const plan = phptPlan(phptInput({ egfr: "45" }));
  assert.match(plan?.definitiveTreatment.join(" ") ?? "", /eGFR 45.*腎機能基準/);
  assert.match(plan?.beforeTreatment.join(" ") ?? "", /採尿条件、腎機能/);
});

test("エボカルセト使用中Ca 7.4相当では即時休薬基準を表示する", () => {
  const plan = buildPhptAdvancedPlan(phptInput({ totalCalcium: "7.4" }, ["surgeryInfeasible"]));
  const medication = plan.medications.find((item) => item.id === "evocalcet");
  assert.match(medication?.changeOrStop.join(" ") ?? "", /7\.5 mg\/dL以下.*直ちに休薬/);
});

test("妊娠時はエボカルセト禁忌を明示する", () => {
  const plan = buildPhptAdvancedPlan(phptInput({}, ["surgeryInfeasible", "pregnancy"]));
  const medication = plan.medications.find((item) => item.id === "evocalcet");
  assert.match(`${medication?.before.join(" ")} ${medication?.cautions.join(" ")}`, /妊婦.*禁忌/);
});

test("高CaクリーゼPHPTでは原因別治療より緊急対応を優先する", () => {
  const input = phptInput({ totalCalcium: "16.5" });
  input.symptoms = ["consciousness", "oliguriaAnuria"];
  const result = buildActionCenter(input);
  assert.equal(result.redFlag, true);
  assert.equal(result.actions[0].id, "patient-first");
  assert.match(result.causePlans[0].changeOrStop.join(" "), /高Caクリーゼ.*ABCDE/);
});

test("CKD-MBDでは単一PTH値でなく統合治療軸を表示する", () => {
  const input = phptInput({ totalCalcium: "11.4", egfr: "16", phosphorus: "6.2", phosphorusPattern: "high" }, ["ckd", "activeVitaminD"]);
  const plan = buildActionCenter(input).causePlans.find((item) => item.diagnosisId === "ckd-mbd");
  assert.match(plan?.treatmentPosition ?? "", /単回PTHではなく/);
  assert.match(plan?.definitiveTreatment.join(" ") ?? "", /リン管理.*カルシミメティクス.*透析条件/);
});

test("FHHでは不要な副甲状腺手術回避を治療目標にする", () => {
  const input = phptInput({ pth: "inappropriatelyNormal", urineCalciumPattern: "low" }, ["familyHypercalcemia"]);
  input.cccr = "0.008";
  const plan = buildActionCenter(input).causePlans.find((item) => item.diagnosisId === "fhh");
  assert.match(plan?.goals.join(" ") ?? "", /不要な手術を回避/);
});

test("Hungry boneでは具体的補充・監視頻度軸を表示する", () => {
  const input = phptInput({
    totalCalcium: "6.8", pth: "low", phosphorus: "2", phosphorusPattern: "low",
    magnesium: "1.2", magnesiumPattern: "low", alp: "880", alpPattern: "high",
  }, ["parathyroidSurgery"]);
  input.postoperativeDay = "2";
  const plan = buildActionCenter(input).causePlans.find((item) => item.diagnosisId === "hungry-bone");
  assert.match(plan?.definitiveTreatment.join(" ") ?? "", /Ca補充.*活性型VitD.*Mg補正/);
  assert.match(plan?.monitoring.join(" ") ?? "", /頻回/);
});

test("高度化UIは薬物用量をAccordion内に置き出典区分を表示する", () => {
  const source = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  assert.match(source, /className="medication-pathway"/);
  assert.match(source, /添付文書上の参考用量/);
  assert.match(source, /出典区分/);
  assert.doesNotMatch(source, /専門科に相談<\/strong>/);
});

test("表示順はRed Flag／緊急対応、鑑別、原因別治療、詳細情報の順を守る", () => {
  const source = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  const emergency = source.lastIndexOf('<section id="initial-response"');
  const differential = source.lastIndexOf('<section id="differential-diagnosis"');
  const cause = source.lastIndexOf('<section id="cause-treatment"');
  const details = source.lastIndexOf('<section id="specialist-treatment-details"');
  assert.ok(emergency > 0 && emergency < differential);
  assert.ok(differential < cause);
  assert.ok(cause < details);
});

test("PTH未測定でも高Caクリーゼと症候性高度低Caの緊急対応を表示する", () => {
  const hyper = createEmptyActionCenterInput();
  hyper.differential = diagnostic({ totalCalcium: "16.2", albumin: "4", pth: "unmeasured" });
  hyper.symptoms = ["consciousness", "oliguriaAnuria"];
  const hyperResult = buildActionCenter(hyper);
  assert.equal(hyperResult.redFlag, true);
  assert.ok(hyperResult.actions.some((item) => item.id === "saline"));
  assert.equal(hyperResult.actions[0].id, "patient-first");

  const hypo = createEmptyActionCenterInput();
  hypo.differential = diagnostic({ totalCalcium: "6.4", albumin: "4", pth: "unmeasured" });
  hypo.symptoms = ["seizure", "severeArrhythmia", "laryngospasm", "shock"];
  const hypoResult = buildActionCenter(hypo);
  assert.equal(hypoResult.redFlag, true);
  assert.ok(hypoResult.actions.some((item) => item.id === "ecg-monitor"));
  assert.ok(hypoResult.actions.some((item) => item.id === "iv-calcium"));
});

test("原因別薬剤や手術情報は緊急対応より後の独立セクションに置く", () => {
  const source = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  assert.match(source, /詳細な薬剤・手術情報/);
  assert.match(source, /緊急対応、鑑別、原因別治療方針を確認した後/);
  assert.equal((source.match(/id="initial-response"/g) ?? []).length, 1);
});
