// Monde : données, relief, ombres de la ville, matériaux communs.
// Repère : x = est, y = altitude, z = sud, en mètres ; origine en UTM 18N (585500, 4512000).
import * as T from 'three';
import {GPU,matGPU,libreGPU} from 'moteur-gpu';
import {PRE,morceaux} from './precalc.js';
export {GPU};
export const DENS={veg:1};   // part du feuillage, réglable
export const mobile=matchMedia('(pointer: coarse)').matches;

// ---- lecture des fichiers ----
let total=1,recu=0;export const attendre=n=>{total=n;recu=0};
export async function lire(nom,avance=()=>{}){const r=await fetch('data/'+nom);if(!r.ok)throw Error(nom+' '+r.status);
  const lec=r.body.getReader(),m=[];for(;;){const{done,value}=await lec.read();if(done)break;m.push(value);recu+=value.length;avance(Math.min(100,Math.round(recu/total*100)))}
  return JSON.parse(await new Blob(m).text())}
// listes de points codées en différences
export const deplier=(q,k)=>{const o=new Float32Array(q.length);let x=0,z=0;for(let i=0;i<q.length;i+=2){x+=q[i];z+=q[i+1];o[i]=x/k;o[i+1]=z/k}return o};
export const alea=s=>()=>(s=(s*16807)%2147483647)/2147483647;

// ---- relief (maille de 8 m) et pont de Gapstow ----
let RX,RZ,RP,RW,RH,REL;
export function poserRelief(L){[RX,RZ,RP,RW,RH]=L[0];REL=new Float32Array(RW*RH);for(let j=0;j<RH;j++){let v=0;const l=L[j+1];for(let i=0;i<RW;i++){v+=l[i];REL[j*RW+i]=v/20}}}
export function terrain(x,z){const u=Math.max(0,Math.min(RW-1.001,(x-RX)/RP)),v=Math.max(0,Math.min(RH-1.001,(z-RZ)/RP)),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*RW+i;
  return(REL[k]*(1-a)+REL[k+1]*a)*(1-b)+(REL[k+RW]*(1-a)+REL[k+RW+1]*a)*b}
export function poserReliefPng(H,m){RX=m.x0;RZ=m.z0;RP=m.pas;RW=m.w;RH=m.h;REL=H}
// pleine nature : le sol et sa nature viennent de nature.js
let LIB=null;export const poserLibre=l=>LIB=l;
export const PONT={ax:1096.5,az:-1386,bx:1116.4,bz:-1396.4};
{const dx=PONT.bx-PONT.ax,dz=PONT.bz-PONT.az;PONT.l=Math.hypot(dx,dz);PONT.ux=dx/PONT.l;PONT.uz=dz/PONT.l}
PONT.actif=false;
export function surPont(x,z){if(!PONT.actif)return 0;const t=(x-PONT.ax)*PONT.ux+(z-PONT.az)*PONT.uz,d=Math.abs((x-PONT.ax)*-PONT.uz+(z-PONT.az)*PONT.ux);return d<3.3&&t>-4&&t<PONT.l+4?Math.sin(Math.PI*Math.max(0,Math.min(1,(t+2)/(PONT.l+4))))*1.5:0}

// ---- nature du sol, maille de 0,5 m : 1 chaussée, 2 trottoir, 3 dalles, 4 allée, 5 herbe, 6 terre, 7 eau, 0 bâtiment ----
const cases=new Map(),TU=208,NT=416;
export const oublier=()=>{cases.clear();casT.clear();TAB=[];LIB=null};
export function peindreSol(i,j,cl,P,I){const c=i+','+j;let g=cases.get(c);if(!g)cases.set(c,g=new Uint8Array(NT*NT));
  for(let k=0;k<I.length;k+=3){const ax=P[I[k]*2]*2,az=P[I[k]*2+1]*2,bx=P[I[k+1]*2]*2,bz=P[I[k+1]*2+1]*2,cx=P[I[k+2]*2]*2,cz=P[I[k+2]*2+1]*2;
    const z0=Math.max(0,Math.ceil(Math.min(az,bz,cz)-.5)),z1=Math.min(NT-1,Math.floor(Math.max(az,bz,cz)-.5));
    for(let z=z0;z<=z1;z++){const y=z+.5;let a=1e9,b=-1e9;for(const[x0,y0,x1,y1]of[[ax,az,bx,bz],[bx,bz,cx,cz],[cx,cz,ax,az]])if((y0<=y)!==(y1<=y)){const x=x0+(y-y0)/(y1-y0)*(x1-x0);if(x<a)a=x;if(x>b)b=x}
      for(let x=Math.max(0,Math.ceil(a-.5));x<=Math.min(NT-1,Math.floor(b-.5));x++)g[z*NT+x]=cl}}}
