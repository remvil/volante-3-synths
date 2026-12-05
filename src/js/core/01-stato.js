
// =============== STATO ===============
const RATES=[['1/4',1],['1/8',.5],['1/8T',1/3],['1/16',.25],['1/16T',1/6],['1/32',.125]];
const DEFAULT={
 osc:[{on:1,wave:'sawtooth',foot:2,tune:0,lvl:.8},{on:1,wave:'shark',foot:1,tune:.08,lvl:.5},{on:0,wave:'triangle',foot:3,tune:7,lvl:.4}],
 noise:0,glide:.06,vol:.7,bendR:7,
 cutoff:1200,res:8,drive:1.6,famt:2.5,kt:.5,
 fa:.01,fd:.4,fs:.3,fr:.4, aa:.005,ad:.3,as:.8,ar:.35,
 lfoRate:5,lfoWave:'sine',lfoPitch:0,lfoFilt:0,
 dTime:.35,dFb:.35,dMix:.18, mono:true
};
const RDEF={bpm:112,swing:0,gate:.55,rate:3,len:8,arpPat:'up',arpOct:1};
const SDEF=[[45,1,1,0],[45,1,0,0],[57,1,0,0],[45,1,0,0],[48,1,1,0],[45,1,0,0],[50,1,0,1],[52,1,0,0]].map(([n,on,acc,sl])=>({n,on,acc,sl}));
const clone=o=>JSON.parse(JSON.stringify(o));
const merge=(d,o)=>{const r=clone(d);for(const k in o)r[k]=clone(o[k]);return r;};
let P=clone(DEFAULT),R=clone(RDEF),steps=clone(SDEF);
try{const s=JSON.parse(localStorage.getItem('v3state')||'null');if(s){P=merge(DEFAULT,s.P||{});R=merge(RDEF,s.R||{});if(s.steps&&s.steps.length===8)steps=s.steps;}}catch(_){}
let holdOn=false,oct=0,mode='keys',tool='sel',rec=false,sel=0,trans=0;

const PRESETS={
 'Inseguimento':{osc:[{on:1,wave:'sawtooth',foot:1,tune:0,lvl:.9},{on:1,wave:'square',foot:2,tune:.1,lvl:.45},{on:0,wave:'triangle',foot:3,tune:0,lvl:.3}],glide:.05,cutoff:330,res:12,drive:2.4,famt:3.2,kt:.6,fa:.002,fd:.22,fs:.08,fr:.15,aa:.002,ad:.3,as:.55,ar:.1,dTime:.33,dFb:.22,dMix:.14},
 'Sirena':{osc:[{on:1,wave:'sawtooth',foot:2,tune:0,lvl:.7},{on:1,wave:'square',foot:2,tune:.15,lvl:.5},{on:0,wave:'sine',foot:3,tune:0,lvl:.3}],glide:0,cutoff:3600,res:4,drive:1.5,famt:.4,fa:.05,fd:.5,fs:.8,fr:.6,aa:.06,ad:.2,as:1,ar:.7,lfoRate:.45,lfoWave:'triangle',lfoPitch:700,lfoFilt:300,dTime:.42,dFb:.4,dMix:.25},
 'Allarme':{osc:[{on:1,wave:'square',foot:3,tune:0,lvl:.8},{on:1,wave:'pulse',foot:3,tune:.2,lvl:.4},{on:0,wave:'sine',foot:3,tune:0,lvl:.3}],glide:0,cutoff:5000,res:3,famt:0,fs:1,aa:.01,ad:.1,as:1,ar:.25,lfoRate:3.5,lfoWave:'square',lfoPitch:500,dTime:.28,dFb:.3,dMix:.2},
 'Tensione':{osc:[{on:1,wave:'sawtooth',foot:1,tune:0,lvl:.6},{on:1,wave:'shark',foot:2,tune:.12,lvl:.5},{on:1,wave:'sawtooth',foot:2,tune:-.13,lvl:.5}],noise:.05,glide:0,cutoff:520,res:10,drive:2,famt:1.4,fa:3,fd:2,fs:.6,fr:3,aa:2.5,ad:1,as:1,ar:3.5,lfoRate:.12,lfoWave:'sine',lfoPitch:6,lfoFilt:1400,dTime:.62,dFb:.55,dMix:.35,mono:false},
 'Sparo':{osc:[{on:0,wave:'sawtooth',foot:2,tune:0,lvl:.5},{on:0,wave:'square',foot:2,tune:0,lvl:.5},{on:1,wave:'sine',foot:0,tune:0,lvl:.7}],noise:1,glide:0,cutoff:900,res:4,drive:3,famt:3.2,kt:0,fa:.001,fd:.18,fs:0,fr:.3,aa:.001,ad:.45,as:0,ar:.45,dTime:.24,dFb:.35,dMix:.3,mono:false},
 'Elicottero':{osc:[{on:1,wave:'square',foot:0,tune:0,lvl:.35},{on:0,wave:'sine',foot:2,tune:0,lvl:.3},{on:0,wave:'sine',foot:2,tune:0,lvl:.3}],noise:.9,glide:0,cutoff:420,res:7,kt:0,famt:.6,fa:.4,fd:.5,fs:1,fr:1,aa:.4,ad:.4,as:1,ar:1.4,lfoRate:11,lfoWave:'square',lfoFilt:2600,dTime:.3,dFb:.2,dMix:.1},
 'Sonda':{osc:[{on:1,wave:'sine',foot:3,tune:0,lvl:.7},{on:1,wave:'triangle',foot:4,tune:7,lvl:.4},{on:0,wave:'sine',foot:2,tune:0,lvl:.3}],glide:.6,cutoff:6000,res:3,famt:0,fs:1,aa:.02,ad:.3,as:.9,ar:1.2,lfoRate:6.5,lfoPitch:40,dTime:.5,dFb:.62,dMix:.42},
 'Lead Moog':{osc:[{on:1,wave:'sawtooth',foot:2,tune:0,lvl:.8},{on:1,wave:'sawtooth',foot:2,tune:.09,lvl:.7},{on:1,wave:'square',foot:1,tune:0,lvl:.5}],glide:.12,cutoff:900,res:9,drive:3,famt:2.2,kt:.8,fa:.04,fd:.6,fs:.45,fr:.3,aa:.01,ad:.4,as:.9,ar:.3,lfoRate:5.5,lfoPitch:12,dTime:.38,dFb:.3,dMix:.18}
};

