export function AppHeader() {
  return (
    <header className="app-header">
      <a href="#" className="brand">
        <span className="brand-mark">DI</span>
        <span>Dr. Ito Medical Apps<small>MEDICAL HUB · EMERGENCY SERIES</small></span>
      </a>
      <nav className="header-nav" aria-label="ページ内ナビゲーション">
        <a href="#initial-response">Red Flag／緊急対応</a>
        <a href="#differential-diagnosis">鑑別診断</a>
        <a href="#cause-treatment">原因別治療方針</a>
        <a href="#specialist-treatment-details">薬剤・手術詳細</a>
      </nav>
    </header>
  );
}
