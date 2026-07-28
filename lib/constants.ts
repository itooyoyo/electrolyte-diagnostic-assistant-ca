import type { ChecklistItem, TestItem } from "./types";

export const findings: ChecklistItem[] = [
  { id: "numbness", label: "しびれ" },
  { id: "tetany", label: "テタニー" },
  { id: "chvostek", label: "Chvostek徴候" },
  { id: "trousseau", label: "Trousseau徴候" },
  { id: "seizure", label: "痙攣" },
  { id: "consciousness", label: "意識障害" },
  { id: "dehydration", label: "脱水または多尿" },
  { id: "gi", label: "嘔気・嘔吐・便秘など" },
  { id: "weakness", label: "筋力低下" },
  { id: "qtLong", label: "著明なQT延長" },
  { id: "qtShort", label: "QT短縮またはST短縮" },
  { id: "arrhythmia", label: "不整脈" },
  { id: "unstable", label: "心不全または循環不安定" },
];

export const backgrounds: ChecklistItem[] = [
  { id: "activeVitD", label: "活性型ビタミンD" },
  { id: "vitD", label: "天然型ビタミンD／サプリ" },
  { id: "calcium", label: "Ca製剤" },
  { id: "thiazide", label: "サイアザイド" },
  { id: "lithium", label: "リチウム" },
  { id: "bisphosphonate", label: "ビスホスホネート" },
  { id: "denosumab", label: "デノスマブ" },
  { id: "parathyroidSurgery", label: "最近の副甲状腺手術" },
  { id: "ckd", label: "CKD" },
  { id: "malignancy", label: "悪性腫瘍" },
  { id: "transfusion", label: "大量輸血" },
];

export const management = {
  high: ["脱水・循環血液量、腎機能、尿量を評価", "心電図を確認", "Ca、Alb、P、Mg、Crを再確認", "intact PTHを早期に測定", "Ca・VitD・サイアザイド・リチウムなどの薬剤歴を確認", "重症例では輸液を含む緊急治療と専門科相談を検討"],
  low: ["症状と心電図を確認", "イオン化Ca、Mg、P、腎機能を確認", "intact PTHと25(OH)Dを確認", "大量輸血、膵炎、薬剤、手術後を確認", "症候性または高度低Caでは静注Caを含む緊急治療を検討", "Ca静注時は心電図監視と再検を行う"],
  normal: ["症状・所見と施設基準値を再確認", "酸塩基異常や大量輸血が疑われる場合はイオン化Caを確認", "症状が続く場合は他の電解質異常を含めて評価"],
};

export const tests: Record<"high" | "low", { priority: TestItem[]; additional: TestItem[] }> = {
  high: {
    priority: [
      { name: "intact PTH", reason: "PTH依存性か非依存性かを分ける入口" },
      { name: "P・Mg", reason: "関連する電解質異常を確認" },
      { name: "Cr／eGFR", reason: "腎機能と治療リスクを評価" },
      { name: "ECG", reason: "伝導・再分極異常を確認" },
    ],
    additional: [
      { name: "PTHrP", reason: "悪性腫瘍関連を検討" },
      { name: "25(OH)D・1,25(OH)2D", reason: "ビタミンD関連を評価" },
      { name: "尿Ca・尿Ca／Cr・FeCa", reason: "尿中Ca排泄を評価" },
      { name: "ALP・TSH・悪性腫瘍検索", reason: "臨床背景に応じて追加" },
    ],
  },
  low: {
    priority: [
      { name: "イオン化Ca", reason: "生理活性のあるCaを直接確認" },
      { name: "Mg・P", reason: "PTH作用障害と原因鑑別に重要" },
      { name: "Cr／eGFR", reason: "腎機能との関連を評価" },
      { name: "intact PTH・ECG", reason: "原因分類と緊急性を評価" },
    ],
    additional: [
      { name: "25(OH)D・1,25(OH)2D", reason: "ビタミンD代謝を評価" },
      { name: "ALP", reason: "骨代謝の手がかり" },
      { name: "尿Ca・尿Ca／Cr", reason: "尿中Ca排泄を評価" },
      { name: "膵炎評価・手術歴・薬剤歴", reason: "臨床背景に応じて確認" },
    ],
  },
};
