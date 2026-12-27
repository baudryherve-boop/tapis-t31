// Balade : assemblage de la scène, visite guidée, commandes, bibliothèque de trajets
import * as T from 'three';
import {lire,attendre,mobile,poserRelief,terrain,alt,altSol,nature,tablier,deplier,ombrer,oublier,PONT,SOL,BR,SOLV,BRUIT} from './monde.js';
import {immeubles} from './immeubles.js';
import {poserSol,matSol,temps,plage,pelouses} from './sol.js';
import {chargerHorizon,poserHorizon} from './horizon.js';
import {palmiers} from './palmiers.js';
import {poserEau,tabliers,voisins,suspendus,ouvrages} from './ponts.js';
import {arbres,voitures,mobilier,enseignes,ecrans,monuments,vapeur} from './rue.js';
import {chaine} from './rendu.js';
import {chargerPietons,marcheur,passants} from './pietons.js';
import {matieres,AMB,ambiance,eclairer,uVille} from './monde.js';
import {moment,affluence} from './heure.js';
import {gpx,horaire,enregistrer} from './gpx.js';
import {chargerNature,poserNature,NAT} from './nature.js';
import {preparerSilhouettes} from './silhouettes.js';
import {fenetres} from './fenetres.js';
import {sons,ambianceSonore,pauseSon} from './sons.js';
const $=i=>document.getElementById(i);if(mobile)document.body.classList.add('tactile');
const D=Math.PI/180,souffle=()=>new Promise(r=>setTimeout(r,20)),memo=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}},fr=n=>String(n).replace('.',','),FIXE=location.hash.startsWith('#fixe'),TAPIS=(location.hash.match(/^#tapis=(\w+)/)||[])[1];
// écran intégré à Coach T31 (#tapis=<trajet>) : l'appli commande la position, la page ne montre que la vue et n'écrit aucun réglage
const versAppli=m=>{if(TAPIS&&parent!==self)parent.postMessage({balade:TAPIS,...m},location.origin)};if(TAPIS)document.body.classList.add('tapis');
const garde_=(k,v)=>TAPIS&&v!==undefined?null:memo(k,v);
const av_=p=>{$('barre').firstChild.style.width=p+'%';$('etat').textContent=`Chargement des rues… ${p} %`};
// ---- réglages gardés d'une visite à l'autre ----
const OPT={amb:'lieu',meteo:'clair',date:'',sais:'automne',dvoit:100,dpiet:100,auto2:0,vue:'sol',qual:'auto',bat:false,survol:true,voix:true,fant:true,sons:true,vol:.5,but:0,plan:'tourne',zoom:600,op:75,g_mode:'pente',g_v:5.5,g_duree:120,g_pause:0,g_pas:'5'};try{Object.assign(OPT,JSON.parse(garde_('ny-reglages')||'{}'))}catch{}
if(!OPT.auto2){OPT.amb='lieu';OPT.auto2=1}
const garderOpt=()=>garde_('ny-reglages',JSON.stringify(OPT));if(TAPIS)Object.assign(OPT,{amb:'jour',sais:'ete',vue:'sol',survol:false,voix:false,fant:false,but:0});if(FIXE){const h=n=>(location.hash.match(new RegExp(n+'=(\\w+)'))||[])[1];Object.assign(OPT,{amb:h('amb')||'jour',meteo:h('met')||'clair',date:(h('t')||'').replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)$/,'$1-$2-$3T$4:$5'),dvoit:+(h('dv')||100),dpiet:+(h('dp')||100),sais:h('sais')||'automne',qual:h('q')||'max',vue:'sol',survol:false,voix:false,sons:false,fant:false})}
poserEau.temps=temps;
try{
await Promise.all([chargerPietons(),matieres(),preparerSilhouettes()]);
const TRAJETS=await lire('trajets.json');
const polices=Promise.race([Promise.all(['700 34px Overpass','800 34px Overpass','500 34px Overpass'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
const rendu=new T.WebGLRenderer({canvas:$('scene'),antialias:false,powerPreference:'high-performance'});
rendu.toneMapping=T.NoToneMapping;rendu.shadowMap.enabled=true;rendu.shadowMap.type=T.PCFSoftShadowMap;rendu.shadowMap.autoUpdate=false;
const cam=new T.PerspectiveCamera(65,1,.15,9000),soleil=new T.DirectionalLight(AMB.solC,AMB.solI),RO=mobile?34:48;soleil.castShadow=true;soleil.shadow.mapSize.setScalar(mobile?2048:4096);Object.assign(soleil.shadow.camera,{left:-RO,right:RO,top:RO,bottom:-RO,near:1,far:170});soleil.shadow.bias=-.0015;soleil.shadow.normalBias=.05;
const ciel=()=>{const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sol:{value:SOLV},br:{value:BR},ct:{value:new T.Vector3(...AMB.ciel)},cl:{value:AMB.cl},sc:{value:new T.Color(AMB.solC)},nu:{value:AMB.nui},im:{value:Object.assign(new T.TextureLoader().load('data/ciel.jpg'),{wrapS:T.RepeatWrapping,generateMipmaps:false,minFilter:T.LinearFilter})},ph:{value:AMB.n==='jour'||AMB.vrai&&AMB.n==='clair'&&AMB.vrai[1]>25&&AMB.vrai[1]<50?1:0}},vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:BRUIT+`varying vec3 P;uniform vec3 sol,br,ct,sc;uniform float cl,nu,ph;uniform sampler2D im;
float f5(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*gr(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(P);float y=max(d.y,0.),mu=max(dot(d,sol),0.);vec3 h=br*1.05;vec3 c=mix(h,vec3(.085,.24,.60)*ct*vec3(ct.b,1.,1./max(.3,ct.b)*.8+.2),1.-exp(-y*3.4));c+=sc*(pow(mu,1400.)*30.+pow(mu,60.)*.5+pow(mu,7.)*.16)*(1.-nu);
vec2 q=d.xz/(y+.10)*1.15;vec2 w=vec2(f5(q*.8+2.),f5(q*.8+7.));float n=f5(q+w*1.1),n2=f5(q+w*1.1+sol.xz*.16);float k=smoothstep(mix(.50,.18,clamp(cl-1.,0.,1.)),mix(.80,.5,clamp(cl-1.,0.,1.)),n)*smoothstep(.0,.16,y);float li=clamp(.62+(n-n2)*3.2,0.,1.35);vec3 cb=mix(vec3(.42,.47,.56)*ct,vec3(1.18,1.12,1.04)*mix(vec3(1.),sc,.55),li);if(cl>1.5)k=max(k,.8*smoothstep(0.,.1,y));if(cl>1.5)cb=br*(.75+.5*n);c=mix(c,cb+sc*pow(mu,10.)*.5*(1.-nu),k*(cl>1.5?.9:.86*cl)*(1.-nu*.6));if(nu>.9){vec2 s=d.xz/(d.y+.3)*170.;c+=step(.9965,hz(floor(s)))*smoothstep(.4,.1,length(fract(s)-.5))*.35*(1.-k);c+=vec3(.16,.10,.06)*exp(-y*5.);}if(ph>.5){float a=atan(d.x,-d.z)-atan(sol.x,-sol.z);vec2 u=vec2(.5+a/6.28318,1.-acos(clamp(max(d.y,.002),-1.,1.))/3.14159*1024./540.);vec3 t=texture2D(im,u).rgb;t=t*t*vec3(5.2,6.3,6.6);c=mix(br*1.15,t,smoothstep(-.01,.10,d.y));}gl_FragColor=vec4(c,1.);}`}),e=new T.Mesh(new T.SphereGeometry(100,40,24),m);e.frustumCulled=false;e.renderOrder=10;return e};
// cliché de la rue pour les reflets, refait tous les 14 m
const RC=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),CC=new T.CubeCamera(.5,6000,RC),VIDE=new T.CubeTexture(Array(6).fill(Object.assign(document.createElement('canvas'),{width:1,height:1})));VIDE.needsUpdate=true;let rx=1e9,rz=0;
function reflets(){if(Math.hypot(o.x-rx,o.z-rz)<14)return;rx=o.x;rz=o.z;uVille.uEnvOn.value=0;uVille.uEnv.value=VIDE;CC.position.set(o.x,o.y+3.2,o.z);CC.update(rendu,scene);uVille.uEnv.value=RC.texture;uVille.uEnvOn.value=1}
// trois niveaux de qualité ; en automatique, la page monte ou descend selon la fluidité mesurée
const NIV=['eco','eq','max'];let niv=1,image=null,RAT=Math.min(devicePixelRatio||1,mobile?2:2.5),reduit=1;
function qualite(n){niv=n;image?.fin();image=chaine(rendu,n<2,n?4:0);if(n<2){uVille.uEnvOn.value=0;uVille.uEnv.value=VIDE}rx=1e9;ratio=Math.max(.6,RAT*(n?1:.8)*reduit)}

// ---- le trajet en cours ----
let PA=29*D,nature_=null,scene=new T.Scene(),C={},LG=1,surP=()=>[0,0],altR=()=>0,DITS=[],LIEUX=[],RUES=[],PARCS=[],EAUX=[],suivre=[],nt=0,nEcr=0,pret=false,VB=6/3.6;
// heure, météo, saison : fixes, ou déduites de l'heure et de la date
let AFF={voit:1,piet:1},MO=null;const AUTO=['lieu','moi','date'],estAuto=()=>AUTO.includes(OPT.amb);
const vert=s=>['canyon','cap','machu','santorin','sanary','sydney','vegas','miami','sf','sedona'].includes(C.id)?'ete':s;   // végétation persistante
function eclairage(){if(estAuto()){MO=moment(OPT.amb,OPT.date,C.id,C.geo);ambiance(OPT.meteo,vert(MO.sais),C,MO);AFF=affluence(MO,!!C.nat,OPT.meteo!=='clair')}else{MO=null;ambiance(OPT.amb,vert(OPT.sais),C);AFF={voit:OPT.amb==='nuit'?.6:1,piet:OPT.amb==='nuit'?.55:OPT.amb==='pluie'?.6:1}}}
const NSAIS={hiver:'hiver',printemps:'printemps',ete:'été',automne:'automne'},ciel_=h=>h<-14?'nuit':h<-3?(MO.h<12?'aube':'crépuscule'):h<1?(MO.h<12?'lever du soleil':'coucher du soleil'):'soleil à '+Math.round(h)+'° au-dessus de l\u2019horizon';
const surPlace=()=>MO?`Sur place : ${MO.texte}, ${NSAIS[MO.sais]}, ${ciel_(MO.ha)}.`:'';
function vider(){scene.traverse(e=>{if(e===soleil||e===soleil.target)return;e.geometry?.dispose();e.customDepthMaterial?.dispose();for(const m of[e.material].flat())if(m){m.map?.dispose();m.dispose()}if(e.isInstancedMesh)e.dispose()});scene.clear();oublier()}
async function charger(id,suite=null){pret=false;arreterVol();const J=TRAJETS.find(t=>t.id===id)||TRAJETS[0];id=J.id;$('attente').hidden=false;$('attente').style.opacity=1;$('quel').textContent=(J.fam==='ny'?'New York : ':'')+J.t;av_(0);attendre(J.o[0]);
 const lieuJ=J.nat;const L=await Promise.all(['conf','bati','sol',lieuJ?'':'relief','rue','objets','plan','ponts'].map(n=>n?lire(id+'/'+n+'.json',av_):null));const NI=lieuJ?await chargerNature(id,()=>{}):null,HZ=L[0].hor?await chargerHorizon(id):null;const[conf,bat,solD,rel,rue,obj,planD,ponts]=L;
 $('etat').textContent='Construction des rues…';await polices;await souffle();vider();C=conf;PA=conf.nat?0:(conf.pa??29)*D;eclairage();cam.near=conf.nat||HZ?.25:.15;cam.far=conf.nat?90000:HZ?70000:9000;plage.value=HZ&&conf.hor.mer?1:0;soleil.color.set(AMB.solC);soleil.intensity=AMB.solI;qualite(OPT.qual==='auto'?niv:NIV.indexOf(OPT.qual));rx=1e9;
 scene=new T.Scene();scene.add(soleil,soleil.target,new T.HemisphereLight(AMB.hemC,AMB.hemS,AMB.hemI),ciel());
 PONT.actif=false;if(!NI)poserRelief(rel);nature_?.liberer();nature_=NI?poserNature(NI,conf,obj[4],ponts[3][0][2],scene,temps):null;[RUES,PARCS,EAUX]=[planD[0].map(([n,q])=>[n,paires(q)]),planD[1],planD[2]];
 const verts=PARCS.filter(p=>aire(p[1])>6e4&&p[0]!=='Hudson River Park').map(p=>p[1]);
 const mSol=NI?matSol():poserSol(solD,rue,rel[0],scene,(x,z)=>verts.some(p=>dedans(p,x,z)),!!HZ);if(HZ)poserHorizon(HZ,conf,scene);await souffle();
 poserEau(ponts[2],scene,mSol,!!(HZ&&conf.hor.mer));const mG=tabliers(ponts[0],scene),autos=voisins(ponts[1],scene,mG);if(conf.suspendus)suspendus(conf.suspendus,ponts[1],surP,scene);await souffle();
 const im=immeubles(bat,scene,conf);nt=im.nt;await souffle();$('etat').textContent='Calcul des ombres…';await souffle();ombrer(im.vol,conf.bornes);if(AMB.nui)eclairer(obj[1].filter(m=>m[0]===2||m[0]===12).map(m=>[m[1]/10,m[2]/10,m[0]===2?1.9:1.3]));await souffle();
 // parcours
 const[ARB,MOB,PLQ,ENS,RT]=obj,NP=RT.length/2,X0=RT.filter((_,i)=>!(i%2)).map(v=>v/20),Z0=RT.filter((_,i)=>i%2).map(v=>v/20),cu=[0];for(let i=1;i<NP;i++)cu.push(cu[i-1]+Math.hypot(X0[i]-X0[i-1],Z0[i]-Z0[i-1]));LG=cu[NP-1];
 surP=s=>{s=Math.max(0,Math.min(LG,s));let a=0,b=NP-1;while(b-a>1){const m=a+b>>1;cu[m]<=s?a=m:b=m}const k=(s-cu[a])/(cu[b]-cu[a]||1);return[X0[a]*(1-k)+X0[b]*k,Z0[a]*(1-k)+Z0[b]*k]};
 const HP=ponts[3];altR=NI?s=>nature_.hautChemin(...surP(s)):s=>{for(const[a,b,y]of HP)if(s>=a&&s<=b){const u=Math.min(y.length-1.001,(s-a)/2),i=Math.floor(u);return(y[i]+(y[i+1]-y[i])*(u-i))/20}return altSol(...surP(s))};
 DITS=conf.DITS.map(([s,t])=>({s,t}));LIEUX=conf.LIEUX;
 const maj=[arbres(NI?[...ARB,...nature_.ARB]:ARB.filter(a=>a[4]!==5),scene,conf),palmiers(ARB,scene,conf)],mM=mobilier(MOB,scene,conf),mE=enseignes(ENS,PLQ,scene),mV=voitures(rue[4],rue[3],autos,scene,()=>[Math.min(1,OPT.dvoit/100),OPT.dvoit/100*AFF.voit],conf),mG2=passants(rue[5],rue[6]||[],scene,{rare:conf.rare||.6,sac:conf.nat?.8:.14,densite:()=>OPT.dpiet/100*AFF.piet});suivre=[...(nature_?[nature_.suivre]:[]),(x,z)=>maj[0](x,z),(x,z)=>maj[1](x,z),...(NI?[]:[pelouses(scene,mobile)]),mM,mE,mV,mG2];
 nEcr=0;if(id==='village'){nEcr=ecrans(bat,scene,temps);monuments(scene,(ponts[2].filter(w=>w[1]===0).sort((a,b)=>b[2].length-a[2].length)[0]||[1300])[0]/100)}ouvrages(conf.mon||[],scene);if(id==='village'||id==='midtown'||id==='downtown')vapeur(surP,scene,temps);
 ombreMoi=marcheur(scene,'#f7b500',1);spectre=marcheur(scene,'#dff1ff',.5);
 POIS=conf.POI.map(p=>({n:p[0],s:p[3]}));profilPret();passages();fondPlans();document.querySelectorAll('[data-km]').forEach(e=>e.textContent=fr(conf.km));document.querySelectorAll('[data-titre]').forEach(e=>e.textContent=conf.titre);
 $('avancement').max=Math.floor(LG);garde_('ny-trajet',id);guide=false;sG=0;dit=-1;nomA='';
 const garde=suite??(FIXE||TAPIS?0:+garde_(cle())||0),rep=garde>30&&garde<LG-30;allerA(rep?garde:0,false);if(!rep){o.inc=.1;if(conf.regard){o.cap=Math.atan2(conf.regard[0]-o.x,o.z-conf.regard[1]);o.inc=.35}}
 $('etat').textContent='Dernières finitions…';await souffle();cadrer();dessiner();pret=true;afficherOpt();$('attente').style.opacity=0;setTimeout(()=>{if(pret)$('attente').hidden=true},650);montrer();
 if(suite!==null)return;const ici_=MO?`${surPlace()} Pour changer : Réglages. `:'';if(rep)dire(ici_+'La visite reprend au dernier point atteint. Tirez le curseur de la courbe pour revenir au départ.',9000);else dire(ici_+(mobile?'Lancez la visite, ou touchez le sol pour avancer et glissez pour regarder.':'Lancez la visite, ou marchez avec les flèches et glissez pour regarder.'),11000)}
const cle=()=>C.id==='village'?'ny-position':'ny-position-'+C.id;
const paires=q=>{const l=[];for(let i=0;i<q.length;i+=2)l.push([q[i],q[i+1]]);return l},aire=p=>{let a=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1];return Math.abs(a/2)};
const capP=s=>{const[ax,az]=surP(Math.min(LG,s+9)),[bx,bz]=surP(Math.max(0,Math.min(s,LG-9)));return Math.atan2(ax-bx,-(az-bz))};

