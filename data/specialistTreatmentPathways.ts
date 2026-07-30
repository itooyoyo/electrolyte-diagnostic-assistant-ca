import type { CauseMedicationCandidate } from "../lib/action-center/types.ts";

export const specialistSources = {
  workshop: "国際PHPTワークショップ（第5回、2022年）",
  pmdaEvocalcet: "国内添付文書：オルケディア錠（PMDA、2025年2月改訂）",
  ckd: "CKD-MBD関連指針・国内添付文書",
  provided: "本アプリ収載のCa診療参考資料",
} as const;

export const phptPreoperativeChecks = [
  "FHH除外：尿Ca・尿Cr・CCCR（採尿条件、腎機能、VitD、Ca摂取、サイアザイドの影響を確認）",
  "補正Caまたはイオン化Ca、P、Mg、PTH、Cr／eGFR",
  "25(OH)Dと薬剤歴・家族歴・MENを疑う所見",
  "腎結石・腎石灰化評価、必要に応じ24時間尿Ca",
  "DXA骨密度と椎体骨折評価",
  "術後Hungry bone syndromeリスク（ALP、骨病変、P、Mg）",
  "生化学的診断後、手術候補で頸部超音波・MIBI等の局在評価",
];

export const evocalcetCandidate: CauseMedicationCandidate = {
  id: "evocalcet",
  name: "エボカルセト（オルケディア）",
  role: "副甲状腺摘出術不能または術後再発PHPTの高Ca管理候補。根治手術の代替として通常の手術可能PHPTへroutine使用しません。",
  whenToConsider: [
    "副甲状腺摘出術不能のPHPTにおける高Ca血症",
    "術後再発PHPTにおける高Ca血症",
    "副甲状腺癌における高Ca血症",
    "維持透析下の二次性副甲状腺機能亢進症では、Ca・P・PTH・既存治療・透析条件を含め別経路で評価",
  ],
  referenceDose: [
    "添付文書参考：PHPT術不能・術後再発／副甲状腺癌では通常2 mgを1日1回で開始",
    "血清Ca 12.5 mg/dL超では、開始時2 mgを1日2回とすることを考慮",
    "調整は原則2週間以上あけて段階的に行い、上限は1回6 mg・1日4回",
    "患者用量ではありません。実処方前に最新添付文書と適応を確認してください。",
  ],
  before: [
    "承認適応（手術不能・術後再発PHPT、副甲状腺癌、または維持透析下二次性HPT）",
    "補正Ca／イオン化Ca、Alb、P、Mg、PTH、心電図・QT、低Ca症状",
    "妊娠または妊娠可能性、授乳、肝機能、高齢、併用薬",
    "デノスマブ、ビスホスホネート、カルシトニン、副腎皮質ホルモン等のCa低下薬",
    "テオフィリン、ジギトキシン、ジアゼパム等の併用",
  ],
  monitoring: [
    "開始時・用量調整時：血清Caを2週に1回を目安",
    "維持期：血清Caを定期測定",
    "しびれ、筋痙攣、気分不良、QT延長、不整脈、血圧低下、けいれん",
    "必要に応じP、Mg、PTH、肝機能、心電図",
  ],
  changeOrStop: [
    "血清Ca 7.5 mg/dL以下：直ちに休薬し、必要に応じCa／VitD製剤を検討",
    "低Ca症状、QT延長、不整脈等：Caを確認し、減量・休薬を含め再評価",
    "妊娠判明：直ちに中止（妊婦・妊娠可能性のある女性は禁忌）",
    "効果不十分でも2週間未満で機械的に増量しない",
  ],
  cautions: [
    "重大な副作用：低Ca血症、QT延長",
    "妊婦または妊娠している可能性のある女性は禁忌。授乳しないことが望ましいと記載",
    "Ca値だけから自動処方・自動増量しません。",
  ],
  source: specialistSources.pmdaEvocalcet,
};

const candidate = (
  id: string,
  name: string,
  role: string,
  whenToConsider: string[],
  before: string[],
  monitoring: string[],
  cautions: string[],
): CauseMedicationCandidate => ({
  id, name, role, whenToConsider, before, monitoring,
  changeOrStop: ["効果不十分、有害事象、臓器機能変化、診断変更時に治療を再評価"],
  cautions,
  source: specialistSources.provided,
});

