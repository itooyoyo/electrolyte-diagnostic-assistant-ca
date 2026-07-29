export function AppHeader() {
  return (
    <header className="app-header">
      <a href="#" className="brand">
        <span className="brand-mark">DI</span>
        <span>Dr. Ito Medical Apps<small>MEDICAL HUB · EMERGENCY SERIES</small></span>
      </a>
      <nav className="header-nav" aria-label="ページ内ナビゲーション">
        <a href="#about">About</a>
        <a href="#step1">Start</a>
        <a href="#clinical-workflow">Workflow</a>
        <a href="#disclaimer">ご利用前に</a>
      </nav>
    </header>
  );
}