// ---- marche ----
const libre0=(x,z,y)=>{const n=nature(x,z,y);return n>0&&n!==7&&!(C.id==='village'&&Math.hypot(x+812,z-2594)<12&&arche(x,z))},ok=(x,z)=>libre0(x,z,o.y)&&Math.abs(alt(x,z,o.y)-o.y)<1.1;
function arche(x,z){const a=29*D,dx=x+812,dz=z-2594,u=dx*Math.cos(a)+dz*Math.sin(a),v=-dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(u)>4.2&&Math.abs(u)<9.1&&Math.abs(v)<3.7}
function proche(x,z,rm=60){if(libre0(x,z,o.y))return[x,z];for(let r=.5;r<rm;r+=.5)for(let a=0;a<6.28;a+=.5/r){const X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(libre0(X,Z,o.y))return[X,Z]}return null}
const o={x:0,z:0,y:0,cap:0,inc:.05};
const dedans=(p,x,z)=>{let k=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])k=!k;return k};
let nomA='';const TN={brooklyn:'Brooklyn Bridge',highline:'High Line',park:'Bow Bridge'};
const voisin=()=>{const t=tablier(o.x,o.z);if(t!==null&&o.y>t-1.5&&o.y-terrain(o.x,o.z)>1&&TN[C.id]&&!(C.id==='highline'&&o.y<6)&&!(C.id==='park'&&o.z<-3500))return TN[C.id];for(const[n,x,z,r]of LIEUX)if(Math.hypot(o.x-x,o.z-z)<r)return n;for(const[n,p]of PARCS)if(n&&dedans(p,o.x,o.z))return n;let b=42,n=C.reg||'Manhattan';for(const[nom,l]of RUES)for(let i=1;i<l.length;i++){const[ax,az]=l[i-1],[bx,bz]=l[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((o.x-ax)*dx+(o.z-az)*dz)/(dx*dx+dz*dz||1))),e=Math.abs(Math.sin(Math.atan2(dx,-dz)-o.cap)),d=Math.hypot(o.x-ax-dx*t,o.z-az-dz*t)+e*7-(nom===nomA?3:0);if(d<b){b=d;n=nom}}return n};
let tt;const parole=self.speechSynthesis,parler=t=>{if(!OPT.voix||!parole)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';const v=parole.getVoices().find(v=>/^fr/i.test(v.lang));if(v)u.voice=v;parole.speak(u)}catch{}};
function dire(t,ms=8000,voix=false){if(TAPIS){if(voix)versAppli({texte:t});return}if(voix){parole?.cancel();parler(t)}const q=F.D[innerWidth<innerHeight?'debout':'couche'].info,b=$('f_info').getBoundingClientRect();$('texte').style.top=(q&&b.top<innerHeight*.4?b.bottom+10:12)+'px';$('texte').textContent=t;$('texte').style.opacity=1;clearTimeout(tt);tt=setTimeout(()=>$('texte').style.opacity=0,ms)}

let guide=false,sG=0,dC=0,dI=0,rep=0,dit=-1,but=null,tenu=false;const tou={};
function pose(x,z,cap,y,inc=.05){Object.assign(o,{x,z,cap,inc,y});but=null}
const libelle=()=>guide?'Pause':sG>1&&sG<LG-1?'Reprendre':'Visiter';
function etatGuide(v){if(v!==guide)v?debutSeance():finSeance();guide=v;document.body.classList.toggle('guide',v);$('guide').textContent=libelle();$('guide').setAttribute('aria-pressed',v);but=null}
let vit=1;
const duree=(s=LG-sG,v=vit)=>{const m=Math.max(1,Math.round(s/VB/v/60));return m>=60?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:`${m} min`};
const affV=()=>{const t=`×${fr(vit)}, ${duree()}`;if($('fois').textContent!==t){$('fois').textContent=t;$('vitesse').setAttribute('aria-valuetext',`vitesse ${fr(vit)}, reste ${duree()}`)}};
const regler=v=>{vit=Math.max(1,Math.min(12,+v||1));$('vitesse').value=vit;$('vitesse').style.setProperty('--p',(vit-1)/11);affV()};
$('vitesse').oninput=e=>{regler(e.target.value);garde_('ny-vitesse',vit)};
// ---- tapis de course : l'appli envoie la distance parcourue et la vitesse ; entre deux messages, la vue avance d'elle-même ----
const ORD={s:0,v:0,on:false,t:0};
function suivreTapis(dt){const cible=Math.min(LG,ORD.s+(ORD.on?ORD.v*Math.min(3,(performance.now()-ORD.t)/1000):0)),e=cible-sG;if(Math.abs(e)>40){allerA(cible,false);guide=true;vit=0;return}
 const v=ORD.on?Math.max(0,ORD.v+e*.4):Math.abs(e)>.5?e*.8:0;guide=true;vit=v/VB}
if(TAPIS)addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||!e.data||e.data.tapis===undefined)return;const d=e.data;if(d.son!==undefined)sons(!!d.son,OPT.vol);if(Number.isFinite(d.tapis)&&LG>1){ORD.s=Math.max(0,Math.min(1,d.tapis))*LG;ORD.v=Math.max(0,Math.min(25,+d.v||0))/3.6;ORD.on=!!d.on;ORD.t=performance.now()}});
// ---- dénivelé : altitude tous les 10 m, lissée sur 50 m ----
const PAS=10;let NA=2,PRO=[0,0],AMIN=0,AMAX=1,proS=-1;
function profilPret(){NA=Math.floor(LG/PAS)+1;PRO=[];const b=[];for(let i=0;i<NA;i++)b.push(altR(i*PAS));for(let i=0;i<NA;i++){let t=0,n=0;for(let k=-2;k<3;k++)if(b[i+k]!==undefined){t+=b[i+k];n++}PRO.push(t/n)}AMIN=Math.min(...PRO);AMAX=Math.max(...PRO)}
const altP=s=>{const u=Math.min(NA-1.001,s/PAS),i=Math.floor(u);return PRO[i]+(PRO[i+1]-PRO[i])*(u-i)};
// pente en %, mesurée sur 80 m ; vert presque plat, jaune, orange puis rouge ; bleu en descente
const penteA=s=>{const a=Math.max(0,s-40),b=Math.min(LG,s+40);return(altP(b)-altP(a))/(b-a||1)*100},couleurPente=p=>p<-2.5?'#3f86c9':p<2.5?'#3c9b63':p<5?'#f7b500':p<8?'#e8741e':'#c9281e';
let POIS=[],ecart=null;
function profil(force){if(!force&&Math.abs(sG-proS)<2)return;proS=sG;
 const c=$('courbe'),w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,2),x=c.getContext('2d');if(!w)return;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const M0=9,X=t=>M0+t/LG*(w-2*M0),Y=a=>h-3-(a-AMIN)/(AMAX-AMIN||1)*(h-11);
 const bande=(a,b,al)=>{x.globalAlpha=al;for(let t=a;t<b;){const c0=couleurPente(penteA(t+PAS/2));let u=Math.min(b,(Math.floor(t/PAS)+1)*PAS);while(u<b&&couleurPente(penteA(u+PAS/2))===c0)u=Math.min(b,u+PAS);x.beginPath();x.moveTo(X(t),h);x.lineTo(X(t),Y(altP(t)));for(let q=Math.ceil(t/PAS+1e-6)*PAS;q<u;q+=PAS)x.lineTo(X(q),Y(altP(q)));x.lineTo(X(u)+.6,Y(altP(u)));x.lineTo(X(u)+.6,h);x.closePath();x.fillStyle=c0;x.fill();t=u}x.globalAlpha=1};
 bande(0,sG,.95);bande(sG,LG,.45);
 const trait=(l,col)=>{x.beginPath();for(let i=0;i<NA;i++)x.lineTo(X(i*PAS),Y(PRO[i]));x.strokeStyle=col;x.lineWidth=l;x.lineJoin='round';x.stroke()};trait(4.5,'#fbfaf7aa');trait(2,'#16181b');
 for(const p of POIS){x.beginPath();x.arc(X(p.s),Math.max(5,Y(altP(p.s))-1),4,0,7);x.fillStyle='#00623f';x.fill();x.lineWidth=2;x.strokeStyle='#fff';x.stroke()}
 const cx0=X(sG),cy=Y(altP(sG));x.lineWidth=2;x.strokeStyle='#16181b';x.beginPath();x.moveTo(cx0,cy);x.lineTo(cx0,h);x.stroke();x.beginPath();x.arc(cx0,Math.max(8,Math.min(h-7,cy)),6,0,7);x.fillStyle='#16181b';x.fill();x.lineWidth=2.5;x.strokeStyle='#fbfaf7';x.stroke();
 const A0=Math.round(altP(sG)),K=(v,n=2)=>fr((v/1000).toFixed(n));const pe=Math.round(penteA(sG));$('pentes').textContent=`${A0} m, pente ${pe<0?'−':''}${Math.abs(pe)} %`;$('chemin').textContent=`${K(sG,1)} km`;$('ginc').textContent=(pe<0?'−':'')+Math.abs(pe);$('ici').textContent=`${K(sG,1)} km parcourus sur ${K(LG,1)}`+(ecart===null?'':Math.abs(ecart)<3?', avec le fantôme':`, fantôme ${Math.round(Math.abs(ecart))} m ${ecart>0?'devant':'derrière'}`);const v=$('avancement');if(!tenu)v.value=sG;v.setAttribute('aria-valuetext',`${K(sG)} kilomètres sur ${K(LG)}, altitude ${A0} mètres`);affV()}
