export function AppHeader() {
  return (
    <header className="app-header">
      <a href="#" className="brand">
        <span className="brand-mark">DI</span>
        <span>Dr. Ito Medical Apps<small>MEDICAL HUB · EMERGENCY SERIES</small></span>
      </a>
      <nav className="header-nav" aria-label="ページ内ナビゲーション">
        <a href="#case-input">症例入力</a>
        <a href="#differential-diagnosis">鑑別診断</a>
        <a href="#urgent-treatment">緊急対応・治療</a>
        <a href="#treatment-guide">詳細ガイド</a>
      </nav>
    </header>
  );
}
