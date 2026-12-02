"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { MechanismStage } from "@/data/atlasMechanisms";
import styles from "../atlas.module.css";

function glyph(label: string) {
  if (/上行脚|集合管|尿細管/.test(label)) return "M-15-2V18Q-15 29-3 29H4Q16 29 16 18V-2H10V17Q10 23 4 23H-3Q-9 23-9 17V-2Z";
  if (/CaSR|VDR|NaPi|ROMK|AQP2|FGFR|PiT|NKCC|受容/.test(label)) return "M-15 4L0 15L15 4L17 9L4 20V28H-4V20L-17 9Z";
  if (/腎|髄質/.test(label)) return "M2 1C18 6 17 24 5 28C-4 30-5 20 2 14C10 6-6 10-7 5C-8 1-4-1 2 1Z";
  if (/骨|RANK/.test(label)) return "M-12 6Q-19-1-12-3Q-6-5-3 1L8 13Q15 7 18 13Q21 18 16 20Q14 27 8 24L-7 10Q-16 15-12 6Z";
  if (/腸/.test(label)) return "M-16 1H13Q18 1 18 8V24H11V8H4V24H-3V8H-10V24H-17V8Z";
  if (/血中|血液|尿腔|循環/.test(label)) return "M0-3C-5 5-12 12-12 18A12 12 0 1 0 12 18C12 12 5 5 0-3Z";
  return "M-17 12C-17 0 0-7 12 0C26 8 15 27 3 28C-7 30-17 23-17 12ZM-5 12A6 6 0 1 0 7 12A6 6 0 1 0-5 12Z";
}

const kindLabel = { 基準: "基準・比較", 促進: "＋ 促進", 抑制: "⊣ 抑制", 移動: "→ 物質移動", "促進・抑制": "＋／⊣ 複合作用" };

export function MechanismPlayer({ stages, ecg }: { stages: MechanismStage[]; ecg: boolean }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const field = useRef<HTMLElement>(null);
  const id = useId();
  const [label, encodedNodes, mechanism, labs, kind] = stages[step];
  const nodes = encodedNodes.split("｜");

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() { setReduced(media.matches); if (media.matches) setPlaying(false); }
    sync();
    media.addEventListener("change", sync);
    const hidden = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener("visibilitychange", hidden);
    const observer = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) setPlaying(false); });
    if (field.current) observer.observe(field.current);
    return () => {
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", hidden);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!playing || reduced) return;
    const timer = window.setTimeout(() => {
      if (step + 1 < stages.length) setStep(step + 1);
      else setPlaying(false);
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [playing, reduced, step, stages.length]);

  function select(index: number) {
    setStep(index);
    setPlaying(false);
  }

  const plateau = [145, 112, 185][step] ?? 145;
  const startT = plateau + 24;
  return <section ref={field} className={styles.card} aria-label="病態の段階表示">
    <div className={styles.chapterSteps} aria-label="比較する状態" role="group">
      {stages.map(([name], index) => <button type="button" className={styles.motion} key={name}
        aria-pressed={step === index} onClick={() => select(index)}>{index + 1}. {name}</button>)}
    </div>
    <h2>{label}</h2>
    <p className={styles.mechanismTag}>{kindLabel[kind]} · 模式図</p>
    {ecg ? <svg className={styles.mechanismSvg} viewBox="0 0 320 156" role="img" aria-label={`心室筋第2相とST区間の模式波形。状態：${label}`}>
      <text x="12" y="18">心室筋活動電位</text><text x="12" y="96">体表心電図</text>
      <path className={styles.trace} d={`M12 71 H45 L56 33 L75 38 H${plateau} Q${plateau+14} 38 ${plateau+30} 71 H306`} />
      <path className={styles.trace} d={`M12 131 H45 L52 138 L61 104 L70 137 L77 131 H${startT} Q${startT+20} 102 ${startT+40} 131 H306`} />
      <path className={styles.interval} d={`M77 145 H${startT} M77 141 V149 M${startT} 141 V149`} />
      <text x={startT + 6} y="151">ST</text>
    </svg> : <svg className={styles.mechanismSvg} viewBox="0 0 320 87" role="img" aria-labelledby={`${id}-title`}>
      <title id={`${id}-title`}>{nodes.join("、")}</title>
      {nodes.map((node, index) => <g key={index} transform={`translate(${40+index*80} 25)`}>
        <circle r="24" cy="12" className={styles.organDisk} />
        <path d={glyph(node)} className={styles.organGlyph} fillRule="evenodd" />
        <text textAnchor="middle" x="0" y="53">{index+1}</text>
        {index < nodes.length - 1 && <path className={styles.signal} d="M26 12h27m-5-5 5 5-5 5" />}
      </g>)}
      {playing && !reduced && kind === "移動" && <circle key={step} className={styles.signalPacket} cx="39" cy="7" r="4" />}
    </svg>}
    <ol className={styles.organLabels}>{nodes.map((node, index) => <li key={index}>{node}</li>)}</ol>
    <div aria-live={playing ? "off" : "polite"}><p>{mechanism}</p><p className={styles.labNote}><strong>検査・臨床：</strong>{labs}</p></div>
    <div className={styles.chapterSteps} aria-label="再生と移動">
      <button type="button" className={styles.motion} onClick={() => select(0)}>リセット</button>
      <button type="button" className={styles.motion} onClick={() => select(step - 1)} disabled={step === 0}>前の段階</button>
      <button type="button" className={styles.motion} onClick={() => select(step + 1)} disabled={step === stages.length - 1}>次の段階</button>
      {!reduced && <button type="button" className={styles.motion} onClick={() => {
        if (!playing && step === stages.length - 1) setStep(0);
        setPlaying(!playing);
      }}>{playing ? "一時停止" : "自動再生"}</button>}
    </div>
    {reduced && <p>動きの軽減設定中。手動で段階を切り替えられます。</p>}
  </section>;
}