function situer(parler){let n=-1;DITS.forEach((d,i)=>{if(d.s<=sG)n=i});if(n!==dit){dit=n;if(parler&&n>=0)dire(DITS[n].t,10000,true)}}
function allerA(s,parler=true){sG=Math.max(0,Math.min(LG,s));dC=dI=0;pose(...surP(sG),capP(sG),altR(sG));situer(parler);if(!guide)etatGuide(false);profil(true);mini();garde_(cle(),Math.round(sG))}
let tapS=null;$('avancement').oninput=e=>{if(tapS&&performance.now()-tapS.t<250&&tapS.p)return;tapS=null;allerA(+e.target.value)};
$('avancement').addEventListener('pointerdown',e=>{tenu=true;const r=$('courbe').getBoundingClientRect(),s=(e.clientX-r.left-9)/(r.width-18)*LG,p=POIS.reduce((a,b)=>Math.abs(b.s-s)<Math.abs((a?.s??1e9)-s)?b:a,null);tapS={t:performance.now(),x:e.clientX,p:p&&Math.abs(p.s-s)/LG*(r.width-18)<9?p:null}});
$('avancement').addEventListener('pointerup',e=>{const q=tapS;tapS=null;if(q?.p&&Math.abs(e.clientX-q.x)<6){$('avancement').value=sG;setTimeout(()=>fiche(q.p),0)}});for(const t of['pointerup','pointercancel','change'])$('avancement').addEventListener(t,()=>{tenu=false;tapS=null});
$('guide').onclick=()=>{if(vol){arreterVol();return}if(!guide){if(sG>LG-1){sG=0;dit=-1}dC=dI=0;let b=1e9,k=sG;for(let t=0;t<LG;t+=2){const[a,c]=surP(t),e=Math.hypot(a-o.x,c-o.z)+(Math.abs(t-sG)>60?12:0)+Math.abs(altR(t)-o.y);if(e<b){b=e;k=t}}if(b<70)sG=k}if(!guide&&OPT.sons)sons(true,OPT.vol);if(!guide&&sG<30&&OPT.survol&&!calme)return survoler();etatGuide(!guide)};
const libre=()=>{if(guide){etatGuide(false);o.inc+=dI;o.cap+=dC;dC=dI=0}};
function bouger(dx,dz){const r=.45,t=(x,z)=>ok(x+Math.sign(dx)*r,z)&&ok(x,z+Math.sign(dz)*r)&&ok(x,z);if(t(o.x+dx,o.z+dz)||!ok(o.x,o.z)){o.x+=dx;o.z+=dz;return true}
 const l=Math.hypot(dx,dz),a=Math.atan2(dz,dx);for(const d of[.4,-.4,.8,-.8,1.2,-1.2]){const X=Math.cos(a+d)*l*Math.cos(d),Z=Math.sin(a+d)*l*Math.cos(d);if(ok(o.x+X+Math.sign(X)*r*.7,o.z+Z+Math.sign(Z)*r*.7)&&ok(o.x+X,o.z+Z)){o.x+=X;o.z+=Z;return true}}return false}
