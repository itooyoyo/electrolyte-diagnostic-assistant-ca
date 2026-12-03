"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AtlasNavigation.module.css";

export function AtlasNavigation() {
  const pathname = usePathname();
  return <header className={styles.header}>
    <Link href="/atlas" className={styles.brand}>Ca・Pアトラス</Link>
    <nav aria-label="共通ナビゲーション">
      <Link href="/atlas" aria-current={pathname.startsWith("/atlas") ? "page" : undefined}>アトラス</Link>
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Ca診断支援</Link>
    </nav>
  </header>;
}
