// Balade : assemblage de la scène, visite guidée, commandes, bibliothèque de trajets
import * as T from 'three';
import {lire,attendre,mobile,poserRelief,terrain,alt,altSol,nature,tablier,deplier,ombrer,oublier,PONT,SOL,BR,SOLV,BRUIT,DENS,habituer,libre as programmeLibre} from './monde.js';
import {immeubles} from './immeubles.js';
import {poserSol,matSol,temps,plage,pelouses} from './sol.js';
import {chargerHorizon,poserHorizon} from './horizon.js';
import {palmiers} from './palmiers.js';
import {poserEau,tabliers,voisins,suspendus,ouvrages} from './ponts.js';
import {arbres,voitures,mobilier,enseignes,ecrans,monuments,vapeur,autoProche} from './rue.js';
import {radiosDuLieu} from './radios.js';
import {SEANCES,dureeSeance,deroule} from './seances.js';
import {VOYAGES,morceau,carnet,carteMonde,trouve} from './carnet.js';
import {faune} from './faune.js';
import {chargerPhotos,photo,credit} from './photos.js';
import {chaine} from './rendu.js';
import {chaineLarge} from './large.js';
import {GPU,chaineGPU,chaineLargeGPU,suivreTextures} from 'moteur-gpu';
import {PRESETS,CURSEURS,CLES,BORNES,OMBRES,dessinerCurseurs} from './qualite.js';
import {facadesRelief} from './relief.js';
import {PRE as PREC,chargerPrecalc,solVille,suivreVille,premieres} from './precalc.js';
import {chargerPietons,marcheur,passants,cycle,MARCHE,ARRET,COURSE} from './pietons.js';
import {FIN,SOBRE,refaireOmbres,matieres,AMB,ambiance,eclairer,uVille} from './monde.js';
import {journee,moment,affluence} from './heure.js';
import {gpx,horaire,enregistrer} from './gpx.js';
import {chargerNature,poserNature,NAT} from './nature.js';
import {CIELS} from './reves.js';
import {preparerSilhouettes} from './silhouettes.js';
import {vues,VUES} from './vues.js';
import {ALLURES,ADAPT,facteur,cadence,balance} from './allure.js';
import {fenetres} from './fenetres.js';
import {sons,ambianceSonore,pauseSon,ecouter} from './sons.js';
import {musique,airDuLieu,AIRS} from './musique.js';
const $=i=>document.getElementById(i);if(mobile)document.body.classList.add('tactile');
const D=Math.PI/180,souffle=()=>new Promise(r=>setTimeout(r,20)),memo=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{return null}},fr=n=>String(n).replace('.',','),FIXE=location.hash.startsWith('#fixe'),TAPIS=(location.hash.match(/^#tapis=(\w+)/)||[])[1];
// écran intégré à Coach T31 (#tapis=<trajet>) : l'appli commande la position, la page ne montre que la vue et n'écrit aucun réglage
const versAppli=m=>{if(TAPIS&&parent!==self)parent.postMessage({balade:TAPIS,...m},location.origin)};if(TAPIS)document.body.classList.add('tapis');
const garde_=(k,v)=>TAPIS&&v!==undefined?null:memo(k,v);
const av_=p=>{$('barre').firstChild.style.width=p+'%';$('etat').textContent=`Chargement des rues… ${p} %`};
// ---- réglages gardés d'une visite à l'autre ----
const OPT={amb:'lieu',meteo:'clair',date:'',sais:'automne',dvoit:100,dpiet:100,auto2:0,vue:'yeux',fov:0,film:false,allure:'tranquille',a_perso:7,adapt:'effort',pas:40,ralenti:true,qual:'auto',...PRESETS.eq,ips:false,moteur:'auto',pgpu:false,bat:false,survol:true,voix:true,fant:true,sons:true,vol:.6,mus:true,air:'lieu',vmus:25,faune:true,photo:true,photot:7,photod:150,seance:'aucune',jourv:'non',palier:-1,temps:0,but:0,plan:'tourne',zoom:600,op:75,g_mode:'pente',g_v:5.5,g_duree:120,g_pause:0,g_pas:'5'};try{Object.assign(OPT,JSON.parse(garde_('ny-reglages')||'{}'))}catch{}
if(OPT.vue==='sol'||!VUES.some(v=>v[0]===OPT.vue))OPT.vue='yeux';if(!OPT.auto2){OPT.amb='lieu';OPT.auto2=1}
const DEN_=FIN?.5:1;const garderOpt=()=>garde_('ny-reglages',JSON.stringify(OPT));const har=n=>(location.hash.match(new RegExp('[&#]'+n+'=(\\w+)'))||[])[1];if(TAPIS)Object.assign(OPT,{amb:har('amb')||'jour',sais:'ete',meteo:har('met')||'clair',jourv:har('jour')||'non',vue:har('vue')||'yeux',photo:har('photo')!=='0',photot:7,photod:150,mus:false,survol:false,voix:false,fant:false,but:0});
// réglages reçus de Coach T31 (adresse, puis messages) : seulement ceux-ci, du même type que l'actuel et dans leurs bornes
const PERMIS={amb:0,meteo:0,date:0,sais:0,jourv:0,dvoit:[0,200],dpiet:[0,200],faune:0,vue:0,fov:[0,200],qual:0,...BORNES,ips:0,palier:[-1,9],pgpu:0,bat:0,pas:[0,100],ralenti:0,survol:0,photo:0,photot:[2,30],photod:[20,600],vol:[0,1],air:0,vmus:[0,100],plan:0,zoom:[100,4000]},
 prendre=q=>Object.keys(q||{}).filter(k=>{const v=q[k],b=PERMIS[k];if(b===undefined||typeof v!==typeof OPT[k]||v===OPT[k]||b&&!(v>=b[0]&&v<=b[1]))return false;OPT[k]=v;return true});
if(TAPIS)try{prendre(JSON.parse(decodeURIComponent((location.hash.match(/&opt=([^&]+)/)||[])[1]||'%7B%7D')))}catch{}
if(FIXE){const h=n=>(location.hash.match(new RegExp(n+'=(\\w+)'))||[])[1];Object.assign(OPT,{amb:h('amb')||'jour',meteo:h('met')||'clair',date:(h('t')||'').replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)$/,'$1-$2-$3T$4:$5'),dvoit:+(h('dv')||100),dpiet:+(h('dp')||100),sais:h('sais')||'automne',qual:h('q')||'max',...Object.fromEntries(CLES.filter(h).map(k=>[k,+h(k)])),vue:'yeux',survol:false,voix:false,sons:false,mus:false,fant:false})}
poserEau.temps=temps;
// le moteur WebGPU échoue sur cet appareil : la page se relance une fois avec l'ancien rendu
function repli(){try{if(sessionStorage.getItem('sans-gpu'))return false;sessionStorage.setItem('sans-gpu','1');if(sessionStorage.getItem('sans-gpu')!=='1')return false;location.reload();return true}catch{return false}}
try{
// le trajet voulu se télécharge en même temps que les éléments communs
const PRE=new Map(),tot=lire('trajets.json'),veut0=TAPIS||(FIXE?location.hash.split(/[=&]/)[1]:garde_('ny-trajet')),pris=n=>{const p=PRE.get(n);PRE.delete(n);return p||lire(n,av_)};
tot.then(l=>{const J=l.find(t=>t.id===veut0)||l[0];attendre(J.o[0]);for(const n of['conf','bati','sol',J.nat?'':'relief','rue','objets','plan','ponts'])if(n){const f=J.id+'/'+n+'.json',p=lire(f,av_);p.catch(()=>{});PRE.set(f,p)}}).catch(()=>{});
await Promise.all([chargerPietons(),matieres(),preparerSilhouettes()]);
const TRAJETS=await tot,CARN=carnet({memo:garde_,TRAJETS});chargerPhotos();
const polices=Promise.race([Promise.all(['700 34px Overpass','800 34px Overpass','500 34px Overpass'].map(f=>document.fonts.load(f))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
const rendu=GPU?new T.WebGPURenderer({canvas:$('scene'),antialias:false,powerPreference:'high-performance'}):new T.WebGLRenderer({canvas:$('scene'),antialias:false,powerPreference:'high-performance'});if(GPU){await rendu.init();rendu.onDeviceLost=()=>repli();let part=false;addEventListener('pagehide',()=>part=true);rendu.backend.device?.lost.then(()=>part||repli());   // une carte graphique arrêtée par le navigateur se dit « destroyed », que three.js ignore
rendu.backend.device?.addEventListener('uncapturederror',e=>{if(/ShaderModule|parsing WGSL|RenderPipeline/.test(e.error?.message)&&!/moteur=gpu/.test(location.hash))repli()})}
rendu.toneMapping=T.NoToneMapping;rendu.shadowMap.enabled=true;rendu.shadowMap.type=GPU?T.PCFShadowMap:T.PCFSoftShadowMap;rendu.shadowMap.autoUpdate=false;
const cam=new T.PerspectiveCamera(65,1,.15,9000),soleil=new T.DirectionalLight(AMB.solC,AMB.solI);let RO=mobile?34:48;soleil.castShadow=true;soleil.shadow.mapSize.setScalar(mobile?2048:4096);Object.assign(soleil.shadow.camera,{left:-RO,right:RO,top:RO,bottom:-RO,near:1,far:170});soleil.shadow.bias=-.0015;soleil.shadow.normalBias=.05;if(GPU)soleil.shadow.autoUpdate=false;
let mCiel=null,hemi=null;const ciel=()=>{const m=mCiel=programmeLibre({ciel:true,side:T.BackSide,depthWrite:false,uniforms:{tp:temps,sol:{value:SOLV},br:{value:BR},ct:{value:new T.Vector3(...AMB.ciel)},cl:{value:AMB.cl},sc:{value:new T.Color(AMB.solC)},nu:{value:AMB.nui},im:{value:Object.assign(new T.TextureLoader().load('data/ciel.jpg'),{wrapS:T.RepeatWrapping,generateMipmaps:false,minFilter:T.LinearFilter})},ph:{value:(OPT.jourv==='non'||!estAuto())&&(AMB.n==='jour'||AMB.vrai&&AMB.n==='clair'&&AMB.vrai[1]>25&&AMB.vrai[1]<50)?1:0}},vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:C.reve?BRUIT+'varying vec3 P;uniform vec3 sol;uniform float tp;\nfloat f5(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*gr(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}\n'+CIELS[C.reve]+'void main(){gl_FragColor=vec4(max(ciel(normalize(P)),0.),1.);}':BRUIT+`varying vec3 P;uniform vec3 sol,br,ct,sc;uniform float cl,nu,ph;uniform sampler2D im;
float f5(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*gr(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(P);float y=max(d.y,0.),mu=max(dot(d,sol),0.);vec3 h=br*1.05;vec3 c=mix(h,vec3(.085,.24,.60)*ct*vec3(ct.b,1.,1./max(.3,ct.b)*.8+.2),1.-exp(-y*3.4));c+=sc*(pow(mu,1400.)*30.+pow(mu,60.)*.5+pow(mu,7.)*.16)*(1.-nu);
vec2 q=d.xz/(y+.10)*1.15;vec2 w=vec2(f5(q*.8+2.),f5(q*.8+7.));float n=f5(q+w*1.1),n2=f5(q+w*1.1+sol.xz*.16);float k=smoothstep(mix(.50,.18,clamp(cl-1.,0.,1.)),mix(.80,.5,clamp(cl-1.,0.,1.)),n)*smoothstep(.0,.16,y);float li=clamp(.62+(n-n2)*3.2,0.,1.35);vec3 cb=mix(vec3(.42,.47,.56)*ct,vec3(1.18,1.12,1.04)*mix(vec3(1.),sc,.55),li);if(cl>1.5)k=max(k,.8*smoothstep(0.,.1,y));if(cl>1.5)cb=br*(.75+.5*n);c=mix(c,cb+sc*pow(mu,10.)*.5*(1.-nu),k*(cl>1.5?.9:.86*cl)*(1.-nu*.6));if(nu>.9){vec2 s=d.xz/(d.y+.3)*170.;c+=step(.9965,hz(floor(s)))*smoothstep(.4,.1,length(fract(s)-.5))*.35*(1.-k);c+=vec3(.16,.10,.06)*exp(-y*5.);}if(ph>.5){float a=atan(d.x,-d.z)-atan(sol.x,-sol.z);vec2 u=vec2(.5+a/6.28318,1.-acos(clamp(max(d.y,.002),-1.,1.))/3.14159*1024./540.);vec3 t=texture2D(im,u).rgb;t=t*t*vec3(5.2,6.3,6.6);c=mix(br*1.15,t,smoothstep(-.01,.10,d.y));}gl_FragColor=vec4(c,1.);}`}),e=new T.Mesh(new T.SphereGeometry(100,40,24),m);e.frustumCulled=false;e.renderOrder=10;return e};
// cliché de la rue pour les reflets, refait tous les 14 m : une face par image, dans le cliché que l'on ne montre pas
const RCS=[0,1].map(()=>new(GPU?T.CubeRenderTarget:T.WebGLCubeRenderTarget)(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})),CCS=RCS.map(r=>new T.CubeCamera(.5,6000,r)),VIDE=new T.CubeTexture(Array(6).fill(Object.assign(document.createElement('canvas'),{width:1,height:1})));VIDE.needsUpdate=true;let rx=1e9,rz=0,rk=0,rf=6;
function reflets(){if(rf>5){if(Math.hypot(o.x-rx,o.z-rz)<14)return;rx=o.x;rz=o.z;rk^=1;rf=0;const c=CCS[rk];if(c.coordinateSystem!==rendu.coordinateSystem){c.coordinateSystem=rendu.coordinateSystem;c.updateCoordinateSystem()}c.position.set(o.x,o.y+3.2,o.z);c.updateMatrixWorld()}
 const R=RCS[rk],X=R.texture,m=GPU?'mipmapsAutoUpdate':'generateMipmaps',on=uVille.uEnvOn.value;uVille.uEnvOn.value=0;suivreTextures();do{X[m]=rf===5;rendu.setRenderTarget(R,rf);rendu.render(scene,CCS[rk].children[rf])}while(++rf<6&&FIXE);X[m]=true;rendu.setRenderTarget(null);uVille.uEnvOn.value=on;if(rf>5){uVille.uEnv.value=X;uVille.uEnvOn.value=1}}
// trois niveaux de qualité ; en automatique, la page monte ou descend selon la fluidité mesurée
const NIV=['eco','eq','max'];let niv=1,image=null,RAT=Math.min(devicePixelRatio||1,mobile?2:2.5),reduit=1;
// Q : valeurs des curseurs en vigueur, celles du niveau ou celles de la personne
let Q=PRESETS.eq;const perso=()=>OPT.qual==='perso',ratioVoulu=()=>Math.max(.5,Math.min(3,RAT*Q.q_def/100*reduit));
function qualite(n){niv=n;Q=perso()?Object.fromEntries(CLES.map(k=>[k,+OPT[k]])):{...PRESETS[NIV[n]]};if(FIXE)for(const k of CLES)if(har(k))Q[k]=+har(k);if(!perso())for(const k of CLES)OPT[k]=Q[k];monterImage();ombres();DENS.veg=Q.q_veg/100;ratio=ratioVoulu();ARBRES?.()}
// au-delà de 100°, une perspective étire les bords : une autre chaîne d'image réunit cinq vues
let LARGE=false;const champLarge=()=>OPT.fov>100;
function monterImage(){image?.fin();LARGE=champLarge();image=LARGE?GPU?chaineLargeGPU(rendu,Q.q_lis):chaineLarge(rendu,Q.q_lis?4:0):GPU?chaineGPU(rendu,SOBRE.v>1&&!perso()?{...Q,q_lum:0}:Q):chaine(rendu,!Q.q_lum,Q.q_lis?4:0);if(LARGE)image.champ(OPT.fov);if(Q.q_ref<2){uVille.uEnvOn.value=0;uVille.uEnv.value=VIDE}rx=1e9;rf=6}
function ombres(){const[t_,r]=OMBRES[Q.q_omb],t=SOBRE.v?Math.min(2048,t_):t_,s=soleil.shadow;PREC.u.uPreP.value=r;if(s.mapSize.x===t&&s.camera.right===r)return;Object.assign(s.camera,{left:-r,right:r,top:r,bottom:-r});s.camera.updateProjectionMatrix();if(s.mapSize.x!==t){s.mapSize.setScalar(t);if(GPU)s.map?.setSize(t,t);else{s.map?.dispose();s.map=null}}RO=r;rendu.shadowMap.needsUpdate=true;if(GPU)s.needsUpdate=true}
let ARBRES=null;

// essai de l'appareil : de la qualité la plus fine à la plus légère, on garde la première qui reste fluide (10 s au plus)
let essai=null;const PALIERS=[[2,1],[2,.8],[1,1],[1,.8],[0,.8]];
function essayer(){essai={i:0,t:0,l:[]};dire("Réglage de l'image pour votre appareil, dix secondes au plus.",9500);palier(0)}
function palier(i){[niv,reduit]=PALIERS[i];qualite(niv);cadrer()}
function suivreEssai(reel){const e=essai;e.t+=reel;if(e.t>650&&reel<1200)e.l.push(reel);if(e.t<2000)return;const m=e.l.sort((a,b)=>a-b)[Math.floor(e.l.length*.7)]??99,ok=m<(OPT.bat?40:21);if(!ok&&e.i<PALIERS.length-1){e.i++;e.t=0;e.l=[];palier(e.i);return}
 essai=null;moy=20;tq=0;OPT.palier=e.i;garderOpt();dire(`Image réglée : qualité ${['légère','équilibrée','maximale'][niv]}, ${Math.min(60,Math.round(1000/m))} images par seconde. Vous pouvez la changer dans Réglages.`,7000);if(TAPIS)versAppli({essai:`Image réglée : qualité ${['légère','équilibrée','maximale'][niv]}, ${Math.min(60,Math.round(1000/m))} images par seconde.`,palier:OPT.palier,gpu:GPU})}
// ---- le trajet en cours ----
let PA=29*D,nature_=null,scene=new T.Scene(),C={},LG=1,surP=()=>[0,0],altR=()=>0,DITS=[],LIEUX=[],RUES=[],PARCS=[],EAUX=[],suivre=[],nt=0,nEcr=0,pret=false,VB=4.2/3.6,vG=0,TF=[0];const kmh=()=>OPT.allure==='perso'?+OPT.a_perso:(ALLURES.find(a=>a[0]===OPT.allure)||ALLURES[1])[2];
const air=(on=true)=>musique(on&&OPT.mus?OPT.air==='lieu'?airDuLieu(C.id):OPT.air:null,OPT.vmus/100);
// heure, météo, saison : fixes, ou déduites de l'heure et de la date
let AFF={voit:1,piet:1},MO=null,lampes=null;const AUTO=['lieu','moi','date'],estAuto=()=>AUTO.includes(OPT.amb);
const vert=s=>['canyon','cap','machu','santorin','sanary','sydney','vegas','miami','sf','sedona'].includes(C.id)?'ete':s;   // végétation persistante
function eclairage(){PREC.u.uPre.value=PREC.actif&&OPT.amb==='jour'&&OPT.meteo==='clair'?1:0;if(C.reve){MO=null;ambiance('jour','ete',C);AFF={voit:1,piet:1};return}if(estAuto()){MO=moment(OPT.amb,OPT.date,C.id,C.geo);ambiance(OPT.meteo,vert(MO.sais),C,MO);AFF=affluence(MO,!!C.nat,OPT.meteo!=='clair')}else{MO=null;ambiance(OPT.amb,vert(OPT.sais),C);AFF={voit:OPT.amb==='nuit'?.6:1,piet:OPT.amb==='nuit'?.55:OPT.amb==='pluie'?.6:1}}}
// le jour avance pendant la balade : une heure de marche vaut quatre heures, ou tout le parcours va de l'aube au soir
let tJ=null,ref_=null,taille=null,tV=0;
function heureVoulue(dt){if(OPT.jourv==='non'||!estAuto()||!MO)return null;if(OPT.jourv==='trajet'){ref_??=journee(MO.t,C.geo[2][0],C.geo[3][0]);if(!ref_)return null;return ref_[0]-15*6e4+(ref_[1]-ref_[0]+35*6e4)*sG/LG}tJ=(tJ??MO.t)+dt*(TAPIS?ORD.on?1:0:vit)*4000;return tJ}
function avancerJour(dt){if(taille){const f=performance.now()+3;while(performance.now()<f)if(taille.next().done){taille=null;break}return}const t=heureVoulue(guide?dt:0);if(t===null||(tV-=dt)>0)return;tV=.5;const m=moment('t',t,C.id,C.geo),ecA=Math.abs(ec(m.az*D,MO.az*D))/D*Math.cos(Math.max(0,m.ha)*D);if(Math.abs(m.ha-MO.ha)<.6&&ecA<1.6)return;
 m.sais=MO.sais;MO=m;ambiance(OPT.meteo,vert(MO.sais),C,MO);AFF=affluence(MO,!!C.nat,OPT.meteo!=='clair');if(AMB.nui&&lampes)lampes();soleil.color.set(AMB.solC);soleil.intensity=AMB.solI;hemi.color.set(AMB.hemC);hemi.groundColor.set(AMB.hemS);hemi.intensity=AMB.hemI;const u=mCiel.uniforms;u.ct.value.set(...AMB.ciel);u.cl.value=AMB.cl;u.sc.value.set(AMB.solC);u.nu.value=AMB.nui;u.ph.value=0;image.regle();taille=refaireOmbres();rx=1e9}
const NSAIS={hiver:'hiver',printemps:'printemps',ete:'été',automne:'automne'},ciel_=h=>h<-14?'nuit':h<-3?(MO.h<12?'aube':'crépuscule'):h<1?(MO.h<12?'lever du soleil':'coucher du soleil'):'soleil à '+Math.round(h)+'° au-dessus de l\u2019horizon';
const surPlace=()=>MO?`Sur place : ${MO.texte}, ${NSAIS[MO.sais]}, ${ciel_(MO.ha)}.`:'';
function vider(){scene.traverse(e=>{if(e===soleil||e===soleil.target)return;e.geometry?.dispose();e.customDepthMaterial?.dispose();for(const m of[e.material].flat())if(m){m.map?.dispose();m.dispose()}if(e.isInstancedMesh)e.dispose()});scene.clear();oublier()}
async function charger(id,suite=null){pret=false;arreterVol();const J=TRAJETS.find(t=>t.id===id)||TRAJETS[0];id=J.id;$('attente').hidden=false;$('attente').style.opacity=1;$('quel').textContent=(J.fam==='ny'?'New York : ':'')+J.t;if(!PRE.has(id+'/conf.json')){PRE.clear();av_(0);attendre(J.o[0])}
 const lieuJ=J.nat;const L=await Promise.all(['conf','bati','sol',lieuJ?'':'relief','rue','objets','plan','ponts'].map(n=>n?pris(id+'/'+n+'.json'):null));const NI=lieuJ?await chargerNature(id,()=>{}):null,HZ=L[0].hor?await chargerHorizon(id):null;await chargerPrecalc(id,GPU&&(har('pre')==='1'||FIN&&har('pre')!=='0')&&OPT.amb==='jour'&&OPT.meteo==='clair',rendu);const[conf,bat,solD,rel,rue,obj,planD,ponts]=L;
 $('etat').textContent='Construction des rues…';await polices;await souffle();vider();tJ=ref_=taille=lampes=null;C=conf;PA=conf.nat?0:(conf.pa??29)*D;eclairage();cam.near=conf.nat||HZ?.25:.15;cam.far=conf.nat?90000:HZ?70000:9000;plage.value=HZ&&conf.hor.mer?1:0;soleil.color.set(AMB.solC);soleil.intensity=AMB.solI;qualite(OPT.qual==='auto'||perso()?niv:NIV.indexOf(OPT.qual));rx=1e9;
 scene=new T.Scene();scene.add(soleil,soleil.target,hemi=new T.HemisphereLight(AMB.hemC,AMB.hemS,AMB.hemI),ciel());
 PONT.actif=false;if(!NI)poserRelief(rel);solVille(terrain);nature_?.liberer();nature_=NI?poserNature(NI,conf,obj[4],ponts[3][0][2],scene,temps):null;[RUES,PARCS,EAUX]=[planD[0].map(([n,q])=>[n,paires(q)]),planD[1],planD[2]];
 const verts=PARCS.filter(p=>aire(p[1])>6e4&&p[0]!=='Hudson River Park').map(p=>p[1]);
 const mSol=NI?matSol():poserSol(solD,rue,rel[0],scene,(x,z)=>verts.some(p=>dedans(p,x,z)),!!HZ);if(HZ)poserHorizon(HZ,conf,scene);await souffle();
 poserEau(ponts[2],scene,mSol,!!(HZ&&conf.hor.mer));const mG=tabliers(ponts[0],scene),autos=voisins(ponts[1],scene,mG);if(conf.suspendus)suspendus(conf.suspendus,ponts[1],surP,scene);await souffle();
 const im=immeubles(bat,scene,conf),REL=facadesRelief(im.murs,scene,()=>Q.q_rel);nt=im.nt;await souffle();$('etat').textContent='Calcul des ombres…';await souffle();ombrer(im.vol,conf.bornes,HZ&&conf.hor.mer?conf.hor.mer:null);lampes=()=>{lampes=null;eclairer(nature_?.lumieres||obj[1].filter(m=>m[0]===2||m[0]===12).map(m=>[m[1]/10,m[2]/10,m[0]===2?1.9:1.3]))};if(AMB.nui)lampes();await souffle();
 // parcours
 const[ARB,MOB,PLQ,ENS,RT]=obj,NP=RT.length/2,X0=RT.filter((_,i)=>!(i%2)).map(v=>v/20),Z0=RT.filter((_,i)=>i%2).map(v=>v/20),cu=[0];for(let i=1;i<NP;i++)cu.push(cu[i-1]+Math.hypot(X0[i]-X0[i-1],Z0[i]-Z0[i-1]));LG=cu[NP-1];
 surP=s=>{s=Math.max(0,Math.min(LG,s));let a=0,b=NP-1;while(b-a>1){const m=a+b>>1;cu[m]<=s?a=m:b=m}const k=(s-cu[a])/(cu[b]-cu[a]||1);return[X0[a]*(1-k)+X0[b]*k,Z0[a]*(1-k)+Z0[b]*k]};
 const HP=ponts[3];altR=NI?s=>nature_.hautChemin(...surP(s)):s=>{for(const[a,b,y]of HP)if(s>=a&&s<=b){const u=Math.min(y.length-1.001,(s-a)/2),i=Math.floor(u);return(y[i]+(y[i+1]-y[i])*(u-i))/20}return altSol(...surP(s))};
 DITS=conf.DITS.map(([s,t])=>({s,t}));LIEUX=conf.LIEUX;
 const maj=[arbres(NI?[...ARB,...nature_.ARB]:ARB.filter(a=>a[4]!==5),scene,conf),palmiers(ARB,scene,conf)],mM=mobilier(MOB,scene,conf),mE=enseignes(ENS,PLQ,scene),mV=voitures(rue[4],rue[3],autos,scene,()=>[Math.min(1,OPT.dvoit/100*DEN_),OPT.dvoit/100*AFF.voit*DEN_],conf),mG2=passants(rue[5],rue[6]||[],scene,{rare:conf.rare||.6,sac:conf.nat?.8:.14,chaud:AMB.sais==='ete'&&!AMB.plu&&!AMB.nei,densite:()=>OPT.dpiet/100*AFF.piet*DEN_,moi:()=>VU.loin&&!vol?{x:o.x,y:o.y,z:o.z,cap:o.cap,...pose_(sG,vG)}:null});ARBRES=()=>maj[0](cam.position.x,cam.position.z,true);suivre=[REL,(x,z,dt)=>suivreVille(x,z,dt),...(nature_?[nature_.suivre]:[]),(x,z)=>maj[0](x,z),(x,z)=>maj[1](x,z),...(NI?[]:[pelouses(scene,mobile)]),mM,mE,mV,mG2,faune(scene,conf,{surP,capP,LG,mer:!!(HZ&&conf.hor.mer),parcs:PARCS.length,nuit:()=>AMB.nui>.8,pluie:()=>AMB.plu+AMB.nei>0,actif:()=>OPT.faune})];
 nEcr=0;if(id==='village'){nEcr=ecrans(bat,scene,temps);monuments(scene,(ponts[2].filter(w=>w[1]===0).sort((a,b)=>b[2].length-a[2].length)[0]||[1300])[0]/100)}ouvrages(conf.mon||[],scene);if(id==='village'||id==='midtown'||id==='downtown')vapeur(surP,scene,temps);
 VU.raz();spectre=marcheur(scene,'#dff1ff',.5);
 POIS=conf.POI.map(p=>({n:p[0],s:p[3]}));gL=0;LP=POIS.map((p,i)=>{const q=conf.POI[i],L=LIEUX.find(l=>l[0]===p.n)||LIEUX.reduce((a,l)=>Math.hypot(l[1]-q[1],l[2]-q[2])<Math.hypot(a[1]-q[1],a[2]-q[2])?l:a,LIEUX[0]||[0,q[1],q[2],40]),ok_=Math.hypot(L[1]-q[1],L[2]-q[2])<120,[sx,sz]=surP(p.s),x=ok_?L[1]:q[1],z=ok_?L[2]:q[2];return{n:p.n,s:p.s,x,z,r:ok_?Math.min(130,L[3]):40,ext:Math.hypot(x-sx,z-sz)>14}});profilPret();passages();fondPlans();document.querySelectorAll('[data-km]').forEach(e=>e.textContent=fr(conf.km));document.querySelectorAll('[data-titre]').forEach(e=>e.textContent=conf.titre);
 $('avancement').max=Math.floor(LG);garde_('ny-trajet',id);guide=false;sG=0;dit=-1;nomA='';
 const garde=suite??(FIXE||TAPIS?0:+garde_(cle())||0),rep=garde>30&&garde<LG-30;allerA(rep?garde:0,false);if(!rep){o.inc=.1;if(conf.regard&&!TAPIS){o.cap=Math.atan2(conf.regard[0]-o.x,o.z-conf.regard[1]);o.inc=.35}}
 $('etat').textContent='Dernières finitions…';await souffle();await premieres(o.x,o.z);cadrer();await image.preparer(scene,cam);dessiner();pret=true;afficherOpt();$('attente').style.opacity=0;setTimeout(()=>{if(pret)$('attente').hidden=true},650);montrer();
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
// lieu le plus proche le long du parcours, et sa position si elle est connue
let LP=[],gL=0;const lieuProche=()=>{let b=null;for(const p of LP){const d=Math.abs(p.s-sG);if(d<260&&(!b||d<b.d))b={...p,d}}return b};
// direction du trajet là où l'on est : la vue reste dans l'axe de la marche et ne tourne que lorsque le chemin tourne
const axe=s=>{const[ax,az]=surP(Math.min(LG,s+4)),[bx,bz]=surP(Math.max(0,Math.min(s-1.5,LG-5.5)));return Math.atan2(ax-bx,-(az-bz))};
// silhouette (la vôtre ou le fantôme) : le pas suit la distance, donc les pieds ne glissent pas
let court=false;const pose_=(s,v)=>{court=v>(court?1.95:2.1);const f=v<.15?ARRET:court?COURSE:MARCHE;return{fa:f,ph:f===ARRET?horl*.2:guide?s/cycle(f):pasPh}};
function regardLieu(dt){const l=lieuProche();let v=0;if(OPT.ralenti&&vit<=3&&l&&l.d<60&&l.ext&&pid===null){const a=ec(Math.atan2(l.x-o.x,-(l.z-o.z)),o.cap);v=Math.max(-.6,Math.min(.6,a))*(1-l.d/60)*Math.min(1,Math.hypot(l.x-o.x,l.z-o.z)/25)}gL+=(v-gL)*Math.min(1,dt*.9)}

let guide=false,sG=0,dC=0,dI=0,rep=0,dit=-1,but=null,tenu=false;const tou={};
function pose(x,z,cap,y,inc=.05){Object.assign(o,{x,z,cap,inc,y});but=null}
const libelle=()=>guide?'Pause':sG>1&&sG<LG-1?'Reprendre':'Visiter';
function etatGuide(v){if(v!==guide)v?debutSeance():finSeance();guide=v;document.body.classList.toggle('guide',v);$('guide').textContent=libelle();$('guide').setAttribute('aria-pressed',v);but=null}
let vit=1;
const enTps=(a,b)=>{const f=s=>{const u=Math.max(0,Math.min(TF.length-1.001,s/PAS)),i=Math.floor(u);return TF[i]+(TF[i+1]-TF[i])*(u-i)};return f(b)-f(a)};   // mètres « à plat » équivalents
const duree=(s=enTps(sG,LG),v=vit)=>{const m=Math.max(1,Math.round(s/VB/v/60));return m>=60?`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`:`${m} min`};
const affV=()=>{VB=kmh()/3.6;$('ballure').textContent=fr(kmh())+' km/h';const t=`×${fr(vit)}, ${duree()}`;if($('fois').textContent!==t){$('fois').textContent=t;$('vitesse').setAttribute('aria-valuetext',`vitesse ${fr(vit)}, reste ${duree()}`)}};
const regler=v=>{vit=Math.max(1,Math.min(12,+v||1));$('vitesse').value=vit;$('vitesse').style.setProperty('--p',(vit-1)/11);affV()};
$('vitesse').oninput=e=>{regler(e.target.value);garde_('ny-vitesse',vit)};
// ---- tapis de course : l'appli envoie la distance parcourue et la vitesse ; entre deux messages, la vue avance d'elle-même ----
let DORT=false;   // l'appli montre sa carte : la vue suit la marche (lieux, photos, voix, sons) sans rien dessiner
const ORD={s:0,v:0,on:false,t:0};let FANT=null,PHOTOS=false,volFait=false;   // FANT : place du fantôme en mètres ; PHOTOS : l'appli montre elle-même les photos
function suivreTapis(dt){if(FANT===null)ecart=null;else{gs=ecart===null||Math.abs(FANT-gs)>40?FANT:gs+(ORD.on?ORD.v*dt:0)+(FANT-gs)*Math.min(1,dt);ecart=gs-sG}if(vol&&ORD.on)arreterVol();const cible=Math.min(LG,ORD.s+(ORD.on?ORD.v*Math.min(3,(performance.now()-ORD.t)/1000):0)),e=cible-sG;if(Math.abs(e)>40){allerA(cible,false);guide=true;vit=0;return}
 const v=ORD.on?Math.max(0,ORD.v*Math.max(0,Math.min(1,(4.5-(performance.now()-ORD.t)/1000)/1.5))+e*.4):Math.abs(e)>.5?e*.8:0;guide=true;vG=v;vit=v/VB}
if(TAPIS)addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||!e.data||e.data.tapis===undefined)return;const d=e.data;if(d.son!==undefined){OPT.sons=!!d.son;sons(OPT.sons,OPT.vol)}if(d.mus!==undefined){OPT.mus=!!d.mus;air()}
 if(d.opt){const K=prendre(d.opt);effets(K);if(K.includes('fov'))cadrer()}if(d.dort!==undefined){DORT=!!d.dort}if(d.photos!==undefined)PHOTOS=!!d.photos;if(d.fant!==undefined)FANT=Number.isFinite(d.fant)?Math.max(0,Math.min(1,d.fant))*LG:null;if(d.essai&&pret&&!vol&&!essai){OPT.qual='auto';essayer()}
 if(d.plan!==undefined){const p=d.plan,f=$('f_plan');f.classList.toggle('vu',!!p);if(p)['--pg','--ph','--pl','--pt','--pa'].forEach((n,i)=>f.style.setProperty(n,i<4?+p[i]+'px':+p[i]));tmi=0;mini()}
 if(d.vue&&VUES.some(v=>v[0]===d.vue))OPT.vue=d.vue;if(Number.isFinite(d.tapis)&&LG>1){ORD.s=Math.max(0,Math.min(1,d.tapis))*LG;ORD.v=Math.max(0,Math.min(25,+d.v||0))/3.6;ORD.on=!!d.on;ORD.t=performance.now();if(!volFait&&pret){volFait=true;if(OPT.survol&&!ORD.on&&ORD.s<30&&!calme)survoler()}}});
if(TAPIS)addEventListener('pointerdown',()=>versAppli({touche:1}),true);
// ---- dénivelé : altitude tous les 10 m, lissée sur 50 m ----
const PAS=10;let NA=2,PRO=[0,0],AMIN=0,AMAX=1,proS=-1;
function profilPret(){NA=Math.floor(LG/PAS)+1;PRO=[];const b=[];for(let i=0;i<NA;i++)b.push(altR(i*PAS));for(let i=0;i<NA;i++){let t=0,n=0;for(let k=-2;k<3;k++)if(b[i+k]!==undefined){t+=b[i+k];n++}PRO.push(t/n)}AMIN=Math.min(...PRO);AMAX=Math.max(...PRO);tempsPente()}
function tempsPente(){TF=[0];for(let i=1;i<NA;i++)TF.push(TF[i-1]+PAS/facteur(penteA((i-.5)*PAS),kmh(),OPT.adapt));if(NA<2)TF=[0,0]}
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
 const A0=Math.round(altP(sG)),K=(v,n=2)=>fr((v/1000).toFixed(n));const pe=Math.round(penteA(sG));$('pentes').textContent=`${A0} m, pente ${pe<0?'−':''}${Math.abs(pe)} %`;$('chemin').textContent=`${K(sG,1)} km`;$('ginc').textContent=(pe<0?'−':'')+Math.abs(pe);$('ici').textContent=(SEA?.texte?`${SEA.texte}, ${K(sG,1)} km sur ${K(LG,1)}`:`${K(sG,1)} km parcourus sur ${K(LG,1)}`)+(ecart===null?'':Math.abs(ecart)<3?', avec le fantôme':`, fantôme ${Math.round(Math.abs(ecart))} m ${ecart>0?'devant':'derrière'}`);const v=$('avancement');if(!tenu)v.value=sG;v.setAttribute('aria-valuetext',`${K(sG)} kilomètres sur ${K(LG)}, altitude ${A0} mètres`);affV()}
