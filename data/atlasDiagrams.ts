type Icon = "gland" | "kidney" | "bone" | "gut" | "receptor" | "cell" | "vessel";
export type Scene = [tab: string, from: string, to: string, caption: string, fromIcon: Icon, toIcon: Icon];
export const atlasDiagrams: Record<string, Scene[]> = {
  "combined/pth": [
    [
      "PTH",
      "副甲状腺",
      "腎臓",
      "血中Ca ↑・腎P排泄 ↑",
      "gland",
      "kidney"
    ],
    [
      "FGF23",
      "骨細胞",
      "腎臓",
      "腎P排泄 ↑・活性型VitD ↓",
      "bone",
      "kidney"
    ],
    [
      "活性型VitD",
      "活性型VitD",
      "腸管",
      "Ca・Pの腸管吸収 ↑",
      "gland",
      "gut"
    ]
  ],
  "ca/polyuria": [
    [
      "尿濃縮障害",
      "高Ca・CaSR",
      "腎臓",
      "ROMK・AQP2応答 ↓ → 多尿 → 脱水 → 高Ca増悪",
      "receptor",
      "kidney"
    ]
  ],
  "ca/fhh": [
    [
      "FHH1",
      "CaSR機能低下",
      "腎臓",
      "Ca感知の設定点 ↑・尿Caは低値傾向",
      "receptor",
      "kidney"
    ],
    [
      "PHPT",
      "副甲状腺",
      "腎臓",
      "PTH自律分泌・尿Caは低値もありうる",
      "gland",
      "kidney"
    ]
  ],
  "ca/malignancy": [
    [
      "PTHrP",
      "腫瘍",
      "骨・腎",
      "PTHrPによる骨吸収・腎Ca保持",
      "cell",
      "bone"
    ],
    [
      "局所骨融解",
      "骨病変",
      "骨",
      "局所の骨吸収 → Ca放出",
      "cell",
      "bone"
    ],
    [
      "カルシトリオール",
      "腫瘍関連細胞",
      "腸管",
      "カルシトリオール ↑ → Ca吸収 ↑",
      "cell",
      "gut"
    ],
    [
      "異所性PTH",
      "腫瘍",
      "腎臓",
      "異所性PTH産生は稀",
      "cell",
      "kidney"
    ]
  ],
  "ca/hungry-bone": [
    [
      "術後",
      "血中Ca・P",
      "骨",
      "骨への取り込み ↑ → 低Caが遷延",
      "vessel",
      "bone"
    ]
  ],
  "p/refeeding": [
    [
      "栄養再開",
      "インスリン ↑",
      "細胞",
      "P・K・Mgの細胞内移行",
      "gland",
      "cell"
    ]
  ],
  "p/high": [
    [
      "石灰化の機序",
      "細胞外P ↑",
      "血管平滑筋",
      "PiT-1など → 骨芽細胞様変化（実験系）",
      "vessel",
      "cell"
    ]
  ]
};
