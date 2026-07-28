import { CalciumNavigatorCharacter } from "./CalciumNavigatorCharacter";

export function HeroSection() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">MEDICAL HUB / ELECTROLYTES</p>
        <h1>電解質異常診断支援 <span>Ca</span></h1>
        <p className="subtitle">Calcium Disorder Navigator</p>
        <p className="lead">補正Caと臨床所見から、緊急度と次の一手を短時間で整理します。</p>
        <a className="primary-button" href="#step1">評価を開始する <span>↓</span></a>
      </div>
      <div className="hero-guide">
        <div className="speech">まず、補正Caと症状から<br />緊急度を確認しましょう。</div>
        <CalciumNavigatorCharacter />
      </div>
    </section>
  );
}
