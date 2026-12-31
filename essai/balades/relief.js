// Façades en relief autour du marcheur : appuis, encadrements, volets, devantures, corniches… de vraies pièces, posées sur les fenêtres que dessine immeubles.js.
// Les cotes reprennent les mêmes formules que le dessin des façades : toute retouche de l'un doit suivre dans l'autre.
import * as T from 'three';
import {mat} from './monde.js';
import {PRE,placeMur} from './precalc.js';
const fr=v=>v-Math.floor(v),hz=(x,y)=>{let a=fr(x*.1031),b=fr(y*.1030);const d=a*(b+33.33)+b*(a+33.33);a+=d;b+=d;return fr((a+b)*a*7.13+b*3.1)},lin=v=>Math.pow(v/255,2.2),mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),fois=(a,k)=>a.map(v=>v*k);
const BLANC=[.66,.645,.60],PIERRE=[.58,.55,.48];
// une pièce : u le long du mur, y, saillie ; largeur, hauteur, profondeur ; couleur ; bascule (stores)
function travees([ax,az,bx,bz,sol,v0,v1,H,fl,st,seed,cc],P){const L0=Math.hypot(bx-ax,bz-az),L=Math.floor(L0*20+.5)/20,sd=seed/255,mur=cc.map(lin),m=(u,y,w,h,d,c,e=0,r=0)=>{if(y-h/2>v0-.5&&y+h/2<v1+.6)P(u,y,w,h,d,c,e,r)};if(L<1.8)return;
 const cadre=(u,y,hw,hh,e,d,c,appui=1)=>{for(const s of[-1,1])m(u+s*(hw+e/2),y,e,2*hh,d,c);m(u,y+hh+e/2,2*hw+2*e,e,d,c);if(appui)m(u,y-hh-.06,2*hw+2*e+.14,.12,d+.12,c)};
 const volets=(u,y,x,w,hh,c)=>{for(const s of[-1,1]){m(u+s*x,y,w*2,hh*2,.05,c,.02);for(const q of[-.92,0,.92])m(u+s*x,y+q*hh,w*2,.07,.03,fois(c,1.25),.07)}};
 if(st<9){const ty=st;let tb=[2.5,2.9,1.55,1.75,2.2,1.9,2.7,5.2][Math.min(7,ty)]*(.88+.3*sd);const fh0=ty<2?3.7:ty<3?3.95:ty<5?3.7:ty<6?3.5:ty<7?4.3:11,HH=Math.floor(H*20+.5)/20,gf=Math.min(HH,ty===5?3.4:ty>6?1.5:ty>1&&ty<5?5.6:4.7),co=ty<2||ty===5||ty===6?1.1:ty>6?3:.7,nb=Math.max(1,Math.floor(L/tb+.5)),bw=L/nb,nf=Math.max(1,Math.floor((HH-gf-co)/fh0+.5)),fh=Math.max(2,(HH-gf-co)/nf),y=k=>gf+(k+.5)*fh,ha=Math.min(nf,24),cl=mixc(mur,[.6,.56,.48],.5);
  if(ty===8)return;
  for(let j=0;j<nb;j++){const u=(j+.5)*bw;for(let k=0;k<ha;k++){const Y=y(k);if(Y+fh*.3>HH-co)continue;
    if(ty===0){const w=Math.min(.62,bw*.3),h=fh*.29;m(u,Y-h-.08,2*w+.24,.15,.22,cl);m(u,Y+h+.12,2*w+.2,.24,.09,sd>.45?[.58,.53,.45]:fois(mur,.9))}
    else if(ty===1){const w=Math.min(.95,bw*.33),h=fh*.33;cadre(u,Y,w,h,.14,.10,fois(mur,1.12));if(k===0)m(u,Y+h+.30,2*w+.7,.14,.34,fois(mur,1.12))}
    else if(ty===5){const w=.52,h=fh*.32;cadre(u,Y,w,h,.13,.09,fois(mur,1.1));m(u,Y+h+.24,2*w+.5,.12,.28,fois(mur,1.1))}
    else if(ty===6){m(u,y(k)+fh*.46,bw,fh*.07,.26,fois(mur,1.1))}
    else if(ty===4)m(u,Y-fh*.29,bw,.10,.16,fois(mur,1.05))}
   if(ty===6)m(j*bw+.001,gf+ha*fh/2,bw*.16,ha*fh,.22,fois(mur,1.06));if(ty===3){m(j*bw+.001,gf+ha*fh/2,bw*.30,ha*fh,.34,fois(mur,1.03))}if(ty===2&&nf<60)m(j*bw+.001,gf+nf*fh/2,.07,nf*fh,.12,fois(mur,.45))}
  if(ty<2||ty===5||ty===6)m(L/2,gf+.12,L,.28,.20,fois(mur,1.12));
  if(fl===1){const n2=Math.max(1,Math.floor(L/6.2+.5)),b2=L/n2,h2=Math.min(gf-1.15,3.4),w2=b2*.5-.32;for(let k=0;k<n2;k++){const s2=hz(k,sd*77),u=(k+.5)*b2,c=s2<.4?[.025,.025,.025]:s2<.6?[.10,.09,.08]:s2<.8?fois(mur,.5):[.05,.07,.06];m(u,.18,2*w2,.36,.12,fois(c,1.2));m(u,h2+.05,2*w2,.10,.14,fois(c,1.3));for(const s of[-1,1])m(u+s*(w2+.13),gf/2-.12,.30,gf-.25,.16,fois(mur,.95));for(const s of[-1,1])m(u+s*w2/3,h2/2+.2,.07,h2-.4,.09,c);
    if(s2>.35&&s2<.72&&ty!==2){const q=hz(k+3,sd*19),t=q<.3?[.16,.02,.02]:q<.55?[.02,.07,.045]:q<.8?[.03,.04,.10]:[.30,.26,.18];m(u,h2-.12,2*w2,.035,1.25,t,.02,.42);m(u,h2-.50,2*w2,.20,.03,t,1.12)}}}
  return}
 if(st===10){const gf=Math.min(4.3,H*.5),nf=Math.max(1,Math.floor((H-gf-.8)/3.15+.5)),fh=(H-gf-.8)/nf,n=Math.max(1,Math.floor(L/2.35+.5)),bw=L/n,hw=Math.min(.60,bw*.3),y1=Math.min(fh-.45,2.5),pi=fois(mur,1.10);
  for(let j=0;j<n;j++){const u=(j+.5)*bw;for(let k=0;k<nf;k++){const b=gf+k*fh,nob=k===1&&nf>2,der=k===nf-1;for(const s of[-1,1]){m(u+s*(hw+.085),b+y1/2+.05,.17,y1,.09,pi);m(u+s*(hw+.03),b+y1/2+.05,.06,y1,.13,pi)}m(u,b+y1+.09,2*hw+.34,.17,.10,pi);m(u,b+y1+.10,.17,.28,.19,pi);if(!der){m(u,b+y1+.28,2*hw+.56,.08,nob?.36:.20,pi);m(u,b+y1+.34,2*hw+.64,.05,nob?.42:.25,pi)}
     if(nob){for(const s of[-1,1])m(u+s*(hw+.2),b+y1+.06,.14,.42,.24,fois(mur,1.02));if(sd<.5&&j%2)for(const s of[-1,1])m(u+s*(hw+.34)/2,b+y1+.52,hw+.42,.07,.30,pi,0,0,-s*.38)}if(k)m(u,b+.02,2*hw+.4,.09,.17,pi)}
    // console sous les balcons filants, denticules sous la corniche
    if(H>9&&L>5)for(const k of nf>3?[1,nf-1]:nf>2?[1]:[])for(const s of[-.5,.5])m(u+s*bw*.98,gf+k*fh-.38,.15,.34,.44,pi);for(let q=0;q<5;q++)m(u+(q-2)*bw/5,H-1.02,.15,.15,.22,pi)}
  m(L/2,gf-.12,L,.26,.20,pi);m(L/2,gf-.30,L,.10,.10,pi);m(L/2,.30,L,.60,.05,fois(mur,.72));
  if(fl===1){const n2=Math.max(1,Math.floor(L/4.7+.5)),b2=L/n2;for(let k=0;k<n2;k++){const s2=hz(k,sd*77),s3=hz(k+9,sd*31),u=(k+.5)*b2;if(s2>=.8)continue;const bo=s3<.22?[.02,.06,.045]:s3<.40?[.14,.018,.022]:s3<.58?[.02,.03,.075]:s3<.74?[.02,.02,.02]:s3<.88?[.34,.30,.23]:[.10,.055,.03],w=b2*.5-.22,w2=w-.22;
    for(const s of[-1,1]){m(u+s*(w-.11),1.55,.22,3.1,.17,bo);m(u+s*(w-.11),1.75,.10,2.1,.22,fois(bo,1.3));m(u+s*(w+.10),1.95,.20,3.9,.12,fois(mur,1.0));m(u+s*w2*.36,1.5,.08,2.9,.12,bo)}m(u,3.68,2*w,.13,.30,fois(bo,1.5));m(u,3.03,2*w,.07,.20,fois(bo,1.6));m(u,.31,2*w2,.60,.13,bo);m(u,.63,2*w2,.05,.22,fois(bo,1.4));
    if(s3>.55){const t=s3<.75?[.18,.012,.015]:[.012,.055,.035];m(u,3.02,2*w-.1,.03,1.2,t,.05,.45);m(u,2.62,2*w-.1,.20,.025,t,1.10)}}}
  return}
 if(st===17||st===18||st===19){const sf=st===17,md=st===18,s0=hz(sd*91,3),gf=Math.min(sf?3.6:md?3.9:4,H*.45),fh0=sf?3.35:md?3.2:3.3,co=sf?1.2:md?1.1:.5,nf=Math.max(1,Math.floor((H-gf-co)/fh0+.5)),fh=(H-gf-co)/nf,n=Math.max(1,Math.floor(L/(sf?3.7:md?3.3:2.05)+.5)),bw=L/n;
  for(let j=0;j<n;j++){const u=(j+.5)*bw;for(let k=0;k<nf;k++){const b=gf+k*fh;
    if(sf){if((j+Math.floor(s0*2))%2<1||n<2){const w=bw*.40;m(u,b+.36,2*w+.16,.12,.24,BLANC);m(u,b+fh-.09,2*w+.2,.16,.30,BLANC);for(const s of[-1,-.52,.52,1])m(u+s*w,b+1.75,.11,2.0,.17,BLANC);m(u,b+2.7,2*w,.09,.17,BLANC)}else cadre(u,b+1.75,.45,.88,.12,.10,BLANC)}
    else if(md){if(L>7&&Math.abs(u-L/2)<Math.min(1.9,L*.12))continue;m(u,b+2.53,bw*.98,.15,.55,BLANC);m(u,b+.72,bw*.86,.09,.14,mixc(mur,BLANC,.4))}
    else{cadre(u,b+1.72,.5,.82,.10,.07,mixc(fois(mur,1.12),BLANC,.55))}}}
  if(!md)m(L/2,gf-.1,L,.18,.16,mixc(mur,BLANC,.6));else m(L/2,gf-.05,L,.2,.7,BLANC);return}
 if(st===11){const n=Math.max(1,Math.floor(L/3.1+.5)),bw=L/n,fh=3.6,rz=4.4,bo=sd<.45?[.045,.10,.07]:sd<.75?[.13,.075,.045]:[.17,.17,.16],cp=mixc(fois(mur,1.15),PIERRE,.6);if(L<2.2)return;for(let j=0;j<n;j++){const u=(j+.5)*bw;for(let k=0;rz+(k+.5)*fh+1.3<H-.9;k++){const Y=rz+(k+.5)*fh,i=hz(j+sd*61,k+sd*61);cadre(u,Y,.55,.95,.15,.08,cp);m(u,Y+1.16,1.56,.16,.24,cp);if(i>=.3)volets(u,Y,.86,.26,.94,bo)}
    if(H>4.4){const w=bw*.33;for(const s of[-1,1])m(u+s*(w+.10),1.15,.20,2.3,.10,PIERRE)}}if(H>5)m(L/2,rz-.25,L,.26,.13,fois(mur,1.15));return}
 if(st===12){const n=Math.max(1,Math.floor(L/3.3+.5)),bw=L/n,fh=3.25,bo=sd<.45?[.03,.12,.36]:sd<.6?[.10,.28,.42]:sd<.8?[.20,.10,.05]:[.06,.16,.12];if(L<2.4)return;for(let j=0;j<n;j++)for(let k=0;k<4;k++){const b=H-.45-(k+1)*fh;if(b<v0-.4)break;const u=(j+.5)*bw,i=hz(j+sd*61,k+sd*61),i2=hz(j*1.7+sd*23,k*1.7+sd*23);if(i<.34||i>=.86)continue;m(u,b+1.05,1.05,.08,.18,[.86,.85,.82]);if(i2<.55)volets(u,b+1.62,.66,.20,.53,bo)}return}
 if(st===13){const n=Math.max(1,Math.floor(L/2.7+.5)),bw=L/n,fh=2.75,bo=sd>=.5?[.05,.12,.07]:[.20,.05,.035];if(L<2.2)return;for(let j=0;j<n;j++)for(let k=0;k<9;k++){const Y=H-(k+.5)*fh;if(Y<1.9)break;if((k+.5)*fh-.7<.6)continue;const u=(j+.5)*bw;cadre(u,Y,.52,.6,.09,.07,[.55,.52,.46],0);volets(u,Y,.86,.23,.61,bo);if(hz(j+3,k+3)>.4){m(u,Y-.78,1.24,.18,.24,[.16,.09,.05])}}m(L/2,1.32,L,.10,.12,[.22,.14,.09])}}
