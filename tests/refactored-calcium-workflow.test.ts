import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildActionCenter,
  createEmptyActionCenterInput,
} from "../lib/action-center/actionCenterLogic.ts";
import { refactoredCalciumCases as cases } from "./fixtures/refactoredCalciumCases.ts";

const result = (name: keyof typeof cases) => buildActionCenter(cases[name]);
const first = (name: keyof typeof cases) => result(name).diagnoses[0];
const missing = (name: keyof typeof cases) => Object.values(first(name).missing).flat();

test("代表10症例をfixtureとして定義する", () => {
  assert.equal(Object.keys(cases).length, 10);
});

test("PHPT理由文と支持所見に補正Ca・PTH非抑制・低P・腎機能を反映する", () => {
  const card = first("phpt");
  assert.equal(card.id, "phpt");
  assert.match(card.reason, /高Ca血症.*PTH.*高値.*Pが低値.*PTH依存性/);
  assert.match(card.supports.join(" "), /補正Ca 11\.8 mg\/dL/);
  assert.match(card.supports.join(" "), /PTH 82 pg\/mL/);
  assert.match(card.supports.join(" "), /P 2\.2 mg\/dL（低値）/);
  assert.match(card.supports.join(" "), /eGFR 82.*腎機能保持/);
  assert.match(card.contradictions.join(" "), /尿中Ca排泄.*未評価.*FHH/);
});

test("FHHを強い所見が揃う場合の優先病態としCCCR単独確定を避ける", () => {
  const cards = result("fhh").diagnoses;
  assert.equal(cards[0].id, "fhh");
  assert.equal(cards[0].tier, "primary");
  assert.equal(cards.find((card) => card.id === "phpt")?.tier, "exclude");
  assert.match(cards[0].reason, /尿中Ca排泄低下.*家族歴.*FHH/);
  assert.match(cards[0].caution ?? "", /VitD欠乏.*CKD.*低Ca摂取.*サイアザイド.*採尿不十分/);
});

test("PTHrP症例で緊急初期対応と原発巣検索を分けて並行表示する", () => {
  const current = result("pthrp");
  const acute = current.actions.filter(item => ["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"].includes(item.category)).map(item => item.label).join(" ");
  const cause = JSON.stringify(current.causePlans);
  assert.match(acute, /体液状態評価/);
  assert.match(acute, /補液を検討/);
  assert.match(acute, /カルシトニン/);
  assert.match(acute, /骨吸収抑制薬/);
  assert.doesNotMatch(acute, /原発巣検索|腫瘍治療/);
  assert.match(cause, /原発巣検索/);
  assert.match(cause, /原発腫瘍/);
});

test("多発性骨髄腫でCRABと蛋白所見を具体表示しSPEP単独にしない", () => {
  const card = first("myeloma");
  assert.equal(card.id, "myeloma");
  assert.match(card.reason, /高Ca.*貧血.*腎障害.*骨痛.*異常蛋白/);
  assert.match(card.supports.join(" "), /Hb 8\.7.*Cr 2\.1.*総蛋白 9\.8.*A\/G比 0\.7.*蛋白尿/);
  assert.match(missing("myeloma").join(" "), /血清免疫固定.*血清遊離軽鎖.*κ\/λ比.*尿免疫固定/);
  assert.match(card.caution ?? "", /SPEP単独.*軽鎖型/);
});

test("VitD過剰の理由に25(OH)D高値とサプリメント歴を反映する", () => {
  const card = first("vitaminDExcess");
  assert.equal(card.id, "vitd-toxic");
  assert.match(card.reason, /25\(OH\)Dが高値.*サプリメント/);
  assert.match(card.supports.join(" "), /PTH 4 pg\/mL.*25\(OH\)D高値.*サプリメント/);
  assert.match(card.contradictions.join(" "), /1,25\(OH\)₂Dは正常/);
});

test("CKD-MBDをPHPTより優先し実測値・薬剤・経時評価を示す", () => {
  const card = first("ckdMbd");
  assert.equal(card.id, "ckd-mbd");
  assert.match(card.reason, /高度腎機能低下.*高P.*PTH高値.*高Ca.*CKD-MBD/);
  assert.match(card.supports.join(" "), /eGFR 16.*P 6\.1.*PTH 420.*活性型VitD使用.*ALP 780/);
  assert.match(card.contradictions.join(" "), /単回PTH.*薬剤.*経時変化/);
  assert.doesNotMatch(card.name, /^原発性副甲状腺/);
});

test("低Mg関連低Caで原発性副甲状腺機能低下症を確定しない", () => {
  const card = first("lowMagnesium");
  assert.equal(card.id, "low-mg");
  assert.match(card.reason, /Mgが低く.*PTH反応.*不十分.*PTH抵抗性/);
  assert.match(card.supports.join(" "), /イオン化Ca 0\.82.*Mg 0\.7.*PTH 18.*Ca補充への反応不良/);
  assert.match(card.caution ?? "", /原発性副甲状腺機能低下症を確定できません.*Mg補正後/);
});

