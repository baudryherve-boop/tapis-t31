// Ambiance sonore fabriquée dans la page : rumeur de la ville, vent dans les feuilles, pas, pluie ; l'eau, les voitures, les oiseaux et les cloches viennent de leur vraie direction
let A=null,N={},vol=.5,actif=false,pasT=0,klax=6;
function bruit(brun){const n=A.sampleRate*4,b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;if(brun){l=(l+.02*w)/1.02;d[i]=l*3.5}else d[i]=w}for(let i=0;i<2000;i++){const k=i/2000;d[i]=d[i]*k+d[n-2000+i]*(1-k)}return b}
function piste(b,type,f,q=.5){const s=A.createBufferSource();s.buffer=b;s.loop=true;s.loopEnd=b.duration-2000/A.sampleRate;const x=A.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(x).connect(g).connect(N.tout);s.start();return g}
export function contexte(){if(!A){const K=window.AudioContext||window.webkitAudioContext;if(!K)return null;A=new K()}if(!document.hidden)A.resume?.();return A}
// une source placée dans la scène : on l'entend du bon côté, plus faible avec la distance
const HRTF=!matchMedia('(pointer:coarse)').matches;
function place(ref){const p=A.createPanner();p.panningModel=HRTF?'HRTF':'equalpower';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=1.1;p.connect(N.tout);return p}
const mettre=(p,x,y,z)=>{if(p.positionX){const t=A.currentTime;p.positionX.setTargetAtTime(x,t,.06);p.positionY.setTargetAtTime(y,t,.06);p.positionZ.setTargetAtTime(z,t,.06)}else p.setPosition(x,y,z)};
function source(b,type,f,q,ref){const g=piste(b,type,f,q);g.disconnect();g.p=place(ref);g.connect(g.p);return g}
let oreille=0;
export function ecouter(x,y,z,cap,dt){if(!N.tout||!actif||(oreille-=dt)>0)return;oreille=.05;const l=A.listener,a=Math.sin(cap),b=-Math.cos(cap),t=A.currentTime;if(l.positionX){for(const[k,v]of[['positionX',x],['positionY',y],['positionZ',z],['forwardX',a],['forwardY',0],['forwardZ',b],['upX',0],['upY',1],['upZ',0]])l[k].setTargetAtTime(v,t,.04)}else{l.setPosition(x,y,z);l.setOrientation(a,0,b,0,1,0)}}
// petits sons isolés, posés quelque part autour du promeneur
function cri(x,y,z,ref,f){const p=place(ref);p.positionX?(p.positionX.value=x,p.positionY.value=y,p.positionZ.value=z):p.setPosition(x,y,z);const fin=f(p,A.currentTime+.05);setTimeout(()=>p.disconnect(),fin*1000+400)}
const glisse=(p,t,f0,f1,d,v,type='sine')=>{const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+d*.25);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(p);o.start(t);o.stop(t+d+.02)};
const CRIS={oiseau:(p,t)=>{const n=2+Math.random()*5|0,b=2600+Math.random()*2200;let u=0;for(let i=0;i<n;i++){const d=.06+Math.random()*.09;glisse(p,t+u,b*(1+Math.random()*.35),b*(.8+Math.random()*.5),d,.11);u+=d+.03+Math.random()*.07}return u},
 mouette:(p,t)=>{for(let i=0;i<3;i++)glisse(p,t+i*.34,1500-i*60,900,.3,.10,'triangle');return 1.2},
 cloche:(p,t)=>{const b=520+Math.random()*260;for(let i=0;i<4;i++){const u=i*(.28+Math.random()*.2);for(const[k,v]of[[1,.07],[2.4,.035],[3.9,.018]]){const o=A.createOscillator(),g=A.createGain();o.frequency.value=b*k;g.gain.setValueAtTime(v,t+u);g.gain.exponentialRampToValueAtTime(.0001,t+u+.5/k);o.connect(g).connect(p);o.start(t+u);o.stop(t+u+.55)}}return 2.2},
 marmotte:(p,t)=>{glisse(p,t,2700,2500,.22,.12);return .3},
 grillon:(p,t)=>{for(let i=0;i<9;i++)glisse(p,t+i*.075,4300,4250,.045,.035,'triangle');return .8}};
export function sons(on,v=vol){vol=v;actif=on;if(!on){N.tout?.gain.setTargetAtTime(0,A.currentTime,.2);return}
  if(!contexte())return;if(!N.tout){N.tout=A.createGain();N.tout.gain.value=0;N.tout.connect(A.destination);N.blanc=bruit(false);N.brun=bruit(true);N.ville=piste(N.brun,'lowpass',420);N.feuilles=piste(N.blanc,'bandpass',3400,.4);N.eau=source(N.blanc,'bandpass',620,.5,16);N.jet=source(N.blanc,'bandpass',1500,.45,7);N.auto=source(N.brun,'lowpass',900,.4,5);N.pluie=piste(N.blanc,'highpass',2400)}
  A.resume?.();N.tout.gain.setTargetAtTime(vol,A.currentTime,.4)}
let chant=3;
export function ambianceSonore(dt,{parc,eau,jet,auto,cris,x,y,z,pluie,neige,nuit}){if(!N.tout||!actif)return;Object.assign(sol,{neige,parc});const t=A.currentTime,f=(g,v)=>g.gain.setTargetAtTime(v,t,.8),k=neige?.45:1,ra=1+.35*Math.sin(t*.5)+.2*Math.sin(t*1.31);
  f(N.ville,(parc?.22:.62)*k*(nuit?.6:1));f(N.feuilles,(parc?.035:.008)*ra*k);for(const[n,q,v]of[[N.eau,eau,.42],[N.jet,jet,.34],[N.auto,auto,.9]]){f(n,q?v*(n===N.auto?Math.min(1,.25+q.v/9):ra):0);if(q)mettre(n.p,q.x,q.y??y,q.z)}
  if((chant-=dt)<0&&cris?.length&&!pluie&&!neige){chant=1.5+Math.random()*7;const a=Math.random()*6.283,d=8+Math.random()*30,n=cris[Math.random()*cris.length|0];cri(x+Math.sin(a)*d,y+(n==='cloche'||n==='grillon'?-1:7),z+Math.cos(a)*d,9,CRIS[n])}
  f(N.pluie,pluie?.05:0);
  klax-=dt;if(klax<0){klax=12+Math.random()*30;if(!parc){const g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.014,t+.03);g.gain.setValueAtTime(.014,t+.25);g.gain.linearRampToValueAtTime(0,t+.33);const p=A.createStereoPanner?.();if(p){p.pan.value=Math.random()*1.6-.8;g.connect(p).connect(N.tout)}else g.connect(N.tout);for(const h of[392,494]){const s=A.createOscillator();s.type='triangle';s.frequency.value=h*(.95+Math.random()*.1);s.connect(g);s.start(t);s.stop(t+.35)}}}}
const sol={};
ambianceSonore.pas=(dt,allure)=>{if(!N.tout||!actif)return;const t=A.currentTime,{neige,parc}=sol;
  if(allure>0){pasT-=dt;if(pasT<=0){pasT=allure>7.5?.36:.52-allure*.01;const s=A.createBufferSource(),x=A.createBiquadFilter(),g=A.createGain();s.buffer=N.blanc;x.type='bandpass';x.frequency.value=neige?1500:parc?620:950+Math.random()*250;x.Q.value=1.1;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+(neige?.16:.085));s.connect(x).connect(g).connect(N.tout);s.start(t,Math.random()*3,.2)}}};
export const pauseSon=v=>{if(A)v?A.suspend():A.resume()};
