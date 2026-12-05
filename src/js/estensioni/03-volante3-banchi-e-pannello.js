
// ===== V2.4.0 · Volante-3 mono: banchi, pannello in stile anni '70, fila dei passi =====
(function(){
 // ---------- banchi: 5 × 8 suoni ----------
 const BANKS=['SIRENE E ALLARMI','INSEGUIMENTI','SOLISTI','BASSI','RUMORI E FX'];
 const O=(wave,foot,lvl,tune=0,on=1)=>({on,wave,foot,tune,lvl});
 const OFF={on:0,wave:'sine',foot:2,tune:0,lvl:.3};
 const F=[
  // 1 · Sirene e allarmi
  ['Sirena',PRESETS['Sirena']],['Allarme',PRESETS['Allarme']],
  ['Sirena lontana',{osc:[O('sawtooth',2,.6),O('sine',2,.4),OFF],cutoff:1500,res:3,famt:0,fs:1,aa:.3,ad:.3,as:1,ar:1.5,lfoRate:.3,lfoWave:'triangle',lfoPitch:600,dTime:.55,dFb:.6,dMix:.45}],
  ['Sirena americana',{osc:[O('square',2,.7),O('sawtooth',2,.5,.1),OFF],cutoff:3000,res:5,famt:0,fs:1,aa:.02,as:1,ar:.6,lfoRate:2.2,lfoWave:'triangle',lfoPitch:800,dMix:.2}],
  ['Clacson',{osc:[O('square',2,.8),O('square',2,.7,4),OFF],cutoff:1800,res:2,drive:2.5,famt:.5,fs:1,aa:.005,ad:.1,as:1,ar:.08,glide:0,dMix:.05}],
  ['Allarme banca',{osc:[O('pulse',3,.7),O('square',4,.4),OFF],cutoff:4500,res:6,famt:0,fs:1,aa:.001,ad:.2,as:.8,ar:.4,lfoRate:9,lfoWave:'square',lfoFilt:3000,glide:0,dMix:.15}],
  ['Radar',{osc:[O('sine',3,.8),OFF,OFF],cutoff:6000,res:0,famt:0,fs:1,aa:.001,ad:.25,as:0,ar:.3,glide:0,dTime:.45,dFb:.55,dMix:.5}],
  ['Segnale orario',{osc:[O('sine',3,.8),O('sine',4,.3),OFF],cutoff:8000,res:0,famt:0,fs:1,aa:.002,ad:.9,as:0,ar:.6,glide:0,dMix:.15}],
  // 2 · Inseguimenti
  ['Inseguimento',PRESETS['Inseguimento']],['Tensione',PRESETS['Tensione']],
  ['Corsa nel tunnel',{osc:[O('sawtooth',2,.8),O('square',1,.4,.07),OFF],glide:0,cutoff:600,res:14,drive:2,famt:2.8,kt:.5,fa:.001,fd:.12,fs:0,fr:.08,aa:.001,ad:.15,as:.2,ar:.08,lfoRate:.15,lfoWave:'triangle',lfoPitch:0,lfoFilt:900,dTime:.27,dFb:.45,dMix:.3,mono:true},
   // sequenza originale a 8 passi, in SI minore, veloce e ipnotica
   {steps:[[47,1],[50,0],[54,0],[47,0],[57,1],[54,0],[52,0],[50,0]].map(([n,acc])=>({n,on:1,acc,sl:0})),bpm:165,rate:3,len:8}],
  ['Fuga',{osc:[O('sawtooth',1,.9),O('sawtooth',2,.6,-.1),OFF],glide:.03,cutoff:700,res:11,drive:2.6,famt:2.6,kt:.6,fa:.001,fd:.18,fs:.15,fr:.12,aa:.001,ad:.2,as:.6,ar:.1,dTime:.25,dFb:.3,dMix:.15}],
  ['Motore',{osc:[O('sawtooth',0,.8),O('square',0,.6,.3),OFF],noise:.1,cutoff:260,res:6,drive:3,famt:.4,fs:1,aa:.2,ad:.3,as:1,ar:.5,lfoRate:7,lfoWave:'square',lfoFilt:180,dMix:.05}],
  ['Sgommata',{osc:[O('sawtooth',3,.3),OFF,OFF],noise:.9,glide:.4,cutoff:2500,res:12,famt:1.5,fa:.001,fd:.7,fs:.1,aa:.001,ad:.8,as:.2,ar:.6,lfoRate:14,lfoFilt:800,dMix:.1}],
  ['Pedinamento',{osc:[O('triangle',1,.8),O('sine',2,.4),OFF],cutoff:400,res:5,famt:1.5,fa:.02,fd:.3,fs:.2,fr:.3,aa:.005,ad:.25,as:.4,ar:.3,lfoRate:.2,lfoFilt:200,dTime:.5,dFb:.5,dMix:.3}],
  ['Ultimo giro',{osc:[O('sawtooth',2,.8),O('sawtooth',2,.5,7),O('square',1,.4)],glide:.08,cutoff:1600,res:7,drive:2.2,famt:2,kt:.7,ad:.4,as:.8,ar:.25,lfoRate:6,lfoPitch:15,dMix:.2}],
  // 3 · Solisti
  ['Lead Moog',PRESETS['Lead Moog']],
  ['Fischio',{osc:[O('sine',3,.8),OFF,OFF],noise:.03,glide:.25,cutoff:5000,res:0,famt:0,fs:1,aa:.08,ad:.3,as:.9,ar:.4,lfoRate:5.5,lfoPitch:25,dMix:.25}],
  ['Oboe sintetico',{osc:[O('pulse',2,.8),OFF,OFF],cutoff:1300,res:6,famt:1,kt:.8,fa:.03,fd:.3,fs:.5,aa:.04,ad:.2,as:.9,ar:.2,lfoRate:5,lfoPitch:10,dMix:.12}],
  ['Tromba sintetica',{osc:[O('sawtooth',2,.8),O('sawtooth',2,.6,.06),OFF],cutoff:500,res:3,famt:3,kt:.7,fa:.06,fd:.4,fs:.5,fr:.2,aa:.05,ad:.3,as:.85,ar:.2,lfoRate:5.5,lfoPitch:8,dMix:.15}],
  ['Lamento',{osc:[O('triangle',2,.7),O('sawtooth',2,.3,.15),OFF],glide:.45,cutoff:1100,res:5,famt:.6,aa:.2,ad:.4,as:.9,ar:.9,lfoRate:4.5,lfoPitch:30,dTime:.5,dFb:.5,dMix:.35}],
  ['Quinta',{osc:[O('sawtooth',2,.8),O('sawtooth',2,.6,7),OFF],glide:.1,cutoff:1400,res:8,famt:1.8,kt:.6,dMix:.2}],
  ['Flauto',{osc:[O('triangle',3,.7),O('sine',3,.3),OFF],noise:.08,cutoff:2500,res:2,famt:.3,aa:.06,ad:.2,as:.9,ar:.3,lfoRate:5,lfoPitch:12,dMix:.2}],
  ['Lead acido',{osc:[O('square',2,.9),OFF,OFF],glide:.07,cutoff:450,res:16,drive:3,famt:3.5,kt:.4,fa:.001,fd:.2,fs:.1,fr:.1,ad:.3,as:.7,ar:.15,dMix:.15}],
  // 4 · Bassi
  ['Basso rotondo',{osc:[O('sawtooth',1,.8),O('square',0,.5),OFF],glide:.02,cutoff:380,res:6,drive:1.8,famt:1.8,kt:.3,fa:.001,fd:.25,fs:.2,fr:.1,aa:.002,ad:.35,as:.7,ar:.1,dMix:0}],
  ['Basso acido',{osc:[O('sawtooth',1,.9),OFF,OFF],glide:.06,cutoff:300,res:15,drive:3,famt:3.2,fa:.001,fd:.18,fs:.05,fr:.1,ad:.25,as:.6,ar:.08,dMix:.05}],
  ['Basso funk',{osc:[O('square',1,.8),O('sawtooth',1,.4,.05),OFF],glide:0,cutoff:600,res:8,famt:2.4,fa:.001,fd:.12,fs:.1,aa:.001,ad:.2,as:.3,ar:.06,dMix:0}],
  ['Sub',{osc:[O('sine',0,.9),O('triangle',1,.3),OFF],glide:.02,cutoff:800,res:0,famt:0,fs:1,aa:.005,ad:.3,as:.9,ar:.15,dMix:0}],
  ['Pizzicato',{osc:[O('triangle',1,.8),O('sawtooth',1,.3),OFF],glide:0,cutoff:900,res:4,famt:2,fa:.001,fd:.1,fs:0,fr:.1,aa:.001,ad:.3,as:0,ar:.2,dMix:0}],
  ['Basso ottave',{osc:[O('sawtooth',1,.8),O('sawtooth',2,.6),OFF],cutoff:700,res:7,famt:2,fa:.001,fd:.2,fs:.2,ad:.25,as:.6,ar:.1,dMix:.05}],
  ['Basso gomma',{osc:[O('square',1,.8),O('sine',0,.5),OFF],glide:.12,cutoff:250,res:10,famt:2.8,fa:.02,fd:.3,fs:.1,aa:.01,ad:.3,as:.7,ar:.15,dMix:0}],
  ['Basso distorto',{osc:[O('sawtooth',1,.9),O('square',1,.7,-.08),OFF],cutoff:900,res:5,drive:4.5,famt:1.5,ad:.3,as:.8,ar:.12,dMix:.05}],
  // 5 · Rumori e FX
  ['Sparo',PRESETS['Sparo']],['Elicottero',PRESETS['Elicottero']],['Sonda',PRESETS['Sonda']],
  ['Vento',{osc:[O('sine',2,.3,0,0),OFF,OFF],noise:1,cutoff:600,res:12,famt:0,kt:0,fs:1,aa:1.2,ad:.5,as:1,ar:2.5,lfoRate:.15,lfoFilt:900,dMix:.2}],
  ['Onde radio',{osc:[O('sine',3,.6),O('square',4,.3,.3),OFF],noise:.15,cutoff:3000,res:8,famt:0,fs:1,aa:.2,as:1,ar:1,lfoRate:9,lfoPitch:300,lfoFilt:1500,dTime:.3,dFb:.5,dMix:.3}],
  ['Gocce',{osc:[O('sine',4,.8),OFF,OFF],glide:.05,cutoff:4000,res:14,famt:3,fa:.001,fd:.06,fs:0,aa:.001,ad:.15,as:0,ar:.15,dTime:.37,dFb:.6,dMix:.5}],
  ['Esplosione',{osc:[O('sine',0,.6),OFF,OFF],noise:1,cutoff:1800,res:3,drive:3.5,famt:2.5,kt:0,fa:.001,fd:1.2,fs:0,fr:1.5,aa:.001,ad:2,as:0,ar:2,dTime:.6,dFb:.4,dMix:.3}],
  ['Spazio',{osc:[O('sawtooth',2,.6),O('sawtooth',3,.4,.2),O('triangle',1,.5)],cutoff:700,res:9,famt:1,lfoRate:.08,lfoWave:'triangle',lfoFilt:1800,lfoPitch:10,aa:1.5,ad:1,as:1,ar:3,dTime:.7,dFb:.65,dMix:.45}]
 ];
 const FACT=F.map(([n,p,s])=>({n,p:clone(p),s:s?clone(s):null}));
 let MB={slots:clone(FACT),cur:8};
 try{const s=JSON.parse(localStorage.getItem('v3monoBanks')||'null');if(s&&s.slots&&s.slots.length===40)MB=s;}catch(_){}
 let bank=Math.floor(MB.cur/8),armSave=false,pendName='';
 const saveMB=()=>{try{localStorage.setItem('v3monoBanks',JSON.stringify(MB));}catch(_){}};

 const box=$('#presets');box.innerHTML='';box.classList.add('mbank');
 box.innerHTML='<span class="lab">Suoni</span><div class="mbk" role="group" aria-label="Banchi"></div><span class="mbn" id="mBankName"></span><div class="msl" id="mSlots"></div>'+
  '<span class="msv"><input id="mName" maxlength="18" aria-label="Nome del suono"><button class="btn" id="mSave">SALVA</button><button class="btn" id="mSaveIn">SALVA IN…</button><button class="btn" id="mFact">FABBRICA</button></span>';
 const bk=box.querySelector('.mbk'),sl=$('#mSlots');
 BANKS.forEach((n,i)=>{const b=document.createElement('button');b.className='btn';b.textContent=i+1;b.title=n+' · trascina su un altro banco per copiarlo';b.setAttribute('aria-label',n);b.onclick=()=>{bank=i;mbR();};bk.appendChild(b);});
 for(let k=0;k<8;k++){const b=document.createElement('button');b.className='btn';b.onclick=()=>{const i=bank*8+k;if(armSave){armSave=false;$('#mSaveIn').classList.remove('on');store(i);mbR();return;}mLoad(i);};sl.appendChild(b);}
 function mbR(){
  bk.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i===bank));
  $('#mBankName').textContent=BANKS[bank];
  sl.querySelectorAll('button').forEach((b,k)=>{const i=bank*8+k;b.dataset.pk='mono';b.dataset.pi=i;b.title='Trascina su un altro suono per scambiarli · Alt per copiare';b.textContent=MB.slots[i].n;b.classList.toggle('on',i===MB.cur);});
  if(document.activeElement!==$('#mName')&&!armSave)$('#mName').value=MB.slots[MB.cur].n;
 }
 function mLoad(i){
  i=((i%40)+40)%40;initAudio();const wasPlaying=playing;voices.slice().forEach(v=>v.stop());
  const s=MB.slots[i];P=merge(DEFAULT,s.p);
  if(s.s){steps=clone(s.s.steps);R.bpm=s.s.bpm;R.rate=s.s.rate;R.len=s.s.len||8;if(mode!=='seq'){panic();mode='seq';modeR();}
   toast(s.n+' · SEQ '+R.bpm+' BPM · ▶ / spazio',2600);}
  MB.cur=i;bank=Math.floor(i/8);
  renders.forEach(f=>f());envAfter();monoR();applyGlobals();try{clkR();renderPads();}catch(_){}
  if(wasPlaying)slidePrev=null;mbR();saveMB();
 }
 function store(i){
  const n=(pendName||$('#mName').value||'').trim()||MB.slots[i].n;pendName='';
  MB.slots[i]={n,p:clone(P),s:mode==='seq'?{steps:clone(steps),bpm:R.bpm,rate:R.rate,len:R.len}:null};
  MB.cur=i;bank=Math.floor(i/8);saveMB();mbR();toast('Suono '+(bank+1)+'·'+(i%8+1)+' salvato: '+n);
 }
 $('#mSave').onclick=()=>store(MB.cur);
 $('#mSaveIn').onclick=()=>{armSave=!armSave;pendName=armSave?$('#mName').value:'';$('#mSaveIn').classList.toggle('on',armSave);if(armSave)toast('Tocca il suono dove salvare',3000);};
 $('#mFact').onclick=()=>{MB.slots[MB.cur]=clone(FACT[MB.cur]);mLoad(MB.cur);toast('Ripristinato il suono di fabbrica');};
 $('#mName').addEventListener('keydown',e=>e.stopPropagation());
 mbR();
 window.vProgName0=()=>(bank+1)+'·'+(MB.cur%8+1)+'  '+(MB.slots[MB.cur].n||'').toUpperCase();
 // ◀ ▶ del programma (tastiera MIDI) anche sul mono
 const da=doAct;doAct=function(id){if(screen===0){mLoad(MB.cur+(id==='act:prev'?-1:1));return;}da(id);};
 window.monoBank={load:mLoad,get:()=>MB,ops:{
  name:i=>MB.slots[i].n,bankName:k=>BANKS[k],
  swap(i,j){const t=MB.slots[i];MB.slots[i]=MB.slots[j];MB.slots[j]=t;if(MB.cur===i)MB.cur=j;else if(MB.cur===j)MB.cur=i;saveMB();mbR();},
  copy(i,j){MB.slots[j]=clone(MB.slots[i]);saveMB();mbR();},
  bank(k){bank=k;mbR();},
  copyBank(a,b){for(let k=0;k<8;k++)MB.slots[b*8+k]=clone(MB.slots[a*8+k]);saveMB();mbR();}}};

 // ---------- fila dei passi del sequencer (vista Mac) ----------
 const row=document.createElement('div');row.className='stepRow';row.id='stepRow';
 row.innerHTML='<span class="lab">SEQ · PASSI</span><div class="sts"></div><button class="btn" id="stPlay">▶ SEQ</button>';
 $('#dock .tr').insertAdjacentElement('afterend',row);
 const sts=row.querySelector('.sts');
 for(let i=0;i<8;i++){const b=document.createElement('button');b.className='st';b.setAttribute('aria-label','Passo '+(i+1));
  b.innerHTML='<i></i><b>'+(i+1)+'</b><em></em>';b.onclick=()=>{steps[i].on=steps[i].on?0:1;renderPads();};sts.appendChild(b);}
 function stR(){sts.querySelectorAll('.st').forEach((b,i)=>{const s=steps[i];b.classList.toggle('on',!!s.on);b.classList.toggle('cur',i===curStep);b.classList.toggle('out',i>=R.len);b.classList.toggle('acc',!!s.acc);
  b.querySelector('em').textContent=s.on?nName(s.n):'—';b.setAttribute('aria-pressed',!!s.on);});}
 const rp=renderPads;renderPads=function(){rp();stR();};
 const sc=setCur;setCur=function(i){sc(i);stR();};
 $('#stPlay').onclick=()=>{if(mode!=='seq'){panic();mode='seq';modeR();}$('#play').click();};
 const playBtn=$('#play');new MutationObserver(()=>$('#stPlay').classList.toggle('on',playBtn.classList.contains('on'))).observe(playBtn,{attributes:true,attributeFilter:['class']});
 stR();

 // ---------- pannello in stile anni '70 (vista Mac) ----------
 const panel=$('#panel'),mods=[...panel.children].filter(m=>m.classList.contains('mod'));
 ['osc','mix','filt','fenv','aenv','lfo','perf','echo','clk'].forEach((n,i)=>mods[i]&&mods[i].classList.add('ga-'+n));
 ['CONTROLLI','OSCILLATORI','MIXER','MODIFICATORI','USCITA','RITMO'].forEach((t,i)=>{const c=document.createElement('div');c.className='mcap c'+(i+1);c.textContent=t;panel.appendChild(c);});
 // nel pannello Mac i livelli e gli interruttori degli oscillatori stanno nel mixer, come sugli strumenti originali
 const mixOsc=document.createElement('div');mixOsc.id='mixOsc';
 const moved=[];
 document.querySelectorAll('#oscs > *').forEach((r,i)=>{
  const rk=r.querySelector('.rocker'),lv=[...r.querySelectorAll('.knob')].find(k=>(k.querySelector('.kl')||{}).textContent==='Livello');
  if(rk&&lv)moved.push({rk,lv,rkP:rk.parentNode,lvP:lv.parentNode,rkNext:rk.nextSibling,lvNext:lv.nextSibling});});
 function mixLayout(){
  const want=document.body.classList.contains('desk');
  const sv=document.querySelector('.msv');if(want&&sv.parentNode!==$('#dock .tr'))$('#dock .tr').appendChild(sv);else if(!want&&sv.parentNode!==box)box.appendChild(sv);
  if(want&&!mixOsc.parentNode){$('#mix').insertAdjacentElement('beforebegin',mixOsc);
   moved.forEach((m,i)=>{const line=document.createElement('div');line.className='mxl';line.appendChild(m.rk);line.appendChild(m.lv);mixOsc.appendChild(line);});panel.classList.add('mm');}
  else if(!want&&mixOsc.parentNode){moved.forEach(m=>{m.rkP.insertBefore(m.rk,m.rkNext&&m.rkNext.parentNode===m.rkP?m.rkNext:null);m.lvP.insertBefore(m.lv,m.lvNext&&m.lvNext.parentNode===m.lvP?m.lvNext:null);});mixOsc.innerHTML='';mixOsc.remove();panel.classList.remove('mm');}
 }
 mixLayout();addEventListener('resize',()=>{mixLayout();if(window.fitAll)requestAnimationFrame(fitAll);});
 if(window.fitAll)setTimeout(fitAll,100);
})();
