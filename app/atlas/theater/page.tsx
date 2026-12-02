import Link from "next/link";
import { mechanisms } from "@/data/atlasMechanisms";
import styles from "../atlas.module.css";

export default function Theater() {
  return <main className={styles.shell}>
    <Link href="/atlas">← アトラス目次</Link>
    <h1>病態アニメーションシアター</h1>
    <p>臓器から検査値まで、基準となる状態と病態を段階ごとに比較します。</p>
    <ol className={styles.index}>{Object.entries(mechanisms).map(([slug, [title, , stages]]) =>
      <li className={styles.card} key={slug}><Link href={`/atlas/theater/${slug}`}>{title}</Link> · {stages.length}段階</li>)}</ol>
  </main>;
}
