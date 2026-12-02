import Link from "next/link";
import { atlases } from "@/data/atlas";
import styles from "./atlas.module.css";

export default function AtlasIndex() {
  return <main className={styles.shell}>
    <Link href="/">← Ca診断支援</Link>
    <h1>Ca・Pアトラス</h1>
    <p>代謝と検査値をつなげて学ぶ、成人診療のための図解資料。</p>
    <p><Link href="/atlas/theater">病態アニメーションシアター →</Link></p>
    <div className={styles.index}>
      {atlases.map(atlas => <section key={atlas.id} className={styles.card}>
        <h2>{atlas.title}アトラス</h2>
        <ol>{atlas.topics.map(topic => <li key={topic.id}>
          <Link href={`/atlas/${atlas.id}/${topic.id}`}>{topic.title}</Link>
        </li>)}</ol>
      </section>)}
    </div>
  </main>;
}