const ec=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

// regard au doigt ou à la souris, toucher le sol pour y aller
let pid=null,px=0,py=0,parc=0,t0=0;const cv=$('scene');
cv.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;cv.setPointerCapture(pid);px=e.clientX;py=e.clientY;parc=0;t0=performance.now()});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const k=mobile?.0052:.0036,dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;parc+=Math.abs(dx)+Math.abs(dy);
 if(guide){dC-=dx*k;dI=Math.max(-1,Math.min(1.3,dI+dy*k));rep=performance.now()}else{o.cap-=dx*k;o.inc=Math.max(-1.2,Math.min(1.45,o.inc+dy*k))}});
const fin=e=>{if(e.pointerId!==pid)return;pid=null;if(e.type==='pointerup'&&parc<9&&performance.now()-t0<400)viser(e.clientX,e.clientY)};cv.addEventListener('pointerup',fin);cv.addEventListener('pointercancel',fin);
function viser(X,Y){if(vol){arreterVol();return}if(guide||dr>.05)return;if(cache0&&[...document.querySelectorAll('.f:not([hidden])')].some(f=>{const v=f.getBoundingClientRect();return Y>v.top-6&&Y<v.bottom+6&&X>v.left&&X<v.right}))return;   // ce toucher sert à faire revenir la fenêtre
 const d=new T.Vector3(X/innerWidth*2-1,1-Y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize(),c=cam.position;for(let t=1;t<60;t+=.25){const x=c.x+d.x*t,z=c.z+d.z*t;if(c.y+d.y*t<alt(x,z)){const p=proche(x,z,4);if(p)but={x:p[0],z:p[1],t:performance.now()};return}}}
const FEUILLES=['plan','sources','trajets','telecharger','fiche','reglages'],ouvert=()=>FEUILLES.some(f=>!$(f).hidden);
const TO={ArrowUp:'a',KeyW:'a',ArrowDown:'r',KeyS:'r',ArrowLeft:'g',ArrowRight:'d',KeyA:'q',KeyD:'e',ShiftLeft:'v',ShiftRight:'v'};
addEventListener('keydown',e=>{if(e.key==='Escape'){fermer();return}if(e.target.type==='range'||e.ctrlKey||e.metaKey||!TO[e.code]||ouvert())return;tou[TO[e.code]]=1;if(e.code.startsWith('Arrow'))e.preventDefault();libre()});
addEventListener('keyup',e=>{if(TO[e.code])tou[TO[e.code]]=0});addEventListener('blur',()=>{for(const k in tou)tou[k]=0});

// ---- la fenêtre du bas s'efface après 5 s sans toucher l'écran et revient au premier toucher ----
let cache0=false,te,tr,appui=false;const BO=document.body,bloc=v=>document.querySelectorAll('.f:not(#f_info)').forEach(f=>f.style.pointerEvents=v?'none':'');
function montrer(){cache0=BO.classList.contains('cache');if(cache0&&appui){bloc(true);clearTimeout(tr)}BO.classList.remove('cache');clearTimeout(te);te=setTimeout(()=>{if(appui||ouvert()||!pret||F.bouge||document.querySelector('.f:has(:focus-visible),.f:focus-visible'))return montrer();BO.classList.add('cache')},5000)}
addEventListener('pointerdown',()=>{appui=true;montrer()},true);for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{appui=false;const c=cache0;montrer();cache0=c;clearTimeout(tr);tr=setTimeout(()=>bloc(false),350)}   // le toucher qui les rappelle n'actionne rien
 ,true);
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')montrer()},true);for(const t of['keydown','focusin','input'])addEventListener(t,montrer,true);

