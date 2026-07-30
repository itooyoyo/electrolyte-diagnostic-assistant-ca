export interface SymptomGroup {
  title: string;
  items: { id: string; label: string }[];
}

export const commonRedFlags = [
  { id: "consciousness", label: "意識障害" },
  { id: "seizure", label: "けいれん" },
  { id: "severeArrhythmia", label: "重篤な不整脈" },
  { id: "shock", label: "循環不全／低血圧" },
  { id: "laryngospasm", label: "喉頭痙攣" },
  { id: "respiratoryDistress", label: "呼吸障害" },
  { id: "oliguriaAnuria", label: "乏尿／無尿" },
  { id: "rapidWorsening", label: "急速な症状悪化" },
] as const;

export const hypercalcemiaSymptomGroups: SymptomGroup[] = [
  { title: "腎・体液", items: [["thirst", "口渇"], ["polyuria", "多尿"], ["dehydration", "脱水"], ["oliguria", "乏尿"], ["renalWorsening", "腎機能悪化"], ["nephrolithiasis", "腎結石歴"]].map(([id, label]) => ({ id, label })) },
  { title: "消化器", items: [["poorAppetite", "食欲低下"], ["nausea", "悪心"], ["vomiting", "嘔吐"], ["constipation", "便秘"], ["abdominalPain", "腹痛"], ["dyspepsia", "消化不良"]].map(([id, label]) => ({ id, label })) },
  { title: "神経・筋", items: [["fatigue", "倦怠感"], ["weakness", "筋力低下"], ["somnolence", "傾眠"], ["confusion", "せん妄／混乱"]].map(([id, label]) => ({ id, label })) },
  { title: "循環器・心電図", items: [["palpitations", "動悸"], ["bradycardia", "徐脈"], ["arrhythmia", "不整脈"], ["qtShort", "QT短縮"], ["stShort", "ST部分短縮"], ["avBlock", "房室伝導障害"], ["digitalis", "ジギタリス使用"]].map(([id, label]) => ({ id, label })) },
  { title: "その他", items: [["weightLoss", "体重減少"], ["bonePain", "骨痛"], ["pathologicFracture", "病的骨折"]].map(([id, label]) => ({ id, label })) },
];

export const hypocalcemiaSymptomGroups: SymptomGroup[] = [
  { title: "軽度の神経筋症状", items: [["perioralNumbness", "口周囲のしびれ"], ["distalNumbness", "手指・足趾のしびれ"], ["muscleCramps", "筋けいれん"], ["legCramps", "こむら返り"]].map(([id, label]) => ({ id, label })) },
  { title: "テタニー・重症神経筋症状", items: [["carpopedalSpasm", "手足の硬直"], ["obstetricHand", "助産婦手位"], ["tetany", "テタニー"], ["bronchospasm", "気管支痙攣"]].map(([id, label]) => ({ id, label })) },
  { title: "身体所見", items: [["chvostek", "Chvostek徴候"], ["trousseau", "Trousseau徴候"]].map(([id, label]) => ({ id, label })) },
  { title: "循環器・心電図", items: [["qtLong", "QT延長"], ["arrhythmia", "不整脈"], ["hypotension", "低血圧"], ["heartFailure", "心不全／心収縮力低下"], ["tWaveChange", "重症例でのT波変化"], ["digitalis", "ジギタリス使用中／心機能低下"]].map(([id, label]) => ({ id, label })) },
];

export const symptomLabelMap = new Map(
  [{ id: "noSymptoms", label: "症状なし" }, ...commonRedFlags, ...hypercalcemiaSymptomGroups.flatMap((group) => group.items), ...hypocalcemiaSymptomGroups.flatMap((group) => group.items)]
    .map((item) => [item.id, item.label]),
);
