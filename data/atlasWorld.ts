export type StateId = 'normal'|'low-ca'|'high-ca'|'pth'|'fgf23'|'low-d';
export type Organ = 'parathyroid'|'bone'|'kidney'|'intestine';
export const substances = [
 {id:'ca',label:'Ca',color:'#ba4b16',symbol:'●'}, {id:'p',label:'P',color:'#156fb0',symbol:'■'},
 {id:'pth',label:'PTH',color:'#9b3992',symbol:'◆'}, {id:'d',label:'活性型VitD',color:'#927000',symbol:'▲'},
 {id:'fgf',label:'FGF23',color:'#087f76',symbol:'⬡'},
] as const;
export const states: {id:StateId;label:string;trigger:string;outcome:string;steps:string[];pth:'up'|'down'|'basal';pGate:boolean;d:'up'|'down'|'basal'}[] = [
 {id:'normal',label:'正常な調節',trigger:'CaSRが血中iCaを感知',outcome:'吸収・骨との交換・腎排泄の釣り合いで恒常性を保つ。',pth:'basal',pGate:true,d:'basal',steps:['iCaを感知し、PTH分泌を調節','PTHは腎と骨芽細胞系細胞に作用','腎で活性型VitDを調節し、腸管からCa・Pを吸収','骨由来FGF23とCaによるフィードバック']},
 {id:'low-ca',label:'低Ca → PTH応答',trigger:'iCa低下 → CaSR刺激低下 → PTH分泌増加',outcome:'腎機能などが保たれればCaを回復させる方向。骨からPも出るが、腎P排泄が増えるため血中Pは低下しやすい。',pth:'up',pGate:false,d:'up',steps:['CaSRへの刺激が低下、PTH分泌が増える','PTH1Rを介して腎Ca再吸収・骨吸収を促進','近位NaPi低下でP排泄増加、CYP27B1促進','活性型VitDを介して腸管吸収増加 → Ca回復がPTH分泌を抑える']},
 {id:'high-ca',label:'高Ca → PTH抑制',trigger:'iCa上昇 → CaSR刺激増加 → PTH分泌低下',outcome:'PTHの腎・骨への作用が弱まる。PTH非依存性高Caなどでは、この調節だけで正常化するとは限らない。',pth:'down',pGate:true,d:'down',steps:['CaSRへのiCa刺激が増える','PTHの分泌が抑制される','PTH依存の骨吸収・腎Ca保持・活性型VitD産生刺激が弱まる','原因病態が持続すれば高Caが続く。PTH不適切非抑制とは区別']},
 {id:'pth',label:'PTH過剰',trigger:'持続的なPTH過剰を例示',outcome:'原発性副甲状腺機能亢進症などでは高Ca・低Pの傾向。CKDの二次性PTH上昇には同じ結論を適用しない。',pth:'up',pGate:false,d:'up',steps:['高CaでもPTHが不適切に抑制されない状況を例示','骨芽細胞系・骨細胞のPTH1R → RANKL → 骨吸収','骨からCaとPを放出。一方、腎ではP再吸収が低下','腎Ca保持と活性型VitDを介した腸管吸収がCa上昇に寄与']},
 {id:'fgf23',label:'FGF23過剰',trigger:'骨細胞などからFGF23が過剰に作用',outcome:'腎性P喪失と低P傾向。活性型VitDは低値〜低Pに対して不適切正常。CKDではP排泄能力の制限を伴う。',pth:'basal',pGate:false,d:'down',steps:['骨細胞由来FGF23が腎へ移動','FGFR・αKlothoを介してNaPi-IIa/IIcを低下','P再吸収が減り、尿へPが出る','CYP27B1抑制・CYP24A1促進 → 活性型VitDの利用可能性が低下']},
 {id:'low-d',label:'活性型VitD不足',trigger:'活性型VitD不足に低Ca・代償性PTH上昇を伴う例',outcome:'腸管Ca・P吸収が低下し、低Caに対して二次的にPTHが上昇しうる。血中Caは代償で正常の場合もある。',pth:'up',pGate:false,d:'down',steps:['活性型VitD作用が弱まる','腸管から血中へのCa・P吸収が低下','iCaが低下すればPTH分泌が増える','PTHは骨・腎に代償作用。産生障害などがあればVitD不足は解消しない']},
];
export const mapSources = [
 ['Endotext：Ca・P恒常性','https://www.endotext.org/wp-content/uploads/pdfs/calcium-and-phosphate-homeostasis.pdf'],
 ['Endotext：高Ca血症','https://www.ncbi.nlm.nih.gov/books/NBK279129/'],
 ['KDIGO CKD-MBD','https://pmc.ncbi.nlm.nih.gov/articles/PMC6340919/'],
];
export type Flow = 'sense'|'pthBone'|'pthKidney'|'fgf'|'boneRelease'|'caReturn'|'pUrine'|'dTransit'|'absorb'|'dFeedback';
// Each stage owns its visible physical pathways; no generic stage-to-hormone coupling.
export const stageFlows:Record<StateId,Flow[][]>={
 normal:[['sense'],['pthBone','pthKidney'],['dTransit','absorb','caReturn','pUrine'],['fgf','sense','dFeedback']],
 'low-ca':[['sense'],['pthBone','pthKidney','boneRelease','caReturn'],['pUrine','dTransit'],['absorb','sense','dFeedback']],
 'high-ca':[['sense'],[],['pthBone','pthKidney','boneRelease','caReturn','dTransit'],['sense']],
 pth:[['pthBone','pthKidney'],['pthBone','boneRelease'],['boneRelease','pUrine'],['caReturn','dTransit','absorb']],
 fgf23:[['fgf'],['fgf'],['pUrine'],['dTransit','absorb']],
 'low-d':[['dTransit'],['absorb'],['sense','pthBone','pthKidney'],['boneRelease','caReturn','pUrine']],
};