const caseSol=(x,z)=>{const i=Math.floor(x/TU),j=Math.floor(z/TU),g=cases.get(i+','+j);return g?g[Math.floor((z-j*TU)*2)*NT+Math.floor((x-i*TU)*2)]:0};
// tabliers du parcours (pont de Brooklyn, High Line, Bow Bridge) : une seconde surface au-dessus du sol
let TAB=[];const casT=new Map();
export function poserTabliers(L){TAB=L;L.forEach((t,n)=>{const P=t.P,I=t.I;for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,c=I[k+2]*3,x=[P[a],P[b],P[c]],z=[P[a+2],P[b+2],P[c+2]];
  for(let v=Math.floor(Math.min(...z)*2);v<=Math.max(...z)*2;v++)for(let u=Math.floor(Math.min(...x)*2);u<=Math.max(...x)*2;u++){const X=(u+.5)/2,Z=(v+.5)/2;let p=0,m=0;for(let q=0;q<3;q++){const w=(q+1)%3,s=(x[w]-x[q])*(Z-z[q])-(z[w]-z[q])*(X-x[q]);if(s>1e-6)p++;else if(s<-1e-6)m++}if(p&&m)continue;casT.set(u*100003+v,n+1)}}})}
export function tablier(x,z){const n=casT.get(Math.floor(x*2)*100003+Math.floor(z*2));if(!n)return null;const A=TAB[n-1].axe;let b=1e9,y=0;for(let i=3;i<A.length;i+=3){const ax=A[i-3],az=A[i-1],dx=A[i]-ax,dz=A[i+2]-az,k=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),d=(x-ax-dx*k)**2+(z-az-dz*k)**2;if(d<b){b=d;y=A[i-2]+(A[i+1]-A[i-2])*k}}return y}
// yr : altitude du marcheur ; sans elle, on parle du sol
export function nature(x,z,yr){if(LIB)return LIB.nat(x,z);if(yr!==undefined&&TAB.length){const t=tablier(x,z);if(t!==null&&yr>t-1.5)return 4}const n=caseSol(x,z);return n===7&&surPont(x,z)>0?4:n}
export const altSol=(x,z)=>LIB?LIB.alt(x,z):terrain(x,z)+surPont(x,z)-(nature(x,z)===1?.15:0);
export const alt=(x,z,yr)=>{if(yr!==undefined&&TAB.length){const t=tablier(x,z);if(t!==null&&yr>t-1.5)return t}return altSol(x,z)};

// ---- ombres portées des immeubles, calculées une fois pour toute la ville (maille de 3 m) ----
const D=Math.PI/180;
// ambiances : soleil, ciel, brume, étalonnage
const JOUR={az:218,ha:36,solC:'#ffe9c8',solI:4.6,hemI:2.6,hemC:'#cfe0f2',hemS:'#a09a90',brume:'#b4c6d8',bri:.0006,expo:1.36,sat:1.06,teinte:[1,1,1],mou:0,nui:0,plu:0,nei:0,ciel:[1,1,1],cl:.8};
const AMBS={jour:{},soir:{az:244,ha:15,solC:'#ffa04e',solI:6.5,hemI:3.1,hemC:'#b9c4e6',hemS:'#a58474',brume:'#e2ab86',bri:.0011,expo:1.45,teinte:[1.04,.99,.95],ciel:[1.05,.78,.66],cl:1},
 nuit:{az:230,ha:55,solC:'#8fa6ff',solI:.25,hemI:.75,hemC:'#6f86c8',hemS:'#4a4038',brume:'#0d1424',bri:.0016,expo:1.95,sat:1.0,nui:1,mou:.35,ciel:[.05,.075,.085],cl:.3},
 pluie:{solI:.0,hemI:2.9,hemC:'#c3ccd6',hemS:'#8b8a88',brume:'#87929d',bri:.0036,expo:1.65,sat:.9,mou:1,plu:1,nui:.35,ciel:[.78,.78,.78],cl:3},
 neige:{solI:.0,hemI:2.9,hemC:'#dfe7f2',hemS:'#b9bcc4',brume:'#b3bdc8',bri:.0055,expo:1.4,sat:.86,nei:1,nui:.25,ciel:[.95,.95,.95],cl:3}};
