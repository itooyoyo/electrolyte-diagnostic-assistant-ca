import Link from "next/link";
import { linksForDiagnosis } from "@/data/diagnosisAtlasLinks";
import styles from "./DiagnosisAtlasLinks.module.css";

export function DiagnosisAtlasLinks({ id }: { id: string }) {
  const links = linksForDiagnosis(id);
  if (!links.length) return null;
  return <aside className={styles.links} aria-label="診断候補に関連する学習用解説">
    <p>候補を理解するための解説（確定診断を示すものではありません）</p>
    <ul>{links.map(link => <li key={link.path}><Link href={`/atlas/${link.path}`}>{link.label} →</Link></li>)}</ul>
  </aside>;
}
