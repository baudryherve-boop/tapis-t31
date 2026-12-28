// Pleine nature : relief drapé d'images satellite, sol détaillé autour du marcheur, horizon, mer, rochers, herbes
import * as T from 'three';
import {mat,ba,terrain,alea,mobile,poserLibre,poserReliefPng,AMB,uVille,GPU} from './monde.js';
import {matSol} from './sol.js';
import {muraille} from './merveilles.js';
import {poserReve,SOLS} from './reves.js';
export async function image(nom){const b=await(await fetch('data/'+nom)).blob(),i=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=new OffscreenCanvas(i.width,i.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return{w:i.width,h:i.height,d:x.getImageData(0,0,i.width,i.height).data,c}}
const hauteurs=(q,m)=>{const o=new Float32Array(q.w*q.h);for(let i=0;i<o.length;i++)o[i]=(q.d[i*4]*256+q.d[i*4+1])/m.k+m.min;return o};
const h2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},br=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return(h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b};
const li=(a,b,v)=>{v=(v-a)/(b-a);v=v<0?0:v>1?1:v;return v*v*(3-2*v)};
export let NAT=null;
const lisse=t=>{t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
const texture=q=>{const t=new T.CanvasTexture(q.c);t.flipY=false;return lisse(t)};

export async function chargerNature(id,av){const[pres,loin,sat,hor,cl,veg]=await Promise.all(['pres.png','loin.png','sat.jpg','horizon.jpg','cl.png','veg.png'].map(n=>image(id+'/'+n).then(q=>{av?.();return q})));return{pres,loin,sat,hor,cl,veg}}

// ---- couleur du terrain ----
const TETE=`uniform sampler2D uSat,uCl,uVeg;uniform vec4 uCad;uniform vec3 uGain,uPatch;uniform float uGenre,temps;`;
const SOLN=`
vec2 P=vMonde.xz,us=(P-uCad.xy)*uCad.zw;float dv=length(vViewPosition);vec3 N=normalize(vNm);float pl=1.-N.y;
float p1=1.-smoothstep(5.,30.,dv),p2=1.-smoothstep(30.,160.,dv),p3=1.-smoothstep(200.,1200.,dv);
if(uGenre==7.&&texture2D(uCl,us).g<.5)discard;
vec3 s0=SAT(texture2D(uSat,us+(vec2(gr(P*.13),gr(P*.13+7.))-.5)*9.*uCad.zw).rgb);float lu=dot(s0,vec3(.3,.5,.2));vec3 cc=texture2D(uCl,us).rgb;vec4 ve=texture2D(uVeg,us);
float code=texelFetch(uCl,ivec2(us*vec2(textureSize(uCl,0))),0).b;
float vg=smoothstep(.98,1.22,s0.g*2./(s0.r+s0.b+1e-4));float g=fb(P*.35);
// roche : pente, éboulis, relevé
float ro=smoothstep(.20,.42,pl+(fb(P*.12+vMonde.y*.05)-.5)*.26);ro=max(ro,ve.b*smoothstep(.45,.62,fb(P*.23+3.)+ve.b*.18)*(1.-vg*.6));
vec3 bl=pow(abs(N),vec3(4.));bl/=bl.x+bl.y+bl.z;
vec3 q=vMonde;float ec=uGenre==1.?.22:.16;
#define TRI(k,e) (bl.x*ph(k,q.zy*e)+bl.y*ph(8.,q.xz*e*1.3)+bl.z*ph(k,q.xy*e))
vec3 r1=uGenre==6.?TRI(8.,.011)*mix(vec3(1.),TRI(7.,.031),.5)*(.8+.45*fb(vec2((q.x+q.z)*.03,q.y*.006))):TRI(7.,.045),r2=mix(vec3(1.),TRI(uGenre==5.?8.:7.,ec),.4+.6*p2);r1=mix(vec3(1.),r1,.35+.65*p3);
vec3 rc=mix(vec3(lu*1.25),s0*1.1,uGenre==1.?.95:.55)*r1*r2*(.82+.36*fb(vec2(q.y*.05,(q.x+q.z)*.006)));
if(uGenre==1.)rc*=mix(vec3(1.),vec3(1.12,.92,.80),smoothstep(.45,.6,gr(vec2(q.y*.045,3.))))*(.84+.3*gr(vec2(q.y*.35,(q.x-q.z)*.02)));
// terre, cailloux, herbe
vec3 te=mix(s0,vec3(lu)*vec3(1.12,1.,.84),.35)*mix(vec3(1.),ph2(9.,P*.33)*mix(vec3(1.),ph(9.,P*1.3),.5*p1),.25+.75*p2);
vec3 he=s0*(.75+.5*g)*mix(vec3(1.),ph2(3.,P*.3)*mix(vec3(1.),ph(3.,P*.9),.4*p1),.2+.55*p2)*mix(vec3(1.),mix(vec3(1.12,1.03,.75),vec3(.9,1.05,.8),gr(P*.21)),.6);
float hh=clamp(vg*.9+ve.g*.35-ve.b*.2+(fb(P*.6+11.)-.5)*.9,0.,1.);if(uGenre==1.)hh*=.35;hh=smoothstep(.25,.65,hh);
vec3 c=mix(te,he,hh);c=mix(c,rc,ro);c*=.80+.4*fb(P*.03);c*=mix(1.,.72+.56*fb(P*.11+20.),.75*smoothstep(20.,60.,dv));
{float pf=1.-smoothstep(3.,14.,dv);hb=(mix(ph(9.,P*.33).g*.012,ph(3.,P*.5).g*.010,hh)*(1.-ro)+r2.g*.05*ro)*mix(.25,1.,pf)*p2+(fb(P*.16)*.55+fb(P*.05+3.)*1.6)*(.25+.75*ro+.3*ve.b)*smoothstep(25.,70.,dv)*(1.-smoothstep(400.,1100.,dv));}hbk=mix(.14,1.,smoothstep(12.,60.,dv));
`;
const VOIES=`
if(code>.2&&code<.4){vec3 b_=vec3(.40,.385,.36)*(.8+.35*g)*ph2(1.,P*.35);if(uGenre==2.)b_=vec3(.60,.58,.54)*(.8+.3*g)*mix(vec3(1.),ph2(1.,P*.4),.8);c=mix(c,b_,.85*(1.-ro*.5));}
float riv_=0.;if(uGenre!=5.){vec2 tz=vec2(textureSize(uCl,0)),t_=us*tz-.5+(vec2(gr(P*.7),gr(P*.7+9.))-.5)*.9;ivec2 i_=ivec2(floor(t_));vec2 f_=fract(t_);riv_=mix(mix(step(.9,texelFetch(uCl,i_,0).b),step(.9,texelFetch(uCl,i_+ivec2(1,0),0).b),f_.x),mix(step(.9,texelFetch(uCl,i_+ivec2(0,1),0).b),step(.9,texelFetch(uCl,i_+ivec2(1,1),0).b),f_.x),f_.y);}
if(riv_>.02){vec3 c0_=c;float fl=gr(P*.8-temps*vec2(.5,.7))*.5+gr(P*2.7+temps*vec2(.9,-.8))*.3+gr(P*7.-temps*1.6)*.2;vec3 v_=normalize(vMonde-cameraPosition);vec3 r_=reflect(v_,normalize(vec3(fl-.5,2.6,gr(P*2.+temps)-.5)));c=mix(vec3(.05,.065,.05),vec3(.62,.64,.62),smoothstep(.56,.72,fl)*.8);float b_=smoothstep(.35,.6,riv_);emi=cielV(r_)*(.05+.5*pow(1.-max(-v_.y,0.),4.))*b_;hb=fl*.03;c=mix(c0_*mix(1.,.55,smoothstep(.02,.35,riv_)),c,b_);}
`;
// d : distance au chemin, s : abscisse, t : genre (0 terre, 1 dallage, 2 route, 3 marches), l : demi-largeur
const CHEMIN=`
void chemin(float d,float s,float t,float l,vec2 P,float p1,float p2,float g,vec3 s0,float lu,inout vec3 c,inout float hb){
 float bd=l+(fb(P*.9)-.5)*(t<.5?.7:.12);float m=1.-smoothstep(bd-.16,bd+.16,d);if(uGenre==8.)emi+=vec3(.04,.75,.72)*smoothstep(.13,.02,abs(d-l-.12-(fb(P*.9)-.5)*.5))*step(.42,gr(P*1.9))*.75;if(m<=0.)return;vec3 k;float h_=0.;
 if(t<.5){vec3 t_=ph2(9.,P*.42);k=mix(s0,vec3(max(lu,.12))*vec3(1.22,1.02,.80),uGenre==1.?.3:.6)*1.22*t_*(.85+.3*g);k=max(k,vec3(.035));h_=t_.g*.018;m*=.92;if(uGenre==1.){float e=abs(fract(s/3.1)-.5);k=mix(k,vec3(.10,.072,.05),smoothstep(.476,.483,e)*step(.55,gr(vec2(floor(s/3.1)*.7,1.))));}}
 else if(t<1.5||t>2.5){vec2 q=P*(uGenre==2.?1.9:1.35);vec2 i=floor(q),f=fract(q);float a=9.,b=9.,n=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y)),r=o+vec2(hz(i+o),hz(i+o+17.))*.75+.12-f;float e=dot(r,r);if(e<a){b=a;a=e;n=hz(i+o+5.);}else if(e<b)b=e;}float j=smoothstep(.02,.11,sqrt(b)-sqrt(a));
  k=uGenre==2.?mix(vec3(.80,.79,.76),vec3(.27,.265,.255)*(.7+.6*n),j):mix(vec3(.13,.125,.10),vec3(.33,.325,.30)*(.7+.55*n),j);k*=mix(vec3(1.),ph(8.,P*.6),.6)*(.85+.25*g);h_=j*.02;
  if(uGenre==9.){vec2 e_=P/1.6,a_=abs(fract(e_)-.5);float o_=hz(floor(e_)),jo=smoothstep(.45,.485,max(a_.x,a_.y));vec2 m_=P/.10,b_=abs(fract(m_)-.5);vec3 mo=mix(vec3(.62,.58,.48),vec3(.06,.28,.36),step(.5,hz(floor(m_))*.35+.65*step(.16,abs(length(fract(e_)-.5)-.25))));mo*=1.-.5*smoothstep(.36,.46,max(b_.x,b_.y))*p1;k=mix(vec3(.58,.55,.46)*(.75+.4*fb(P*.9)),mo,step(.62,o_));k=mix(k,vec3(.16,.19,.15),jo*.8);m*=smoothstep(.30,.46,fb(P*.28+2.)+.12);}
  if(t>2.5){float w=uGenre==2.?1.05:.62,e=fract(s/w);float px=fwidth(s/w);k*=mix(1.,.38,smoothstep(.90,.93,e)*(1.-smoothstep(.12,.5,px)));if(uGenre==2.)k=mix(k,vec3(.80,.79,.76),smoothstep(.0,.02,e)*(1.-smoothstep(.10,.12,e))*(1.-smoothstep(.12,.5,px)));}}
 else{vec3 t_=max(ph2(0.,P*.41),vec3(.42));k=uGenre==2.?vec3(.13,.128,.125)*t_*(.8+.4*g):vec3(.27,.235,.19)*ph2(9.,P*.4)*(.8+.4*g);h_=t_.g*.012;}
 c=mix(c,k,m);hb=mix(hb,h_,m)*p2;}
`;
const FINN='diffuseColor.rgb=clamp(c,vec3(.004),vec3(.92));';

const SAT_='\n#define SAT(x) (pow(x,vec3(1.55))*uGain)\n';
// ---- mise en place ----
export function poserNature(I,conf,RT,HP,scene,uTemps){
  const m=conf.nat,G={canyon:1,santorin:2,cervin:3,machu:4,cap:5,sedona:1,yosemite:6,petra:1,fjord:6,islande:3,fitzroy:3,terre:3,muraille:3,iles:7,foret:8,cite:9,planete:10}[conf.id]||0,Hn=hauteurs(I.pres,m);poserReliefPng(Hn,m);
  const X0=m.x0,Z0=m.z0,LX=(m.w-1)*m.pas,LZ=(m.h-1)*m.pas;
  // le chemin, rangé par cases de 16 m
  const n=RT.length/2,X=new Float32Array(n),Z=new Float32Array(n),S=new Float32Array(n);for(let i=0;i<n;i++){X[i]=RT[i*2]/20;Z[i]=RT[i*2+1]/20;if(i)S[i]=S[i-1]+Math.hypot(X[i]-X[i-1],Z[i]-Z[i-1])}
  const ca=new Map(),B=16;for(let i=1;i<n;i++){const a=Math.min(X[i],X[i-1])-13,b=Math.max(X[i],X[i-1])+13,c=Math.min(Z[i],Z[i-1])-13,d=Math.max(Z[i],Z[i-1])+13;for(let u=Math.floor(a/B);u<=Math.floor(b/B);u++)for(let v=Math.floor(c/B);v<=Math.floor(d/B);v++){const k=u*65536+v;let l=ca.get(k);if(!l)ca.set(k,l=[]);l.push(i)}}
  const LARG=conf.larg||[.8,1.5,2.4,1.5],TY=m.ty,typ=s=>{let t=TY[0][1];for(const[a,b]of TY)if(s>=a)t=b;else break;return t};
  const yP=s=>{const u=Math.min(HP.length-1.001,Math.max(0,s/2)),i=Math.floor(u);return(HP[i]+(HP[i+1]-HP[i])*(u-i))/20};
  const R={d:99,s:0};const pres=(x,z)=>{R.d=99;const l=ca.get(Math.floor(x/B)*65536+Math.floor(z/B));if(!l)return R;let b=1e9;for(const i of l){const ax=X[i-1],az=Z[i-1],dx=X[i]-ax,dz=Z[i]-az,L=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/L)),e=(x-ax-dx*t)**2+(z-az-dz*t)**2;const s=S[i-1]+t*Math.sqrt(L);
    // aller-retour sur le même sentier : on garde l'aller, pour que les deux sens partagent le même sol
    if(b<1e8&&s-R.s>40&&Math.abs(yP(s)-yP(R.s))<2.5?Math.sqrt(e)<Math.sqrt(b)-1.6:e<b){b=e;R.s=s}}R.d=Math.sqrt(b);return R};
  const veg=(x,z,c)=>{const u=Math.round((x-X0)/m.pas),v=Math.round((z-Z0)/m.pas);return u<0||v<0||u>=I.veg.w||v>=I.veg.h?0:I.veg.d[(v*I.veg.w+u)*4+c]/255};
  const code=(x,z)=>{const u=Math.floor((x-X0)/2),v=Math.floor((z-Z0)/2);return u<0||v<0||u>=I.cl.w||v>=I.cl.h?0:I.cl.d[(v*I.cl.w+u)*4+2]};
  const ci=conf.cite,terr=(x,z,y)=>{if(!ci)return y;const k=1-li(ci[2]*.8,ci[2],Math.hypot(x-ci[0],z-ci[1]));if(k<=0)return y;const e=1.9,q=y/e,f=q-Math.floor(q);return y+k*(e*(Math.floor(q)+li(.80,.99,f))-y)};
  const ru=G===2?.5:1,MU=conf.mur,SQ=conf.siq;
  const alt=(x,z,fond=false)=>{const b=terrain(x,z);let y=b;const c=code(x,z),r=pres(x,z),d=r.d;let w=99,k=0;if(d<13){w=LARG[typ(r.s)];const yp=yP(r.s),pt=SQ&&r.s>SQ[0]&&r.s<SQ[1]?1.4:2+Math.abs(yp-b)*1.1;if(MU)return d<2.4&&!fond?yp:d<1.2?yp-.7:b;k=1-li(w+.25,w+.25+Math.min(9,pt),d);y=b*(1-k)+yp*k}
    if(k<1&&c<60){const a=(1-k)*ru*(.25+.75*veg(x,z,2)+.25*veg(x,z,1));y+=a*((br(x*.31,z*.31)-.5)*.75+(br(x*.9,z*.9)-.5)*.34)}
    return ci&&k<1?terr(x,z,y)*(1-k)+y*k:y};
  const nat=(x,z)=>{const r=pres(x,z);if(r.d<1.7)return 4;const c=code(x,z);if(x<X0+8||z<Z0+8||x>X0+LX-8||z>Z0+LZ-8)return 0;return c>180&&G!==5?7:c>100?0:c>30?2:5};
  poserLibre({alt,nat,surface:n=>n});
  // ---- matériaux ----
  const g0=conf.gain||[1,1,1],uni={uSat:{value:texture(I.sat)},uCl:{value:Object.assign(texture(I.cl),{})},uVeg:{value:texture(I.veg)},uCad:{value:new T.Vector4(X0,Z0,1/LX,1/LZ)},uGain:{value:new T.Vector3(...g0)},uPatch:{value:new T.Vector3(0,0,-1)},uGenre:{value:G},temps:uTemps};
  const TE=conf.roche,TT=TE?`c*=mix(vec3(1.),vec3(${TE.map(v=>v.toFixed(2)).join()}),max(ro,.35));`:'',RB=(SQ?'emi+=c*vec3(.34,.25,.18)*ciV;':'')+(SOLS[G]||''),KT=(TE?'r':'')+(SQ?'s':'');const decl='';const plus=o=>({...o,uni,reste:undefined});
  const fsT='if(max(abs(vMonde.x-uPatch.x),abs(vMonde.z-uPatch.y))<uPatch.z)discard;\n'+SOLN+`float dt_=max(cc.r,0.),dg_=uGenre==7.?0.:cc.g;c=mix(c,mix(s0,vec3(max(lu,.12))*vec3(1.25,1.05,.82),.5)*1.25,smoothstep(.15,.7,dt_)*.8);c=mix(c,(uGenre==2.?vec3(.42,.41,.39):vec3(.24,.23,.21))*(.8+.4*g),smoothstep(.15,.7,dg_)*.85);`+(ci?`{float k_=1.-smoothstep(${(ci[2]*.8).toFixed(1)},${ci[2].toFixed(1)},distance(P,vec2(${ci[0].toFixed(1)},${ci[1].toFixed(1)})));float f_=fract(vMonde.y/1.9);c=mix(c,vec3(.23,.22,.195)*(.7+.6*gr(P*2.)),k_*smoothstep(.70,.78,f_)*smoothstep(.03,.10,pl)*.85);}`:'')+TT+VOIES+RB+FINN;
  const mT=mat({fs:fsT,tete:GPU?SAT_+CHEMIN:'',uni,cle:'nat-t'+G+KT,opt:{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}});
  // vec4 et entêtes : mat() ne déclare que float, vec3 et sampler2D
  const corr=(mm,tete)=>{if(GPU)return;const f=mm.onBeforeCompile;mm.onBeforeCompile=s=>{f(s);for(const k of['vertexShader','fragmentShader'])s[k]=s[k].replace('uniform float uCad;','uniform vec4 uCad;');s.fragmentShader=s.fragmentShader.replace('vec4 diffuseColor','vec4 diffuseColor').replace('void main()',tete+'\n#define SAT(x) (pow(x,vec3(1.55))*uGain)\nvoid main()')}};corr(mT,CHEMIN);
  const mP=mat({attr:'attribute vec4 pa;',vary:'varying vec4 Pa;',vs:'Pa=pa;',uni,tete:GPU?SAT_+CHEMIN:'',cle:'nat-p'+G+KT,fs:SOLN+TT+VOIES+RB+'chemin(Pa.x,Pa.y,floor(Pa.z+.5),Pa.w,P,p1,p2,g,s0,lu,c,hb);'+(ci?`{float k_=1.-smoothstep(${(ci[2]*.8).toFixed(1)},${ci[2].toFixed(1)},distance(P,vec2(${ci[0].toFixed(1)},${ci[1].toFixed(1)})));float w_=k_*smoothstep(.12,.3,pl)*step(Pa.w,Pa.x);vec3 b_=bl.x*ph(6.,q.zy*.42)+bl.z*ph(6.,q.xy*.42)+bl.y;c=mix(c,vec3(.27,.26,.235)*b_*(.75+.5*g),w_);}`:'')+FINN});corr(mP,CHEMIN);
  // ---- dalles du relief, trois finesses selon la distance ----
  const D=32,tu=[],ix=[1,2,4,8].map(p=>{const o=[];const k=D/p+1;for(let j=0;j<D/p;j++)for(let i=0;i<D/p;i++){const a=j*k+i;o.push(a,a+k,a+1,a+1,a+k,a+k+1)}const b=k*k,bord=[];for(let i=0;i<k;i++)bord.push(i);for(let j=1;j<k;j++)bord.push(j*k+k-1);for(let i=k-2;i>=0;i--)bord.push((k-1)*k+i);for(let j=k-2;j>0;j--)bord.push(j*k);const nb=bord.length;for(let i=0;i<nb;i++){const c=(i+1)%nb;o.push(bord[i],bord[c],b+i,bord[c],b+c,b+i)}return{k,bord,ix:new T.BufferAttribute(new Uint16Array(o),1)}});
  const nor=new Int8Array(m.w*m.h*3);for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){const a=Hn[j*m.w+Math.min(m.w-1,i+1)]-Hn[j*m.w+Math.max(0,i-1)],b=Hn[Math.min(m.h-1,j+1)*m.w+i]-Hn[Math.max(0,j-1)*m.w+i],l=Math.hypot(a,b,2*m.pas),k=(j*m.w+i)*3;nor[k]=-a/l*127;nor[k+1]=2*m.pas/l*127;nor[k+2]=-b/l*127}
  for(let tj=0;tj*D<m.h-1;tj++)for(let ti=0;ti*D<m.w-1;ti++){const g=[];let haut=-1e9;const cx=X0+(ti+.5)*D*m.pas,cz=Z0+(tj+.5)*D*m.pas;
    for(let q=0;q<4;q++){const p=1<<q,{k,bord,ix:id}=ix[q],P=new Float32Array((k*k+bord.length)*3),N=new Int8Array((k*k+bord.length)*3);for(let j=0;j<k;j++)for(let i=0;i<k;i++){const u=Math.min(m.w-1,ti*D+i*p),v=Math.min(m.h-1,tj*D+j*p),a=(j*k+i)*3,b=v*m.w+u;P[a]=X0+u*m.pas;P[a+1]=Hn[b];P[a+2]=Z0+v*m.pas;N[a]=nor[b*3];N[a+1]=nor[b*3+1];N[a+2]=nor[b*3+2];if(Hn[b]>haut)haut=Hn[b]}bord.forEach((b,i)=>{const a=(k*k+i)*3;P[a]=P[b*3];P[a+1]=P[b*3+1]-6*p;P[a+2]=P[b*3+2];for(let c=0;c<3;c++)N[a+c]=N[b*3+c]});
      const h=new T.BufferGeometry();h.setAttribute('position',ba(P,3));h.setAttribute('normal',ba(N,3,true));h.setIndex(id);g.push(h)}
    const e=new T.Mesh(g[2],mT);e.matrixAutoUpdate=false;e.receiveShadow=true;scene.add(e);tu.push({e,g,cx,cz,q:2})}
  // ---- horizon ----
  if(G!==7){const L=m.loin,H=hauteurs(I.loin,L),nt=L.nt,nr=L.nr,P=new Float32Array((nt+1)*nr*3),U=new Float32Array((nt+1)*nr*2),id=new Uint32Array(nt*(nr-1)*6);let k=0;for(let j=0;j<nr;j++){const r=L.r0*L.f**j;for(let i=0;i<=nt;i++){const a=i/nt*Math.PI*2,b=(j*(nt+1)+i),q=j*nt+i%nt;P[b*3]=L.cx+Math.sin(a)*r;P[b*3+1]=H[q]-r*r/12742000;P[b*3+2]=L.cz-Math.cos(a)*r;U[b*2]=i/nt;U[b*2+1]=j/(nr-1);if(i<nt&&j<nr-1){const c=b+nt+1;id[k++]=b;id[k++]=b+1;id[k++]=c;id[k++]=b+1;id[k++]=c+1;id[k++]=c}}}
   const g=new T.BufferGeometry();g.setAttribute('position',ba(P,3));g.setAttribute('uv',ba(U,2));g.setIndex(ba(id,1));g.computeVertexNormals();const th=texture(I.hor);th.wrapS=T.RepeatWrapping;
   const u2={uHor:{value:th},uCad:uni.uCad,uGain:uni.uGain,uGenre:uni.uGenre},mH=mat({vary:'varying vec2 U;',vs:'U=uv;',uni:u2,tete:GPU?SAT_:'',cle:'nat-h'+G,double:true,fs:`vec2 e_=(vMonde.xz-uCad.xy)*uCad.zw;if(min(e_.x,e_.y)>.004&&max(e_.x,e_.y)<.996)discard;vec3 s_=SAT(texture2D(uHor,U).rgb);float pl=1.-normalize(vNm).y,d_=length(vViewPosition);vec3 q=vMonde;vec3 r_=mix(ph(7.,vec2(q.x+q.z,q.y)*.012),ph(7.,vec2(q.x-q.z,q.y)*.004),uGenre==6.?1.:.5);s_*=mix(vec3(1.),r_,smoothstep(.12,.4,pl)*.75);s_*=.82+.36*fb(q.xz*.006);diffuseColor.rgb=clamp(s_,vec3(.004),vec3(.9));`});corr(mH,'');const e=new T.Mesh(g,mH);e.frustumCulled=false;scene.add(e)}
  if(m.mer){const R0=m.loin.r0*m.loin.f**(m.loin.nr-1),k=[0,40,200,900,4000,14000,R0],p=[],g=[],id=[];k.forEach((r,j)=>{for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;p.push(m.loin.cx+Math.sin(a)*r,-r*r/12742000,m.loin.cz-Math.cos(a)*r);g.push(8);if(j&&i<72){const b=j*73+i,c=b-73;id.push(c,c+1,b,c+1,b+1,b)}}});const h=new T.BufferGeometry();h.setAttribute('position',ba(new Float32Array(p),3));h.setAttribute('g',ba(new Float32Array(g),1));h.setAttribute('normal',ba(new Float32Array(p.length),3));h.setIndex(id);const M=matSol();M.side=T.DoubleSide;const e=new T.Mesh(h,M);e.frustumCulled=false;scene.add(e)}
  // ---- sol fin autour du marcheur : maille de 1 m ----
  const NP=mobile?84:100,DP=NP/2,q1=NP+1,PP=new Float32Array((q1*q1+4*NP)*3),PN=new Float32Array(PP.length),PA=new Float32Array(PP.length/3*4),gp=new T.BufferGeometry();{const id=[];for(let j=0;j<NP;j++)for(let i=0;i<NP;i++){const a=j*q1+i;id.push(a,a+q1,a+1,a+1,a+q1,a+q1+1)}gp.bord=[];for(let i=0;i<q1;i++)gp.bord.push(i);for(let j=1;j<q1;j++)gp.bord.push(j*q1+NP);for(let i=NP-1;i>=0;i--)gp.bord.push(NP*q1+i);for(let j=NP-1;j>0;j--)gp.bord.push(j*q1);const nb=gp.bord.length;for(let i=0;i<nb;i++){const c=(i+1)%nb;id.push(gp.bord[i],gp.bord[c],q1*q1+i,gp.bord[c],q1*q1+c,q1*q1+i)}gp.setAttribute('position',ba(PP,3));gp.setAttribute('normal',ba(PN,3));gp.setAttribute('pa',ba(PA,4));gp.setIndex(id)}
  const eP=new T.Mesh(gp,mP);eP.frustumCulled=false;eP.receiveShadow=true;eP.castShadow=true;scene.add(eP);
  let px=1e9,pz=0;const fin=(x,z)=>{if(Math.hypot(x-px,z-pz)<9)return;px=Math.round(x/4)*4;pz=Math.round(z/4)*4;uni.uPatch.value.set(px,pz,DP-1.6);
    for(let j=0;j<q1;j++)for(let i=0;i<q1;i++){const X_=px-DP+i,Z_=pz-DP+j,k=j*q1+i,b=Math.max(Math.abs(i-DP),Math.abs(j-DP)),w=li(DP-9,DP-1,b);let y=alt(X_,Z_,true);if(w>0)y+=(terrain(X_,Z_)-y)*w;const r=pres(X_,Z_),t=r.d<13?typ(r.s):0;PP[k*3]=X_;PP[k*3+1]=y;PP[k*3+2]=Z_;PA[k*4]=Math.min(r.d,13);PA[k*4+1]=r.s;PA[k*4+2]=t;PA[k*4+3]=LARG[t]}
    for(let j=0;j<q1;j++)for(let i=0;i<q1;i++){const k=j*q1+i,a=PP[(j*q1+Math.min(NP,i+1))*3+1]-PP[(j*q1+Math.max(0,i-1))*3+1],b=PP[(Math.min(NP,j+1)*q1+i)*3+1]-PP[(Math.max(0,j-1)*q1+i)*3+1],l=Math.hypot(a,b,2);PN[k*3]=-a/l;PN[k*3+1]=2/l;PN[k*3+2]=-b/l}
    gp.bord.forEach((b,i)=>{const k=q1*q1+i;for(let c=0;c<3;c++){PP[k*3+c]=PP[b*3+c]-(c===1?2:0);PN[k*3+c]=PN[b*3+c]}for(let c=0;c<4;c++)PA[k*4+c]=PA[b*4+c]});for(const a of['position','normal','pa'])gp.attributes[a].needsUpdate=true};
  // ---- arbres et buissons semés selon la carte de végétation ----
  const ARB=[],r=alea(311),dens=conf.dens||[1,1],pr2=(x,z)=>{for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)if(large.has(Math.floor(x/128)+a+(Math.floor(z/128)+b)*4096))return true;return false},large=new Set();for(let i=0;i<n;i+=4)large.add(Math.floor(X[i]/128)+Math.floor(Z[i]/128)*4096);
  const E_=conf.especes||[{t:0,h:[5,9]}],BU=conf.buissons||{h:[.5,1.4]};
  for(let j=0;j<I.veg.h;j++)for(let i=0;i<I.veg.w;i++){const a=I.veg.d[(j*I.veg.w+i)*4]/255,b=I.veg.d[(j*I.veg.w+i)*4+1]/255;if(a+b<.02)continue;const x0=X0+(i-.5)*m.pas,z0=Z0+(j-.5)*m.pas;if(!pr2(x0,z0))continue;
    for(const[p,d,k]of[[a,dens[0],0],[b,dens[1],1]]){let c=p*d*(m.pas*m.pas/64);c=Math.floor(c)+(r()<c%1?1:0);while(c-->0){const x=x0+r()*m.pas,z=z0+r()*m.pas,u=r();const q=pres(x,z);if(q.d<LARG[0]+(k?1:1.6)+(MU?1.6:0))continue;if(code(x,z)>30)continue;const e=k?BU:E_[Math.floor(r()*E_.length)];if(k&&q.d>90)continue;ARB.push([x*10,z*10,(e.h[0]+(e.h[1]-e.h[0])*u*u)*10,0,k?(G>7?3:2):e.t])}}}
  // ---- rochers ----
  const forme=s=>{const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,q=alea(s),pl=[];for(let i=0;i<9;i++){const a=q()*6.28,b=q()*2-1,c=Math.sqrt(1-b*b);pl.push([c*Math.cos(a),b,c*Math.sin(a),.55+q()*.35])}for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1;for(const[a,b,c,d]of pl){const e=x*a+y*b+z*c;if(e>0)k=Math.min(k,d/e)}k*=.96+.08*br(x*3+9,z*3+y*4+9);p.setXYZ(i,x*k,y*k*.72,z*k)}g.computeVertexNormals();return g};
  const mR=mat({uni,tete:GPU?SAT_:'',cle:'nat-r'+G,fs:`vec2 us=(vMonde.xz-uCad.xy)*uCad.zw;vec3 s0=SAT(texture2D(uSat,us).rgb);float lu=dot(s0,vec3(.3,.5,.2));vec3 N=normalize(vNm),bl=pow(abs(N),vec3(3.));bl/=bl.x+bl.y+bl.z;vec3 q=vMonde*.38;vec3 t_=bl.x*ph(8.,q.zy)+bl.y*ph(8.,q.xz)+bl.z*ph(8.,q.xy);vec3 b_=mix(vec3(max(lu,.13)*1.25),s0*1.25,uGenre==1.?.95:.35);diffuseColor.rgb=clamp(b_*t_*(.75+.45*gr(vMonde.xz*.7)),vec3(.01),vec3(.85));hb=t_.g*.05;hbk=1.;diffuseColor.rgb*=mix(vec3(1.),vec3(.75,.85,.5),smoothstep(.5,.7,fb(vMonde.xz*2.))*max(0.,N.y)*(uGenre==1.||uGenre==2.?0.:.8));`});corr(mR,'');
  const NR=mobile?260:520,roc=[1,2,3,4].map(s=>{const e=new T.InstancedMesh(forme(s*97+3),mR,NR);e.count=0;e.frustumCulled=false;e.castShadow=e.receiveShadow=true;scene.add(e);return e}),M4=new T.Matrix4(),Q=new T.Quaternion(),Eu=new T.Euler(),V=new T.Vector3(),Sc=new T.Vector3();
  const TR=conf.rocs||1.2;let rx=1e9,rz=0;const semer=(x,z)=>{if(Math.hypot(x-rx,z-rz)<14)return;rx=x;rz=z;for(const e of roc)e.count=0;const P=7,Ra=mobile?95:135,l=[];for(let j=Math.floor((z-Ra)/P);j<=(z+Ra)/P;j++)for(let i=Math.floor((x-Ra)/P);i<=(x+Ra)/P;i++){for(let k=0;k<3;k++){const a=h2(i+k*31,j-k*17);const X_=(i+h2(i*3+k,j))*P,Z_=(j+h2(i,j*3+k))*P;if(a>veg(X_,Z_,2)*.75)continue;const d=Math.hypot(X_-x,Z_-z);if(d<Ra)l.push([d,X_,Z_,h2(j+k*7,i*5)])}}l.sort((a,b)=>a[0]-b[0]);
    for(const[d,X_,Z_,a]of l){const s=TR*(.16+1.1*a*a*a*a+.35*a*a),q=pres(X_,Z_);if(q.d<LARG[typ(q.s)]+s*.9+.15)continue;if(code(X_,Z_)>30)continue;const e=roc[Math.floor(a*997)%4];if(e.count>=NR)continue;Eu.set(a*7%.5-.25,a*61,a*13%.5-.25);M4.compose(V.set(X_,(d<DP-3?alt(X_,Z_):terrain(X_,Z_))+s*.18,Z_),Q.setFromEuler(Eu),Sc.set(s*(.8+.5*(a*31%1)),s*(.7+.5*(a*17%1)),s));e.setMatrixAt(e.count++,M4)}for(const e of roc)e.instanceMatrix.needsUpdate=true};
  // ---- touffes d'herbe ----
  const herbe=conf.herbe??.6;let touffes=()=>{};if(herbe>0){const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),q=alea(9);for(let i=0;i<95;i++){const a=20+q()*216,h=35+q()*88,b=(q()-.5)*70,w=1.6+q()*2.4,v=Math.round(120+q()*125);x.fillStyle=`rgb(${v},${v},${v})`;x.beginPath();x.moveTo(a-w,128);x.quadraticCurveTo(a-w*.4+b*.2,128-h*.6,a+b,128-h);x.quadraticCurveTo(a+w+b*.2,128-h*.6,a+w,128);x.fill()}
    const t=new T.CanvasTexture(c);t.anisotropy=4;const L=[];const g=new T.BufferGeometry(),p=[],u=[],nn=[],id=[];for(let k=0;k<3;k++){const a=k*1.047,co=Math.cos(a)*.5,s=Math.sin(a)*.5,b=k*4;p.push(-co,0,-s,co,0,s,co,.62,s,-co,.62,-s);u.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)nn.push(0,1,0);id.push(b,b+1,b+2,b,b+2,b+3)}g.setAttribute('position',ba(new Float32Array(p),3));g.setAttribute('uv',ba(new Float32Array(u),2));g.setAttribute('normal',ba(new Float32Array(nn),3));g.setIndex(id);
    const mH=mat({vary:'varying vec2 U;',vs:'U=uv;',tete:GPU?SAT_:'',uni:{...uni,brin:{value:t}},double:true,fixe:true,norm:'vec3(0.,1.,0.)',cle:'nat-b'+G,fs:`vec4 f=texture2D(brin,U);if(f.a<.4)discard;vec3 s0=SAT(texture2D(uSat,(vMonde.xz-uCad.xy)*uCad.zw).rgb);float a_=gr(vMonde.xz*.9);diffuseColor.rgb=clamp(mix(s0,vec3(dot(s0,vec3(.33)))*vec3(1.25,1.05,.55),a_*.7)*(.8+1.5*f.r*f.r)*(.6+.8*U.y),vec3(.008),vec3(.7));sn_=.3;`});corr(mH,'');
    const NH=mobile?1500:4200,e=new T.InstancedMesh(g,mH,NH);e.count=0;e.frustumCulled=false;e.receiveShadow=true;scene.add(e);let hx=1e9,hz=0;touffes=(x,z)=>{if(Math.hypot(x-hx,z-hz)<3)return;hx=x;hz=z;let k=0;const Ra=mobile?17:27,P=.72,l=[];for(let j=Math.floor((z-Ra)/P);j<=(z+Ra)/P;j++)for(let i=Math.floor((x-Ra)/P);i<=(x+Ra)/P;i++){const a=h2(i+.5,j+.3),X_=(i+h2(i,j*7))*P,Z_=(j+h2(i*5,j))*P,d=Math.hypot(X_-x,Z_-z);if(d>Ra)continue;const f=herbe*(.35+.9*veg(X_,Z_,1)-.35*veg(X_,Z_,2)+.7*(br(X_*.14,Z_*.14)-.45));if(a>f)continue;l.push([d,X_,Z_,a])}l.sort((a,b)=>a[0]-b[0]);
      for(const[d,X_,Z_,a]of l){if(k>=NH)break;const q=pres(X_,Z_);if(q.d<LARG[typ(q.s)]+.12)continue;if(code(X_,Z_)>30)continue;const s=(.45+.75*((a*91)%1))*(conf.hautHerbe||.7)*Math.min(1,(Ra-d)/5+.25);M4.compose(V.set(X_,alt(X_,Z_)-.03,Z_),Q.setFromAxisAngle(UP,a*50),Sc.set(s*1.1,s,s*1.1));e.setMatrixAt(k++,M4)}e.count=k;e.instanceMatrix.needsUpdate=true}}
  const UP=new T.Vector3(0,1,0);
  let lx=1e9,lz=0;const niveaux=(x,z)=>{if(Math.hypot(x-lx,z-lz)<40)return;lx=x;lz=z;const f=mobile?.7:1;for(const t of tu){const d=Math.max(0,Math.hypot(t.cx-x,t.cz-z)-D*m.pas*.7),q=d<350*f?0:d<900*f?1:d<2200*f?2:3;if(q!==t.q){t.q=q;t.e.geometry=t.g[q]}}};
  if(MU)muraille(scene,conf,{S:S[n-1],y:yP,xz:s=>{s=Math.max(0,Math.min(S[n-1],s));let a=0,b=n-1;while(b-a>1){const c=(a+b)>>1;if(S[c]<=s)a=c;else b=c}const u=(s-S[a])/((S[b]-S[a])||1);return[X[a]+(X[b]-X[a])*u,Z[a]+(Z[b]-Z[a])*u]}});
  let RV=null;if(conf.reve){const Sn=S[n-1],xz=s=>{s=Math.max(0,Math.min(Sn,s));let a=0,b=n-1;while(b-a>1){const c=(a+b)>>1;if(S[c]<=s)a=c;else b=c}const u=(s-S[a])/((S[b]-S[a])||1);return[X[a]+(X[b]-X[a])*u,Z[a]+(Z[b]-Z[a])*u]},cap=s=>{const[a,b]=xz(s+3),[c,d]=xz(s-3);return Math.atan2(a-c,-(b-d))},pres2=(x,z)=>{let b=1e18;for(let i=0;i<n;i++){const e=(X[i]-x)**2+(Z[i]-z)**2;if(e<b)b=e}return Math.sqrt(b)};RV=poserReve(scene,conf,{S:Sn,xz,cap,y:yP,alt,pres2,sur:(x,z)=>{const c=code(x,z);return c<100},arb:G===7?[]:ARB});if(G!==7)ARB.length=0}
  NAT={sat:I.sat.c,cad:[X0,Z0,LX,LZ],m};
  return{ARB,hautChemin:(x,z)=>{const r=pres(x,z);return r.d<3?yP(r.s):alt(x,z)},suivre:(x,z)=>{niveaux(x,z);fin(x,z);semer(x,z);touffes(x,z);RV?.suivre(x,z)},lumieres:RV?.lumieres,liberer:()=>{NAT=null;for(const t of tu)for(const g of t.g)g.dispose()}}}