export const AMB={...JOUR,sais:'automne'};

export const SOLV=new T.Vector3(),SOL=new T.Vector3(),BR=new T.Color();
let HM=null;
export const uVille={uOmb:{value:null},uReg:{value:new T.Vector4()},uLamp:{value:null},uEnv:{value:null},uEnvOn:{value:0},uNuit:{value:AMB.nui},uNeige:{value:AMB.nei},uMouille:{value:AMB.mou},uCielT:{value:new T.Vector3(...AMB.ciel)},uSol:{value:SOL},uTex:{value:null},uFinC:{value:null},uFinN:{value:null},uDet:{value:1},uFeu:{value:1}};
// change l'heure, la météo et la saison ; le trajet doit être rechargé ensuite
// lumière à toute heure : on passe d'un état à l'autre selon la hauteur vraie du soleil
const HAUT=[[-14,AMBS.nuit],[-8,{solC:'#8fa6ff',solI:.12,hemI:1.15,hemC:'#7f95d2',hemS:'#4c4650',brume:'#2b3654',bri:.0014,expo:1.85,sat:1,nui:1,mou:.15,ciel:[.16,.22,.34],cl:.5}],
 [-3,{solC:'#ff8a5a',solI:.1,hemI:2.0,hemC:'#a3aede',hemS:'#75676e',brume:'#8f87a6',bri:.0012,expo:1.65,sat:1.02,nui:.6,ciel:[.60,.52,.62],cl:.8}],[1,{solC:'#ff7d3c',solI:2.4,hemI:2.7,hemC:'#b0b8e0',hemS:'#96797a',brume:'#d59c86',bri:.0012,expo:1.55,sat:1.05,teinte:[1.04,.98,.95],nui:.22,ciel:[.95,.70,.62],cl:1}],
 [9,{...AMBS.soir,hemI:3.6,solC:'#ffb068',solI:5.6,brume:'#dfb795',ciel:[1.03,.84,.74],cl:.9}],[24,JOUR],[50,JOUR],[75,{solC:'#fff4e0',solI:4.9,expo:1.28}]];
const melange=(a,b,k)=>{const r={};for(const c in JOUR){const u=a[c]??JOUR[c],v=b[c]??JOUR[c];r[c]=typeof u==='string'?'#'+new T.Color(u).lerp(new T.Color(v),k).getHexString():Array.isArray(u)?u.map((x,i)=>x+(v[i]-x)*k):u+(v-u)*k}return r};
function lumiere(m,n){const h=Math.max(-14,Math.min(75,m.ha));let i=1;while(HAUT[i][0]<h)i++;const[a,A]=HAUT[i-1],[b,B]=HAUT[i];let r=melange(A,B,(h-a)/(b-a));
  // la lumière des ombres vient du soleil, puis de la lune ; l'astre dessiné dans le ciel reste à sa vraie place
  r.vrai=[m.az,m.ha];if(m.ha>-5)Object.assign(r,{az:m.az,ha:Math.max(3,m.ha)});else Object.assign(r,{az:(m.az+180)%360,ha:45});
  if(n==='pluie'||n==='neige'){const N=r.nui,P=AMBS[n],v=melange(P,AMBS.nuit,N);Object.assign(r,v,{az:r.az,ha:r.ha,solI:0,plu:P.plu||0,nei:P.nei||0,mou:P.mou||0,cl:3,bri:P.bri,nui:Math.max(P.nui,N),ciel:P.ciel.map((c,j)=>c*(1-N)+[.07,.08,.10][j]*N)})}return r}