function situer(parler){let n=-1;DITS.forEach((d,i)=>{if(d.s<=sG)n=i});if(n!==dit){dit=n;if(parler&&n>=0)dire(DITS[n].t,10000,true)}}
function allerA(s,parler=true){sG=Math.max(0,Math.min(LG,s));dC=dI=0;pose(...surP(sG),capP(sG),altR(sG));situer(parler);if(!guide)etatGuide(false);profil(true);mini();garde_(cle(),Math.round(sG))}
let tapS=null;$('avancement').oninput=e=>{if(tapS&&performance.now()-tapS.t<250&&tapS.p)return;tapS=null;allerA(+e.target.value)};
$('avancement').addEventListener('pointerdown',e=>{tenu=true;const r=$('courbe').getBoundingClientRect(),s=(e.clientX-r.left-9)/(r.width-18)*LG,p=POIS.reduce((a,b)=>Math.abs(b.s-s)<Math.abs((a?.s??1e9)-s)?b:a,null);tapS={t:performance.now(),x:e.clientX,p:p&&Math.abs(p.s-s)/LG*(r.width-18)<9?p:null}});
$('avancement').addEventListener('pointerup',e=>{const q=tapS;tapS=null;if(q?.p&&Math.abs(e.clientX-q.x)<6){$('avancement').value=sG;setTimeout(()=>fiche(q.p),0)}});for(const t of['pointerup','pointercancel','change'])$('avancement').addEventListener(t,()=>{tenu=false;tapS=null});
$('guide').onclick=()=>{if(vol){arreterVol();return}if(!guide){if(sG>LG-1){sG=0;dit=-1}dC=dI=0;let b=1e9,k=sG;for(let t=0;t<LG;t+=2){const[a,c]=surP(t),e=Math.hypot(a-o.x,c-o.z)+(Math.abs(t-sG)>60?12:0)+Math.abs(altR(t)-o.y);if(e<b){b=e;k=t}}if(b<70)sG=k}if(!guide){if(OPT.sons)sons(true,OPT.vol);air()}if(!guide&&sG<30&&OPT.survol&&!calme)return survoler();etatGuide(!guide)};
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
function viser(X,Y){if(vol){arreterVol();return}if(guide||VU.loin)return;if(cache0&&[...document.querySelectorAll('.f:not([hidden])')].some(f=>{const v=f.getBoundingClientRect();return Y>v.top-6&&Y<v.bottom+6&&X>v.left&&X<v.right}))return;   // ce toucher sert à faire revenir la fenêtre
 const d=new T.Vector3(X/innerWidth*2-1,1-Y/innerHeight*2,.5).unproject(cam).sub(cam.position).normalize(),c=cam.position;for(let t=1;t<60;t+=.25){const x=c.x+d.x*t,z=c.z+d.z*t;if(c.y+d.y*t<alt(x,z)){const p=proche(x,z,4);if(p)but={x:p[0],z:p[1],t:performance.now()};return}}}
