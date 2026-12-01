export const sources = {
  "phpt": [
    "第5回国際ワークショップ PHPT（2022）",
    "https://doi.org/10.1002/jbmr.4677"
  ],
  "hcm": [
    "Endocrine Society 悪性腫瘍関連高Ca（2023）",
    "https://academic.oup.com/jcem/article/108/3/507/6916871"
  ],
  "acute": [
    "Society for Endocrinology 急性低Ca（2016）",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC5314808/"
  ],
  "hypopara": [
    "ESE 慢性副甲状腺機能低下症（2025）",
    "https://academic.oup.com/ejendo/article/193/5/G83/8321487"
  ],
  "phosphate": [
    "Imel・Econs 低Pの臨床評価（2012）",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC3319220/"
  ],
  "tio": [
    "腫瘍性骨軟化症 国際指針（2023）",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC10108006/"
  ],
  "pmda": [
    "PMDA フェインジェクト静注 医薬品情報",
    "https://www.pmda.go.jp/PmdaSearch/rdDetail/iyaku/3222404A1021_1?user=1"
  ],
  "aspen": [
    "ASPEN Refeeding コンセンサス（2020）",
    "https://pubmed.ncbi.nlm.nih.gov/32115791/"
  ],
  "kdigo": [
    "KDIGO CKD-MBD（2017）",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC6340919/"
  ],
  "jsdt": [
    "日本透析医学会 CKD-MBD 2025年改訂版",
    "https://www.jsdt.or.jp/tools/file/download.cgi/4415/CKD_MBD_GL2025_jjsdt59_127.pdf"
  ],
  "endotext": [
    "Endotext Approach to Hypercalcemia",
    "https://www.ncbi.nlm.nih.gov/books/NBK279129/"
  ],
  "endo": [
    "Endotext Approach to Hypercalcemia",
    "https://www.ncbi.nlm.nih.gov/books/NBK279129/"
  ],
  "para": [
    "PARAT 2021 欧州専門家コンセンサス",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC8789028/"
  ]
} as const;