export function ambiance(n,sais='automne',lieu={},mo=null){Object.assign(AMB,JOUR,{y0:20,bas:1,vrai:null},mo?lumiere(mo,n):AMBS[n]||{},{sais,n});if(lieu.nord&&!mo)AMB.az=(540-AMB.az)%360;if(lieu.air){AMB.bri*=lieu.air*(AMB.plu||AMB.nei?6:1);AMB.y0=lieu.y0||0}if(lieu.tons?.[n]&&!mo)Object.assign(AMB,lieu.tons[n]);AMB.lib=!!lieu.nat;const a=AMB.az*D,h=AMB.ha*D;SOL.set(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h));{const[az,ha]=AMB.vrai||[AMB.az,AMB.ha];SOLV.set(Math.sin(az*D)*Math.cos(ha*D),Math.sin(ha*D),-Math.cos(az*D)*Math.cos(ha*D))}BR.set(AMB.brume);uVille.uNuit.value=AMB.nui;uVille.uNeige.value=AMB.nei;uVille.uMouille.value=AMB.mou;uVille.uCielT.value.set(...AMB.ciel);uVille.uFeu.value=sais==='automne'?1:sais==='hiver'?.35:0}
ambiance('jour');
let DOM=null;
export function ombrer(vol,bo,mer=null){const p=Math.max(3,Math.ceil(Math.sqrt((bo[2]-bo[0]+1120)*(bo[3]-bo[1]+1120))/1700*2)/2),X=bo[0]-560,Z=bo[1]-560,W=Math.ceil((bo[2]-bo[0]+1120)/p),H=Math.ceil((bo[3]-bo[1]+1120)/p),h=new Float32Array(W*H),sol=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)sol[j*W+i]=h[j*W+i]=terrain(X+(i+.5)*p,Z+(j+.5)*p);
  for(const{r,top}of vol){let z0=1e9,z1=-1e9;for(let k=1;k<r.length;k+=2){if(r[k]<z0)z0=r[k];if(r[k]>z1)z1=r[k]}
    for(let j=Math.max(0,Math.ceil((z0-Z)/p-.5));j<=Math.min(H-1,Math.floor((z1-Z)/p-.5));j++){const z=Z+(j+.5)*p,xs=[];
      for(let k=0,n=r.length;k<n;k+=2){const za=r[k+1],zb=r[(k+3)%n],xa=r[k],xb=r[(k+2)%n];if((za<=z)!==(zb<=z))xs.push(xa+(z-za)/(zb-za)*(xb-xa))}
      xs.sort((a,b)=>a-b);for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil((xs[q]-X)/p-.5));i<=Math.min(W-1,Math.floor((xs[q+1]-X)/p-.5));i++)if(h[j*W+i]<top)h[j*W+i]=top}}
  const RI=mer===null?null:rivage(W,H,p,X,Z,mer);DOM={p,X,Z,W,H,h,sol,RI,ciel:null,w:0,g:0,q:4};HM={W,H,p,X,Z,sol,h};for(const _ of balayer());}
// l'œil s'habitue : dans une rue à l'ombre l'image s'éclaircit, en plein soleil elle revient à la normale
export const OEIL={v:1,cible:1};
export function habituer(cam,dt){const e=cam.matrixWorld.elements,l=Math.hypot(e[8],e[10])||1,fx=-e[8]/l,fz=-e[10]/l;let s=0,n=0;
  if(DOM?.hs)for(const[d,c]of[[2,0],[9,-3],[9,3],[20,0],[36,-8],[36,8]]){const i=Math.floor((e[12]+fx*d-fz*c-DOM.X)/DOM.p),j=Math.floor((e[14]+fz*d+fx*c-DOM.Z)/DOM.p);if(i<0||j<0||i>=DOM.W||j>=DOM.H)continue;const k=j*DOM.W+i,a=Math.min(DOM.w-1,i>>2),b=Math.min(DOM.g-1,j>>2);s+=.16+.84*DOM.ciel[b*DOM.w+a]+(DOM.hs[k]<DOM.sol[k]+DOM.seuil?1.6:0);n++}
  const f=Math.min(1,AMB.solI/3)*(1-AMB.nui);OEIL.cible=n?1+(Math.max(1,Math.min(1.9,Math.sqrt(1.5/(s/n))))-1)*f:1;OEIL.v+=(OEIL.cible-OEIL.v)*(dt>0?1-Math.exp(-dt*.9):1)}