// ---- plans : tournés pour que les avenues montent ----

function cadre(w,h,m,A=PA){const co=Math.cos(A),si=Math.sin(A);let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let s=0;s<=LG;s+=20){const[x,z]=surP(s),u=x*co+z*si,v=-x*si+z*co;a=Math.min(a,u);c=Math.max(c,u);b=Math.min(b,v);d=Math.max(d,v)}const k=Math.min((w-2*m)/(c-a),(h-2*m)/(d-b)),U=(a+c)/2,V=(b+d)/2;return{w,h,k,A,sur:(x,z)=>[w/2+(x*co+z*si-U)*k,h/2+(-x*si+z*co-V)*k],inv:(X,Y)=>{const u=(X-w/2)/k+U,v=(Y-h/2)/k+V;return[u*co-v*si,u*si+v*co]}}}
let gP,gT,gE,fP=null,fT=null,fE=null,tE='';
function fond(g,ech,al){const c=document.createElement('canvas');c.width=g.w;c.height=g.h;const x=c.getContext('2d'),chem=p=>{x.beginPath();for(let i=0;i<p.length;i+=2)x.lineTo(...g.sur(p[i],p[i+1]))};x.globalAlpha=al;x.fillStyle='#e9e7e1';x.fillRect(0,0,g.w,g.h);if(NAT){const[X,Z,w,h]=NAT.cad,[a,b]=g.sur(X,Z),[c,d]=g.sur(X+w,Z),[e,f]=g.sur(X,Z+h);x.save();x.setTransform((c-a)/NAT.sat.width,(d-b)/NAT.sat.width,(e-a)/NAT.sat.height,(f-b)/NAT.sat.height,a,b);x.filter='brightness(1.5) saturate(.9)';x.drawImage(NAT.sat,0,0);x.restore();x.globalAlpha=al}
 if(!NAT)for(const[,p]of PARCS){chem(p);x.fillStyle='#b9cfa0';x.fill()}for(const p of EAUX){chem(p);x.fillStyle='#a9c8dc';x.fill()}x.globalAlpha=Math.min(1,al*2);x.lineJoin=x.lineCap='round';x.strokeStyle='#fff';for(const[n,l]of RUES){if(NAT){x.beginPath();for(const[a,b]of l)x.lineTo(...g.sur(a,b));x.lineWidth=ech*.28;x.stroke();continue}const grand=/Avenue|Broadway|Boulevard|Bowery/.test(n);if(ech<5&&!grand)continue;x.beginPath();for(const[a,b]of l)x.lineTo(...g.sur(a,b));x.lineWidth=ech*(grand?.9:.5);x.stroke()}
 x.globalAlpha=1;x.beginPath();for(let s=0;s<=LG;s+=10)x.lineTo(...g.sur(...surP(s)));x.strokeStyle='#16181b';x.lineWidth=ech*1.5;x.stroke();x.strokeStyle=al<1?'#fbfaf7':'#f7b500';x.lineWidth=ech*.85;x.stroke();return c}
function fondPlans(){gP=cadre(1000,1613,110);tE='';
 // grande carte nord en haut, pour le plan qui tourne
 {let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let s=0;s<=LG;s+=20){const[x,z]=surP(s);a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,z);d=Math.max(d,z)}const M=500,k=Math.min(.55,2200/(Math.max(c-a,d-b)+2*M));gT={w:Math.round((c-a+2*M)*k),h:Math.round((d-b+2*M)*k),k,A:0,sur:(x,z)=>[(x-a+M)*k,(z-b+M)*k]};fT=fond(gT,22*k,1)}
 fP=fond(gP,10,1);
 const x=fP.getContext('2d');x.textBaseline='middle';x.font='700 32px Overpass,sans-serif';const pris=[];for(const[n,X,Z]of C.POI){const[a,b]=gP.sur(X,Z);if(a<0||b<0||a>1000||b>1613)continue;x.beginPath();x.arc(a,b,9,0,7);x.fillStyle='#00623f';x.fill();x.lineWidth=3;x.strokeStyle='#fff';x.stroke();const l=x.measureText(n).width;let bon=null;for(const dy of[0,-34,34,-68,68]){for(const c of a>500?[-1,1]:[1,-1]){const u0=c>0?a+20:a-20-l,q=[u0,b+dy-19,u0+l,b+dy+19];if(q[0]<6||q[2]>994||pris.some(p=>p[0]<q[2]&&p[2]>q[0]&&p[1]<q[3]&&p[3]>q[1]))continue;bon=[q,dy];break}if(bon)break}if(!bon)continue;pris.push(bon[0]);x.textAlign='left';x.lineWidth=8;x.strokeStyle='#e9e7e1';x.strokeText(n,bon[0][0],b+bon[1]+3);x.fillStyle='#16181b';x.fillText(n,bon[0][0],b+bon[1]+3)}}
