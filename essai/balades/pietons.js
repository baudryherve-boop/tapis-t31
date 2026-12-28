// Passants : la marche est calculée ici, à partir d'angles relevés sur de vrais marcheurs (hanche, genou, cheville), puis lissée image par image
import * as T from 'three';
import {mat,libre,GPU,terrain,alt,nature,deplier,alea,mobile} from './monde.js';
const NF=20,D=Math.PI/180;
// un cycle complet, du contact du talon au contact suivant, tous les 5 %
const HAN=[30,29,25,20,14,8,2,-3,-7,-10,-10,-6,0,9,18,26,31,34,34,32],GEN=[5,12,17,18,15,11,8,6,6,9,15,26,40,53,60,59,49,33,15,5],CHE=[0,-5,-4,0,4,6,8,9,10,9,3,-8,-17,-16,-9,-3,0,2,1,0];
const li=(L,f)=>{f=((f%1)+1)%1*20;const i=Math.floor(f),k=f-i,a=L[(i+19)%20],b=L[i],c=L[(i+1)%20],d=L[(i+2)%20];return .5*(2*b+(c-a)*k+(2*a-5*b+4*c-d)*k*k+(3*b-a-3*c+d)*k*k*k)};
let MO=[];
const OURL=[.919,.859,.892,.846];   // hauteur de l'ourlet du pull, en position de repos
// styles : amplitude du pas, balancement des bras, buste penché, écart des pieds
const STY=[{a:1,b:1,p:2,e:.055},{a:.96,b:.85,p:1.5,e:.035},{a:.80,b:.62,p:6,e:.075},{a:.76,b:.55,p:5,e:.06}];
function calculer(q,st){const n=q.z.length,V=q.v.map(v=>v/1000),H=q.h.map(h=>new T.Vector3(h[0]/1000,h[1]/1000,h[2]/1000)),tex=new Uint16Array(n*NF*2*4),HF=T.DataUtils.toHalfFloat,qx=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a*D),qy=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a*D),qz=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a*D);
  const dir=(a,b)=>H[b].clone().sub(H[a]).normalize(),vers=(d,c)=>new T.Quaternion().setFromUnitVectors(d,c.normalize()),pieds=[];
  const P=new Float32Array(n*3),N=new Float32Array(n*3),v=new T.Vector3(),w=new T.Vector3();
  for(let f=0;f<NF;f++){const t=f/NF,Q=Array(17),X=Array(17),ph=2*Math.PI*t;
    // bassin et buste tournent en sens contraire, la tête reste vers l'avant
    const tb=4.5*Math.cos(ph),in_=2.6*Math.sin(ph*1+.5);Q[0]=qy(-tb).multiply(qz(in_)).multiply(qx(st.p*.4));X[0]=new T.Vector3(.012*Math.sin(ph),0,0).add(H[0]);
    const os=(k,p)=>{X[k]=H[k].clone().sub(H[p]).applyQuaternion(Q[p]).add(X[p])};
    os(1,0);Q[1]=qy(tb*1.25*st.b).multiply(qz(-in_*.35)).multiply(qx(st.p+1.2*Math.sin(ph*2)));os(2,1);Q[2]=qy(tb*.15).multiply(qx(st.p*.35));
    for(const s of[0,1]){const u=t+s*.5,sg=s?-1:1,ha=li(HAN,u)*st.a,ge=li(GEN,u)*(.55+.45*st.a),ch=li(CHE,u)*st.a,c=3+s,j=5+s,p=7+s,o=9+s,b=11+s,a=13+s,m=15+s;
      os(c,0);const lat=(st.e-Math.abs(X[c].x))/(.47*2)*sg*1.0,cu=new T.Vector3(lat,-Math.cos(ha*D),Math.sin(ha*D));Q[c]=vers(dir(c,j),cu);os(j,c);
      const ja=(ha-ge)*D;Q[j]=vers(dir(j,p),new T.Vector3(lat*.9,-Math.cos(ja),Math.sin(ja)));os(p,j);const pi=ha-ge+ch;Q[p]=qy(sg*6).multiply(qx(-pi));os(o,p);Q[o]=qy(sg*6).multiply(qx(-Math.max(pi,pi*.35)));
      // le bras part à l'opposé de la jambe du même côté ; le coude se plie en avançant
      const ba=(-17*Math.cos(2*Math.PI*u)-1)*st.b+(st.p>4?4:0),co=(20+13*Math.max(0,-Math.cos(2*Math.PI*u-.35)))*(st.b<.7?.9:1),ec=.085;os(b,1);Q[b]=vers(dir(b,a),new T.Vector3(sg*ec,-Math.cos(ba*D),Math.sin(ba*D)));os(a,b);const av=(ba+co)*D;Q[a]=vers(dir(a,m),new T.Vector3(-sg*.05,-Math.cos(av),Math.sin(av))).premultiply(new T.Quaternion());os(m,a);
      const tor=new T.Quaternion().setFromAxisAngle(new T.Vector3(-sg*.05,-Math.cos(av),Math.sin(av)).normalize(),sg*32*D);Q[a].premultiply(tor);Q[m]=Q[a].clone();if(s===0)pieds.push(X[p].clone())}
    let bas=1e9;for(let i=0;i<n;i++){const w0=q.w[i*2]/255,w1=q.w[i*2+1]/255,W=[w0,w1,Math.max(0,1-w0-w1)];let x=0,y=0,z=0;for(let k=0;k<3;k++){if(W[k]<.004)continue;const b=q.o[i*3+k];v.set(V[i*3],V[i*3+1],V[i*3+2]).sub(H[b]).applyQuaternion(Q[b]).add(X[b]);x+=v.x*W[k];y+=v.y*W[k];z+=v.z*W[k]}P[i*3]=-x;P[i*3+1]=y;P[i*3+2]=-z;if(y<bas)bas=y}
    N.fill(0);for(let k=0;k<q.i.length;k+=3){const a=q.i[k]*3,b=q.i[k+1]*3,c=q.i[k+2]*3;v.set(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]);w.set(P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]);v.cross(w);for(const e of[a,b,c]){N[e]+=v.x;N[e+1]+=v.y;N[e+2]+=v.z}}
    for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1,a=(f*2*n+i)*4,b=a+n*4;tex[a]=HF(P[i*3]);tex[a+1]=HF(P[i*3+1]-bas);tex[a+2]=HF(P[i*3+2]);tex[b]=HF(N[i*3]/l);tex[b+1]=HF(N[i*3+1]/l);tex[b+2]=HF(N[i*3+2]/l)}}
  const t=new T.DataTexture(tex,n,NF*2,T.RGBAFormat,T.HalfFloatType);t.needsUpdate=true;
  // longueur du cycle : recul du pied pendant l'appui, pour que la semelle ne glisse pas
  const pas=(pieds[2].z-pieds[8].z)/6*NF;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('zone',new T.Float32BufferAttribute(q.z,1));g.setAttribute('haut',new T.Float32BufferAttribute(q.z.map((_,i)=>V[i*3+1]-OURL[q.n]),1));g.setAttribute('rep',new T.Float32BufferAttribute(q.z.flatMap((_,i)=>[Math.abs(V[i*3]),V[i*3+1]]),2));g.setIndex(q.i);return{g,t,pas}}
