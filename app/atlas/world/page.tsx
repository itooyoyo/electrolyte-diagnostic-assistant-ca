import Link from 'next/link';
import WorldMap from './WorldMap';
import styles from './world.module.css';
export default function WorldPage(){return <main className={styles.page}><div className={styles.shell}><Link href="/atlas">← アトラス</Link><p className={styles.eyebrow}>CONNECT THE PHYSIOLOGY</p><h1>Ca・P代謝の世界</h1><p className={styles.lead}>ひとつの変化が、臓器をつなぐ。状態を選び、物質の行き先を追ってみましょう。</p><WorldMap /></div></main>}
