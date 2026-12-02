export const atlasCategories = [
  { id: "high-ca", title: "高Ca血症", symbol: "Ca ↑", question: "PTHは、抑えられている？", intro: "Caが高いとき、PTHが抑制されるのが通常の応答です。この関係から原因を分けます。", branches: [
    { title: "PTHが抑制されない", text: "PHPT・FHHなどを考える。尿Caだけで確定せず、家族歴・薬剤・腎機能を重ねる。", paths: ["ca/high", "ca/phpt", "ca/fhh"] },
    { title: "PTHが抑制される", text: "PTHrP、骨病変、腎外の活性型VitD産生、薬剤の関与を調べる。", paths: ["ca/malignancy", "ca/granuloma", "ca/drugs"] },
    { title: "腎臓への影響も追う", text: "高Ca → 尿濃縮障害 → 多尿・脱水。腎機能と体液量を併せて評価する。", paths: ["ca/polyuria"] }
  ], comparison: [["PTH非抑制", "PHPT・FHHなど", "尿Ca・家族歴・腎機能"], ["PTH抑制", "悪性腫瘍・VitD関連など", "病歴・薬剤・機序に応じた検査"]], chapter: "avp" },
  { id: "low-ca", title: "低Ca血症", symbol: "Ca ↓", question: "PTHは応答できている？", intro: "低CaではPTH上昇が期待されます。分泌と作用、Mg、骨への取り込みを分けて考えます。", branches: [
    { title: "PTHが低い／不適切に正常", text: "術後歴とMgを確認。著しいMg欠乏はPTH分泌・作用の両方を損なう。", paths: ["ca/low", "ca/hypopara", "combined/magnesium"] },
    { title: "骨・VitD・症候を重ねる", text: "骨への取り込み増加やVitD関連を確認。心電図が典型的でなくても低Caは除外できない。", paths: ["ca/hungry-bone", "combined/vitamin-d", "ca/ecg"] }
  ], comparison: [["副甲状腺機能低下", "PTH低値／不適切正常", "Mg・手術歴"], ["Hungry bone", "骨へのCa・P取り込み", "術後経過・P・ALP"]], chapter: "bone" },
  { id: "low-p", title: "低P血症", symbol: "P ↓", question: "リンは、どこへ消えた？", intro: "腎からの喪失、摂取・吸収低下、細胞内への移動。まず腎がリンを保持しているかを確かめます。", branches: [
    { title: "腎から失う", text: "対応する採血・採尿で評価。FGF23依存性と近位尿細管障害を分ける。", paths: ["p/low", "p/transport", "p/fgf23", "p/tio", "p/fanconi", "p/iron"] },
    { title: "細胞内へ移る／取り込みが足りない", text: "栄養再開とP・K・Mgの推移を確認。血清Pは総体内量そのものではない。", paths: ["p/refeeding", "p/metabolism"] }
  ], comparison: [["腎性喪失", "低Pでも尿中へ喪失", "TmP/GFR・薬剤・FGF23"], ["細胞内移動", "栄養再開など", "P・K・Mgと時間経過"]], chapter: "phosphate" },
  { id: "high-p", title: "高P血症", symbol: "P ↑", question: "排泄低下？ それとも負荷？", intro: "腎機能、外からの負荷、細胞崩壊を区別します。CKDではCa・P・PTHの推移を一緒に読みます。", branches: [
    { title: "排泄と負荷のバランス", text: "急変では細胞崩壊や検体の影響も確認。Ca・K・腎機能を併読する。", paths: ["p/high", "p/metabolism"] },
    { title: "慢性の骨・血管への影響", text: "CKD-MBDを単一のP値だけで判断しない。病期と治療経過を重ねる。", paths: ["combined/ckd-mbd", "combined/fgf23"] }
  ], comparison: [["腎排泄低下", "腎機能・病期", "Ca・P・PTHの推移"], ["急なP負荷／細胞崩壊", "病歴・時間経過", "Ca・K・腎機能"]], chapter: "calcification" },
  { id: "diagnostics", title: "検査・鑑別", symbol: "Ca × P", question: "数字を、病態につなぐ。", intro: "単独の検査値ではなく、Ca・Pに対してホルモンと腎臓がどう応答しているかを読みます。", branches: [
    { title: "まず測定値の意味を確かめる", text: "総Ca・iCa・補正Caを区別。25(OH)Dと1,25(OH)₂Dも互いの代用にはならない。", paths: ["ca/ionized", "ca/metabolism", "combined/vitamin-d"] },
    { title: "ホルモンと尿から分岐する", text: "PTH・FGF23と腎機能を併読。CCCR、TRP、FEPO₄、TmP/GFRの限界も確認する。", paths: ["combined/pth", "combined/fgf23", "combined/patterns", "ca/fhh", "p/transport"] }
  ], comparison: [["Caの評価", "総Ca／iCa／補正Ca", "pH・Alb・病態との不一致"], ["腎のP保持", "対応する採血・採尿", "食事・時刻・腎機能"]], chapter: "casr" },
  { id: "management", title: "治療と管理", symbol: "＋ ↔", question: "補う前に、確かめる。", intro: "原因、症候、重症度、腎機能を確認し、補充とモニタリングを組み合わせます。", branches: [
    { title: "Ca・P補充と安全性", text: "症候性高度低Caは緊急評価。静注Pは低Caを悪化させうるため、低Ca併存時は避ける。", paths: ["ca/treatment", "p/treatment"] },
    { title: "経過を追って調整する", text: "慢性管理では尿Ca・腎機能も確認。栄養再開時はPだけでなくK・Mg・体液量を追う。", paths: ["ca/hypopara", "combined/ckd-mbd", "p/refeeding"] }
  ], comparison: [["Ca補充", "症候・心電図・原因", "尿Ca・腎機能も確認"], ["P補充", "重症度・Ca・K・腎機能", "経路・施設手順を確認"]], chapter: "refeeding" }
] as const;

export function categoryForTopic(path: string) {
  return atlasCategories.find(category => category.branches.some(branch => (branch.paths as readonly string[]).includes(path)));
}