function fleche(x,g,t){const[a,b]=g.sur(o.x,o.z);x.save();x.translate(a,b);x.rotate(o.cap+dC-g.A);x.fillStyle='#c9281e';x.strokeStyle='#fff';x.lineWidth=t*.17;x.beginPath();x.moveTo(0,-t);x.lineTo(t*.63,t*.66);x.lineTo(0,t*.34);x.lineTo(-t*.63,t*.66);x.closePath();x.stroke();x.fill();x.restore()}
const cx=$('carte').getContext('2d'),cm=$('mini').getContext('2d');
function plan(){cx.drawImage(fP,0,0);fleche(cx,gP,32)}
function mini(){if(!fT)return;const c=$('mini'),r=Math.min(devicePixelRatio||1,2),W=Math.round(c.clientWidth*r),H=Math.round(c.clientHeight*r);if(!W||!H)return;if(c.width!==W||c.height!==H){c.width=W;c.height=H;tE=''}cm.setTransform(1,0,0,1,0,0);cm.clearRect(0,0,W,H);
 const pr=(g,l)=>{if(sG>5){cm.beginPath();for(let s=0;s<=sG;s+=12)cm.lineTo(...g.sur(...surP(s)));cm.lineTo(...g.sur(...surP(sG)));cm.strokeStyle='#f7b500';cm.lineWidth=l;cm.lineJoin=cm.lineCap='round';cm.stroke()}};
 if(OPT.plan==='entier'){if(tE!==C.id){tE=C.id;gE=[PA,PA-Math.PI/2,0].map(a=>cadre(W,H,10*r,a)).sort((a,b)=>b.k-a.k)[0];fE=fond(gE,2.6*r,.45)}cm.drawImage(fE,0,0);pr(gE,2.6*r);fleche(cm,gE,10*r);return}
 const tourne=OPT.plan==='tourne',cap=o.cap+dC,k=W/OPT.zoom/gT.k,cy=tourne?H*.66:H/2,[a,b]=gT.sur(o.x,o.z);cm.globalAlpha=.78;cm.translate(W/2,cy);if(tourne)cm.rotate(-cap);cm.scale(k,k);cm.translate(-a,-b);cm.drawImage(fT,0,0);pr(gT,18*gT.k);cm.globalAlpha=1;
 for(const p of POIS){const[u,v]=gT.sur(...surP(p.s));cm.beginPath();cm.arc(u,v,4*r/k,0,7);cm.fillStyle='#00623f';cm.fill();cm.lineWidth=1.6*r/k;cm.strokeStyle='#fff';cm.stroke()}
 if(tourne){cm.setTransform(1,0,0,1,W/2,cy);const t=9*r;cm.fillStyle='#c9281e';cm.strokeStyle='#fff';cm.lineWidth=2*r;cm.beginPath();cm.moveTo(0,-t);cm.lineTo(t*.63,t*.66);cm.lineTo(0,t*.34);cm.lineTo(-t*.63,t*.66);cm.closePath();cm.stroke();cm.fill()}else{cm.setTransform(1,0,0,1,W/2-a,cy-b);fleche(cm,gT,9*r)}}
let rouv=null;const fermer=()=>{for(const f of FEUILLES)$(f).hidden=true;rouv?.focus();rouv=null};
const ouvrir=(f,b)=>{fermer();libre();$(f).hidden=false;rouv=b;$(f).scrollTop=0;$(f).querySelector('button').focus()};
$('bplan').onclick=()=>{ouvrir('plan',$('bplan'));plan()};$('bsrc').onclick=()=>ouvrir('sources',$('bregl'));$('bregl').onclick=()=>{afficherOpt();ouvrir('reglages',$('bregl'))};
document.querySelectorAll('[data-ferme]').forEach(b=>b.onclick=fermer);
$('carte').onclick=e=>{const r=$('carte').getBoundingClientRect(),[X,Z]=gP.inv((e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*1613);let b=1e9,k=0;for(let t=0;t<LG;t+=4){const[a,c]=surP(t),d=Math.hypot(a-X,c-Z);if(d<b){b=d;k=t}}fermer();allerA(k)};

// ---- bibliothèque ----
const NS='http://www.w3.org/2000/svg',el=(n,a={},...e)=>{const x=n.startsWith('s:')?document.createElementNS(NS,n.slice(2)):document.createElement(n);for(const k in a)k==='texte'?x.textContent=a[k]:x.setAttribute(k,a[k]);x.append(...e);return x};
// plusieurs familles de parcours : un filtre en haut, un titre par famille
const FAM={villes:'Villes du monde',ny:'New York',nature:'Paysages'};let fam='';
function bibliotheque(){const L=$('liste');L.textContent='';const G=[...new Set(TRAJETS.map(t=>t.fam).filter(Boolean))],T_=G.length>1?G.flatMap(f=>TRAJETS.filter(t=>t.fam===f&&(!fam||fam===f))):TRAJETS;let vu='';
 if(G.length>1)L.append(el('div',{class:'filtres',role:'group','aria-label':'Famille de parcours'},...['',...G].map(f=>{const b=el('button',{'aria-pressed':f===fam,texte:`${f?FAM[f]:'Tous'} (${f?TRAJETS.filter(t=>t.fam===f).length:TRAJETS.length})`});b.onclick=()=>{fam=f;bibliotheque();L.querySelector('.filtres [aria-pressed=true]').focus()};return b})));
 for(const t of T_){if(G.length>1&&t.fam!==vu){vu=t.fam;L.append(el('h3',{texte:FAM[vu]}))}const ici=t.id===C.id,b=el('button',{'aria-current':ici,'aria-label':`${t.t}, ${fr(t.km)} km`},el('s:svg',{viewBox:'0 0 300 300','aria-hidden':'true'},el('s:path',{d:t.p||'M0 0',fill:'#b9cfa0'}),el('s:path',{d:t.e||'M0 0',fill:'#a9c8dc'}),el('s:path',{d:t.g||'M0 0',fill:'none',stroke:'#fff','stroke-width':3}),el('s:path',{d:t.r,fill:'none',stroke:'#16181b','stroke-width':11,'stroke-linejoin':'round','stroke-linecap':'round'}),el('s:path',{d:t.r,fill:'none',stroke:'#f7b500','stroke-width':6,'stroke-linejoin':'round','stroke-linecap':'round'})),el('span',{},el('strong',{texte:t.t}),el('em',{texte:`${fr(t.km)} km, ${duree(t.km*1000,1)} à vitesse ×1`+(ici?'. Trajet en cours':'')}),el('span',{class:'fait',texte:avanceTrajet(t)}),el('small',{texte:t.poi.join(', ')})));b.onclick=()=>{fermer();if(!ici)charger(t.id).catch(rate)};L.append(b)}}
$('btraj').onclick=()=>{bibliotheque();ouvrir('trajets',$('btraj'))};

// ---- GPX ----
let dep0=new Date();dep0.setSeconds(0,0);const loc=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16),hm=d=>d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}),hd=m=>{m=Math.round(m);return m>=60?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:`${m} min`};$('g_dep').value=loc(dep0);
const calcul=()=>horaire(PRO,LG,{mode:OPT.g_mode,v:OPT.g_v,duree:OPT.g_duree,pause:OPT.g_pause},POIS.map(p=>p.s)),depart=()=>{const d=new Date($('g_dep').value);return isNaN(d)?dep0:d};
const texteGpx=()=>{const h=calcul();return gpx(C,LG,surP,altR,h,depart(),+OPT.g_pas)};
function resumeGpx(){for(const d of document.querySelectorAll('[data-g]'))d.hidden=!d.dataset.g.split(' ').includes(OPT.g_mode);$('o_v').textContent=fr(OPT.g_v.toFixed(1))+' km/h';$('o_duree').textContent=hd(OPT.g_duree);$('o_pause').textContent=OPT.g_pause?OPT.g_pause+' min':'aucune';const h=calcul();if(!h){$('gresume').textContent='Le fichier ne contiendra aucune heure.';return}const a=depart(),b=new Date(+a+h.total*1000);$('gresume').textContent=`Départ ${hm(a)}, arrivée ${hm(b)}${b.getDate()!==a.getDate()?' le lendemain':''}. Durée ${hd(h.total/60)}, ${fr((LG/h.marche*3.6).toFixed(1))} km/h en moyenne.`}
for(const k of['g_mode','g_v','g_duree','g_pause','g_pas']){$(k).value=OPT[k];$(k).oninput=()=>{OPT[k]=['g_mode','g_pas'].includes(k)?$(k).value:+$(k).value;garderOpt();resumeGpx()}}$('g_dep').oninput=resumeGpx;
$('bgpx').onclick=()=>{$('gres').textContent='';resumeGpx();ouvrir('telecharger',$('bgpx'))};
$('gsave').onclick=async()=>{$('gres').textContent='Préparation du fichier…';$('gres').textContent=await enregistrer((C.fichier||'new-york-')+C.id,texteGpx())};
$('gcopie').onclick=async()=>{const t=texteGpx();try{await navigator.clipboard.writeText(t);$('gres').textContent="Le contenu du GPX est copié. Collez-le dans un fichier texte dont le nom finit par .gpx."}catch{const a=$('gtexte');a.hidden=false;a.value=t;a.focus();a.select();$('gres').textContent='Sélectionnez le texte ci-dessous et copiez-le.'}};