export const atlases = [
  { id: "ca", title: "Ca", topics: [
    {"id":"metabolism","title":"Ca代謝","summary":"骨・腸管・腎臓が血中Caを調節する。","detail":"PTHと活性型ビタミンDを合わせて読む。","refs":["phpt"]},
    {"id":"ionized","title":"イオン化Ca・補正Ca","summary":"イオン化Caは生理活性を持つ分画。補正Caは推定値。","detail":"重症、pH異常、総Caとの不一致ではイオン化Caを確認する。","refs":["acute"]},
    {"id":"high","title":"高Caの鑑別","summary":"高Caに対してPTHが抑制されているかを確認。","detail":"抑制ありなら悪性腫瘍、ビタミンD関連、薬剤などを検討する。","refs":["phpt"]},
    {"id":"polyuria","title":"高Caと腎性尿崩症","summary":"高Caで尿濃縮能が低下し、多尿と脱水が生じうる。","detail":"尿量、循環血液量、Na、腎機能を確認する。","refs":["endotext"]},
    {"id":"ecg","title":"心電図","summary":"高CaではQT短縮、低CaではQT延長がみられうる。","detail":"心電図が典型的でなくてもCa異常は除外できない。","refs":["endotext"]},
    {"id":"phpt","title":"PHPT","summary":"高CaでPTH高値または不適切正常ならPHPTを考える。","detail":"生化学所見で評価し、画像は手術前の局在評価に使う。","refs":["phpt"]},
    {"id":"fhh","title":"FHH・AHH","summary":"FHHは家族歴、長期の高Ca、低尿Caが手掛かり。AHHはCa感知受容体に対する自己抗体が関連する稀な病態。","detail":"CCCR低値のみで確定しない。CKD、ビタミンD欠乏、薬剤の影響やPHPTとの重なりを考慮。","refs":["phpt","endotext"]},
    {"id":"malignancy","title":"悪性腫瘍関連高Ca","summary":"PTH抑制を起点に、PTHrP、骨病変、活性型ビタミンDの関与を検討。","detail":"複数の機序が併存しうる。","refs":["hcm"]},
    {"id":"granuloma","title":"肉芽腫性疾患","summary":"腎外での活性型ビタミンD産生が高Caの原因になりうる。","detail":"1,25(OH)₂D高値はリンパ腫などでもみられ、単独で確定できない。","refs":["endotext"]},
    {"id":"drugs","title":"薬剤性高Ca","summary":"サイアザイド、リチウム、Ca・ビタミンD製剤の使用歴を確認。","detail":"薬剤の影響が疑わしくても、併存するPHPTなどを評価する。","refs":["endotext"]},
    {"id":"low","title":"低Caの鑑別","summary":"低Caに対するPTH反応を、Mg・P・腎機能と併読する。","detail":"症候性の高度低Caでは原因確定を待たず緊急評価。","refs":["acute","hypopara"]},
    {"id":"hypopara","title":"副甲状腺機能低下症","summary":"低Caと低値または不適切正常のPTHが手掛かり。","detail":"Mgと手術歴を確認。慢性管理では尿Caと腎機能も追う。","refs":["hypopara"]},
    {"id":"hungry-bone","title":"Hungry bone症候群","summary":"副甲状腺術後に骨へのミネラル取り込みが増え、低Caが遷延しうる。","detail":"低PやALP高値は手掛かり。術後副甲状腺機能低下症と区別する。","refs":["para"]},
    {"id":"treatment","title":"Ca異常の治療","summary":"重症高Caでは循環・腎機能と体液量を評価。症候性高度低Caでは心電図監視下で静注Caを検討。","detail":"高Caにループ利尿薬をルーチン使用しない。補液後の容量過剰など個別の適応で検討する。","refs":["hcm","acute"]},
  ] },
  { id: "p", title: "P", topics: [
    {"id":"metabolism","title":"P代謝","summary":"摂取・腸管吸収、細胞内移動、骨、腎排泄で血清Pが変動する。","detail":"血清Pだけでは総体内量を推定できない。","refs":["phosphate"]},
    {"id":"low","title":"低Pの鑑別","summary":"腎喪失、摂取・吸収低下、細胞内移動を分ける。","detail":"低P時の腎での保持反応を同時採血・採尿で評価する。","refs":["phosphate"]},
    {"id":"high","title":"高Pの鑑別","summary":"腎排泄低下、細胞崩壊、リン負荷を考える。","detail":"急変時は腫瘍崩壊などを考え、Ca・K・腎機能を確認する。検体の影響にも注意。","refs":["kdigo","phosphate"]},
    {"id":"fgf23","title":"FGF23","summary":"FGF23は腎でリン再吸収と活性型ビタミンD産生を抑える。","detail":"低PにもかかわらずFGF23が抑制されない場合に関連病態を考える。測定法と腎機能に注意。","refs":["tio"]},
    {"id":"transport","title":"腎尿細管P輸送","summary":"低P時は近位尿細管でPを保持する反応が期待される。","detail":"空腹時の対応する採血・採尿で評価。FEPO₄＝尿P×血Cr÷（血P×尿Cr）×100、TRP＝1−FEPO₄÷100。TmP/GFRはTRPと血Pからノモグラム等で求め、年齢別基準で解釈する。","refs":["phosphate","tio"]},
    {"id":"tio","title":"腫瘍性骨軟化症","summary":"慢性低P、腎性P喪失、筋力低下・骨痛から疑う。","detail":"FGF23関連の生化学所見を確認してから専門科で局在を評価。","refs":["tio"]},
    {"id":"fanconi","title":"Fanconi症候群","summary":"リンだけでなく複数の物質が近位尿細管から失われる。","detail":"正血糖性尿糖、尿酸低下や代謝性アシドーシス、薬剤歴を確認。","refs":["phosphate"]},
    {"id":"iron","title":"鉄製剤による低P","summary":"カルボキシマルトース第二鉄投与後は低Pに注意。","detail":"反復投与歴と血清Pの推移を確認。持続例で骨痛があれば骨軟化症も検討する。","refs":["pmda"]},
    {"id":"refeeding","title":"Refeeding症候群","summary":"栄養再開後のP・K・Mg低下が手掛かり。","detail":"低栄養の患者では栄養開始前からチアミンと電解質、体液管理を計画する。","refs":["aspen"]},
    {"id":"treatment","title":"P異常の治療","summary":"低Pは原因と重症度で補充経路を検討。急性重症や症状がある場合は緊急評価。","detail":"静注Pは低Caを悪化させうる。低Ca併存時は避け、腎機能、K、Caを確認して施設手順に従う。","refs":["phosphate"]},
  ] },
  { id: "combined", title: "Ca・P統合", topics: [
    {"id":"pth","title":"PTH","summary":"PTHは血中Caを上げる方向に働き、腎のリン再吸収を抑える。","detail":"CKDではP排泄能が低下するため、PTH高値から低Pと決めつけない。","refs":["phpt","kdigo"]},
    {"id":"fgf23","title":"FGF23とPTH","summary":"両者ともリン排泄を促すが、活性型ビタミンDへの作用は異なる。","detail":"低Pの分岐では、まず腎性喪失を確認する。","refs":["tio"]},
    {"id":"vitamin-d","title":"ビタミンD","summary":"25(OH)Dは主に貯蔵状態、1,25(OH)₂Dは活性型の指標。","detail":"一方の検査値を他方の代用にしない。","refs":["endo"]},
    {"id":"magnesium","title":"MgとPTH","summary":"著しいMg欠乏はPTH分泌や作用を損なう。","detail":"低Mgを伴う低Caでは、Mg評価・補正後にPTHを再評価する。","refs":["acute"]},
    {"id":"ckd-mbd","title":"CKD-MBD","summary":"Ca・P・PTHを単回値でなく、推移と病期で評価する。","detail":"国内透析指針とKDIGOの対象・推奨を区別する。","refs":["jsdt","kdigo"]},
    {"id":"patterns","title":"検査値パターン","summary":"Ca・P・PTHを組み合わせ、次に確認する所見を選ぶ。","detail":"各パターンは典型例。混合病態、治療中、CKDでは当てはまらないことがある。","refs":["phpt","hypopara","tio","kdigo"]},
  ] },
] satisfies { id: string; title: string; topics: { id: string; title: string; summary: string; detail: string; refs: (keyof typeof sources)[] }[] }[];