const FEUILLES=['plan','sources','trajets','telecharger','fiche','reglages','radios'],ouvert=()=>FEUILLES.some(f=>!$(f).hidden);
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
$('ballure').onclick=()=>{afficherOpt();ouvrir('reglages',$('ballure'));$('r_allure').focus()};
$('bvue').onclick=()=>{if(vol){arreterVol();return}const i=VUES.findIndex(v=>v[0]===OPT.vue),n=VUES[(i+1)%VUES.length];OPT.vue=n[0];garderOpt();if($('r_vue'))$('r_vue').value=n[0];dire('Vue : '+n[1].toLowerCase(),2600)};
$('bplan').onclick=()=>{ouvrir('plan',$('bplan'));plan()};$('bsrc').onclick=()=>ouvrir('sources',$('bregl'));$('bradio').onclick=()=>{$('lradios').replaceChildren(...radiosDuLieu(C.id).map(r=>{const d=el('div',{class:'l'}),s=el('span',{texte:r[1]}),a=el('a',{texte:'Ouvrir',class:'bouton'});s.append(el('small',{texte:r[2]+(r[4].includes(C.id)?' (choisie pour ce lieu)':'')}));Object.assign(a,{href:r[3],target:'_blank',rel:'noopener'});a.setAttribute('aria-label','Ouvrir le site de '+r[1]);d.append(s,a);return d}));fermer();ouvrir('radios',$('bregl'))};$('bregl').onclick=()=>{afficherOpt();ouvrir('reglages',$('bregl'))};
document.querySelectorAll('[data-ferme]').forEach(b=>b.onclick=fermer);
$('carte').onclick=e=>{const r=$('carte').getBoundingClientRect(),[X,Z]=gP.inv((e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*1613);let b=1e9,k=0;for(let t=0;t<LG;t+=4){const[a,c]=surP(t),d=Math.hypot(a-X,c-Z);if(d<b){b=d;k=t}}fermer();allerA(k)};

// ---- bibliothèque ----
const NS='http://www.w3.org/2000/svg',el=(n,a={},...e)=>{const x=n.startsWith('s:')?document.createElementNS(NS,n.slice(2)):document.createElement(n);for(const k in a)k==='texte'?x.textContent=a[k]:x.setAttribute(k,a[k]);x.append(...e);return x};
// plusieurs familles de parcours : un filtre en haut, un titre par famille
const FAM={villes:'Villes du monde',ny:'New York',nature:'Paysages',reves:'Mondes imaginaires'};let fam='';
let onglet='liste',TERRES=null;
const ONG=[['liste','Liste'],['carte','Carte'],['passeport','Passeport']],reussi=t=>CARN.finis.some(f=>f.id===t.id)||Object.keys(CARN.P[t.id]||{}).length>=t.poi.length;
function onglets(L){L.append(el('div',{class:'filtres',role:'group','aria-label':'Affichage'},...ONG.map(([k,n])=>{const b=el('button',{'aria-pressed':k===onglet,texte:n});b.onclick=()=>{onglet=k;bibliotheque();L.querySelector('.filtres [aria-pressed=true]').focus()};return b})))}
const TPS=[0,15,20,30,45,60,90],nbf=(n,d=0)=>n.toLocaleString('fr-FR',{maximumFractionDigits:d});
function lancer(t){const m=+OPT.temps?morceau(t,OPT.temps*60*kmh()/3.6):null,go=()=>{FINI=null;if(!+OPT.temps)return;allerA(m?m.d:0,false);const L=OPT.temps*60*VB;let f=sG;while(f<LG&&enTps(sG,f)<L)f+=PAS;FINI=f<LG?f:null;dire(FINI===null?`Le trajet entier prend ${duree(enTps(sG,LG),1)}.`:`Morceau de ${OPT.temps} minutes : ${fr(((FINI-sG)/1000).toFixed(1))} km depuis ce point. Touchez Visiter.`,11000)};
 fermer();if(t.id===C.id)go();else charger(t.id).then(go).catch(rate)}
async function vueCarte(L){const z=el('div',{class:'monde'}),q=el('div',{class:'regl'});L.append(recherche(()=>tracer?.()),z,q);let tracer=null;TERRES??=await lire('monde.json');if(onglet!=='carte')return;
 const choisir=l=>q.replaceChildren(...l.map(t=>{const b=el('button',{texte:t.id===C.id?'En cours':'Y aller',class:'bouton'}),s=el('span',{texte:t.t});s.append(el('small',{texte:`${fr(t.km)} km. ${avanceTrajet(t)}`}));b.onclick=()=>lancer(t);return el('div',{class:'l'},s,el('div',{class:'duo'},etoile(t),b))}));const dedans=t=>(!cherche||trouve(cherche,t.t,FAM[t.fam]||'',...t.poi));tracer=()=>{const T=TRAJETS.filter(dedans);carteMonde(z,{TRAJETS:T,terres:TERRES,ici:C.id,fait:reussi,choisir,el});if(!cherche){choisir(TRAJETS.filter(t=>t.id===C.id));if(T.some(t=>!t.ll))q.append(el('p',{class:'note',texte:'Les mondes imaginaires n’ont pas de place sur la carte. Ils sont dans la liste.'}));return}choisir(T.slice(0,8));if(!T.length)q.append(el('p',{texte:`Aucun trajet ne correspond à «\u00a0${cherche}\u00a0».`}))};tracer()}
function vuePasseport(L){const B=CARN.bilan(),A=CARN.avance(),s=el('select',{'aria-label':'Grand voyage'},...VOYAGES.map(v=>new Option(v[1],v[0])));s.value=CARN.K.v;s.onchange=()=>{CARN.choisir(s.value);bibliotheque()};
 L.append(el('p',{class:'gros2',texte:`${B.lieux} lieux sur ${B.sur}, ${nbf(B.km,1)} km parcourus`}),el('h3',{texte:'Grand voyage'}),el('div',{class:'regl'},s),el('div',{class:'jauge',role:'img','aria-label':`${nbf(A.k,1)} km sur ${nbf(A.total)}`},el('i',{style:`width:${Math.min(100,A.k/A.total*100)}%`}),...A.E.map(e=>el('b',{style:`left:${e[1]/A.total*100}%`}))),
  el('p',{texte:A.fini?'Voyage terminé. Choisissez-en un autre pour repartir.':`Entre ${A.de[0]} et ${A.vers[0]} : encore ${nbf(A.reste,1)} km. ${nbf(A.k,1)} km sur ${nbf(A.total)}, à vol d'oiseau d'étape en étape.`}),el('p',{class:'note',texte:'Vos kilomètres de toutes les balades s’additionnent. Changer de voyage remet son compteur à zéro, pas votre total.'}));
 if(CARN.finis.length)L.append(el('h3',{texte:`Trajets terminés\u00a0: ${CARN.finis.length}`}),el('ul',{class:'visas'},...CARN.finis.slice(0,40).map((f,i)=>{const n=TRAJETS.find(t=>t.id===f.id);return el('li',{style:`rotate:${[-2,1.5,-.8,2.2][i%4]}deg`},el('strong',{texte:n?n.t:f.id}),el('span',{texte:`${f.j.slice(8)}/${f.j.slice(5,7)}/${f.j.slice(0,4)}`}),el('b',{texte:`${nbf(f.m/1000,1)} km en ${duree(f.t*VB,1)}`}),...(f.x?[el('small',{texte:'visite accélérée'})]:[]))})),el('h3',{texte:'Lieux vus de près'}));
 for(const t of TRAJETS){const F_=CARN.P[t.id]||{},n=Object.keys(F_).length;if(!n&&t.id!==C.id)continue;L.append(el('h3',{texte:`${t.t}\u00a0: ${n} sur ${t.poi.length}`}),el('ul',{class:'tampons'},...t.poi.map((p,i)=>el('li',{class:F_[i]?'oui':'',texte:p+(F_[i]?`, ${F_[i].slice(8)}/${F_[i].slice(5,7)}`:'')}))))}}
function bibliotheque(){const L=$('liste');L.textContent='';onglets(L);if(onglet==='carte')return vueCarte(L);if(onglet==='passeport')return vuePasseport(L);
 {const s=el('select',{},...TPS.map(m=>new Option(m?m+' minutes':'Tout mon temps',m)));s.value=OPT.temps;s.onchange=()=>{OPT.temps=+s.value;garderOpt();bibliotheque()};L.append(el('div',{class:'regl',style:'margin:0'},el('label',{},el('span',{texte:'J’ai…'}),s)))}
 const G=[...new Set(TRAJETS.map(t=>t.fam).filter(Boolean))],Z=el('div',{class:'cartes'});L.append(recherche(()=>cartes(Z,G)));
 if(G.length>1)L.append(el('div',{class:'filtres fam',role:'group','aria-label':'Famille de parcours'},...['','fav',...G].map(f=>{const n=f==='fav'?CARN.favoris:f?TRAJETS.filter(t=>t.fam===f).length:TRAJETS.length,b=el('button',{'aria-pressed':f===fam,texte:`${f==='fav'?'Favoris':f?FAM[f]:'Tous'} (${n})`});b.onclick=()=>{fam=f;bibliotheque();L.querySelector('.fam [aria-pressed=true]').focus()};return b})));
 L.append(Z);cartes(Z,G)}
let cherche='';const retenu=t=>(!cherche||trouve(cherche,t.t,FAM[t.fam]||'',...t.poi))&&(!fam||(fam==='fav'?CARN.favori(t.id):t.fam===fam));
function recherche(f){const i=el('input',{type:'search',placeholder:'Ville, monument, paysage','aria-label':'Chercher un trajet',enterkeyhint:'search',autocomplete:'off'});i.value=cherche;i.oninput=()=>{cherche=i.value.trim();f()};return el('div',{class:'regl',style:'margin:0'},i)}
function etoile(t){const b=el('button',{class:'etoile','aria-pressed':CARN.favori(t.id),'aria-label':'Favori : '+t.t},el('s:svg',{viewBox:'0 0 24 24','aria-hidden':'true'},el('s:path',{d:'M12 2.8l2.8 6 6.500.8-4.8 4.500 1.300 6.500L12 17.400 6.200 20.600l1.300-6.500L2.700 9.600l6.500-.8z'})));
 b.onclick=()=>{CARN.aimer(t.id);b.setAttribute('aria-pressed',CARN.favori(t.id));const f=[...document.querySelectorAll('#liste .fam button')][1];if(f)f.textContent=`Favoris (${CARN.favoris})`};return b}
function cartes(Z,G){Z.textContent='';const T_=(G.length>1?G.flatMap(f=>TRAJETS.filter(t=>t.fam===f)):TRAJETS).filter(retenu);let vu='';
 if(!T_.length)Z.append(el('p',{texte:cherche?`Aucun trajet ne correspond à «\u00a0${cherche}\u00a0»${fam?' dans cette famille':''}.`:'Aucun favori pour le moment. Touchez l’étoile d’un trajet pour le retrouver ici.'}));
 for(const t of T_){if(G.length>1&&t.fam!==vu){vu=t.fam;Z.append(el('h3',{texte:FAM[vu]}))}const ici=t.id===C.id,b=el('button',{'aria-current':ici,'aria-label':`${t.t}, ${fr(t.km)} km`},el('s:svg',{viewBox:'0 0 300 300','aria-hidden':'true'},el('s:path',{d:t.p||'M0 0',fill:'#b9cfa0'}),el('s:path',{d:t.e||'M0 0',fill:'#a9c8dc'}),el('s:path',{d:t.g||'M0 0',fill:'none',stroke:'#fff','stroke-width':3}),el('s:path',{d:t.r,fill:'none',stroke:'#16181b','stroke-width':11,'stroke-linejoin':'round','stroke-linecap':'round'}),el('s:path',{d:t.r,fill:'none',stroke:'#f7b500','stroke-width':6,'stroke-linejoin':'round','stroke-linecap':'round'})),el('span',{},el('strong',{texte:t.t}),el('em',{texte:`${fr(t.km)} km, ${duree(t.km*1000,1)} à ${fr(kmh())} km/h`+(ici?'. Trajet en cours':'')}),...(+OPT.temps?[(m=>el('span',{class:'fait',texte:m?`En ${OPT.temps} min : ${m.lieux.length?m.lieux.slice(0,3).join(', '):'un morceau du parcours'}`:`En ${OPT.temps} min : tout le trajet`}))(morceau(t,OPT.temps*60*kmh()/3.6))]:[]),el('span',{class:'fait',texte:avanceTrajet(t)}),el('small',{texte:t.poi.join(', ')})));b.onclick=()=>{if(+OPT.temps)return lancer(t);fermer();if(!ici){FINI=null;charger(t.id).catch(rate)}};Z.append(el('div',{class:'tj'},b,etoile(t)))}}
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
let PASS=[],FA=null,gs=0,spectre=null,parcSeance=0,jours=0,pasPh=0,kmDit=0,pentD=0;const cleP=id=>'ny-passage-'+id,lirePass=id=>{try{return JSON.parse(garde_(cleP(id))||'[]')}catch{return[]}};
let TOUR={},tx=0;const cleT=id=>'ny-tour-'+id;
function passages(){try{TOUR=JSON.parse(!FIXE&&garde_(cleT(C.id))||'{}')}catch{TOUR={}}tx=0;PASS=FIXE?[]:lirePass(C.id);FA=null;ecart=null;parcSeance=0;SEA=null}
let SEA=null,FINI=null;
// à l'approche d'un lieu : sa photo ; en passant devant : le tampon du passeport
function approche(a,b){if(b<=a||FIXE&&!window.essaiPhotos)return;LP.forEach((p,i)=>{const s=Math.max(3,p.s-OPT.photod);if(OPT.photo&&a<s&&b>=s)vignette(i);if(a<Math.max(2,p.s-8)&&b>=Math.max(2,p.s-8)&&(TAPIS?versAppli({lieu:i}):CARN.tampon(C.id,i)&&dit+1<DITS.length))$('texte').style.opacity<.5&&dire(`Passeport : ${p.n}, tampon obtenu.`,4000)})}
let tv=0;function vignette(i){const f=photo(C.id,i);if(!f)return;if(PHOTOS)return versAppli({photo:{src:new URL(f.src,location.href).href,nom:LP[i].n,credit:credit(f),s:OPT.photot}});const v=$('vignette'),im=v.querySelector('img');clearTimeout(tv);im.onload=()=>{const t=$('texte'),q=$('f_info').getBoundingClientRect(),tt_=t.getBoundingClientRect(),y=TAPIS?10:Math.max(q.top<innerHeight*.4?q.bottom+8:10,+t.style.opacity?tt_.bottom+8:0);v.style.top=y+'px';v.querySelector('b').textContent=LP[i].n;v.querySelector('small').textContent=credit(f);v.hidden=false;const j=v.querySelector('i');j.style.animation='none';void j.offsetWidth;j.style.animation=`jauge ${OPT.photot}s linear forwards`;tv=setTimeout(()=>v.hidden=true,OPT.photot*1000)};im.src=f.src}
$('vignette').onclick=()=>{$('vignette').hidden=true};
function debutSeance(){if(!SEA&&OPT.seance!=='aucune')SEA=deroule(OPT.seance,t=>dire(t,6000,true));FA=OPT.fant&&PASS[Math.floor(sG/20)]?PASS.slice():null;gs=sG;ecart=null;kmDit=Math.floor(sG/1000);pentD=0}
function finSeance(){CARN.garder();ecart=null;FA=null;if(!FIXE){garde_(cleP(C.id),JSON.stringify(PASS));garde_(cleT(C.id),JSON.stringify(TOUR))}}
// tout le trajet marché, en une ou plusieurs fois : un tampon daté dans le passeport
function trajetFini(){const L=Object.values(TOUR);if(L.length<LG/20*.95)return;const t=L.reduce((s,l)=>s+l[0],0)*LG/20/L.length,x=L.filter(l=>l[1]).length>L.length*.05;CARN.fini(C.id,t,LG,x);TOUR={};garde_(cleT(C.id),'{}');const c=C.id;setTimeout(()=>C.id===c&&dire(`Trajet terminé : ${fr((LG/1000).toFixed(1))} km en ${duree(t*VB,1)}. Son tampon est dans votre passeport.`,10000,true),7000)}
const avanceTrajet=t=>{const n=lirePass(t.id).filter(Boolean).length*20/(t.km*1000);return n<.02?'':n>.97?'Trajet terminé':`Fait à ${Math.round(n*100)} %`};
function suivreSeance(a,b,dt){if(b>a){const i=Math.floor(b/20);tronc.s+=dt;if(i!==tronc.i){if(tronc.i===i-1&&tronc.plein){PASS[tronc.i]=+tronc.s.toFixed(1);TOUR[tronc.i]=[PASS[tronc.i],vit>1.05?1:0]}tronc.plein=true;tronc.i=i;tronc.s=0}}
 if(FA){let r=dt;while(r>0){const i=Math.floor(gs/20),p=FA[i];if(!p){FA=gs>=LG-25?FA:null;break}const reste=((i+1)*20-gs)/20*p;if(reste>r){gs+=r/p*20;r=0}else{gs=(i+1)*20+1e-4;r-=reste}}ecart=FA?gs-b:null}
 SEA?.avance(dt*vit);if(SEA&&!SEA.actif)SEA=null,OPT.seance='aucune',garderOpt();const J=CARN.marche(b-a);if(J)dire(J.fin?`Voyage terminé : ${J.voyage}. Vous êtes à ${J.nom}.`:`Grand voyage : vous atteignez ${J.nom}. Prochaine étape, ${J.suite}.`,10000,true);
 if(FINI!==null&&b>=FINI){FINI=null;etatGuide(false);garde_(cle(),Math.round(sG));dire('Votre temps est écoulé, le morceau choisi est terminé. La visite reprendra ici.',12000,true)}
 parcSeance+=b-a;if(+OPT.but&&parcSeance>=OPT.but*1000){parcSeance=0;etatGuide(false);garde_(cle(),Math.round(sG));dire(`Étape terminée : ${OPT.but} km. La visite reprendra ici la prochaine fois.`,12000,true)}
 const k=Math.floor(b/1000);if(k>kmDit){kmDit=k;parler(`${k} kilomètre${k>1?'s':''}.`)}const p=penteA(b+60);if(p>=4&&b>pentD&&penteA(b)<4){pentD=b+250;parler(`Montée à ${Math.round(p)} pour cent.`)}}
const tronc={i:-1,s:0,plein:false};
// ---- survol d'introduction : la caméra remonte le début du parcours, puis descend au départ ----
let vol=null;const VU=vues({libre:(x,z,y)=>nature(x,z,y)!==0,sol:(x,z,y)=>alt(x,z,y),hauteur:(x,z)=>terrain(x,z)});const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;
function survoler(){vol={t:0,L:Math.min(LG*.55,1500),u:1e9};BO.classList.add('cache')}
function arreterVol(){if(!vol)return;vol=null;ox0=1e9;if(pret){for(const f of suivre)f(o.x,o.z,0,o.cap);if(!guide)etatGuide(true);montrer()}}
let ox0=1e9;const doux=u=>u*u*(3-2*u);
// ---- réglages ----
const F=fenetres({lire:()=>garde_('ny-fenetres'),garder:v=>garde_('ny-fenetres',v),change:()=>{profil(true);mini()}});
const REG={allure:1,a_perso:1,adapt:1,pas:1,ralenti:1,amb:1,meteo:1,date:1,dvoit:1,dpiet:1,faune:1,sais:1,jourv:1,vue:1,qual:1,ips:1,moteur:1,...Object.fromEntries(CLES.map(k=>[k,1])),bat:1,survol:1,voix:1,fant:1,sons:1,vol:1,mus:1,air:1,vmus:1,but:1,seance:1,photo:1,photot:1,photod:1,plan:1,zoom:1,op:1};
dessinerCurseurs($('fins'),GPU);$('f_ips').hidden=!OPT.ips;$('o_moteur').textContent=GPU?'WebGPU en service':'rendu WebGL en service';
function afficherOpt(){for(const k in REG){const c=$('r_'+k);c.type==='checkbox'?c.checked=OPT[k]:c.value=OPT[k]}for(const c of CURSEURS)$('o_'+c[0]).textContent=c[6](OPT[c[0]]);$('r_verrou').checked=F.verrou;for(const e of document.querySelectorAll('[data-a]'))e.hidden=!e.dataset.a.split(' ').includes(OPT.amb==='date'?'date':estAuto()?'auto':'fixe');$('o_place').textContent=surPlace();$('o_perso').textContent=fr(OPT.a_perso)+' km/h';$('z_perso').hidden=OPT.allure!=='perso';$('o_pas').textContent=OPT.pas?OPT.pas+'\u00a0%':'aucun';affV();$('o_photot').textContent=OPT.photot+' s';$('o_photod').textContent=OPT.photod+' m avant';$('o_vmus').textContent=OPT.vmus+'\u00a0%';$('o_vol').textContent=Math.round(OPT.vol*100)+'\u00a0%';$('o_dvoit').textContent=OPT.dvoit+'\u00a0%';$('o_dpiet').textContent=OPT.dpiet+'\u00a0%';$('o_zoom').textContent=OPT.zoom+' m';$('o_op').textContent=OPT.op+'\u00a0%';BO.style.setProperty('--op',1-OPT.op/100)}
for(const k in REG)$('r_'+k).addEventListener($('r_'+k).type==='range'?'input':'change',e=>{const c=e.target;OPT[k]=c.type==='checkbox'?c.checked:c.type==='range'?+c.value:c.value;garderOpt();afficherOpt();
 if(['allure','a_perso','adapt'].includes(k)){VB=kmh()/3.6;tempsPente();affV()}
 if(k==='amb'&&OPT.amb==='date'&&!OPT.date){OPT.date=new Date((MO?.t??Date.now())-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,16);garderOpt();afficherOpt()}
 if(k==='date'&&!OPT.date)return;effets([k]);if(DECOR.includes(k))fermer()});
// applique des réglages déjà changés dans OPT ; un changement de décor reconstruit la vue, un seul à la fois
const DECOR=['amb','sais','meteo','date'];let refait=0;
function redecorer(){if(refait){refait=2;return}refait=1;const g=sG,p={...o};charger(C.id,g).then(()=>{Object.assign(o,p);montrer();afficherOpt();if(MO){dire(surPlace(),7000);versAppli({place:surPlace()})}const encore=refait>1;refait=0;if(encore)redecorer()}).catch(e=>{refait=0;rate(e)})}
// derrière les réglages, l'image reste arrêtée : quelques images montrent l'effet d'un curseur
let aper=0;function apercu(){if(!FIXE&&!pret)return;const n=++aper;let i=0;const f=()=>{if(n!==aper||!pret)return;if(!ouvert()&&!FIXE)return;dessiner(0);if(++i<10)requestAnimationFrame(f)};setTimeout(f,160)}
function effets(K){if(K.some(k=>DECOR.includes(k)))redecorer();for(const k of K){
 if(k==='qual'){reduit=1;qualite(OPT.qual==='auto'?1:perso()?niv:NIV.indexOf(OPT.qual));cadrer();moy=20;tq=0;afficherOpt();garderOpt();apercu()}if(k==='moteur'){garderOpt();try{sessionStorage.removeItem('sans-gpu')}catch{}location.reload();return}if(k==='ips')$('f_ips').hidden=!OPT.ips;if(k==='qual'||CLES.includes(k))essai=null;if(CLES.includes(k)){const v=+OPT[k],av=Q[k];reduit=1;OPT.qual='perso';$('r_qual').value='perso';garderOpt();Q={...Object.fromEntries(CLES.map(c=>[c,+OPT[c]]))};if(v===av)continue;apercu();if(k==='q_def')cadrer();else if(k==='q_omb')ombres();else if(k==='q_veg'){DENS.veg=v/100;ARBRES?.()}else if(k==='q_net'||k==='q_halo')image.fins?.(Q);else if(k!=='q_rel')monterImage()}if(k==='sons'||k==='vol')sons(OPT.sons,OPT.vol);if(k==='seance')SEA=null;if(k==='jourv')tJ=null;if(k==='mus'||k==='air'||k==='vmus')air();if(k==='voix'&&!OPT.voix)parole?.cancel();if(k==='plan'||k==='zoom')mini()}}
$('r_seance').append(...SEANCES.map(a=>new Option(a[1]+(a[2].length?`, ${Math.round(dureeSeance(a[0])/60)} min`:''),a[0])));$('r_air').append(...[['lieu','Selon le lieu'],...AIRS].map(a=>new Option(a[1],a[0])));
$('r_verrou').onchange=e=>F.verrou=e.target.checked;document.querySelectorAll('[data-modele]').forEach(b=>b.onclick=()=>{F.modele(b.dataset.modele);fermer();montrer()});afficherOpt();F.tout();
// ---- fiche d'un lieu ----
function fiche(p){$('ftitre').textContent=p.n;const L=DITS.map(d=>[Math.abs(d.s-p.s),d]).sort((a,b)=>a[0]-b[0]),t=L.filter(l=>l[0]<170).slice(0,2);if(!t.length)t.push(L[0]);const a=el('button',{texte:'Y aller'}),w=el('button',{texte:'Chercher sur Wikipédia'});a.onclick=()=>{fermer();allerA(p.s)};w.onclick=()=>open('https://fr.wikipedia.org/w/index.php?search='+encodeURIComponent(p.n+' '+(C.wiki||'New York')),'_blank','noopener');
 const ph=photo(C.id,POIS.indexOf(p)),im=ph&&el('img',{src:ph.src,alt:'Photo : '+p.n,style:'width:100%;border-radius:8px;display:block'}),cr=ph&&el('p',{},el('a',{href:ph.page,target:'_blank',rel:'noopener',texte:credit(ph)}));if(im)im.onerror=()=>{im.remove();cr.remove()};$('lieu_').replaceChildren(...(ph?[im,cr]:[]),...t.map(l=>el('p',{texte:l[1].t})),el('p',{texte:`À ${fr((p.s/1000).toFixed(1))} km du départ, altitude ${Math.round(altP(p.s))} m.`}),el('div',{class:'actions'},a,...(C.reve?[]:[w])));ouvrir('fiche',$('f_profil'))}

// ---- image ----
let ratio=RAT,ox=1e9,oz=0,horl=0;
let plaf=1.25,tC=0,nC=0,sC=0,cran=0,lents=0,dF=null,pics=[],ref=null,gel=0,mGel=0;const FLU=(()=>{try{return JSON.parse(memo('ny-fluide'))||{}}catch{return{}}})(),cF=()=>(C.nat?'n':'v')+(champLarge()?'l':'');
// repart de ce qui a été trouvé la dernière fois, pour ce genre de lieu et ce genre de vue
function reprendre(){const k=cF();if(dF===k)return;dF=k;const f=FLU[k]||{r:mobile?.8:1,c:0};reduit=Math.max(.42,Math.min(1,f.r*1.03));plaf=1.25;tC=nC=sC=gel=0;ref=null;pics=[];alleger(f.c||0);cadrer()}
const retenir=()=>{FLU[dF]={r:+reduit.toFixed(3),c:cran};memo('ny-fluide',JSON.stringify(FLU))};
function alleger(n){if(n===cran)return;cran=SOBRE.v=n;uVille.uDet.value=n>1?0:1;ombres();if(!perso()&&!LARGE)monterImage();ARBRES?.()}
// vise la définition la plus haute qui tient 33 images/s ; sous les six dixièmes, les formes et les ombres s'allègent d'abord
// une image isolée de plus de 55 ms se voit, même si la moyenne est bonne : au-delà d'une en 8 s, la définition ne remonte plus
function tenir(e,t){if(!pret||e>900){nC=sC=0;tC=t+1500;return}reprendre();if(!tC)tC=t+1500;if(t<tC)return;if(e>55)pics.push(t);nC++;sC+=e;if(sC<1200||nC<8)return;const m=sC/nC*(OPT.bat?.72:1);nC=sC=0;   // écran limité à 30 images/s : seuils décalés d'autant
 while(pics.length&&t-pics[0]>8000)pics.shift();const calme_=pics.length<2;
 // baisser n'a rien changé : la lenteur vient d'ailleurs (écran bridé, processeur). L'image d'avant revient, et reste une minute
 if(m<=30.8)ref=null;else if(t<gel&&m<mGel*1.2)return;else if(!ref||t-ref.t>25000)ref={t,m,r:reduit,c:cran};else if(reduit<=ref.r*.75+.001&&cran>1&&m>ref.m*.94){gel=t+60000;mGel=m;reduit=ref.r;alleger(ref.c);cadrer();ref=null;tC=t+700;retenir();return}
 if(m>30.8){const b=cran>1?.42:.6;plaf=Math.max(.42,reduit*.97);if(cran<2&&(m>48||reduit<=b+.001))alleger(cran+1);if(reduit>b+.001){reduit=Math.max(b,reduit*Math.max(.6,Math.min(.95,Math.sqrt(28/m))));cadrer()}lents=t;tC=t+700;retenir()}
 else if(calme_&&m<25&&reduit<plaf-.02){reduit=Math.min(plaf,1.25,reduit*Math.min(1.12,Math.sqrt(28/m)));cadrer();tC=t+900;retenir()}else if(calme_&&m<25&&t-lents>30000){if(cran&&reduit>=.95&&m<21){alleger(cran-1);lents=t;retenir()}else plaf=Math.min(1.25,plaf+.03)}}
function cadrer(){const w=innerWidth||1,h=innerHeight||1;RAT=Math.min(devicePixelRatio||1,mobile?2:2.5);ratio=ratioVoulu();rendu.setPixelRatio(ratio);rendu.setSize(w,h,false);cam.aspect=w/h;cam.fov=OPT.fov>=30?Math.min(100,OPT.fov):w<h?74:62;if(LARGE!==champLarge())monterImage();if(LARGE)image.champ(OPT.fov);   // champ vertical en degrés ; 0 : selon la forme de l'écran
 cam.updateProjectionMatrix();profil(true)}
let rC=0;addEventListener('resize',()=>{if(innerWidth&&innerHeight&&!rC)rC=requestAnimationFrame(()=>{rC=0;cadrer()})});
const V={x:0,y:0,z:0};
function dessiner(dt=0){horl+=dt;temps.value=horl%2000;let cap=o.cap+dC,inc=o.inc+dI;V.x=o.x;V.y=o.y+1.68;V.z=o.z;
 if(vol){const u=doux(Math.min(1,vol.t/9)),s=vol.L*(1-u)*(1-u*.15),[x,z]=surP(s),h=u<.72?1:1-doux((u-.72)/.28),[ax,az]=surP(s+320),c0=u>.9?capP(0):Math.atan2(ax-x,-(az-z));vol.c=vol.c===undefined?c0:vol.c+ec(c0,vol.c)*Math.min(1,dt*1.6);cap=vol.c+ec(o.cap,vol.c)*(1-h);V.x=x*h+o.x*(1-h);V.z=z*h+o.z*(1-h);V.y=o.y+1.68+h*(75+55*Math.sin(Math.min(1,u*1.3)*1.57));V.y=Math.max(V.y,terrain(V.x,V.z)+45*h);inc=-.42*h+o.inc*(1-h)}
 else{const l=lieuProche(),li=l&&l.d<230?{x:l.x,z:l.z,y:terrain(l.x,l.z)+1,r:l.r,pres:l.d<70}:null,q=VU.poser(o,cap+gL*(OPT.vue==='yeux'?1:0),inc,dC,dI,li,dt,OPT.vue);V.x=q.x;V.y=q.y;V.z=q.z;cap=q.cap;inc=q.inc;
  if(!VU.loin&&guide&&OPT.pas&&vG>.3&&!calme){const b=balance(pasPh,Math.min(kmh(),vG*3.6),OPT.pas*Math.min(1,3/Math.max(1,vit)));V.y+=b.y;V.x+=Math.cos(cap)*b.x;V.z+=Math.sin(cap)*b.x;inc+=b.i;roul=b.r}else roul=0}
 cam.position.set(V.x,V.y,V.z);cam.rotation.set(inc,-cap,vol?0:roul,'YXZ');
 if(vol){if(Math.hypot(V.x-ox0,V.z-(vol.oz||0))>70){ox0=V.x;vol.oz=V.z;for(const f of suivre)f(V.x,V.z,dt,cap)}}else for(const f of suivre)f(o.x,o.z,dt,o.cap);
 pasPh+=dt*(guide?vG>.15?cadence(Math.min(14,vG*3.6)):0:but?.95:0);if((FA||TAPIS)&&guide&&ecart!==null&&Math.abs(ecart)>3.5&&Math.abs(ecart)<220){const[x,z]=surP(gs);const q=pose_(gs,Math.max(.5,vG));spectre?.(true,x,altR(gs),z,capP(gs),q.ph,q.fa)}else spectre?.(false);
 // l'ombre fine suit le regard, calée sur ses propres pixels
 const a=vol?cap:VU.active==='yeux'?o.cap+dC:VU.active==='face'?o.cap+Math.PI:o.cap,cxs=o.x+Math.sin(a)*RO*.55,czs=o.z-Math.cos(a)*RO*.55,g=RO/8;ox=Math.round(cxs/g)*g;oz=Math.round(czs/g)*g;soleil.target.position.set(ox,Math.max(terrain(ox,oz),o.y-6),oz);soleil.position.copy(SOL).multiplyScalar(85).add(soleil.target.position);soleil.target.updateMatrixWorld();
 imgs++;if(!(imgs%(cran?4:Q.q_omb<3?2:1))){rendu.shadowMap.needsUpdate=true;if(GPU)soleil.shadow.needsUpdate=true}if(Q.q_ref>1&&!vol&&!(C.nat&&!AMB.mou))reflets();cam.updateMatrixWorld();habituer(cam,FIXE?0:dt);image(scene,cam,temps.value,FIXE)}
let roul=0,imgs=1,tl=0,av=0,tm=0,tmi=0,moy=20,tq=0,rate2=0,vuV=0;
let ipsN=0,ipsT=0;
function pas(t){if(OPT.bat&&t-av<31)return;const reel=t-av;if(OPT.ips&&reel>0&&reel<1000){ipsN++;ipsT+=reel;if(ipsT>700){$('f_ips').textContent=Math.round(ipsN*1000/ipsT)+' images/s, '+(GPU?'WebGPU':'WebGL')+', '+rendu.domElement.width+' x '+rendu.domElement.height;ipsN=ipsT=0}}const dt=Math.max(0,Math.min(.1,reel/1000||.016));av=t;let bouge=false;
 if(!pret||ouvert())return;
 if(vol){vol.t+=dt;if(vol.t>=9.2)arreterVol()}const dtv=TAPIS?Math.max(0,Math.min(1,reel/1000||.016)):dt;if(TAPIS&&!tenu)suivreTapis(dtv);const sA=sG;   // dtv : sur un appareil lent, la vue garde la vitesse du tapis
 if(guide&&!tenu){if(!TAPIS){let v=VB*vit*facteur(penteA(sG),kmh(),OPT.adapt);const l=lieuProche();if(OPT.ralenti&&!SEA?.actif&&vit<=3&&l&&l.d<45)v*=.55+.45*l.d/45;v*=SEA?.facteur??1;vG+=(v-vG)*Math.min(1,dt*1.6)}sG=Math.max(0,Math.min(LG,sG+dtv*vG));approche(sA,sG);if(!TAPIS)suivreSeance(sA,sG,dt);const[x,z]=surP(sG),c=axe(sG);o.x=x;o.z=z;o.cap+=ec(c,o.cap)*Math.min(1,dtv*(1.5+.6*vG));regardLieu(dt);o.inc+=(.07-o.inc)*dt;
  if(pid===null&&t-rep>3500){dC=ec(dC,0);dC*=1-Math.min(1,dt*1.1);dI*=1-Math.min(1,dt*1.1)}
  if(dit+1<DITS.length&&sG>=DITS[dit+1].s)situer(true);if(t-tm>4000){tm=t;garde_(cle(),Math.round(sG))}
  if(sG>=LG&&!TAPIS){etatGuide(false);garde_(cle(),0);trajetFini()}bouge=true}
 else if(!guide&&!vol){let a=(tou.a||0)-(tou.r||0),la=(tou.e||0)-(tou.q||0),v=tou.v?9:3.6;const tr=(tou.d||0)-(tou.g||0);if(tr)o.cap+=tr*dt*1.5;
  if(Math.abs(a)<.12)a=0;if(a||la){but=null;const s=Math.sin(o.cap),c=Math.cos(o.cap);bouger((s*a+c*la)*v*dt,(-c*a+s*la)*v*dt);bouge=true}
  else if(but){const dx=but.x-o.x,dz=but.z-o.z,l=Math.hypot(dx,dz),m=Math.min(l,4*dt);if(l<.15||!bouger(dx/l*m,dz/l*m)||t-but.t>20000)but=null;bouge=true}}
 const y=guide?altR(sG):alt(o.x,o.z,o.y);o.y+=(y-o.y)*Math.min(1,dt*8*(guide?Math.max(1,vit*.7):1));profil();if(t-tmi>(OPT.plan==='tourne'?90:250)){tmi=t;if(!BO.classList.contains('cache'))mini()}
 if(t-tl>400){tl=t;const n=voisin();if(n!==nomA){nomA=n;$('lieu').textContent=n}$('gvit').textContent=fr((guide?vG*3.6:0).toFixed(1));const pc=PARCS.some(p=>dedans(p[1],o.x,o.z));ambianceSonore(.4,{parc:pc||!!C.nat,eau:presEau(),jet:jetProche(),auto:autoProche.d<55?autoProche:null,cris:cris(pc),x:o.x,y:o.y,z:o.z,pluie:AMB.plu,neige:AMB.nei,nuit:AMB.nui>.9})}
 if(DORT){cam.position.set(o.x,o.y+1.68,o.z);cam.rotation.set(0,-o.cap,0,'YXZ')}
 ecouter(cam.position.x,cam.position.y,cam.position.z,-cam.rotation.y,dt);ambianceSonore.pas?.(dt,guide?Math.min(12,vG*3.6):but?4:0)
 if(DORT)return;
 // fluidité : descendre d'un cran si l'appareil peine, remonter s'il a de la marge
 if(essai&&!vol)suivreEssai(reel);else if(FIN&&!vol)tenir(reel,t);else if(reel<400&&!vol&&OPT.qual==='auto'){moy=moy*.96+reel*.04;tq+=reel;if(tq>3500){if(moy>(OPT.bat?46:34)){if(niv>1&&reduit>.8){reduit*=.8;qualite(niv)}else if(niv>1){rate2++;qualite(niv-1)}else if(reduit>.62){reduit*=.8;qualite(niv)}else if(niv>0){reduit=1;qualite(0)}cadrer();tq=0;moy=20}else if(moy<18.5&&tq>9000&&niv<2&&!rate2&&reduit===1){qualite(niv+1);cadrer();tq=0}}}
 avancerJour(dt);dessiner(dt)}
const VENTS=Array.from({length:8},(_,i)=>[Math.sin(i*.7854),Math.cos(i*.7854)]),presEau=()=>{for(const d of[12,28,55])for(const[a,b]of VENTS)if(nature(o.x+a*d,o.z+b*d)===7)return{x:o.x+a*d,z:o.z+b*d};return null};
const jetProche=()=>{let m=null,dm=90;for(const q of C.mon||[])if(['fontaine','trevi','fiumi','jets','cascade','bethesda'].includes(q[0])){const d=Math.hypot(q[1]-o.x,q[2]-o.z);if(d<dm){dm=d;m={x:q[1],z:q[2],v:1}}}return m};
// les bêtes que l'on entend, selon le lieu et l'heure
const cris=parc=>{if(C.reve)return{iles:['oiseau'],foret:['grillon']}[C.reve]||[];const n=AMB.nui>.9,mer=C.hor?.mer||C.id==='santorin'||C.id==='terre'||C.id==='venise';if(n)return parc||C.nat||C.id==='sanary'?['grillon']:[];if(C.id==='cervin')return['cloche','oiseau','cloche','marmotte'];if(['canyon','sedona','petra'].includes(C.id))return['oiseau'];const l=[];if(parc||C.nat)l.push('oiseau','oiseau');if(mer)l.push('mouette');return l};
document.addEventListener('visibilitychange',()=>{pauseSon(document.hidden);if(document.hidden)parole?.cancel()});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();versAppli({echec:true});$('attente').hidden=false;$('attente').style.opacity=1;$('etat').textContent="L'affichage 3D s'est interrompu. Rechargez la page."});
const rate=e=>{console.error(e);$('attente').hidden=false;$('attente').style.opacity=1;$('etat').textContent="Le trajet n'a pas pu se charger. Vérifiez la connexion, puis rechargez la page."};
window.balade={tenir,get flu(){return{reduit,plaf,cran,FLU,pts:image?.points,nv:image?.vues?.length}},PRE:PREC,T,cam,o,surP:s=>surP(s),capP,altR:s=>altR(s),get LG(){return LG},get DITS(){return DITS},get scene(){return scene},get C(){return C},dessiner,pas,allerA,charger,texteGpx,rendu,ok,libre0,nature,alt,tablier,terrain,voisin,plan,OPT,F,survoler,get vol(){return vol},fiche:i=>fiche(POIS[i]),vue:v=>{OPT.vue=v},VU,CARN,vignette,get SEA(){return SEA},get FINI(){return FINI},get LP(){return LP},etat:()=>({niv,ratio,ecart,vG,TF:TF.at(-1),guide,sG,dit,vit,pret,id:C.id,nt,nEcr})};
regler(garde_('ny-vitesse'));const veut=TAPIS||(FIXE?location.hash.split(/[=&]/)[1]:garde_('ny-trajet'));
await charger(TRAJETS.some(t=>t.id===veut)?veut:TRAJETS[0].id);
$('bessai').onclick=()=>{OPT.qual='auto';garderOpt();fermer();essayer()};if(!!OPT.pgpu!==GPU){OPT.pgpu=GPU;OPT.palier=-1}
if(!FIXE&&OPT.qual==='auto'){if(OPT.palier>=0)palier(OPT.palier);else if(!TAPIS)setTimeout(()=>{if(pret&&!vol&&!essai&&OPT.qual==='auto'&&!(OPT.palier>=0))essayer()},12000)}
if(!FIXE)rendu.setAnimationLoop(pas);versAppli({pret:true,lg:LG,lieux:LP.map(p=>[p.n,Math.round(p.s)]),airs:[['lieu','Selon le lieu'],...AIRS.map(a=>[a[0],a[1]])],place:MO?surPlace():''});
}catch(e){console.error(e);if(!(GPU&&repli())){versAppli({echec:true});$('attente').hidden=false;$('etat').textContent="La ville n'a pas pu se charger. Vérifiez la connexion, puis rechargez la page."}}