// ---- séance : fantôme (temps du dernier passage, par tronçon de 20 m), étapes et progression ----
let PASS=[],FA=null,gs=0,spectre=null,ombreMoi=null,parcSeance=0,jours=0,pasPh=0,kmDit=0,pentD=0;const cleP=id=>'ny-passage-'+id,lirePass=id=>{try{return JSON.parse(garde_(cleP(id))||'[]')}catch{return[]}};
function passages(){PASS=FIXE?[]:lirePass(C.id);FA=null;ecart=null;parcSeance=0}
function debutSeance(){FA=OPT.fant&&PASS[Math.floor(sG/20)]?PASS.slice():null;gs=sG;ecart=null;kmDit=Math.floor(sG/1000);pentD=0}
function finSeance(){ecart=null;FA=null;if(!FIXE)garde_(cleP(C.id),JSON.stringify(PASS))}
const avanceTrajet=t=>{const n=lirePass(t.id).filter(Boolean).length*20/(t.km*1000);return n<.02?'':n>.97?'Trajet terminé':`Fait à ${Math.round(n*100)} %`};
function suivreSeance(a,b,dt){if(b>a){const i=Math.floor(b/20);tronc.s+=dt;if(i!==tronc.i){if(tronc.i===i-1&&tronc.plein)PASS[tronc.i]=+tronc.s.toFixed(1);tronc.plein=true;tronc.i=i;tronc.s=0}}
 if(FA){let r=dt;while(r>0){const i=Math.floor(gs/20),p=FA[i];if(!p){FA=gs>=LG-25?FA:null;break}const reste=((i+1)*20-gs)/20*p;if(reste>r){gs+=r/p*20;r=0}else{gs=(i+1)*20+1e-4;r-=reste}}ecart=FA?gs-b:null}
 parcSeance+=b-a;if(+OPT.but&&parcSeance>=OPT.but*1000){parcSeance=0;etatGuide(false);garde_(cle(),Math.round(sG));dire(`Étape terminée : ${OPT.but} km. La visite reprendra ici la prochaine fois.`,12000,true)}
 const k=Math.floor(b/1000);if(k>kmDit){kmDit=k;parler(`${k} kilomètre${k>1?'s':''}.`)}const p=penteA(b+60);if(p>=4&&b>pentD&&penteA(b)<4){pentD=b+250;parler(`Montée à ${Math.round(p)} pour cent.`)}}
const tronc={i:-1,s:0,plein:false};
// ---- survol d'introduction : la caméra remonte le début du parcours, puis descend au départ ----
let vol=null,dr=0;const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;
function survoler(){vol={t:0,L:Math.min(LG*.55,1500),u:1e9};BO.classList.add('cache')}
function arreterVol(){if(!vol)return;vol=null;ox0=1e9;if(pret){for(const f of suivre)f(o.x,o.z,0,o.cap);if(!guide)etatGuide(true);montrer()}}
let ox0=1e9;const doux=u=>u*u*(3-2*u);
// ---- réglages ----
const F=fenetres({lire:()=>garde_('ny-fenetres'),garder:v=>garde_('ny-fenetres',v),change:()=>{profil(true);mini()}});
const REG={amb:1,meteo:1,date:1,dvoit:1,dpiet:1,sais:1,vue:1,qual:1,bat:1,survol:1,voix:1,fant:1,sons:1,vol:1,but:1,plan:1,zoom:1,op:1};
function afficherOpt(){for(const k in REG){const c=$('r_'+k);c.type==='checkbox'?c.checked=OPT[k]:c.value=OPT[k]}$('r_verrou').checked=F.verrou;for(const e of document.querySelectorAll('[data-a]'))e.hidden=!e.dataset.a.split(' ').includes(OPT.amb==='date'?'date':estAuto()?'auto':'fixe');$('o_place').textContent=surPlace();$('o_dvoit').textContent=OPT.dvoit+'\u00a0%';$('o_dpiet').textContent=OPT.dpiet+'\u00a0%';$('o_zoom').textContent=OPT.zoom+' m';$('o_op').textContent=OPT.op+'\u00a0%';BO.style.setProperty('--op',1-OPT.op/100)}
for(const k in REG)$('r_'+k).addEventListener($('r_'+k).type==='range'?'input':'change',e=>{const c=e.target;OPT[k]=c.type==='checkbox'?c.checked:c.type==='range'?+c.value:c.value;garderOpt();afficherOpt();
 if(k==='amb'&&OPT.amb==='date'&&!OPT.date){OPT.date=new Date((MO?.t??Date.now())-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);garderOpt();afficherOpt()}
 if(['amb','sais','meteo','date'].includes(k)){if(k==='date'&&!OPT.date)return;const g=sG,p={...o};charger(C.id,g).then(()=>{Object.assign(o,p);montrer();afficherOpt();if(MO)dire(surPlace(),7000)}).catch(rate);fermer()}
 if(k==='qual'){reduit=1;qualite(OPT.qual==='auto'?1:NIV.indexOf(OPT.qual));cadrer();moy=20;tq=0}if(k==='sons'||k==='vol')sons(OPT.sons,OPT.vol);if(k==='voix'&&!OPT.voix)parole?.cancel();if(k==='plan'||k==='zoom')mini()});
$('r_verrou').onchange=e=>F.verrou=e.target.checked;document.querySelectorAll('[data-modele]').forEach(b=>b.onclick=()=>{F.modele(b.dataset.modele);fermer();montrer()});afficherOpt();F.tout();
// ---- fiche d'un lieu ----
function fiche(p){$('ftitre').textContent=p.n;const L=DITS.map(d=>[Math.abs(d.s-p.s),d]).sort((a,b)=>a[0]-b[0]),t=L.filter(l=>l[0]<170).slice(0,2);if(!t.length)t.push(L[0]);const a=el('button',{texte:'Y aller'}),w=el('button',{texte:'Chercher sur Wikipédia'});a.onclick=()=>{fermer();allerA(p.s)};w.onclick=()=>open('https://fr.wikipedia.org/w/index.php?search='+encodeURIComponent(p.n+' '+(C.wiki||'New York')),'_blank','noopener');
 $('lieu_').replaceChildren(...t.map(l=>el('p',{texte:l[1].t})),el('p',{texte:`À ${fr((p.s/1000).toFixed(1))} km du départ, altitude ${Math.round(altP(p.s))} m.`}),el('div',{class:'actions'},a,w));ouvrir('fiche',$('f_profil'))}

