import type { DifferentialItem } from "../lib/differentialTypes.ts";

export const diagnoses = {
  primaryHyperparathyroidism: {
    name: "原発性副甲状腺機能亢進症",
    group: "PTH依存性高Ca血症",
    rationale: "高Caに対してPTHが抑制されていない場合に鑑別へ挙がります。",
    tests: ["血清P", "Cr／eGFR", "25(OH)D", "尿Ca", "尿Cr", "24時間尿Ca", "CCCR／FeCa"],
    caution: "頸部超音波・副甲状腺シンチは診断検査ではなく、手術前の局在診断です。",
  },
  fhh: {
    name: "家族性低カルシウム尿性高カルシウム血症（FHH）",
    group: "PTH依存性高Ca血症",
    rationale: "PTH非抑制かつ尿中Ca排泄が低い場合に支持される可能性があります。",
    tests: ["CCCR／FeCa", "24時間尿Ca", "家族歴", "過去のCa値", "必要に応じ遺伝学的評価"],
    caution: "VitD欠乏、腎機能低下、低Ca摂取、サイアザイド、高齢、採尿不十分でも尿Caは低下し得ます。",
  },
  malignancy: {
    name: "悪性腫瘍関連高Ca血症",
    group: "PTH非依存性高Ca血症",
    rationale: "PTH抑制、急速なCa上昇、高度高Ca、全身症やPTHrP高値は優先評価を要します。",
    tests: ["PTHrP", "CBC", "LDH", "ALP", "胸部画像", "必要に応じ胸腹部CT"],
    caution: "PTHrP単独で原発癌を断定できません。",
  },
  myeloma: {
    name: "多発性骨髄腫",
    group: "PTH非依存性高Ca血症／骨融解性病変",
    rationale: "高Ca、貧血、腎障害、骨痛、総蛋白高値、A／G比低下の組合せでは除外を検討します。",
    tests: ["CBC", "SPEP", "血清免疫固定", "血清遊離軽鎖", "κ／λ比", "定量免疫グロブリン", "尿蛋白電気泳動", "尿免疫固定", "Cr", "LDH", "全身低線量CT"],
    pearl: "SPEP単独では軽鎖型を見逃し得るため、血清免疫固定・血清遊離軽鎖を組み合わせます。",
  },
  calcitriol: {
    name: "リンパ腫／肉芽腫性疾患",
    group: "1,25(OH)2D関連高Ca血症",
    rationale: "PTH抑制かつ1,25(OH)2D高値では、悪性リンパ腫、サルコイドーシス、結核・真菌症などの肉芽腫性疾患を鑑別します。",
    tests: ["CBC", "LDH", "sIL-2R", "胸部X線", "胸部CT", "リンパ節・脾腫評価", "ACE", "IGRA", "真菌症評価", "必要に応じ生検"],
    caution: "ACEやsIL-2R単独で診断せず、感染症除外前にグルココルチコイドを機械的に確定しません。",
  },
  vitaminDToxicity: {
    name: "ビタミンD中毒／過量",
    group: "ビタミンD関連高Ca血症",
    rationale: "25(OH)D高値とサプリメント・処方薬・Ca製剤の使用歴が手がかりです。",
    tests: ["血清P", "Cr", "尿Ca", "摂取量・服用期間の確認"],
  },
  hypoparathyroidism: {
    name: "副甲状腺機能低下症",
    group: "PTH低値／不適切正常の低Ca血症",
    rationale: "低Ca＋高P＋PTH低値または不適切正常は典型的な方向性です。",
    tests: ["Mg", "P", "尿Ca", "頸部手術・放射線歴", "自己免疫疾患", "家族歴"],
  },
  vitaminDDeficiency: {
    name: "ビタミンD欠乏／吸収不良",
    group: "PTH高値の低Ca血症",
    rationale: "低Ca、低〜正常P、PTH高値、ALP高値、25(OH)D低値の組合せが支持します。",
    tests: ["25(OH)D", "食事・日光曝露", "胃切除・小腸疾患", "慢性下痢", "肝胆膵疾患", "薬剤歴"],
    caution: "検査値の組合せだけで確定診断しません。",
  },
  ckdMbd: {
    name: "CKD-MBD／二次性副甲状腺機能亢進症",
    group: "腎機能低下に伴う低Ca血症",
    rationale: "eGFR低下、高P、PTH高値、活性型VitD低下が手がかりです。",
    tests: ["P", "PTH", "25(OH)D", "1,25(OH)2D", "ALP", "腎機能推移", "透析・関連薬剤歴"],
  },
  pseudohypoparathyroidism: {
    name: "偽性副甲状腺機能低下症",
    group: "PTH抵抗性低Ca血症",
    rationale: "低Ca＋高P＋PTH高値で、高度腎機能低下がない場合に候補です。",
    tests: ["身体所見", "家族歴", "TSHなど他のホルモン抵抗性", "専門医相談"],
    caution: "特徴的身体所見がなくても除外できません。",
  },
  hypomagnesemia: {
    name: "低Mg血症関連低Ca血症",
    group: "PTH分泌低下／抵抗性",
    rationale: "低MgはPTH分泌低下・PTH抵抗性を通じ、補正困難な低Caを生じ得ます。",
    tests: ["Mg再検", "下痢", "アルコール・栄養", "PPI・利尿薬・シスプラチン", "腎性Mg喪失"],
  },
  hungryBone: {
    name: "Hungry bone syndrome",
    group: "骨へのCa移動",
    rationale: "副甲状腺手術後などに、ALP高値、遷延する低Ca、低Pを認める場合に候補です。",
    tests: ["術後日数・経過", "P", "Mg", "ALP", "術前PTH・骨代謝回転"],
  },
  acuteIllness: {
    name: "急性疾患に伴う低Ca血症",
    group: "Ca沈着・移動／クエン酸負荷",
    rationale: "膵炎、敗血症、横紋筋融解、腫瘍崩壊、大量輸血などで鑑別へ挙がります。",
    tests: ["リパーゼ／アミラーゼ", "CK", "P", "Mg", "K", "尿酸", "LDH", "血液ガス", "乳酸", "ECG"],
  },
  drugHypocalcemia: {
    name: "薬剤性低Ca血症",
    group: "骨代謝薬・腎機能・VitD関連",
    rationale: "デノスマブ、ビスホスホネート、カルシミメティクスなどの使用後に検討します。",
    tests: ["開始時期・最終投与日", "腎機能", "25(OH)D", "Mg", "P"],
  },
} satisfies Record<string, DifferentialItem>;

export const sharedClinicalPearls = [
  "高Caでは正常域PTHでも抑制されていなければ「不適切正常」と解釈します。",
  "低Caでは本来PTHが上昇するため、正常域でも上昇していなければ「不適切正常」です。",
  "Alb異常、重症患者、酸塩基異常、総Caと臨床像の不一致ではイオン化Caを優先します。",
  "Mgは低Ca血症の全例で確認し、低MgによるPTH分泌・作用障害を見逃しません。",
  "SPEP単独では軽鎖型骨髄腫を見逃し得るため、免疫固定・血清遊離軽鎖を組み合わせます。",
];
