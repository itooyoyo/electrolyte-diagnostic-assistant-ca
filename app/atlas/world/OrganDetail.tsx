import Link from "next/link";
import { substances } from "@/data/atlasWorld";
import styles from "./organ.module.css";

export type AtlasOrgan = "parathyroid" | "bone" | "kidney" | "intestine";
const names: Record<AtlasOrgan, string> = { parathyroid: "副甲状腺：血中Caを感知する", bone: "骨：細胞どうしが伝える", kidney: "腎臓：回収と排泄を分ける", intestine: "腸管：活性型VitDで吸収する" };
const colors = { ca: substances[0].color, p: substances[1].color, pth: substances[2].color, d: substances[3].color, fgf: substances[4].color, signal: "#4d6878" };

function Definitions({ id }: { id: string }) {
  return <defs><marker id={`${id}-signal`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1L9 5L1 9" fill="white" stroke={colors.signal} strokeWidth="1.5" /></marker><marker id={`${id}-move`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10Z" fill={colors.signal} /></marker><marker id={`${id}-stop`} viewBox="0 0 10 12" refX="8" refY="6" markerWidth="6" markerHeight="8" orient="auto"><path d="M8 0V12" stroke={colors.signal} strokeWidth="2" /></marker></defs>;
}
function Mineral({ x, y, kind }: { x: number; y: number; kind: "ca" | "p" }) {
  return <g transform={`translate(${x},${y})`}>{kind === "ca" ? <circle r="15" fill="#fff1eb" stroke={colors.ca} strokeWidth="2" /> : <rect x="-14" y="-14" width="28" height="28" rx="5" fill="#eaf5ff" stroke={colors.p} strokeWidth="2" />}<text textAnchor="middle" y="4" style={{ fill: colors[kind], fontWeight: 700 }}>{kind === "ca" ? "Ca" : "P"}</text></g>;
}

function Kidney() {
  return <svg className={styles.diagram} viewBox="0 0 360 610" role="img" aria-label="ネフロン模式図。近位尿細管NaPiの抑制は尿Pを増やし、遠位尿細管TRPV5はCaを回収する。太い上行脚と集合管を別表示。">
    <Definitions id="kidney" />
    <rect x="8" y="8" width="344" height="594" rx="22" fill="#f8fbfc" stroke="#c8dce5" />
    <text x="25" y="36" className={styles.heading}>ネフロンと周囲の血液</text>
    <path d="M45 82H104Q130 82 130 110V196Q130 220 105 220H64V323Q64 350 88 350Q112 350 112 323V269Q112 246 140 246H194Q222 246 222 274V391Q222 413 245 413H306V549" fill="none" stroke="#d0e7ed" strokeWidth="24" strokeLinejoin="round" />
    <path d="M45 82H104Q130 82 130 110V196Q130 220 105 220H64V323Q64 350 88 350Q112 350 112 323V269Q112 246 140 246H194Q222 246 222 274V391Q222 413 245 413H306V549" fill="none" stroke="#4a8697" strokeWidth="2" markerEnd="url(#kidney-move)" />
    <circle cx="40" cy="82" r="20" fill="#ffe9e7" stroke="#c87973" /><text x="20" y="122">糸球体</text>
    <text x="148" y="78" className={styles.heading}>近位尿細管</text>
    <text x="148" y="100">管腔側 NaPi-IIa / IIc</text>
    <Mineral x={130} y={145} kind="p" />
    <path d="M148 145H226" stroke={colors.p} strokeWidth="3" markerEnd="url(#kidney-move)" /><text x="240" y="150">血液へ回収</text>
    <text x="160" y="180" style={{ fill: colors.pth }}>PTH → PTH1R</text>
    <text x="160" y="200" style={{ fill: colors.fgf }}>FGF23 → FGFR</text><text x="225" y="217" style={{ fill: colors.fgf }}>・αKlotho</text>
    <path d="M240 198L210 156" stroke={colors.fgf} strokeWidth="2" markerEnd="url(#kidney-stop)" /><path d="M178 174V153" stroke={colors.signal} strokeWidth="2" markerEnd="url(#kidney-stop)" />
    <text x="25" y="392">太い上行脚</text><text x="25" y="413">CaSR / ROMK</text><text x="25" y="433">NKCC2</text>
    <text x="145" y="282" className={styles.heading}>遠位尿細管</text><text x="245" y="313">TRPV5</text>
    <Mineral x={222} y={334} kind="ca" /><path d="M241 334H320" stroke={colors.ca} strokeWidth="3" markerEnd="url(#kidney-move)" /><text x="251" y="360">血液へ回収</text><text x="145" y="386" style={{ fill: colors.pth }}>PTH：Ca回収を促進</text>
    <text x="245" y="452">集合管</text><text x="245" y="474">AVP / AQP2</text>
    <rect x="22" y="458" width="204" height="105" rx="12" fill="#fff8e8" stroke="#e8cf92" />
    <text x="32" y="479">近位：活性型VitDの調節</text><text x="32" y="502">PTH → CYP27B1 ↑</text><text x="32" y="525">FGF23 → CYP27B1 ↓</text><text x="32" y="548">FGF23 → CYP24A1 ↑</text>
    <Mineral x={307} y={558} kind="p" /><text x="243" y="589">回収されないP → 尿</text>
  </svg>;
}

function Bone() {
  return <svg className={styles.diagram} viewBox="0 0 360 490" role="img" aria-label="PTHは骨芽細胞系細胞と骨細胞のPTH1Rに作用し、RANKLを介して破骨細胞を活性化。骨吸収でCaとPが血中へ放出され、骨細胞からFGF23が分泌される。">
    <Definitions id="bone" />
    <rect x="8" y="257" width="344" height="132" rx="22" fill="#f7edd6" stroke="#d7bd8a" /><path d="M20 289Q60 265 97 293T175 290T253 290T340 288M20 354Q70 333 120 355T220 352T340 350" fill="none" stroke="#e6d3a9" strokeWidth="5" /><text x="25" y="377">骨基質：Ca・Pの貯蔵</text>
    <text x="140" y="27" style={{ fill: colors.pth, fontWeight: 700 }}>PTH</text>
    <path d="M154 36L83 70M162 36L255 70" stroke={colors.pth} strokeWidth="2" markerEnd="url(#bone-signal)" />
    <rect x="16" y="78" width="145" height="85" rx="22" fill="#f2eafa" stroke={colors.pth} /><text x="27" y="105">骨芽細胞系細胞</text><text x="60" y="132">PTH1R</text>
    <path d="M242 78L260 64L276 78L294 78L294 98L308 113L294 125L293 146L275 145L258 160L242 145L221 145L222 125L209 111L221 96L222 78Z" fill="#e6f4ef" stroke={colors.fgf} /><text x="237" y="105">骨細胞</text><text x="233" y="130">PTH1R</text>
    <path d="M90 166L145 219M245 166L195 219" stroke={colors.signal} strokeWidth="2" markerEnd="url(#bone-signal)" /><text x="125" y="191">RANKL</text>
    <ellipse cx="174" cy="253" rx="64" ry="34" fill="#ffe6df" stroke="#c77860" />{[143,174,204].map(x => <circle key={x} cx={x} cy="249" r="8" fill="#dc9c8b" />)}<text x="142" y="305">破骨細胞</text><text x="150" y="326">RANK</text>
    <path d="M145 343L117 422M205 343L238 422" stroke={colors.signal} strokeWidth="3" markerEnd="url(#bone-move)" /><Mineral x={106} y={445} kind="ca" /><Mineral x={249} y={445} kind="p" /><text x="142" y="449">血液へ放出</text>
    <path d="M311 130Q345 150 329 213" stroke={colors.fgf} strokeWidth="3" markerEnd="url(#bone-move)" /><text x="289" y="235" style={{ fill: colors.fgf }}>FGF23</text><text x="285" y="254">→ 腎臓へ</text>
    <text x="22" y="484">持続的PTH作用時の骨吸収経路を抜粋</text>
  </svg>;
}

function Parathyroid() {
  return <svg className={styles.diagram} viewBox="0 0 360 370" role="img" aria-label="血中イオン化Ca上昇は副甲状腺細胞のCaSRを活性化しPTH分泌を抑制する。低Caではこの抑制が弱まりPTHが増える。">
    <Definitions id="parathyroid" />
    <rect x="8" y="15" width="344" height="76" rx="22" fill="#fff0ed" /><text x="22" y="43">血液：iCaを感知</text><Mineral x={212} y={54} kind="ca" /><Mineral x={262} y={54} kind="ca" /><Mineral x={312} y={54} kind="ca" />
    <rect x="30" y="129" width="300" height="167" rx="46" fill="#f2ebf8" stroke={colors.pth} strokeWidth="2" /><text x="53" y="268">副甲状腺細胞</text>
    <path d="M167 110V141Q180 157 193 141V110" fill="none" stroke={colors.pth} strokeWidth="8" /><text x="210" y="142">CaSR</text>
    <path d="M212 76L187 115" stroke={colors.signal} strokeWidth="2" markerEnd="url(#parathyroid-signal)" /><path d="M180 164V208" stroke={colors.signal} strokeWidth="2" markerEnd="url(#parathyroid-stop)" /><text x="202" y="188">高iCaで抑制</text>
    <rect x="114" y="216" width="133" height="36" rx="18" fill="white" stroke={colors.pth} /><text x="133" y="239" style={{ fill: colors.pth }}>PTH分泌</text><path d="M181 253V324" stroke={colors.pth} strokeWidth="3" markerEnd="url(#parathyroid-move)" /><text x="125" y="349">血液 → 腎・骨へ</text>
  </svg>;
}

function Intestine() {
  return <svg className={styles.diagram} viewBox="0 0 360 410" role="img" aria-label="腎由来の活性型ビタミンDが腸上皮のVDRに作用し、食事からのCaとPの吸収を促進する。PTHから腸への直接作用は描かない。">
    <Definitions id="intestine" />
    <rect x="8" y="14" width="344" height="79" rx="20" fill="#fff7e5" /><text x="25" y="42">腸管腔：食事由来</text><Mineral x={115} y={65} kind="ca" /><Mineral x={247} y={65} kind="p" />
    <rect x="32" y="125" width="296" height="169" rx="14" fill="#f9f1d7" stroke="#bca363" strokeWidth="2" />{Array.from({length:18},(_,i)=><path key={i} d={`M${42+i*16} 126V111`} stroke="#bca363" strokeWidth="5" strokeLinecap="round" />)}
    <text x="54" y="155">腸上皮細胞</text><ellipse cx="178" cy="220" rx="51" ry="35" fill="#fffdf5" stroke={colors.d} /><text x="160" y="224">VDR</text>
    <path d="M115 90V127M247 90V127M86 171V317M274 171V317" stroke={colors.signal} strokeWidth="3" markerEnd="url(#intestine-move)" /><text x="50" y="198">Ca</text><text x="288" y="198">P</text>
    <path d="M177 258V286" stroke={colors.d} strokeWidth="2" markerEnd="url(#intestine-signal)" /><text x="123" y="309">吸収機構を促進</text>
    <rect x="8" y="337" width="344" height="60" rx="18" fill="#fff0ed" /><text x="21" y="371">血液</text><Mineral x={86} y={365} kind="ca" /><Mineral x={274} y={365} kind="p" />
    <path d="M179 339V260" stroke={colors.d} strokeWidth="3" markerEnd="url(#intestine-move)" /><text x="121" y="389" style={{ fill: colors.d }}>腎由来の活性型VitD</text>
  </svg>;
}

export default function OrganDetail({ organ }: { organ: AtlasOrgan }) {
  const notes: Record<AtlasOrgan, string> = {
    kidney: "模式図は機能区分を示します。PTH・FGF23はNaPiによるP再吸収を抑え、尿Pを増やす方向に働きます。TRPV5は遠位でCa回収に関与。CKDでは濾過量・残存ネフロン・治療により血中Pの最終変化が異なります。",
    bone: "PTHは破骨細胞への直接作用ではなく、骨芽細胞系細胞・骨細胞のRANKLを介して骨吸収を促します。骨からCaとPが出ても、腎P排泄が増えるため血中Pの上昇を意味しません。間欠的PTHの骨形成作用は別の時間軸です。",
    parathyroid: "低iCaではCaSRによる抑制が弱まりPTH分泌が増加します。回復したiCaと活性型VitDによる負のフィードバックが分泌を調節します。重度Mg欠乏・副甲状腺疾患では正常な応答が成立しないことがあります。",
    intestine: "活性型VitDはVDRを介してCa・Pの腸管吸収を促進します。PTHから腸への作用は腎の活性型VitD産生を介する間接作用です。吸収促進と血中濃度の最終変化は同義ではありません。",
  };
  return <section className={styles.panel} aria-labelledby={`organ-title-${organ}`} data-organ-detail={organ}>
    <h2 id={`organ-title-${organ}`}>{names[organ]}</h2>
    <p className={styles.legend}>塗り矢印＝物質移動 ／ 白抜き矢印＝促進 ／ T字＝抑制</p>
    {organ === "kidney" ? <Kidney /> : organ === "bone" ? <Bone /> : organ === "parathyroid" ? <Parathyroid /> : <Intestine />}
    <p className={styles.note}>{notes[organ]}</p>
    <div className={styles.links}>
      {organ === "kidney" && <><Link href="/atlas/theater/phosphate">腎P輸送を段階で見る →</Link><Link href="/atlas/theater/avp">高Caと尿濃縮障害 →</Link></>}
      {organ === "bone" && <Link href="/atlas/ca/hungry-bone">骨への取り込みが優位になると？ →</Link>}
      {organ === "parathyroid" && <Link href="/atlas/theater/casr">PHPT・FHH・AHHの違い →</Link>}
      {organ === "intestine" && <Link href="/atlas/combined/vitamin-d">VitDの検査と代謝を読む →</Link>}
      <a href="https://www.endotext.org/wp-content/uploads/pdfs/calcium-and-phosphate-homeostasis.pdf" target="_blank" rel="noreferrer">参考：Endotext</a>
    </div>
  </section>;
}
