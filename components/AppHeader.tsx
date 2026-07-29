export function AppHeader() {
  return (
    <header className="app-header">
      <a href="#" className="brand">
        <span className="brand-mark">DI</span>
        <span>Dr. Ito Medical Apps<small>MEDICAL HUB · EMERGENCY SERIES</small></span>
      </a>
      <nav className="header-nav" aria-label="ページ内ナビゲーション">
        <a href="#case-input">Ca異常の確認</a>
        <a href="#differential-diagnosis">鑑別診断</a>
        <a href="#initial-response">初期対応</a>
        <a href="#cause-treatment">原因別治療</a>
      </nav>
    </header>
  );
}