// refait les ombres sans bloquer l'image : appeler next() jusqu'à la fin
export const refaireOmbres=()=>DOM?balayer():[][Symbol.iterator]();
function*balayer(){const{p,X,Z,W,H,h,sol,RI}=DOM;
  // balayage depuis le soleil : chaque case appartient à un seul rayon, l'ombre reste nette
  const hz_=Math.hypot(SOL.x,SOL.z),ax=SOL.x/hz_,az=SOL.z/hz_,parZ=Math.abs(az)>=Math.abs(ax),mp=parZ?az:ax,ml=parZ?ax:az,A=parZ?H:W,B=parZ?W:H,pente=-ml/Math.abs(mp),chute=p/Math.abs(mp)*Math.tan(AMB.ha*D),seuil=AMB.lib?1.6:.8,dec=pente>0?Math.ceil(A*pente):0,ray=new Float32Array(B+Math.ceil(A*Math.abs(pente))+3).fill(-999),hs=new Float32Array(W*H);
  for(let n=0;n<A;n++){if(n%60===59)yield;const j=mp<0?n:A-1-n,d=Math.round(n*pente);for(let i=0;i<B;i++){const id=i-d+dec,k=parZ?j*W+i:i*W+j,s=ray[id]-chute;hs[k]=s;ray[id]=Math.max(s,h[k])}}
  // part de ciel visible, maille de 12 m
  const q=4,w=Math.floor(W/q),g=Math.floor(H/q);let ciel=DOM.ciel;if(!ciel){ciel=DOM.ciel=new Float32Array(w*g);const hm=new Float32Array(w*g),so=new Float32Array(w*g);
  for(let j=0;j<g;j++)for(let i=0;i<w;i++){let m=0;for(let a=0;a<q;a++)for(let b=0;b<q;b++)m+=h[(j*q+a)*W+i*q+b];hm[j*w+i]=m/16;so[j*w+i]=sol[(j*q+2)*W+i*q+2]}
  const DI=[1,2,3,5,8,13];for(let j=0;j<g;j++)for(let i=0;i<w;i++){let t=0;for(let a=0;a<8;a++){const c=Math.cos(a*.7854),s=Math.sin(a*.7854);let m=0;for(const d of DI){const x=Math.round(i+c*d),y=Math.round(j+s*d);if(x<0||y<0||x>=w||y>=g)break;const e=(hm[y*w+x]-so[j*w+i])/(d*12);if(e>m)m=e}t+=1/(1+m*m)}ciel[j*w+i]=t/8}}
  DOM.hs=hs;DOM.w=w;DOM.g=g;DOM.q=q;DOM.seuil=seuil;
  const F=T.DataUtils.toHalfFloat,o=new Uint16Array(W*H*4),un=F(60),ecl=(i,j)=>{i=i<0?0:i>=W?W-1:i;j=j<0?0:j>=H?H-1:j;const k=j*W+i;return hs[k]<sol[k]+seuil?1:0};
  for(let j=0;j<H;j++){if(j%40===39)yield;for(let i=0;i<W;i++){const k=j*W+i,u=Math.max(0,Math.min(w-1.001,(i+.5)/q-.5)),v=Math.max(0,Math.min(g-1.001,(j+.5)/q-.5)),a=Math.floor(u),b=Math.floor(v),fu=u-a,fv=v-b,c=b*w+a;
    o[k*4]=F(Math.max(hs[k],sol[k]-20));o[k*4+1]=F((ecl(i,j)*4+(ecl(i-1,j)+ecl(i+1,j)+ecl(i,j-1)+ecl(i,j+1))*2+ecl(i-1,j-1)+ecl(i+1,j-1)+ecl(i-1,j+1)+ecl(i+1,j+1))/16);
    o[k*4+2]=F((ciel[c]*(1-fu)+ciel[c+1]*fu)*(1-fv)+(ciel[c+w]*(1-fu)+ciel[c+w+1]*fu)*fv);o[k*4+3]=RI?F(RI[k]):un}}
  const t=new T.DataTexture(o,W,H,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;uVille.uOmb.value?.dispose();uVille.uOmb.value=t;uVille.uReg.value.set(X,Z,1/(W*p),1/(H*p))}

// distance signée à la plage la plus proche, en mètres : positive en mer, négative sur le sable, 60 loin de tout sable
function rivage(W,H,p,X,Z,mer){const d=new Float32Array(W*H).fill(60),s=DOM_SOL(W,H,p,X,Z);for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(s[k]===9&&(s[k-1]===7||s[k+1]===7||s[k-W]===7||s[k+W]===7))d[k]=0}
  const a=p,b=p*1.414;for(let j=1;j<H;j++)for(let i=1;i<W-1;i++){const k=j*W+i;d[k]=Math.min(d[k],d[k-1]+a,d[k-W]+a,d[k-W-1]+b,d[k-W+1]+b)}for(let j=H-2;j>=0;j--)for(let i=W-2;i>0;i--){const k=j*W+i;d[k]=Math.min(d[k],d[k+1]+a,d[k+W]+a,d[k+W-1]+b,d[k+W+1]+b)}
  for(let k=0;k<d.length;k++)if(s[k]!==7&&d[k]<60)d[k]=-d[k];return d}
