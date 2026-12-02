import Link from "next/link";
import { notFound } from "next/navigation";
import { mechanisms } from "@/data/atlasMechanisms";
import { MechanismPlayer } from "../MechanismPlayer";
import styles from "../../atlas.module.css";

export function generateStaticParams() {
  return Object.keys(mechanisms).map(mechanism => ({ mechanism }));
}

export default async function MechanismPage({ params }: { params: Promise<{ mechanism: string }> }) {
  const { mechanism } = await params;
  if (!Object.hasOwn(mechanisms, mechanism)) notFound();
  const [title, topic, stages] = mechanisms[mechanism];
  return <main className={styles.shell}>
    <nav className={styles.pager}><Link href="/atlas/theater">← シアター目次</Link><Link href={`/atlas/${topic}`}>解説・出典へ →</Link></nav>
    <p className={styles.kicker}>病態アニメーションシアター</p>
    <h1>{title}</h1>
    <MechanismPlayer stages={stages} ecg={mechanism === "ecg"} />
    <p>矢印は読み順、動く点は物質移動のイメージです。直接作用と間接作用は字幕を確認してください。</p>
  </main>;
}