// ---- image ----
let ratio=RAT,ox=1e9,oz=0,horl=0;
function cadrer(){const w=innerWidth,h=innerHeight;ratio=Math.max(.6,RAT*(niv?1:.8)*reduit);rendu.setPixelRatio(ratio);rendu.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:62;cam.updateProjectionMatrix();profil(true)}
addEventListener('resize',cadrer);
const V={x:0,y:0,z:0};
function dessiner(dt=0){horl+=dt;temps.value=horl%2000;let cap=o.cap+dC,inc=o.inc+dI;V.x=o.x;V.y=o.y+1.68;V.z=o.z;
 if(vol){const u=doux(Math.min(1,vol.t/9)),s=vol.L*(1-u)*(1-u*.15),[x,z]=surP(s),h=u<.72?1:1-doux((u-.72)/.28),[ax,az]=surP(s+320),c0=u>.9?capP(0):Math.atan2(ax-x,-(az-z));vol.c=vol.c===undefined?c0:vol.c+ec(c0,vol.c)*Math.min(1,dt*1.6);cap=vol.c+ec(o.cap,vol.c)*(1-h);V.x=x*h+o.x*(1-h);V.z=z*h+o.z*(1-h);V.y=o.y+1.68+h*(75+55*Math.sin(Math.min(1,u*1.3)*1.57));V.y=Math.max(V.y,terrain(V.x,V.z)+45*h);inc=-.42*h+o.inc*(1-h)}
 else if(dr>.001){const k=doux(dr);V.x-=Math.sin(cap)*26*k;V.z+=Math.cos(cap)*26*k;V.y+=34*k;V.y=Math.max(V.y,terrain(V.x,V.z)+14*k);inc=inc*(1-k)+(-.62+dI*.6)*k}
 cam.position.set(V.x,V.y,V.z);cam.rotation.set(inc,-cap,0,'YXZ');
 if(vol){if(Math.hypot(V.x-ox0,V.z-(vol.oz||0))>70){ox0=V.x;vol.oz=V.z;for(const f of suivre)f(V.x,V.z,dt,cap)}}else for(const f of suivre)f(o.x,o.z,dt,o.cap);
 pasPh+=dt*(guide?.95+.03*vit:but?.95:0);ombreMoi?.(dr>.25&&!vol,o.x,o.y,o.z,o.cap,pasPh);if(FA&&guide&&ecart!==null&&Math.abs(ecart)>3.5&&Math.abs(ecart)<220){const[x,z]=surP(gs);spectre?.(true,x,altR(gs),z,capP(gs),horl*.95)}else spectre?.(false);
 // l'ombre fine suit le regard, calée sur ses propres pixels
 const a=vol||dr>.4?cap:o.cap+dC,cxs=o.x+Math.sin(a)*RO*.55,czs=o.z-Math.cos(a)*RO*.55,g=RO/8;ox=Math.round(cxs/g)*g;oz=Math.round(czs/g)*g;soleil.target.position.set(ox,Math.max(terrain(ox,oz),o.y-6),oz);soleil.position.copy(SOL).multiplyScalar(85).add(soleil.target.position);soleil.target.updateMatrixWorld();
 imgs++;if(!(imgs%(mobile||niv<2?2:1)))rendu.shadowMap.needsUpdate=true;if(niv===2&&!vol)reflets();image(scene,cam,temps.value)}
let imgs=1,tl=0,av=0,tm=0,tmi=0,moy=20,tq=0,rate2=0,vuV=0;
function pas(t){if(OPT.bat&&t-av<31)return;const reel=t-av,dt=Math.max(0,Math.min(.1,reel/1000||.016));av=t;let bouge=false;
 if(!pret||ouvert())return;
 if(vol){vol.t+=dt;if(vol.t>=9.2)arreterVol()}dr+=((OPT.vue==='drone'?1:0)-dr)*Math.min(1,dt*2.2);if(Math.abs(dr-(OPT.vue==='drone'?1:0))<.002)dr=OPT.vue==='drone'?1:0;if(TAPIS&&!tenu)suivreTapis(dt);const sA=sG;
 if(guide&&!tenu){sG=Math.max(0,Math.min(LG,sG+dt*VB*vit));if(!TAPIS)suivreSeance(sA,sG,dt);const[x,z]=surP(sG),c=capP(sG);o.x=x;o.z=z;o.cap+=ec(c,o.cap)*Math.min(1,dt*(1+.55*vit));o.inc+=(.07-o.inc)*dt;
  if(pid===null&&t-rep>3500){dC=ec(dC,0);dC*=1-Math.min(1,dt*1.1);dI*=1-Math.min(1,dt*1.1)}
  if(dit+1<DITS.length&&sG>=DITS[dit+1].s)situer(true);if(t-tm>4000){tm=t;garde_(cle(),Math.round(sG))}
  if(sG>=LG&&!TAPIS){etatGuide(false);garde_(cle(),0)}bouge=true}
 else if(!guide&&!vol){let a=(tou.a||0)-(tou.r||0),la=(tou.e||0)-(tou.q||0),v=tou.v?9:3.6;const tr=(tou.d||0)-(tou.g||0);if(tr)o.cap+=tr*dt*1.5;
  if(Math.abs(a)<.12)a=0;if(a||la){but=null;const s=Math.sin(o.cap),c=Math.cos(o.cap);bouger((s*a+c*la)*v*dt,(-c*a+s*la)*v*dt);bouge=true}
  else if(but){const dx=but.x-o.x,dz=but.z-o.z,l=Math.hypot(dx,dz),m=Math.min(l,4*dt);if(l<.15||!bouger(dx/l*m,dz/l*m)||t-but.t>20000)but=null;bouge=true}}
 const y=guide?altR(sG):alt(o.x,o.z,o.y);o.y+=(y-o.y)*Math.min(1,dt*8*(guide?Math.max(1,vit*.7):1));profil();if(t-tmi>(OPT.plan==='tourne'?90:250)){tmi=t;if(!BO.classList.contains('cache'))mini()}
 if(t-tl>400){tl=t;const n=voisin();if(n!==nomA){nomA=n;$('lieu').textContent=n}$('gvit').textContent=fr((guide?VB*vit*3.6:0).toFixed(1));const pc=PARCS.some(p=>dedans(p[1],o.x,o.z));ambianceSonore(.4,{parc:pc,eau:presEau(),pluie:AMB.plu,neige:AMB.nei,nuit:AMB.nui>.9})}
 ambianceSonore.pas?.(dt,guide?Math.min(12,VB*vit*3.6):but?4:0)
 // fluidité : descendre d'un cran si l'appareil peine, remonter s'il a de la marge
 if(reel<400&&!vol&&OPT.qual==='auto'){moy=moy*.96+reel*.04;tq+=reel;if(tq>3500){if(moy>(OPT.bat?46:34)){if(niv>1&&reduit>.8){reduit*=.8;qualite(niv)}else if(niv>1){rate2++;qualite(niv-1)}else if(reduit>.62){reduit*=.8;qualite(niv)}else if(niv>0){reduit=1;qualite(0)}cadrer();tq=0;moy=20}else if(moy<18.5&&tq>9000&&niv<2&&!rate2&&reduit===1){qualite(niv+1);cadrer();tq=0}}}
 dessiner(dt)}
const presEau=()=>[[25,0],[-25,0],[0,25],[0,-25]].some(([a,b])=>nature(o.x+a,o.z+b)===7);
document.addEventListener('visibilitychange',()=>{pauseSon(document.hidden);if(document.hidden)parole?.cancel()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();versAppli({echec:true});$('attente').hidden=false;$('attente').style.opacity=1;$('etat').textContent="L'affichage 3D s'est interrompu. Rechargez la page."});
const rate=e=>{console.error(e);$('attente').hidden=false;$('attente').style.opacity=1;$('etat').textContent="Le trajet n'a pas pu se charger. Vérifiez la connexion, puis rechargez la page."};
window.balade={T,cam,o,surP:s=>surP(s),capP,altR:s=>altR(s),get LG(){return LG},get DITS(){return DITS},get scene(){return scene},get C(){return C},dessiner,pas,allerA,charger,texteGpx,rendu,ok,libre0,nature,alt,tablier,terrain,voisin,plan,OPT,F,survoler,get vol(){return vol},fiche:i=>fiche(POIS[i]),drone:v=>{OPT.vue=v?'drone':'sol';dr=v?1:0},etat:()=>({niv,ratio,ecart,dr,guide,sG,dit,vit,pret,id:C.id,nt,nEcr})};
regler(garde_('ny-vitesse'));const veut=TAPIS||(FIXE?location.hash.split(/[=&]/)[1]:garde_('ny-trajet'));
await charger(TRAJETS.some(t=>t.id===veut)?veut:TRAJETS[0].id);
if(!FIXE)rendu.setAnimationLoop(pas);versAppli({pret:true,lg:LG});
}catch(e){console.error(e);versAppli({echec:true});$('attente').hidden=false;$('etat').textContent="La ville n'a pas pu se charger. Vérifiez la connexion, puis rechargez la page."}
