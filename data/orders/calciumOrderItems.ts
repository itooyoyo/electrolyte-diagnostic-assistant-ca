import type { CalciumOrderItem } from "../../lib/orders/types";

const provided = ["provided", "lab"];
const item = (
  id: string, label: string, category: string, priority: CalciumOrderItem["priority"],
  purpose: string, explanation: string, impact: string, sources: string[] = provided, caution?: string,
): CalciumOrderItem => ({ id, label, category, priority, purpose, explanation, impact, sources, caution });

export const calciumOrderItems: Record<string, CalciumOrderItem> = {
  totalCa: item("total-ca", "総Ca", "calcium", "urgent", "Ca異常の入口を確認", "Albや蛋白異常の影響を受けるため、単独では真のCa状態を表さない場合があります。", "Albと合わせて補正Caを算出します。"),
  albumin: item("albumin", "Alb", "calcium", "urgent", "総Caを補正", "低Alb・高Albでは総Caの見かけ値が変化します。", "補正Ca計算とイオン化Ca測定の必要性に影響します。"),
  ionizedCa: item("ionized-ca", "イオン化Ca", "calcium", "urgent", "生理活性を持つCaを直接評価", "Alb異常、酸塩基異常、異常蛋白血症では総Caや補正Caが真の状態を反映しない場合があります。", "真の低Ca・高Caと緊急度の再評価に使います。"),
  phosphorus: item("phosphorus", "P", "chemistry", "urgent", "PTH・VitD・腎機能の病態を整理", "CaとPの組合せはPTH依存性、VitD関連、CKD-MBD、Hungry boneの判定に重要です。", "鑑別分岐と治療中の安全監視に影響します。"),
  magnesium: item("magnesium", "Mg", "chemistry", "urgent", "低MgによるPTH障害を確認", "低MgはPTH分泌低下とPTH抵抗性の両方を起こし、Ca補充への反応不良の原因となります。", "低Caの優先鑑別と補正方針に影響します。"),
  renal: item("renal", "Cr／eGFR", "renal", "urgent", "腎機能と治療安全性を確認", "腎機能低下は尿Ca、PTH、P、薬剤選択、輸液・透析判断に影響します。", "CKD-MBD、FHH評価、治療強度に影響します。"),
  ecg: item("ecg", "心電図", "emergency", "urgent", "QT・不整脈を確認", "Ca異常ではQT変化や不整脈を来すことがあります。", "Red Flagと監視下治療の必要性を判断します。"),
  pth: item("pth", "PTH", "endocrine", "urgent", "PTH依存性／非依存性を分類", "高CaではPTHは本来抑制されるため、正常域でも不適切正常となり得ます。低Caでは本来上昇すべきです。", "高Ca・低Ca鑑別の第一分岐になります.", ["provided", "endocrine", "lab"]),
  vitaminD25: item("vitamin-d-25", "25(OH)D", "vitamin", "next", "VitD充足状態を評価", "25(OH)Dは体内のビタミンD充足状態を評価します。1,25(OH)₂Dが正常・高値でも欠乏を除外できません。", "VitD欠乏、FHH解釈、治療安全性に影響します。"),
  pthrp: item("pthrp", "PTHrP", "malignancy", "next", "液性悪性腫瘍関連高Caを評価", "PTH抑制性高Caで高値なら液性悪性腫瘍関連を示唆します。", "原発巣検索の優先度を上げます。"),
  vitaminD125: item("vitamin-d-125", "1,25(OH)₂D", "vitamin", "next", "活性型VitD産生亢進を評価", "PTH抑制性高Caで高値の場合、リンパ腫や肉芽腫性疾患による産生を疑います。", "リンパ腫・肉芽腫・感染症評価に進みます。"),
  urineCa: item("urine-ca", "尿Ca", "urine", "next", "尿中Ca排泄を評価", "FHHでは低い傾向がありますが、VitD欠乏、CKD、低Ca摂取、サイアザイド、採尿不十分でも低下します。", "PHPTとFHHの鑑別、治療中の高Ca尿評価に使います。"),
  urineCr: item("urine-cr", "尿Cr", "urine", "next", "尿CaをCrで補正", "尿Ca単独より採尿濃度の影響を補正できます。", "CCCR／FeCa計算に必要です。"),
  urine24: item("urine-ca-24h", "24時間尿Ca", "urine", "next", "一日Ca排泄量を評価", "随時尿とは異なる情報で、採尿条件を確認して解釈します。", "PHPT、FHH、高Ca尿症評価に使います。"),
  cccr: item("cccr", "CCCR／FeCa", "urine", "next", "PHPTとFHHを補助鑑別", "低値だけでFHHを確定できません。VitD、CKD、摂取量、薬剤、採尿条件を合わせて評価します。", "遺伝学的評価や手術判断前の鑑別を補助します。"),
  historyCa: item("history-ca", "過去のCa推移", "history", "next", "慢性・急性変化を確認", "FHHは生涯にわたる軽度高Caが手がかりになります。", "急速変化や家族性を判断します。"),
  familyHistory: item("family-history", "家族歴・家族のCa", "history", "next", "家族性高Caを確認", "家族にも軽度高CaがあればFHHを支持しますが、単独では確定しません。", "必要に応じ遺伝学的評価へ進みます。"),
  medicationHistory: item("medication-history", "リチウム・サイアザイド・Ca/VitD使用歴", "history", "next", "薬剤性Ca異常を確認", "リチウム・サイアザイド・Ca/VitD製剤はCaとPTHの解釈を変えます。", "原因薬の再評価につながります。"),
  boneDensity: item("bone-density", "骨密度・椎体骨折評価", "localization", "conditional", "PHPTの臓器障害を評価", "診断確定後の手術適応評価に用います。", "手術適応判断を補助します.", ["provided", "endocrine"]),
  renalImaging: item("renal-imaging", "腎結石・腎石灰化評価／腎画像", "localization", "conditional", "PHPTの腎合併症を評価", "診断後の臓器障害・手術適応評価です。", "手術適応判断を補助します.", ["provided", "endocrine"]),
  localization: item("localization", "頸部超音波・副甲状腺シンチ", "localization", "conditional", "手術前の局在評価", "PHPTの診断検査ではなく、手術を前提とした局在診断です。", "術式検討に使い、PHPT確定には使いません.", ["provided", "endocrine"], "診断確定前のスクリーニングとして機械的に使用しません。"),
  cbc: item("cbc", "CBC", "hematology", "urgent", "貧血・血球減少を確認", "悪性腫瘍、骨髄腫、リンパ腫、自己免疫疾患の手がかりになります。", "疾患別検査の優先度に影響します。"),
  alp: item("alp", "ALP", "chemistry", "urgent", "骨代謝回転・胆道系を評価", "骨病変、VitD欠乏、Hungry boneの手がかりになります。", "骨代謝疾患の優先度に影響します。"),
  ldh: item("ldh", "LDH", "oncology", "urgent", "腫瘍量・組織障害の補助評価", "非特異的ですがリンパ腫、骨髄腫、組織障害の手がかりです。", "追加画像・専門科相談の判断を補助します。"),
  protein: item("protein", "総蛋白・Alb・A／G比", "protein", "urgent", "異常蛋白血症を評価", "高蛋白・A/G比低下は骨髄腫などの手がかりです。", "免疫グロブリン検査の優先度を上げます。"),
  urinalysis: item("urinalysis", "尿定性・尿蛋白", "urine", "urgent", "蛋白尿・腎障害を評価", "骨髄腫や自己免疫性腎障害の手がかりになります。", "尿免疫固定や腎評価へつなげます。"),
  chestImaging: item("chest-imaging", "胸部X線・胸腹部CT", "imaging", "next", "悪性腫瘍・リンパ腫・肉芽腫を検索", "PTH非依存性高Caでは原発巣やリンパ節、肺病変を評価します。", "生検部位や専門科相談に影響します。"),
  spep: item("spep", "SPEP", "myeloma", "conditional", "M蛋白をスクリーニング", "SPEP単独では軽鎖型を見逃す可能性があります。", "免疫固定・遊離軽鎖と組み合わせます。"),
  immunofix: item("immunofix", "血清免疫固定", "myeloma", "conditional", "単クローン性蛋白を同定", "SPEPと組み合わせ、微量のM蛋白を評価します。", "骨髄腫スクリーニングの精度を高めます。"),
  freeLightChain: item("free-light-chain", "血清遊離軽鎖・κ／λ比", "myeloma", "conditional", "軽鎖型骨髄腫を評価", "SPEPで検出しにくい軽鎖型を見逃さないために用います。", "血液内科相談の根拠になります。"),
  immunoglobulin: item("immunoglobulin", "定量免疫グロブリン", "myeloma", "conditional", "免疫グロブリン量を評価", "単クローン性増加や免疫抑制の把握に用います。", "骨髄腫の全体評価を補助します。"),
  urineElectrophoresis: item("urine-electrophoresis", "尿蛋白電気泳動・尿免疫固定", "myeloma", "conditional", "尿中単クローン性蛋白を評価", "軽鎖排泄を含めて評価します。", "血清検査を補完します。"),
  wholeBodyImaging: item("whole-body-imaging", "全身低線量CT／MRI／PET-CT", "imaging", "conditional", "骨病変を評価", "症状と施設方針に応じて画像法を選択します。", "骨髄腫・骨転移評価に使います。"),
  sil2r: item("sil2r", "sIL-2R", "lymphoma", "conditional", "リンパ腫の補助評価", "非特異的であり、リンパ腫の確定検査ではありません。", "画像・生検の補助情報です。"),
  ace: item("ace", "ACE", "granuloma", "conditional", "肉芽腫性疾患の補助評価", "補助的検査であり単独診断はできません。", "画像・組織・感染症評価と合わせます。"),
  igra: item("igra", "IGRA・感染症評価", "infection", "conditional", "結核感染を評価", "IGRAは結核感染評価の一部で、活動性を単独判定しません。", "感染症除外前のステロイド回避に関わります。"),
  nodeSpleen: item("node-spleen", "リンパ節・脾腫評価／必要に応じ生検", "lymphoma", "conditional", "リンパ腫・肉芽腫の組織診断へ", "画像・身体所見から安全な生検部位を検討します。", "確定診断につながります。"),
  autoimmune: item("autoimmune", "ANA・抗dsDNA・C3/C4/CH50・CRP・赤沈", "autoimmune", "conditional", "SLE活動性・併存原因を評価", "SLE所見がある場合のみ表示し、高Ca患者全員には提示しません。", "腎障害、薬剤、炎症、リンパ腫などの併存原因を整理します。"),
  surgeryHistory: item("surgery-history", "手術歴・頸部放射線歴・術後日数", "history", "next", "術後副甲状腺機能低下とHungry boneを評価", "術後時期と推移は病態鑑別に重要です。", "補充量と監視頻度に影響します。"),
  tshResistance: item("tsh-resistance", "身体所見・TSH・他ホルモン抵抗性", "endocrine", "conditional", "偽性副甲状腺機能低下症を評価", "短指症、低身長、円形顔貌がなくても除外できません。", "専門医評価につなげます。"),
  acuteLabs: item("acute-labs", "K・CK・尿酸・血液ガス・乳酸・リパーゼ", "emergency", "conditional", "急性低Caの原因を評価", "膵炎、横紋筋融解、腫瘍崩壊、酸塩基異常を病態に応じて確認します。", "緊急治療と原因治療に影響します。"),
  ckdTrend: item("ckd-trend", "Ca・P・PTH・ALPの経時変化／透析・治療歴", "renal", "next", "CKD-MBDを経時評価", "CKD-MBDは単回PTH値で判断せず、Ca・P・PTH・ALPの推移を合わせます。", "活性型VitD、リン吸着薬、カルシミメティクスの再評価に使います.", ["provided", "ckd"]),
};

export const calciumOrderItemsById: Record<string, CalciumOrderItem> = Object.fromEntries(
  Object.values(calciumOrderItems).map((order) => [order.id, order]),
);