// MURS vient de immeubles.js ; portee() en mètres, 0 pour rien
export function facadesRelief(MURS,scene,portee){const PAS=40,C=new Map();for(const m of MURS){const k=Math.floor((m[0]+m[2])/2/PAS)*65536+Math.floor((m[1]+m[3])/2/PAS);let l=C.get(k);if(!l)C.set(k,l={m:[],e:null});l.m.push(m)}
 const g0=new T.BoxGeometry(1,1,1),LM=PRE.actif,M=mat({attr:'attribute vec3 c_;'+(LM?'attribute vec4 lr;':''),vary:'varying vec3 C_;'+(LM?'varying vec2 Lm;':''),vs:'C_=c_;'+(LM?'Lm=lr.x<0.?vec2(-1.):lr.xy+position.xy*lr.zw;':''),cle:'relief',fs:'vec3 n_=normalize(vNm);vec2 p_=abs(n_.y)>.7?vMonde.xz:vec2(vMonde.x*n_.z-vMonde.z*n_.x,vMonde.y);vec3 t_=ph2(1.,p_*.5);diffuseColor.rgb=C_*mix(vec3(1.),t_,.5)*(.86+.2*gr(vMonde.xz*2.+vMonde.y))*(n_.y<-.7?.8:1.);hb=t_.g*.004;hbk=1.;',sol:false}),ma=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3(),R=new T.Matrix4();
 const batir=c=>{const mx=[],co=[],lr=[];for(const m of c.m){const pl=LM&&placeMur(m[0],m[1],m[2],m[3],m[4]+m[5],m[4]+m[6]);const[ax,az,bx,bz,sol]=m,l=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/l,tz=(bz-az)/l,nx=tz,nz=-tx;travees(m,(u,y,w,h,d,k,e=0,r=0,pe=0)=>{const px=ax+tx*u,pz=az+tz*u;let cy=Math.cos(r),sy=Math.sin(r);// bascule r : le store descend vers la rue ; pe : pente dans le plan du mur
    const cp=Math.cos(pe),sp=Math.sin(pe);X.set(-tx*cp*w,sp*w,-tz*cp*w);Y.set(tx*sp*h+nx*sy*h,cp*cy*h,tz*sp*h+nz*sy*h);Z.set(nx*cy*d,-sy*d,nz*cy*d);const o=e+d*cy/2-(r?0:.02);ma.makeBasis(X,Y,Z).setPosition(px+nx*o,sol+y-(r?sy*d/2:0),pz+nz*o);mx.push(...ma.elements);co.push(...k);if(LM){if(pl){const cl=(v,a,b)=>Math.max(a,Math.min(b,v));lr.push(cl(pl[0]+pl[2]*u/l,pl[5],pl[6]),cl(pl[1]+(sol+y-pl[4])*pl[3],pl[1],pl[7]),r?0:-w/l*pl[2],r?0:h*pl[3])}else lr.push(-1,-1,0,0)}})}
   const n=co.length/3;if(!n)return null;const g=new T.BufferGeometry();g.index=g0.index;for(const a of['position','normal'])g.setAttribute(a,g0.attributes[a]);g.setAttribute('c_',new T.InstancedBufferAttribute(new Float32Array(co),3));if(LM)g.setAttribute('lr',new T.InstancedBufferAttribute(new Float32Array(lr),4));const e=new T.InstancedMesh(g,M,n);e.instanceMatrix.array.set(mx);e.computeBoundingSphere();e.castShadow=e.receiveShadow=true;e.matrixAutoUpdate=false;return e};
 let ox=1e9,oz=0,op=-1,file=[];const f=(x,z)=>{const p=portee();if(Math.hypot(x-ox,z-oz)>8||p!==op){ox=x;oz=z;op=p;file=[];const vu=new Set();if(p>0)for(let i=Math.floor((x-p)/PAS);i<=(x+p)/PAS;i++)for(let j=Math.floor((z-p)/PAS);j<=(z+p)/PAS;j++){const k=i*65536+j,c=C.get(k),dx=Math.max(0,Math.abs(x-(i+.5)*PAS)-PAS/2),dz=Math.max(0,Math.abs(z-(j+.5)*PAS)-PAS/2);if(!c||Math.hypot(dx,dz)>p)continue;vu.add(k);if(c.e)c.e.visible=true;else if(!c.fait)file.push([Math.hypot(dx,dz),c])}
    for(const[k,c]of C)if(c.e&&!vu.has(k)){scene.remove(c.e);c.e.geometry.dispose();c.e.dispose();c.e=null;c.fait=false}file.sort((a,b)=>a[0]-b[0])}
   // un pâté de maisons par image, sauf à l'arrivée
   for(let n=f.vite?99:1;n&&file.length;n--){const c=file.shift()[1];c.fait=true;c.e=batir(c);if(c.e)scene.add(c.e)}f.vite=false};f.vite=true;return f}