const DOM_SOL=(W,H,p,X,Z)=>{const s=new Uint8Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++)s[j*W+i]=nature(X+(i+.5)*p,Z+(j+.5)*p);return s};

// ---- bruits et ciel partagés par les shaders ----
export const BRUIT=`
float hz(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.1);}
float gr(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .5*gr(p)+.3*gr(p*2.3+7.)+.2*gr(p*5.1+3.);}
#ifndef CIELT
#define CIELT vec3(1.)
#endif
vec3 cielV(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.62,.71,.80),vec3(.10,.25,.56),pow(y,.6));return c*CIELT;}
`;

const LUM=`
{vec3 nm_=normalize(vNm);if(uNeige>0.){float s_=smoothstep(.25,.75,nm_.y)*uNeige*sn_;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.84)*(.86+.2*fb(vMonde.xz*.9)),s_*(.72+.28*smoothstep(.25,.6,gr(vMonde.xz*.7))));emi*=1.-s_*.8;}
if(uMouille>0.&&nm_.y>.9)diffuseColor.rgb*=mix(1.,.5,uMouille);
if(uNuit>0.){vec4 l_=texture2D(uLamp,(vMonde.xz-uReg.xy)*uReg.zw);float h_=vMonde.y-l_.a;emi+=diffuseColor.rgb*l_.rgb*uNuit*(nm_.y>.7?1.:.75)*exp(-max(0.,h_-2.5)*.28);}}
`;
// vraies photos de matières (CC0), empilées dans une seule texture
// matières fines : volumes modelés avec Blender (0 sentier, 1 pente caillouteuse, 2 strates, 3 bloc, 4 enrobé, 5 dalle, 6 brique, 7 écorce)
export const SOBRE={v:0};
export const FIN=GPU&&!/[#&]fin=0/.test(location.hash)&&(()=>{try{return JSON.parse(localStorage.getItem('ny-reglages')||'{}').moteur!=='simple'}catch{return true}})();
const pile=async(f,gam)=>{const b=await createImageBitmap(await(await fetch(f)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),S=b.width,n=b.height/S,c=new OffscreenCanvas(S,S),x=c.getContext('2d',{willReadFrequently:true}),d=new Uint8Array(S*S*4*n);for(let k=0;k<n;k++){x.drawImage(b,0,-k*S);d.set(x.getImageData(0,0,S,S).data,k*S*S*4)}b.close();const t=new T.DataArrayTexture(d,S,S,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=mobile?3:8;t.needsUpdate=true;return t};
export async function matieres(){if(FIN)[uVille.uFinC.value,uVille.uFinN.value]=await Promise.all(['data/fin-c.jpg','data/fin-n.jpg'].map(f=>pile(f)));const i=await(await fetch('data/matieres.jpg')).blob(),b=await createImageBitmap(i),S=1024,n=b.height/S,c=new OffscreenCanvas(S,S*n),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);const t=new T.DataArrayTexture(new Uint8Array(x.getImageData(0,0,S,S*n).data.buffer),S,S,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=mobile?4:16;t.needsUpdate=true;uVille.uTex.value=t}
// lumière des lampadaires et des vitrines, sur la même grille que les ombres
export function eclairer(P){if(!HM)return;const{W,H,p,X,Z,sol,h}=HM,o=new Float32Array(W*H*3),R=7;for(const[x,z,f,c=[1,.66,.34],e=26]of P){const R=Math.min(16,Math.max(7,Math.ceil(Math.sqrt(e*9)/p)));const u=(x-X)/p-.5,v=(z-Z)/p-.5,a=Math.round(u),b=Math.round(v);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const c_=a+i,d=b+j;if(c_<0||d<0||c_>=W||d>=H)continue;const r2=((c_-u)**2+(d-v)**2)*p*p,k=f/Math.pow(1+r2/e,1.8);const q=(d*W+c_)*3;o[q]+=k*c[0];o[q+1]+=k*c[1];o[q+2]+=k*c[2]}}
  const F=T.DataUtils.toHalfFloat,t=new Uint16Array(W*H*4);for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;let m=0;if(h[k]<sol[k]+2)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(h[k+a+b*W]>sol[k]+5)m+=.6;t[k*4]=F(o[k*3]+m*1.1);t[k*4+1]=F(o[k*3+1]+m*.85);t[k*4+2]=F(o[k*3+2]+m*.55);t[k*4+3]=F(sol[k])}
  const x=new T.DataTexture(t,W,H,T.RGBAFormat,T.HalfFloatType);x.minFilter=x.magFilter=T.LinearFilter;x.needsUpdate=true;uVille.uLamp.value?.dispose();uVille.uLamp.value=x}
// commun aux deux rendus : photos de matières, reflets, ombre des immeubles lue dans la carte
const PHOTOS=`vec3 ph(float k,vec2 u){return pow(texture(uTex,vec3(u,k)).rgb,vec3(2.2))*4.;}vec3 ph2(float k,vec2 u){float n=smoothstep(.35,.65,gr(u*.37+k));return mix(ph(k,u),ph(k,mat2(.8,.6,-.6,.8)*u*.83+.37),n);}vec3 reflet(vec3 r,float l){return uEnvOn>.5?textureLod(uEnv,vec3(-r.x,r.yz),l).rgb:cielV(r)*.95;}`;
const OMBRE=sol=>`{vec3 nw=normalize(vNm);vec4 o_=texture2D(uOmb,(vMonde.xz+nw.xz*${sol?'.2':'2.4'}-uReg.xy)*uReg.zw);
vec2 h_=abs((vMonde.xz-uReg.xy)*uReg.zw-.5);if(max(h_.x,h_.y)>.499)o_=vec4(-999.,1.,.9,60.);omV=${sol?'smoothstep(.3,.7,o_.g)':'smoothstep(-1.4,1.4,vMonde.y-o_.r)'};rv=o_.a;ciV=.16+.84*${sol?'o_.b':'mix(o_.b,1.,smoothstep(5.,110.,vMonde.y))'};}`;
const FINES=FIN?`vec3 fc(float k,vec2 u){return pow(texture(uFinC,vec3(u,k)).rgb,vec3(2.2))*4.;}vec3 fr3(float k,vec2 u){return texture(uFinN,vec3(u,k)).rgb;}
vec2 creuse(float k,vec2 u,vec2 d,float l){float h=1.,b=textureLod(uFinN,vec3(u,k),l).b,h0=1.,b0=b;vec2 q=u;for(int i=0;i<9;i++){if(b>=h)break;h0=h;b0=b;h-=.111;q=u+d*(1.-h);b=textureLod(uFinN,vec3(q,k),l).b;}float a=b-h,e=h0-b0;return mix(q,u+d*(1.-h0),clamp(a/max(a+e,1e-4),0.,1.));}
`:'';const TETE='#define CIELT uCielT\n'+BRUIT+PHOTOS+FINES;
// programme complet, écrit en GLSL : ciel, particules, vapeur
export const libre=({ciel,...p})=>GPU?libreGPU({ciel,...p}):new T.ShaderMaterial(p);
// matériau Lambert dont la couleur est calculée ici ; « emi » ajoute une lumière propre ; l'ombre des immeubles vient de la carte
export function mat({attr='',vary='',vs='',fs='',uni={},pos='',norm='',sol=true,fixe=false,opt={},double=false,cle='',fonc='',tete='',ombre=''}){if(GPU){const P=morceaux(cle);return matGPU({attr,vary,vs,fs:fs||'diffuseColor=vec4(1.);',uni,pos,norm,fixe,opt,double,ombre},P?{tete:TETE+P.tete+fonc+tete,avant:OMBRE(sol)+P.avant,apres:LUM+P.apres,ville:{...uVille,...PRE.u}}:{tete:TETE+fonc+tete,avant:OMBRE(sol),apres:LUM,ville:uVille})}const m=new T.MeshLambertMaterial({side:double?T.DoubleSide:T.FrontSide,...opt});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uVille,uni);const decl=Object.keys(uni).map(k=>{const v=uni[k].value;return`uniform ${v?.isTexture?'sampler2D':v?.isVector3||v?.isColor?'vec3':v?.isVector4?'vec4':'float'} ${k};`}).join('');
    s.vertexShader=attr+vary+decl+'varying vec3 vMonde;varying vec3 vNm;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',norm?`vec3 objectNormal=${norm};`:'#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+pos+vs)
      .replace('#include <project_vertex>',`#include <project_vertex>
vec4 mo_=vec4(transformed,1.);vec3 nm_=objectNormal;
#ifdef USE_INSTANCING
mo_=instanceMatrix*mo_;nm_=mat3(instanceMatrix)*nm_;
#endif
vMonde=(modelMatrix*mo_).xyz;vNm=nm_;`);
    let lum=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=omV;').replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )','getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )*ciV');
    s.fragmentShader=vary+decl+'\n#define CIELT uCielT\nuniform sampler2D uOmb,uLamp;uniform samplerCube uEnv;uniform highp sampler2DArray uTex;uniform float uFeu,uEnvOn,uNuit,uNeige,uMouille;uniform vec3 uCielT,uSol;uniform vec4 uReg;varying vec3 vMonde;varying vec3 vNm;vec3 emi;float omV,ciV,rv=60.,hb=0.,hbk=0.,sn_=1.;'+BRUIT+PHOTOS+fonc+tete+'\n'+s.fragmentShader
      .replace('#include <color_fragment>','emi=vec3(0.);'+OMBRE(sol)+'\n'+(fs||'#include <color_fragment>')+LUM)
      .replace('#include <normal_fragment_begin>',fixe?'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;':'#include <normal_fragment_begin>').replace('#include <normal_fragment_maps>','if(hbk>0.){vec3 sx_=dFdx(vViewPosition),sy_=dFdy(vViewPosition),r1_=cross(sy_,normal),r2_=cross(normal,sx_);float dt_=dot(sx_,r1_);vec3 g_=sign(dt_)*(dFdx(hb)*r1_+dFdy(hb)*r2_);g_*=hbk/(1.+hbk*1.6*length(g_)/max(abs(dt_),1e-12));normal=normalize(abs(dt_)*normal-g_);}').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=emi;').replace('#include <lights_fragment_begin>',lum).replace('#include <dithering_fragment>','#include <dithering_fragment>\nif(!(dot(gl_FragColor.rgb,vec3(1.))<9e3))gl_FragColor.rgb=vec3(.1);gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(12.));')};// un pixel invalide ferait un grand halo
  
  m.customProgramCacheKey=()=>cle+vs+pos+fs+sol+fixe;return m}
export const ba=(a,n,no=false)=>new T.BufferAttribute(a,n,no);

// fusion de petites pièces en une géométrie, avec un attribut « zone » par pièce
export function souder(L){const p=[],n=[],z=[],m=[];for(const[g0,zo,me=0]of L){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++){z.push(zo);m.push(me)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('zone',new T.Float32BufferAttribute(z,1));g.setAttribute('membre',new T.Float32BufferAttribute(m,1));return g}
export const boite=(w,h,d,x,y,z,ry=0,rx=0)=>new T.BoxGeometry(w,h,d).rotateX(rx).rotateY(ry).translate(x,y,z);
export const cyl=(r0,r1,h,x,y,z,n=8)=>new T.CylinderGeometry(r1,r0,h,n).translate(x,y+h/2,z);