test("Hungry boneで術後日数・低P・ALP高値・Mg低下・症状を反映する", () => {
  const card = first("hungryBone");
  assert.equal(card.id, "hungry-bone");
  assert.match(card.reason, /副甲状腺手術後早期.*低P.*ALP高値.*Mg低下/);
  const supports = card.supports.join(" ");
  for (const expected of [/手術後2日/, /補正Ca 6\.8/, /P 2\.0/, /ALP 880/, /Mg 1\.2/, /口周囲しびれ/]) {
    assert.match(supports, expected);
  }
  assert.match(card.contradictions.join(" "), /術後副甲状腺機能低下症.*鑑別/);
});

test("症候性高度低Caでは原因確定前に緊急対応と真剣なメッセージを最優先する", () => {
  const current = result("symptomaticSevereHypocalcemia");
  const acute = current.actions.filter(item => ["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"].includes(item.category)).map(item => item.label).join(" ");
  assert.equal(current.redFlag, true);
  assert.match(acute, /患者評価を優先/);
  assert.match(acute, /心電図モニター/);
  assert.match(acute, /静脈路/);
  assert.match(acute, /静注Caの適応を検討/);
  assert.match(acute, /イオン化Ca確認/);
  assert.match(current.characterMessage, /皮肉を言う場面ではありません/);
});

test("情報不足では補正Ca・単一診断・緊急治療を捏造しない", () => {
  const current = result("insufficientInformation");
  const card = current.diagnoses[0];
  assert.equal(card.id, "incomplete-data");
  assert.equal(card.tier, "needsData");
  assert.doesNotMatch(card.supports.join(" "), /補正Ca/);
  assert.match(card.supports.join(" "), /総Ca 12\.0 mg\/dL（未補正）/);
  assert.match(missing("insufficientInformation").join(" "), /Albまたはイオン化Ca.*PTH.*P.*Mg.*Cr\/eGFR.*症状・Red Flag/);
  assert.doesNotMatch(current.actions.filter(item => ["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"].includes(item.category)).map(item => item.label).join(" "), /カルシトニン|骨吸収抑制薬|静注Ca/);
  assert.match(JSON.stringify(current.causePlans), /追加情報入力後に再評価/);
});

test("未入力値を支持所見にせず不足情報を重複させない", () => {
  for (const name of Object.keys(cases) as (keyof typeof cases)[]) {
    for (const card of result(name).diagnoses) {
      assert.equal(card.supports.some((item) => /undefined|null|未入力/.test(item)), false);
      const items = Object.values(card.missing).flat();
      assert.equal(new Set(items).size, items.length, `${name}: ${items.join(" / ")}`);
    }
  }
});

test("初期対応へ原因検索を混在させず原因別治療へ緊急手技を混在させない", () => {
  for (const name of Object.keys(cases) as (keyof typeof cases)[]) {
    const current = result(name);
    assert.doesNotMatch(current.actions.filter(item => ["safety", "redFlag", "assessment", "emergencyTreatment", "requiredTest", "monitoring"].includes(item.category)).map(item => item.label).join(" "), /FHH除外|手術適応|原発巣検索|遺伝学的検査|骨密度/);
    assert.doesNotMatch(JSON.stringify(current.causePlans), /ABCDE評価|静脈路確保|心電図モニター/);
  }
});

test("鑑別は理由・支持・矛盾・不足情報を構造化する", () => {
  const card = result("phpt").diagnoses[0];
  assert.match(card.name, /原発性副甲状腺機能亢進症/);
  assert.equal(card.priority, "high");
  assert.ok(card.reason && card.supports.length && Array.isArray(card.contradictions) && card.missing);
  assert.doesNotMatch(JSON.stringify(card), /患者ID|氏名|生年月日|住所/);
});

test("画面は4セクション・単一入力で旧Workflow UIを表示しない", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const ui = readFileSync(new URL("../components/action-center/ActionCenter.tsx", import.meta.url), "utf8");
  assert.match(ui, /id="case-input"/);
  assert.match(ui, /id="differential-diagnosis"/);
  assert.match(ui, /id="initial-response"/);
  assert.match(ui, /id="cause-treatment"/);
  assert.doesNotMatch(ui, /clipboard|window\.print|をコピー|印刷|PDF保存/);
  assert.doesNotMatch(`${page}\n${ui}`, /Workflow Progress|8Step Clinical Workflow|ClinicalWorkflow|Action Summary/);
  assert.equal((ui.match(/\["totalCalcium", "総Ca", "mg\/dL"\]/g) ?? []).length, 1);
});

test("新しい症例開始と同じ初期化関数が症例依存状態を空にする", () => {
  const empty = createEmptyActionCenterInput();
  assert.deepEqual(empty.symptoms, []);
  assert.deepEqual(empty.contexts, []);
  assert.deepEqual(empty.completed, []);
  assert.equal(empty.pthValue, "");
  assert.equal(empty.postoperativeDay, "");
  assert.equal(empty.differential.totalCalcium, "");
  assert.equal(empty.differential.findings.length, 0);
});