export const chargerPietons=async()=>{const L=await(await fetch('data/passants.json')).json();MO=L.map((q,i)=>calculer(Object.assign(q,{n:i}),STY[i]));return MO.map(m=>m.pas)};
const LU=(c,l)=>`mix(texelFetch(uPas,ivec2(gl_VertexID,int(floor(${c}))%${NF}*2+${l}),0).xyz,texelFetch(uPas,ivec2(gl_VertexID,(int(floor(${c}))+1)%${NF}*2+${l}),0).xyz,fract(${c}))`;

// silhouette qui marche : le fantôme, ou vous-même vu d'en haut
export function marcheur(scene,couleur,opacite){const q=MO[0],uPas={value:q.t},c_p={value:0},m=GPU?libre({transparent:true,depthWrite:false,uniforms:{uPas,c_p,cf:{value:new T.Color(couleur)},op:{value:opacite}},vertexShader:'uniform sampler2D uPas;uniform float c_p;attribute float zone;void main(){'+`vec3 p=${LU('c_p',0)};if(zone>4.5&&zone<5.5)p=vec3(0.,1.2,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec3 cf;uniform float op;void main(){gl_FragColor=vec4(cf,op);}'}):new T.MeshBasicMaterial({color:couleur,transparent:opacite<1,opacity:opacite,depthWrite:opacite===1});if(!GPU)m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uPas,c_p});s.vertexShader='uniform highp sampler2D uPas;uniform float c_p;attribute float zone;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=${LU('c_p',0)};if(zone>4.5&&zone<5.5)transformed=vec3(0.,1.2,0.);`)};m.customProgramCacheKey=()=>'marcheur2';
  const e=new T.Mesh(q.g.clone(),m);e.visible=false;e.frustumCulled=false;scene.add(e);return(vu,x,y,z,cap,ph)=>{e.visible=vu;if(!vu)return;c_p.value=((ph%1)+1)%1*NF;e.position.set(x,y,z);e.rotation.y=-cap}}

