import Link from "next/link";
import { notFound } from "next/navigation";
import { atlases } from "@/data/atlas";
import { atlasCategories } from "@/data/atlasNavigation";
import styles from "../../explore.module.css";

export function generateStaticParams() { return atlasCategories.map(category => ({ category: category.id })); }

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category: id } = await params;
  const category = atlasCategories.find(item => item.id === id);
  if (!category) notFound();
  const topics = atlases.flatMap(atlas => atlas.topics.map(topic => ({ path: `${atlas.id}/${topic.id}`, title: topic.title })));
  return <main className={styles.canvas}><div className={styles.shell}>
    <Link href="/atlas" className={styles.back}>← Ca・Pアトラス</Link>
    <header className={styles.heading}><p className={styles.eyebrow}>{category.symbol} / EXPLORE</p><h1>{category.title}</h1><p>{category.question}</p></header>
    <div className={styles.pathway}><p className={styles.intro}>{category.intro}</p></div>
    <div className={styles.branches}>{category.branches.map(branch => <section className={styles.branch} key={branch.title}><h2>{branch.title}</h2><p>{branch.text}</p><div className={styles.topicLinks}>{branch.paths.map(path => <Link href={`/atlas/${path}`} key={path}>{topics.find(topic => topic.path === path)?.title} →</Link>)}</div></section>)}</div>
    <div className={styles.tableWrap}><table><caption>見分けるための視点</caption><thead><tr><th scope="col">起点</th><th scope="col">考えること</th><th scope="col">次に重ねる情報</th></tr></thead><tbody>{category.comparison.map(row => <tr key={row[0]}>{row.map((cell,index) => index === 0 ? <th scope="row" key={index}>{cell}</th> : <td key={index}>{cell}</td>)}</tr>)}</tbody></table></div>
    <p className={styles.warning}>学習用の整理です。混合病態・CKD・治療中は典型像から外れます。症候性・急性重症例では原因の確定を待たず緊急評価が必要です。</p>
    <nav className={styles.related} aria-label="関連する図解"><Link href="/atlas/world">臓器のつながりを統合マップで見る →</Link><Link href={`/atlas/theater/${category.chapter}`}>関連する病態アニメーション →</Link><Link href="/atlas/theater">既存10章から選ぶ →</Link></nav>
  </div></main>;
}
