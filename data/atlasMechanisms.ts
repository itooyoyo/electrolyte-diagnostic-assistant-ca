export type MechanismStage = [name: string, nodes: string, mechanism: string, lab: string, kind: "基準" | "促進" | "抑制" | "移動" | "促進・抑制"];
export const mechanisms: Record<string, [title: string, topic: string, stages: MechanismStage[]]> = {
  hormones: ["PTH・FGF23・活性型VitD", "combined/pth", [
    ["基準","副甲状腺｜骨細胞｜腎近位尿細管｜腸上皮","CaSRがiCaを感知し、腎・骨・腸でCaとPの収支を調節。","血中Ca・Pは摂取と排泄に応じて変動。","基準"],
    ["PTH応答","副甲状腺 CaSR｜腎 PTH1R｜腎 CYP27B1｜腸上皮","iCa低下 → PTH増加。腎P再吸収を直接抑制し、CYP27B1を促進。腸への作用はカルシトリオールを介する。","尿P排泄 ↑、Ca保持 ↑。CKDではP低下を前提としない。","促進・抑制"],
    ["FGF23応答","骨細胞 FGF23｜腎 FGFR・αKlotho｜腎 NaPi｜腸上皮","FGF23は腎のNaPiとCYP27B1を抑制。腸管P吸収は活性型VitD低下を介し間接的に低下しうる。","腎P排泄 ↑、1,25(OH)₂D ↓。","抑制"],
    ["カルシトリオール","腎 CYP27B1｜腸 VDR｜副甲状腺 VDR｜骨細胞","腸でCa・P吸収を促進。PTH産生を抑え、FGF23産生を促すフィードバック。","単回値は摂取・腎機能・治療の影響を受ける。","促進"],
  ]],
  avp: ["高Caと腎性尿崩症", "ca/polyuria", [
    ["基準","太い上行脚 ROMK｜太い上行脚 NKCC2｜髄質｜集合管 AQP2","ROMKによるK再循環がNKCC2を支える。髄質勾配とAVP依存のAQP2が尿を濃縮。","水分需要に応じて尿浸透圧が変化。","基準"],
    ["上行脚","太い上行脚 CaSR｜ROMK｜NKCC2｜髄質","CaSR活性化 → ROMKを抑制 → NKCC2依存性NaCl再吸収低下。","髄質浸透圧勾配 ↓。","抑制"],
    ["集合管","集合管 CaSR｜AVP–V2R｜AQP2｜尿腔","集合管ではAVPに対するAQP2応答が低下し、水再吸収が減る。","低張性多尿。尿量・尿浸透圧・血清Naを照合。","抑制"],
    ["悪循環","集合管｜尿腔｜循環血液量｜腎臓","多尿 → 脱水 → 腎灌流・Ca排泄低下 → 高Caが増悪しうる。","体液量、Cr、尿量を評価。","移動"],
  ]],
  casr: ["PHPT・FHH・AHHのCa感知", "ca/fhh", [
    ["基準","血中iCa｜副甲状腺 CaSR｜腎 CaSR｜尿Ca","iCa上昇時にCaSRを介してPTHは抑制され、腎でのCa保持も低下する方向。","高CaではPTHの抑制を期待。","基準"],
    ["PHPT","副甲状腺病変｜PTH｜腎尿細管｜尿Ca","高Caに対してPTHが非抑制。尿Caは保たれることも高値・低値もある。","CCCRのみでFHHを除外しない。","促進"],
    ["FHH","副甲状腺 CaSR経路｜腎 CaSR経路｜PTH｜尿Ca","FHH1ではCaSR機能低下。GNA11・AP2S1関連型ではシグナル経路が変化。","長期・家族性高Caや低尿Caが手掛かり。","抑制"],
    ["AHH","CaSR自己抗体｜副甲状腺｜腎尿細管｜尿Ca","機能性CaSR自己抗体がCa感知を変える稀な後天性病態。","単独検査で確定しない。症例報告中心。","抑制"],
  ]],
  ecg: ["イオン化Caと心電図", "ca/ecg", [
    ["基準","心室筋 第2相｜L型Ca電流｜ST部分｜QT間隔","心室筋のプラトー相と、体表心電図のST期間を対比する。","QTは脱分極から再分極終末まで。","基準"],
    ["高iCa","心室筋 第2相｜再分極｜ST短縮傾向｜QT短縮傾向","高iCaでプラトー相・STが短縮しうる。","QT短縮だけで高Caを確定しない。","抑制"],
    ["低iCa","心室筋 第2相｜再分極｜ST延長傾向｜QT延長傾向","低iCaではST延長がQT延長に寄与しうる。","心拍・薬剤・Mg/Kも評価。波形は定量モデルではない。","促進"],
  ]],
  cancer: ["悪性腫瘍関連高Caの4機序", "ca/malignancy", [
    ["基準","骨芽細胞系 RANKL｜破骨前駆細胞 RANK｜骨｜腎臓","RANKL–RANKで破骨細胞の分化・活性を調節。骨吸収と形成が連動する。","Ca・P・PTHを組み合わせる。","基準"],
    ["HHM（PTHrP）","腫瘍細胞｜PTHrP｜骨芽細胞系 RANKL｜破骨細胞・腎","内分泌性PTHrPがPTH1Rに作用。骨吸収促進と腎でのCa保持に寄与。","PTH抑制、PTHrP高値が手掛かり。","促進"],
    ["LOH（局所骨融解）","骨髄腫・骨転移｜骨微小環境｜RANKL–RANK｜破骨細胞","局所で破骨細胞が活性化し、骨形成抑制と併存しうる。","骨病変・貧血・腎機能を併読。","移動"],
    ["カルシトリオール","腫瘍関連細胞｜腎外 CYP27B1｜腸上皮 VDR｜血中Ca","腎外カルシトリオール産生により、腸管Ca吸収が増加する。","PTH抑制と1,25(OH)₂Dの不適切高値。","促進"],
    ["異所性PTH","腫瘍細胞｜異所性PTH｜骨・腎 PTH1R｜血中Ca","異所性PTHは稀。まず併存する副甲状腺疾患を検討。","PTH非抑制のみで異所性産生とはいえない。","促進"],
  ]],
  bone: ["Hungry bone症候群", "ca/hungry-bone", [
    ["術前","副甲状腺｜PTH高値｜高回転骨｜血中Ca・P","長期のPTH過剰で骨リモデリングが亢進。","ALP・骨病変は術後リスクの手掛かり。","基準"],
    ["術後","副甲状腺摘出｜PTH低下｜血中Ca・P｜骨基質","PTH低下後、骨へのミネラル取り込みが相対的に優位になる。","低Caが遷延し、低P・低Mgを伴いうる。","移動"],
    ["鑑別","血中Ca｜P・Mg｜PTH｜術後経過","PTHとPの推移で術後副甲状腺機能低下を鑑別。","早期から反復測定。採用製剤・施設手順で補充。","基準"],
  ]],
  phosphate: ["腎近位尿細管のリン輸送", "p/transport", [
    ["基準","尿細管腔 Pi｜NaPi-IIa／IIc｜近位尿細管細胞｜血液","管腔側NaPiがNa勾配でP再吸収を担う。","低Pでは腎の保持反応を期待。","移動"],
    ["PTH","血中PTH｜PTH1R｜管腔側NaPi｜尿細管腔 Pi","PTHはNaPi膜発現を低下させ、再吸収を抑える。","FEPO₄ ↑、TRP ↓。血Pと併読。","抑制"],
    ["FGF23","骨細胞 FGF23｜腎 FGFR・αKlotho｜NaPi・CYP27B1｜尿細管腔","FGF23はリン再吸収とカルシトリオール産生を抑える。","低P時の低TmP/GFRは腎性喪失を支持。","抑制"],
  ]],
  iron: ["静注鉄と経口P吸着の違い", "p/iron", [
    ["基準","腸管吸収｜血中P｜腎再吸収｜尿P","低P時には尿細管がPを保持する方向に調節する。","血・尿を対にして評価。","基準"],
    ["カルボキシマルトース第二鉄","静注製剤｜活性型FGF23 ↑｜腎 NaPi｜尿P","活性型FGF23上昇を介し腎性リン喪失。反復投与では遷延例に注意。","低P・低TmP/GFR、骨痛を確認。","移動"],
    ["クエン酸第二鉄","経口製剤｜腸管腔で結合｜腸管吸収 ↓｜血中P","P吸着で腸管吸収を減らす。静注鉄のFGF23機序とは異なる。","P推移と適応、鉄指標を製剤別に確認。","抑制"],
  ]],
  refeeding: ["Refeedingと細胞内P移行", "p/refeeding", [
    ["飢餓時","摂取不足｜インスリン低下｜細胞内貯蔵｜血中P","体内Pは枯渇しうる。開始前血清値が正常でも貯蔵量は保証されない。","栄養歴・P/K/Mg・チアミンリスクを評価。","基準"],
    ["栄養再開","糖負荷｜膵β細胞｜インスリン｜細胞内P/K/Mg","インスリン応答と同化に伴いP・K・Mgが細胞内へ移行。","栄養開始後の電解質低下に注意。","移動"],
    ["臓器所見","血清P低下｜ATP代謝｜呼吸筋｜心筋","高度低PではATP依存の筋・心機能が障害されうる。","呼吸・循環、電解質の推移を評価。","抑制"],
  ]],
  calcification: ["高Pと血管石灰化", "p/high", [
    ["臨床背景","腎排泄能｜血清P｜PTH・Ca｜血管","CKD-MBDでは血清P、Ca、PTHを経時的に評価。石灰化は多因子性。","単回Pは臨床リスクや治療効果を確定しない。","基準"],
    ["細胞実験","細胞外P｜PiT-1／PiT-2｜血管平滑筋細胞｜骨芽細胞様形質","実験系でNa依存性P輸送体が形質変化と石灰化に関与。PiT-2は代償しうる。","動物・細胞の知見。投薬選択や閾値に外挿しない。","移動"],
  ]],
};

export const relatedMechanisms: Record<string, string[]> = {
  "combined/pth": ["hormones"],
  "ca/polyuria": ["avp"],
  "ca/fhh": ["casr"],
  "ca/ecg": ["ecg"],
  "ca/malignancy": ["cancer"],
  "ca/hungry-bone": ["bone"],
  "p/transport": ["phosphate"],
  "p/iron": ["iron"],
  "p/refeeding": ["refeeding"],
  "p/high": ["calcification"],
  "ca/phpt": ["casr", "bone"],
  "ca/high": ["casr", "cancer", "avp"],
  "ca/low": ["ecg", "bone"],
  "combined/fgf23": ["hormones", "phosphate"],
  "combined/vitamin-d": ["hormones", "cancer"],
  "combined/ckd-mbd": ["calcification", "phosphate"],
  "p/fgf23": ["phosphate", "iron"],
  "p/tio": ["phosphate"],
  "p/low": ["phosphate", "refeeding", "iron"],
};