export function passants(trot,hauts,scene,{rare=1,sac=.12,densite=()=>1,moi=null,chaud=false}={}){
  const N=mobile?46:110,E=[];
  for(const q of MO){const uni={uPas:{value:q.t}},g=q.g.clone(),A={};for(const[k,s]of[['c_h',3],['c_b',3],['c_t',3],['c_q',2],['c_v',1]]){A[k]=new T.InstancedBufferAttribute(new Float32Array(N*s),s);g.setAttribute(k,A[k])}
    const SAC='if(zone>4.5&&zone<5.5&&c_q.y<.5)transformed=vec3(0.,1.2,0.);',m=mat({uni,attr:'attribute float zone,haut;attribute vec3 c_h;attribute vec3 c_b;attribute vec3 c_t;attribute vec2 c_q;attribute vec2 rep;attribute float c_v;',vary:'varying vec3 C,Pe,C2;varying vec2 vR;varying float Zp,vH,vT;varying vec3 vL;',norm:LU('c_q.x',1),pos:`transformed=${LU('c_q.x',0)};${SAC}`,vs:'Zp=zone;vR=rep;vT=c_v;Pe=pow(c_t,vec3(2.2));C2=pow(c_b.bgr*.35+vec3(.42,.42,.40),vec3(2.2));vH=haut;vL=transformed;C=pow(zone<.5?c_t:zone<1.5?c_h:zone<2.5?c_b:zone<3.5?vec3(.13):zone<4.5?fract(c_h.x*7.)<.25?vec3(.55,.53,.50):c_t*.26+.03:zone<5.5?c_b*.5+vec3(.1,.13,.2):vec3(.16,.13,.12),vec3(2.2));',
      // tenue : 1 manches courtes, 2 short ou jupe courte, 4 rayures, 8 veste ouverte
      fs:`vec3 c=C;float z_=floor(Zp+.5),t_=floor(vT+.5);bool mc=mod(t_,2.)>.5,sh=mod(floor(t_/2.),2.)>.5,ra=mod(floor(t_/4.),2.)>.5,ve=mod(floor(t_/8.),2.)>.5;if(z_>.5&&z_<1.5&&vH<0.&&abs(vL.x)<.22&&vL.y<1.02)discard;if(z_>.5&&z_<1.5){if(vH<.045&&abs(vL.x)<.22)c*=.80;c*=.82+.36*gr(vL.xy*vec2(9.,5.)+vL.z*7.);if(vL.z<0.&&abs(vL.x)<.012)c*=.45;hb=gr(vL.xy*vec2(16.,7.)+vL.z*9.)*.03;hbk=1.;}else if(z_>1.5&&z_<2.5){c*=.85+.3*gr(vL.xy*vec2(20.,4.));hb=gr(vL.xy*vec2(18.,8.))*.02;hbk=1.;}else if(z_>3.5&&z_<4.5)c*=.7+.6*gr(vec2(atan(vL.x,vL.z)*14.,vL.y*6.));if(z_>.5&&z_<1.5){if(mc&&vR.x>.30){c=Pe*(.9+.2*gr(vL.xy*30.));hbk=0.;c*=mix(.6,1.,smoothstep(.30,.312,vR.x));}else{if(ra)c=mix(c,C2,smoothstep(-.12,.12,sin(vR.x>.2?vR.x*150.:vR.y*130.)));if(ve&&vL.z<0.&&abs(vL.x)<.055+.05*(vH)&&vR.x<.16)c=C2*(.85+.2*gr(vL.xy*20.));}}if(z_>1.5&&z_<2.5&&sh&&vR.y<.56){c=Pe*(.9+.2*gr(vL.xy*30.))*mix(1.,.55,smoothstep(.545,.56,vR.y));hbk=0.;}diffuseColor.rgb=c;`,cle:'passant5'});
    const e=new T.InstancedMesh(g,m,N);e.count=0;e.frustumCulled=false;e.castShadow=e.receiveShadow=true;const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader='uniform highp sampler2D uPas;attribute float zone;attribute vec2 c_q;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=${LU('c_q.x',0)};${SAC}`)};e.customDepthMaterial=dm;scene.add(e);e.A=A;e.pas=q.pas;E.push(e)}
  const HA=['#23262b','#3b4a5e','#7a2f2a','#c9b48a','#5a5f52','#8a8f96','#1c1c1e','#b8553a','#2f4f4a','#d8d4cb','#4b3a5a','#a0793f'],BA=['#1b1d22','#2f3b52','#4a4a4a','#6b5d48','#26282c'],TE=['#e8b896','#c68e66','#8d5b3c','#5c3a28','#f0c8a8','#a9724c'],hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
  const tenue=r=>{const a=r(),c=r();return chaud?(a<.72?1:0)+(c<.42?2:0)+(r()<.18?4:0):(a<.12?1:0)+(r()<.12?4:0)+(c>.55?8:0)};
  // on sème pour la densité la plus forte ; chacun a un rang, et le réglage dit jusqu'à quel rang ils sont visibles
  const PLUS=2.5,T_=[],r=alea(4242);for(const[q,yr]of[...trot.map(q=>[q]),...hauts.map(q=>[q,1e4])]){const v=deplier(q,10),n=v.length/2,cu=[0];for(let i=1;i<n;i++)cu.push(cu[i-1]+Math.hypot(v[i*2]-v[i*2-2],v[i*2+1]-v[i*2-1]));const L=cu[n-1];
    const un=(s,o,d,w,u)=>{const m=r()<.5?(r()<.72?0:2):r()<.75?1:3;T_.push({v,cu,L,s,yr,o,d,w:w*(m>1?.84:1),h:.95+r()*.10,ph:r(),m,u,sac:r()<sac,t:tenue(r),c:[hx(HA[Math.floor(r()*12)]),hx(BA[Math.floor(r()*5)]),hx(TE[Math.floor(r()*6)])]})};
    for(let s=r()*12;s<L;s+=(5+r()*13)*rare/PLUS){const o=(r()-.5)*(yr?2.4:1.7),d=r()<.5?1:-1,w=1.12+r()*.42,u=r()*PLUS;un(s,o,d,w,u);if(r()<.22)un(s+.15,o+(o>0?-.72:.72),d,w,u)}}
  const HERO_T=chaud?1:0;
  let pr=[],ox=1e9,oz=0,dd=-1;const HERO={moi:1,m:0,h:1,yr:0,c:[hx('#f2a100'),hx('#2f3b52'),hx('#e8b896')],sac:true};
  const en=p=>{const{v,cu}=p;let i=1;while(i<cu.length-1&&cu[i]<p.s)i++;const l=cu[i]-cu[i-1]||1,k=(p.s-cu[i-1])/l,dx=(v[i*2]-v[i*2-2])/l,dz=(v[i*2+1]-v[i*2-1])/l;p.x=v[i*2-2]+dx*k*l-dz*p.o;p.z=v[i*2-1]+dz*k*l+dx*p.o;p.b=Math.atan2(dx*p.d,-dz*p.d)};
  return(px,pz,dt,cap)=>{const de0=densite(),sx=Math.sin(cap),sz=-Math.cos(cap);if(Math.hypot(px-ox,pz-oz)>14||de0!==dd){ox=px;oz=pz;dd=de0;pr=T_.filter(p=>{if(p.u>de0)return false;en(p);p.q=Math.hypot(p.x-px,p.z-pz);return p.q<(mobile?95:140)}).sort((a,b)=>a.q-b.q).slice(0,mobile?90:260)}
    for(const e of E)e.count=0;
    if(moi){const q=moi();if(q){const e=E[0],i=e.count++;M.makeRotationY(-q.cap).setPosition(q.x,q.y,q.z);e.setMatrixAt(i,M);e.A.c_h.setXYZ(i,...HERO.c[0]);e.A.c_b.setXYZ(i,...HERO.c[1]);e.A.c_t.setXYZ(i,...HERO.c[2]);e.A.c_q.setXY(i,((q.ph%1)+1)%1*NF,1);e.A.c_v.setX(i,HERO_T)}}
    for(const p of pr){p.s+=p.d*p.w*dt;if(p.s>p.L){p.s=p.L;p.d=-1}else if(p.s<0){p.s=0;p.d=1}en(p);
      // le corps tourne sans à-coup aux angles du trottoir
      if(p.a===undefined)p.a=p.b;p.a+=Math.atan2(Math.sin(p.b-p.a),Math.cos(p.b-p.a))*Math.min(1,dt*3.2);const e=E[p.m];p.ph=(p.ph+dt*p.w/(e.pas*p.h))%1;
      const dx=p.x-px,dz=p.z-pz,d=Math.hypot(dx,dz);if(d<1.0)continue;let x=p.x,z=p.z;{const de=dx*sx+dz*sz,la=-dx*sz+dz*sx;if(de>-1&&de<11){const l=1.15*Math.min(1,(11-de)/5),m=Math.abs(la);if(m<l){const q=(la<0?-1:1)*(l-m)*(1-m/l*.3);x+=-sz*q;z+=sx*q}}}const na=nature(x,z,p.yr);if(na===0||na===7)continue;
      const i=e.count;if(i>=N)continue;const y=alt(x,z,p.yr);M.makeRotationY(-p.a).scale(V.set(p.h,p.h,p.h)).setPosition(x,y,z);e.setMatrixAt(i,M);e.A.c_h.setXYZ(i,...p.c[0]);e.A.c_b.setXYZ(i,...p.c[1]);e.A.c_t.setXYZ(i,...p.c[2]);e.A.c_q.setXY(i,p.ph*NF,p.sac?1:0);e.A.c_v.setX(i,p.t);e.count++}
    for(const e of E){e.instanceMatrix.needsUpdate=true;for(const k in e.A)e.A[k].needsUpdate=true}}}
const M=new T.Matrix4(),V=new T.Vector3();
export const modeles=()=>MO;