export const causeMedicationCandidates: Record<string, CauseMedicationCandidate[]> = {
  pthrp: [
    candidate("acute-hypercalcemia", "補液・カルシトニン・骨吸収抑制薬", "重症度に応じた急性高Ca管理。原発腫瘍治療と並行します。", ["症候性または中等度以上の高Ca"], ["体液状態、心腎機能、尿量、Ca/P/Mg、歯科所見、VitD"], ["Ca、Cr/eGFR、尿量、体液過剰、低Ca"], ["補液量・薬剤は心腎機能と添付文書で個別化"]),
  ],
  myeloma: [
    candidate("myeloma-hypercalcemia", "補液・骨吸収抑制薬", "高Caと骨病変への支持療法。抗骨髄腫療法の代替ではありません。", ["高Ca、骨病変を伴う骨髄腫疑い"], ["腎機能、Ca/P/Mg、25(OH)D、歯科所見"], ["Ca、腎機能、低Ca、顎骨症状"], ["薬剤・用量は腎機能と血液内科治療計画に合わせる"]),
  ],
  "vitd-toxic": [
    candidate("vitd-toxic-treatment", "原因製剤中止・補液、原因依存の追加治療", "VitD/Ca曝露を止め、重症度に応じ高Caを管理します。", ["VitD過剰が支持される高Ca"], ["製剤名、摂取量、25(OH)D、1,25(OH)₂D、腎機能"], ["Ca、腎機能、VitD指標"], ["1,25(OH)₂D依存病態と混同せず、ステロイドを一律使用しない"]),
  ],
  calcitriol: [
    candidate("calcitriol-steroid", "グルココルチコイド", "1,25(OH)₂D依存性病態で原因依存に検討します。", ["リンパ腫または非感染性肉芽腫性疾患が支持される場合"], ["結核・真菌症等の感染症、血糖、消化管・精神症状"], ["Ca、血糖、感染徴候、原疾患活動性"], ["感染症未除外で機械的に開始しない。薬剤・用量は原因病態と添付文書で確認"]),
  ],
  "low-mg": [
    candidate("magnesium-repletion", "Mg補正", "PTH分泌低下・抵抗性を改善し、Ca反応を再評価するための中心治療です。", ["低Mgを伴う低Ca"], ["腎機能、K、投与経路、症状、原因薬"], ["Mg、Ca、K、腎機能"], ["腎機能で投与計画を個別化。具体用量は自動提示しない"]),
  ],
  hypopara: [
    candidate("hypopara-maintenance", "Ca製剤・活性型VitD", "症状を抑えつつ低正常域付近を目指す維持治療候補です。", ["副甲状腺機能低下症が支持される場合"], ["Ca/P/Mg、Cr/eGFR、尿Ca、腎結石・腎石灰化"], ["Ca、P、尿Ca、腎機能"], ["血清Ca正常化だけを追わず、高Ca尿症と腎障害を回避"]),
  ],
  "hungry-bone": [
    candidate("hungry-bone-repletion", "Ca補充・活性型VitD・Mg補正", "術後の急速な骨取り込みに合わせて補充します。", ["Hungry bone syndromeが支持される場合"], ["イオン化Ca、P、Mg、PTH、腎機能、心電図"], ["Ca/イオン化Ca、P、Mgを頻回再検"], ["補充量は経時変化で調整し、単一用量を自動決定しない"]),
  ],
  "ckd-mbd": [
    candidate("ckd-mbd-agents", "リン吸着薬・活性型VitD・カルシミメティクス", "Ca・P・PTH・ALPと透析条件を統合して選択します。", ["CKD-MBD／三次性HPT"], ["Ca、P、PTH、ALP、25(OH)D、石灰化、既存薬、透析条件"], ["Ca、P、PTH、ALPの経時変化"], ["単一PTH値で開始しない。各薬剤の国内添付文書を確認"]),
  ],
};

