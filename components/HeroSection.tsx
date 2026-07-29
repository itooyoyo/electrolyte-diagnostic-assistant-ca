import { CalciumNavigatorCharacter } from "./CalciumNavigatorCharacter";

export function HeroSection() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">MEDICAL HUB · EMERGENCY SERIES</p>
        <h1>電解質異常診断支援 <span>Ca</span></h1>
        <p className="subtitle">Calcium Disorder Navigator</p>
        <p className="lead">研修医から専門医まで、補正Ca・症状・緊急度を30秒で整理する初期対応ナビゲーター。</p>
        <div className="hero-actions">
          <a className="primary-button" href="#step1">初期評価を開始 <span>↓</span></a>
          <span className="privacy-note">ブラウザ内処理 · 保存・送信なし</span>
        </div>
      </div>
      <div className="hero-guide">
        <div className="analysis-hud" aria-hidden="true">
          <span className="hud-ring hud-ring-outer" />
          <span className="hud-ring hud-ring-inner" />
          <span className="hud-scan" />
          <span className="hud-label">ION ANALYSIS</span>
          <span className="hud-ion hud-ion-one">Ca²⁺</span>
          <span className="hud-ion hud-ion-two">Ca²⁺</span>
          <span className="hud-data">98.7%</span>
        </div>
        <div className="speech"><strong>診療ガイド</strong><span>補正Ca、症状、Red Flagの順に確認しましょう。</span></div>
        <CalciumNavigatorCharacter />
      </div>
    </section>
  );
}
