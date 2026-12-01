"use client";

import { useEffect, useRef, useState } from "react";
import type { Scene } from "@/data/atlasDiagrams";
import styles from "./atlas.module.css";

const shapes = {
  gland: "M28 31C8 10 4 40 13 54C19 65 29 52 32 44C35 52 45 65 51 54C60 40 56 10 36 31Z",
  kidney: "M43 8C64 17 60 52 42 60C28 67 24 54 34 43C46 29 17 35 21 21C23 13 34 6 43 8Z",
  bone: "M14 16C3 6 15 0 22 8C28 1 38 11 30 20L47 39C57 31 64 43 57 49C62 59 51 63 45 54C36 61 31 50 38 44L20 25C10 32 4 21 14 16Z",
  gut: "M16 14H43Q54 14 54 24V51Q54 57 48 57H40V30H27V53H13V25Q13 14 16 14Z",
  receptor: "M6 38H58V49H6ZM20 19L30 31L41 19L46 23L35 37V56H26V37L15 23Z",
  cell: "M12 14C29 1 56 10 58 32C61 52 43 62 23 56C7 51 1 27 12 14ZM25 30A9 9 0 1 0 43 30A9 9 0 1 0 25 30Z",
  vessel: "M4 16Q32 7 60 16V47Q32 38 4 47ZM4 26Q32 17 60 26V36Q32 27 4 36Z",
};

export function AtlasDiagram({ scenes }: { scenes: Scene[] }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const figure = useRef<HTMLElement>(null);
  const [, from, to, caption, fromIcon, toIcon] = scenes[active];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { setReduced(motion.matches); if (motion.matches) setPlaying(false); };
    sync();
    motion.addEventListener("change", sync);
    const stopWhenHidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", stopWhenHidden);
    const observer = new IntersectionObserver(([item]) => {
      if (!item.isIntersecting) setPlaying(false);
    });
    if (figure.current) observer.observe(figure.current);
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", stopWhenHidden);
      observer.disconnect();
    };
  }, []);

  return <figure ref={figure} className={styles.diagram}>
    {scenes.length > 1 && <div className={styles.pager} role="group" aria-label="図解の比較">
      {scenes.map(([label], index) => <button key={label} type="button" className={styles.motion}
        aria-pressed={active === index} onClick={() => { setActive(index); setPlaying(false); }}>{label}</button>)}
    </div>}
    <svg viewBox="0 0 360 124" role="img" aria-label={`${from}から${to}へ。${caption}`}>
      <rect width="360" height="124" rx="12" fill="#122e45" />
      <g fill="#2a6a85" stroke="#99e7ff" strokeWidth="2" fillRule="evenodd">
        <path d={shapes[fromIcon]} transform="translate(54 14)" />
        <path d={shapes[toIcon]} transform="translate(242 14)" />
      </g>
      <path d="M132 46H226l-9-7m9 7-9 7" fill="none" stroke="#99e7ff" strokeWidth="2" />
      <circle cx="132" cy="46" r="5" fill="#facc74" className={playing && !reduced ? styles.particle : undefined} />
      <g fill="#eff8ff" textAnchor="middle" fontSize="15">
        <text x="86" y="102">{from}</text>
        <text x="274" y="102">{to}</text>
      </g>
    </svg>
    <figcaption aria-live="polite">{caption}</figcaption>
    {!reduced && <button className={styles.motion} type="button" onClick={() => setPlaying(value => !value)}>
      {playing ? "アニメーションを停止" : "アニメーションを再生"}
    </button>}
  </figure>;
}