export const causeSpecificAdvanced = {
  fhh: {
    position: "多くは良性経過で、不要な副甲状腺手術を避けることが治療上重要です。",
    definitive: ["採尿条件と交絡因子を整えてFHHらしさを再評価", "必要に応じ家族Ca測定・遺伝学的評価"],
    monitoring: ["症状、Ca、腎機能を経時確認"],
    goals: ["FHHとPHPTを安全に区別し、不要な手術を回避"],
    changes: ["症候性、非典型、急速なCa上昇では別原因を再評価"],
  },
  pthrp: {
    position: "高Ca急性治療と原発腫瘍治療を同時並行で進めます。",
    definitive: ["原発巣検索・病期評価", "腫瘍専門治療"],
    monitoring: ["Ca、腎機能、尿量、体液状態、再発"],
    goals: ["臓器障害を回避しつつ原疾患治療へ接続"],
    changes: ["補液困難、腎不全、治療抵抗性では腎臓・集中治療へ緊急相談"],
  },
  myeloma: {
    position: "高Caと腎障害を初期対応し、血液内科で原疾患治療を迅速に評価します。",
    definitive: ["SPEP・免疫固定・血清遊離軽鎖・尿検査・骨病変画像", "骨髄腫治療と骨修飾薬を腎機能込みで選択"],
    monitoring: ["Ca、Cr/eGFR、血算、M蛋白／軽鎖、骨病変"],
    goals: ["CRAB所見の進行抑制と原疾患コントロール"],
    changes: ["AKI、乏尿、急速悪化では緊急相談"],
  },
  "vitd-toxic": {
    position: "原因製剤・摂取量を同定し、中止を含む原因介入と高Ca管理を行います。",
    definitive: ["原因となるVitD・Ca製剤の中止必要性を評価", "25(OH)D型と1,25(OH)₂D型を区別"],
    monitoring: ["Ca、Cr/eGFR、25(OH)D、摂取歴"],
    goals: ["安全なCa域への回復と再曝露防止"],
    changes: ["重症・遷延例は補液等の追加治療を再評価"],
  },
  calcitriol: {
    position: "感染性・非感染性肉芽腫、リンパ腫を区別して原因治療を選びます。",
    definitive: ["胸部・リンパ節評価、感染症評価、必要に応じ生検", "感染症除外後に原因依存のステロイド適応を検討"],
    monitoring: ["Ca、1,25(OH)₂D、感染徴候、原疾患活動性"],
    goals: ["原因病態を治療し高Ca再発を抑制"],
    changes: ["感染症未除外では機械的なステロイド開始を避ける"],
  },
  "low-mg": {
    position: "Ca単独補充よりMg補正と原因検索を優先します。",
    definitive: ["Mg補正", "下痢、低栄養、PPI、利尿薬、シスプラチン、腎性喪失等の原因治療"],
    monitoring: ["Mg、Ca、K、P、腎機能、補正後PTH"],
    goals: ["Mgを回復させ、CaとPTH反応を再評価可能にする"],
    changes: ["腎機能、投与経路、症状に応じて補正計画を調整"],
  },
  hypopara: {
    position: "症状を抑えつつ血清Caを低正常域付近に保ち、高Ca尿症・腎石灰化を避けます。",
    definitive: ["Ca製剤と活性型VitDを病型・症状に応じて検討", "Mg補正"],
    monitoring: ["Ca、P、Mg、Cr/eGFR、尿Ca、腎結石・腎石灰化"],
    goals: ["症状のない低正常域付近のCaと腎保護を両立"],
    changes: ["高Ca尿症ではCa/VitD量を再評価し、必要に応じサイアザイド候補を専門的に検討"],
  },
  "hungry-bone": {
    position: "術後早期の骨への急速なCa移行を想定し、補充と頻回監視を行います。",
    definitive: ["Ca補充、活性型VitD、Mg補正", "術後副甲状腺機能低下症との再評価"],
    monitoring: ["Ca／イオン化Ca、P、Mg、PTHを頻回再検", "ALP、症状、心電図"],
    goals: ["症候性低Caを防ぎ、骨への移行に合わせて補充量を調整"],
    changes: ["術後経過と検査推移に応じて補充量を漸減・再調整"],
  },
  "ckd-mbd": {
    position: "単回PTHではなく、Ca・P・PTH・ALP・治療歴・透析条件の経時変化で治療を選びます。",
    definitive: ["リン管理、VitD状態、活性型VitD、リン吸着薬、カルシミメティクス、透析条件を総合評価", "難治例では副甲状腺治療を腎臓内科・外科で検討"],
    monitoring: ["Ca、P、PTH、ALP、25(OH)D、石灰化、骨代謝の経時変化"],
    goals: ["PTH単独ではなくCKD-MBD全体のバランスを改善"],
    changes: ["低Ca、高Ca、高P、過度なPTH低下、石灰化リスクで治療を再調整"],
  },
} as const;
