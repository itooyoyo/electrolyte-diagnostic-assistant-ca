import Link from "next/link";
import { notFound } from "next/navigation";
import { atlases, sources } from "@/data/atlas";
import { atlasAdditionalSources, atlasSupplement, atlasWarnings } from "@/data/atlasSupplement";
import { mechanisms, relatedMechanisms } from "@/data/atlasMechanisms";
import { specialistNotes, specialistSources } from "@/data/atlasSpecialist";
import { atlasKeyPoints } from "@/data/atlasKeyPoints";
import styles from "../../atlas.module.css";

export function generateStaticParams() {
  return atlases.flatMap(atlas => atlas.topics.map(topic => ({ group: atlas.id, topic: topic.id })));
}

const patterns = [
  ["高値", "低値傾向", "非抑制", "PHPT・FHH", "尿Ca、家族歴、腎機能"],
  ["低値", "高値傾向", "低値／不適切正常", "副甲状腺機能低下症", "Mg、術後歴"],
  ["正常域のことが多い", "低値", "さまざま", "腎性リン喪失", "TmP/GFR、薬剤歴"],
  ["さまざま", "進行期に高値", "高値傾向", "CKD-MBD", "eGFR、Ca・P・PTHの推移"],
];

export default async function AtlasTopic({ params }: { params: Promise<{ group: string; topic: string }> }) {
  const { group, topic } = await params;
  const atlas = atlases.find(item => item.id === group);
  if (!atlas) notFound();
  const index = atlas.topics.findIndex(item => item.id === topic);
  const entry = atlas.topics[index];
  if (!entry) notFound();
  const key = `${group}/${topic}`;
  const supplement = atlasSupplement[key];
  const chapterLinks = relatedMechanisms[key];
  const [mechanism, pitfall] = specialistNotes[key];
  const warning = atlasWarnings[key];
  const previous = atlas.topics[index - 1];
  const next = atlas.topics[index + 1];
  return <main className={styles.shell}>
    <nav aria-label="アトラスへの移動"><Link href="/atlas">← アトラス目次</Link></nav>
    <p className={styles.kicker}>{atlas.title}アトラス · {index + 1}/{atlas.topics.length}</p>
    <h1>{entry.title}</h1>
    <section className={styles.card} aria-label="要点">
      <ul>{atlasKeyPoints[key].map(point => <li key={point}>{point}</li>)}</ul>
      {warning && <p className={styles.warning}><strong>重要：</strong>{warning}</p>}
      <p><strong>病態・解釈：</strong>{mechanism}</p>
      <p className={styles.labNote}><strong>Pitfall：</strong>{pitfall}</p>
      {chapterLinks && <ul aria-label="関連する病態アニメーション">
        {chapterLinks.map(id => <li key={id}><Link href={`/atlas/theater/${id}`}>{mechanisms[id][0]}を図で確認 →</Link></li>)}
      </ul>}
      {key === "ca/fhh" && <div className={styles.table} tabIndex={0} role="region" aria-label="Ca感知の鑑別表">
        <table><caption>PTH非抑制の高Caを比較</caption>
          <thead><tr><th scope="col">病態</th><th scope="col">手掛かり</th><th scope="col">尿Ca</th></tr></thead>
          <tbody><tr><th scope="row">PHPT</th><td>PTHの不適切非抑制</td><td>低値〜高値</td></tr>
            <tr><th scope="row">FHH</th><td>家族歴・長期の高Ca</td><td>低値傾向</td></tr>
            <tr><th scope="row">AHH</th><td>後天性・CaSR自己抗体（稀）</td><td>低値傾向</td></tr></tbody>
        </table>
      </div>}
      {group === "combined" && topic === "patterns" && <div className={styles.table} tabIndex={0} role="region" aria-label="検査値の比較表（横にスクロール可能）">
        <table><caption>典型的な組み合わせ</caption><thead><tr>{["Ca", "P", "PTH", "候補", "次の確認"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{patterns.map(row => <tr key={row[3]}>{row.map((value, column) => <td key={column}>{value}</td>)}</tr>)}</tbody>
        </table>
      </div>}
      <details><summary>補足・注意点</summary>
        {supplement ? <><p>{supplement.slice(0, 2).join(" ")}</p><p>{supplement[2]}</p></>
          : <><p>{entry.summary}</p><p>{entry.detail}</p></>}
      </details>
    </section>
    <details className={styles.card}><summary>出典と適用範囲</summary>
      <ul>{[...new Map([...entry.refs.map(ref => sources[ref]), ...(atlasAdditionalSources[key] ?? []), ...(specialistSources[key] ?? [])]
        .map(([label, url]) => [url, label]))].map(([url, label]) =>
        <li key={url}><a href={url}>{label}</a></li>)}</ul>
      <p>成人の教育資料。対象集団や施設手順に合わせて原典を確認してください。</p>
    </details>
    <nav className={styles.pager} aria-label="前後のテーマ">
      {previous && <Link href={`/atlas/${group}/${previous.id}`}>← {previous.title}</Link>}
      {next && <Link href={`/atlas/${group}/${next.id}`}>{next.title} →</Link>}
    </nav>
  </main>;
}
