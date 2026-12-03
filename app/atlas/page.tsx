import Link from "next/link";
import { atlasCategories } from "@/data/atlasNavigation";
import styles from "./explore.module.css";

function WorldPreview() {
  return <svg viewBox="0 0 480 270" role="img" aria-label="副甲状腺・骨・腎臓・腸管を血液がつなぐ統合マップの入口">
    <path d="M240 69V103M155 142H105M325 142H375M240 180V215" stroke="#7899a5" strokeWidth="3" fill="none"/>
    <rect x="175" y="14" width="130" height="54" rx="24" fill="#f2e7f5"/><text x="240" y="48" textAnchor="middle" fontSize="19" fill="#674374">副甲状腺</text>
    <rect x="10" y="114" width="95" height="64" rx="22" fill="#f8edcf"/><text x="57" y="154" textAnchor="middle" fontSize="21" fill="#715720">骨</text>
    <rect x="375" y="114" width="95" height="64" rx="22" fill="#e2eef8"/><text x="422" y="154" textAnchor="middle" fontSize="21" fill="#34617d">腎臓</text>
    <rect x="178" y="215" width="124" height="49" rx="22" fill="#e8f2e5"/><text x="240" y="247" textAnchor="middle" fontSize="20" fill="#426738">腸管</text>
    <rect x="155" y="104" width="170" height="76" rx="30" fill="#fff0ed" stroke="#d8aca4"/><text x="240" y="131" textAnchor="middle" fontSize="14" fill="#81554c">血液を介してつながる</text>
    <circle cx="204" cy="154" r="15" fill="#b64e28"/><text x="204" y="159" textAnchor="middle" fontSize="13" fill="white">Ca</text><rect x="238" y="139" width="30" height="30" rx="5" fill="#276ea5"/><text x="253" y="159" textAnchor="middle" fontSize="14" fill="white">P</text>
  </svg>;
}

export default function AtlasIndex() {
  return <main className={styles.canvas}><div className={styles.shell}>
    <header className={styles.heading}><p className={styles.eyebrow}>CALCIUM & PHOSPHATE ATLAS</p><h1>Ca・Pアトラス</h1><p>なぜ、この検査値になるのか。臓器のつながりから見つける。</p></header>
    <Link href="/" className={styles.diagnosis}><div><span className={styles.eyebrow}>CALCIUM ASSESSMENT</span><h2>Ca異常診断支援</h2><p>Ca・症状・緊急度を確認し、診断候補と初期対応を整理する。</p></div><span className={styles.pill}>診断支援を開く →</span></Link>
    <nav aria-label="アトラスの7つの入口">
      <Link href="/atlas/world" className={styles.world} data-atlas-entry="world"><div><span className={styles.eyebrow}>EXPLORE THE CONNECTIONS</span><h2>Ca・P代謝の世界</h2><p>Ca・P・PTH・活性型VitD・FGF23。<br/>同じ地図で、調節のしくみと病態の違いを探る。</p><span className={styles.pill}>統合病態マップを開く →</span></div><WorldPreview/></Link>
      <h2 className={styles.sectionTitle}>気になる変化から、ひとつ選ぶ</h2>
      <div className={styles.grid}>{atlasCategories.map(category => <Link key={category.id} href={`/atlas/explore/${category.id}`} className={styles.card} data-atlas-entry={category.id}><span className={styles.symbol} aria-hidden="true">{category.symbol}</span><div><h3>{category.title}</h3><p>{category.question}</p></div></Link>)}</div>
    </nav>
    <p className={styles.footnote}>成人診療の学習用。各入口から専門解説・比較表・出典へ進めます。</p>
  </div></main>;
}
