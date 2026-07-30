const pearls = [
  "Alb低値では補正Caを確認する",
  "酸塩基異常や大量輸血ではイオン化Caを優先する",
  "低CaではMg低下によるPTH分泌・作用障害を見逃さない",
  "高Caでは多尿と脱水が高Caをさらに増悪させる",
  "高Caの心電図変化は単純なQT短縮だけでは目立たないことがある",
  "ビタミンD欠乏の評価は通常25(OH)Dを用いる",
  "高Caの原因診断はPTH依存性か非依存性かの分類が入口",
  "低Caの原因診断ではP、Mg、PTH、腎機能が重要",
];
export function ClinicalPearls() {
  return <section className="section pearls"><p className="eyebrow">CLINICAL PEARL</p><h2>評価の前に押さえるポイント</h2><div className="pearl-grid">{pearls.map((pearl, i) => <p key={pearl}><span>{String(i + 1).padStart(2, "0")}</span>{pearl}</p>)}</div>
    <details className="clinical-pearl-details"><summary>詳細な心電図Pearl：Q-aTc</summary><p>通常のQT短縮が明瞭でない高Caでは、QRS開始からT波頂点までの補正時間であるQ-aTcが参考となる場合があります。</p><p>古い小規模な後ろ向き観察研究ではQ-aTc 270 ms以下が高Caと関連しましたが、標準的な単独診断基準ではありません。他のQT短縮要因を除外し、血清Ca・イオン化Caを確認してください。</p></details>
  </section>;
}
