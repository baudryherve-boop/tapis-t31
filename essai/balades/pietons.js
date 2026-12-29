// Passants : chaque pas est calculé ici. Le pied est posé d'abord (talon, plat, pointe), le bassin passe au-dessus, et les genoux suivent : une semelle posée ne glisse pas
import * as T from 'three';
import {mat,libre,GPU,terrain,alt,nature,deplier,alea,mobile} from './monde.js';
const NF=24,D=Math.PI/180,TAU=2*Math.PI;
let MO=[];
const OURL=[.919,.859,.892,.846];   // hauteur de l'ourlet du pull, en position de repos
// modèles : longueur du pas, balancement des bras, buste penché, écart des pieds, balancement du bassin
const STY=[{a:1,b:1,p:2,e:.058,h:1},{a:1,b:1,p:1.5,e:.04,h:1.35},{a:.9,b:.8,p:5,e:.075,h:.9},{a:.9,b:.8,p:4.5,e:.06,h:1.1}];
// façons d'avancer, rangées l'une après l'autre dans la texture. pas : longueur du cycle rapportée à la jambe, app : part du cycle où le pied est au sol
export const MARCHE=0,FLANE=1,TELEPHONE=2,ARRET=3,ARRET_TEL=4,COURSE=5;
const FACONS=[{pas:1.56,app:.62,br:1},{pas:1.30,app:.65,br:.72},{pas:1.22,app:.65,br:.55,tel:1},{pas:0},{pas:0,tel:1},{pas:2.45,app:.36,br:1,course:1}];
const lis=(x,a,b)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},cles=(K,x)=>{let i=1;while(i<K.length-1&&K[i][0]<x)i++;const[a,p]=K[i-1],[b,q]=K[i];return p+(q-p)*lis(x,a,b)},her=(p0,v0,p1,v1,k)=>{const k2=k*k,k3=k2*k;return(2*k3-3*k2+1)*p0+(k3-2*k2+k)*v0+(3*k2-2*k3)*p1+(k3-k2)*v1};
function calculer(q,st){const n=q.z.length,V=q.v.map(v=>v/1000),H=q.h.map(h=>new T.Vector3(h[0]/1000,h[1]/1000,h[2]/1000)),NV=FACONS.length,tex=new Uint16Array(n*NF*NV*2*4),HF=T.DataUtils.toHalfFloat,v3=(x,y,z)=>new T.Vector3(x,y,z),ax=[v3(1,0,0),v3(0,1,0),v3(0,0,1)],q_=i=>a=>new T.Quaternion().setFromAxisAngle(ax[i],a*D),qx=q_(0),qy=q_(1),qz=q_(2);
  const dir=(a,b)=>H[b].clone().sub(H[a]).normalize(),vers=(d,c)=>new T.Quaternion().setFromUnitVectors(d,c.normalize()),l1=H[5].distanceTo(H[3]),l2=H[7].distanceTo(H[5]),JA=l1+l2;
  const hA=H[7].y,zT=-.062,bY=H[9].y,bZ=H[9].z-H[7].z;   // cheville, talon et articulation des orteils
  const P=new Float32Array(n*3),N=new Float32Array(n*3),PAS=[],B=new Float64Array(17*12),mt=new T.Matrix4();
  FACONS.forEach((F,iv)=>{const S=F.pas*(F.course?JA*(.55+.45*st.a):JA*st.a),app=F.app,run=!!F.course;PAS.push(S);
    // pied posé : inclinaison de la semelle, puis place de la cheville autour du point d'appui
    const inc=u=>run?(u<.06?6*(1-u/.06):u<.15?0:-58*((u-.15)/(app-.15))**1.6):(u<.10?21*(1-u/.10)**1.4:u<.36?0:-50*((u-.36)/(app-.36))**1.9),cen=run?.155:.275;
    const pose=u=>{const a=inc(u)*D,s=Math.sin(a),c=Math.cos(a),z0=S*(cen-u);if(a>=0)return[z0+zT+(-zT)*c-hA*s,(-zT)*s+hA*c];const dy=hA-bY,dz=-bZ;return[z0+bZ+dz*c-dy*s,bY+dz*s+dy*c]};
    const p0=S&&pose(app),p9=S&&pose(app-.01),p1=S&&pose(0),p2=S&&pose(.01),du=1-app,LEVE=run?[[0,-58],[.22,-88],[.55,-45],[.85,2],[1,6]]:[[0,-50],[.14,-57],[.46,-16],[.72,6],[1,21]];
    const pied=u=>{u=((u%1)+1)%1;if(!S)return{z:0,y:hA,a:0,o:0,sol:1};if(u<app){const[z,y]=pose(u);return{z,y,a:inc(u),o:Math.max(0,inc(u)),sol:1}}
      const k=(u-app)/du,a=cles(LEVE,k),z=her(p0[0],(p0[0]-p9[0])*100*du*.8,p1[0],(p2[0]-p1[0])*100*du*.35,k);let y=her(p0[1],(p0[1]-p9[1])*100*du*.55,p1[1],-.05,k)+(run?.27*Math.sin(Math.PI*k**.72)**1.6:.012*Math.sin(Math.PI*k)**2);
      const s=Math.sin(a*D),c=Math.cos(a*D),bas=Math.min(zT*s-hA*c,bZ*s-(hA-.004)*c,(bZ+.05)*s*.8-hA*c);y=Math.max(y,.014*Math.sin(Math.PI*k)**.6-bas);return{z,y,a,o:a*.55*lis(k,0,.4)+Math.max(0,a)*.3,sol:0}};
    // hauteur du bassin : celle que permet la jambe d'appui, presque tendue
    const LONG=[[0,.992],[.10,.976],[.26,.990],[.42,.994],[.52,.984],[.66,.93]],bassin=t=>{const ph=TAU*t,h=st.h*(F.br||1);if(!S)return{x:.018*Math.sin(ph),r:1.2*Math.sin(ph+1),i:1.4*Math.sin(ph)};return run?{x:.008*Math.sin(ph-.3),r:-5*Math.cos(ph),i:2.4*Math.sin(ph-.2)}:{x:.019*Math.sin(ph-.35),r:-5*h*Math.cos(ph-.1),i:3.1*h*Math.sin(ph-.25)}};
    const ecP=run?st.e*.45:S?st.e:.105,lat=s=>s?-ecP:ecP,av=s=>S?0:s?-.05:.035;let Y=new Float64Array(NF);
    for(let f=0;f<NF;f++){const t=f/NF,b=bassin(t);if(run){Y[f]=JA*.925+hA+(H[0].y-H[3].y)-.034*Math.cos(2*TAU*(t-app*.5));continue}let som=0,po=0;for(const s of[0,1]){const u=(t+s*.5)%1,g=pied(u);if(!g.sol)continue;const w=S?(u<app-.5?lis(u,0,app-.5):1-lis(u,.5,app)):1,dx=lat(s)-b.x-(s?-1:1)*H[3].x,r=(S?cles(LONG,u):s?.990:.996)*JA,yy=g.y+Math.sqrt(Math.max(.01,r*r-(g.z+av(s))**2-dx*dx))-(s?-1:1)*H[3].x*Math.sin(b.i*D);som+=w*yy;po+=w}Y[f]=som/po+H[0].y-H[3].y}
    for(let k=0;k<3;k++)Y=Y.map((_,f)=>(Y[(f+NF-1)%NF]+2*Y[f]+Y[(f+1)%NF])/4);
    let bas=1e9;for(let f=0;f<NF;f++){const t=f/NF,Q=Array(17),X=Array(17),ph=TAU*t,b=bassin(t),pen=run?st.p+7:st.p*(S?1:.5),ep=run?9:S?6.5*st.b*F.br:0;
      Q[0]=qy(b.r).multiply(qz(b.i)).multiply(qx(run?6:st.p*.5));X[0]=v3(b.x,Y[f],H[0].z+(S?.008*Math.sin(2*ph):0));
      const os=(k,p)=>{X[k]=H[k].clone().sub(H[p]).applyQuaternion(Q[p]).add(X[p])};
      // les épaules tournent à l'inverse du bassin ; la tête reste vers l'avant et amortit
      os(1,0);Q[1]=qy(S?ep*Math.cos(ph-.15):1.5*Math.sin(ph+.6)).multiply(qz(-b.i*.45)).multiply(qx(pen+(S?.9*Math.sin(2*ph+.4):.6*Math.sin(2*ph))));os(2,1);
      Q[2]=qy(F.tel?-6:S?.9*Math.cos(ph):9*Math.sin(ph)).multiply(qz(b.i*.12)).multiply(qx((F.tel?24:run?3:st.p*.4)+(S?.7*Math.sin(2*ph+1):0)));
      for(const s of[0,1]){const u=t+s*.5,sg=s?-1:1,g=pied(u),c=3+s,j=5+s,p=7+s,o=9+s,ep_=11+s,co_=13+s,m=15+s;
        os(c,0);const cib=v3(lat(s),g.y,g.z+av(s)),d=cib.clone().sub(X[c]);let l=d.length();const M_=JA*.9985;if(l>M_){d.multiplyScalar(M_/l);l=M_}d.divideScalar(l);
        const a=(l1*l1-l2*l2+l*l)/(2*l),h=Math.sqrt(Math.max(0,l1*l1-a*a)),pole=v3(sg*.10,0,1);pole.addScaledVector(d,-pole.dot(d)).normalize();const ge=X[c].clone().addScaledVector(d,a).addScaledVector(pole,h),ch=X[c].clone().addScaledVector(d,l);
        Q[c]=vers(dir(c,j),ge.clone().sub(X[c]));os(j,c);Q[j]=vers(dir(j,p),ch.sub(X[j]));os(p,j);const ou=S?sg*6:sg*11;Q[p]=qy(ou).multiply(qx(-g.a));os(o,p);Q[o]=qy(ou).multiply(qx(-g.o));
        // bras : opposé à la jambe du même côté ; le coude se plie en avançant et traîne un peu
        const cy=Math.cos(TAU*u+.12),asy=s?.82:1;let ba,co,ex=.115,int=0;
        if(run){ba=-27*cy-17;co=90-7*cy}else if(S){ba=(-19*cy-2)*st.b*F.br*asy+st.p*.5;co=13+17*(.5-.5*Math.cos(TAU*u-.45))*(.6+.4*asy)*F.br}else{ba=1+1.2*Math.sin(ph+s);co=13+Math.sin(ph+s)}
        if(F.tel&&s){ba=24+(S?1.5*cy:0);co=92;ex=.05;int=.55}if(run)int=.22;
        os(ep_,1);const e1=v3(sg*ex,-Math.cos(ba*D),Math.sin(ba*D)).applyQuaternion(qy(S?ep*.5*Math.cos(ph-.15):0));Q[ep_]=vers(dir(ep_,co_),e1);os(co_,ep_);const an=(ba+co)*D,e2=v3(-sg*int+sg*.015,-Math.cos(an),Math.sin(an)).normalize();
        Q[co_]=new T.Quaternion().setFromAxisAngle(e2,sg*32*D).multiply(vers(dir(co_,m),e2.clone()));os(m,co_);Q[m]=Q[co_].clone()}
      for(let k=0;k<17;k++){const e=mt.makeRotationFromQuaternion(Q[k]).elements,h=H[k],o=k*12;for(let r=0;r<3;r++){B[o+r*4]=e[r];B[o+r*4+1]=e[r+4];B[o+r*4+2]=e[r+8];B[o+r*4+3]=X[k].getComponent(r)-e[r]*h.x-e[r+4]*h.y-e[r+8]*h.z}}
      for(let i=0;i<n;i++){const w0=q.w[i*2]/255,w1=q.w[i*2+1]/255,vx=V[i*3],vy=V[i*3+1],vz=V[i*3+2];let x=0,y=0,z=0;for(let k=0;k<3;k++){const w=k===0?w0:k===1?w1:1-w0-w1;if(w<.004)continue;const o=q.o[i*3+k]*12;x+=w*(B[o]*vx+B[o+1]*vy+B[o+2]*vz+B[o+3]);y+=w*(B[o+4]*vx+B[o+5]*vy+B[o+6]*vz+B[o+7]);z+=w*(B[o+8]*vx+B[o+9]*vy+B[o+10]*vz+B[o+11])}P[i*3]=-x;P[i*3+1]=y;P[i*3+2]=-z;if(y<bas)bas=y}
      N.fill(0);for(let k=0;k<q.i.length;k+=3){const a=q.i[k]*3,b=q.i[k+1]*3,c=q.i[k+2]*3,x1=P[b]-P[a],y1=P[b+1]-P[a+1],z1=P[b+2]-P[a+2],x2=P[c]-P[a],y2=P[c+1]-P[a+1],z2=P[c+2]-P[a+2],nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;N[a]+=nx;N[a+1]+=ny;N[a+2]+=nz;N[b]+=nx;N[b+1]+=ny;N[b+2]+=nz;N[c]+=nx;N[c+1]+=ny;N[c+2]+=nz}
      for(let i=0;i<n;i++){const l=Math.hypot(N[i*3],N[i*3+1],N[i*3+2])||1,a=((iv*NF+f)*2*n+i)*4,b=a+n*4;for(let c=0;c<3;c++){tex[a+c]=HF(P[i*3+c]);tex[b+c]=HF(N[i*3+c]/l)}}}
    (calculer.bas=calculer.bas||[]).push(bas)});
  const t=new T.DataTexture(tex,n,NF*NV*2,T.RGBAFormat,T.HalfFloatType);t.needsUpdate=true;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('zone',new T.Float32BufferAttribute(q.z,1));g.setAttribute('haut',new T.Float32BufferAttribute(q.z.map((_,i)=>V[i*3+1]-OURL[q.n]),1));g.setAttribute('rep',new T.Float32BufferAttribute(q.z.flatMap((_,i)=>[Math.abs(V[i*3]),V[i*3+1]]),2));g.setIndex(q.i);return{g,t,pas:PAS,cyc:NF,bas:calculer.bas.splice(0)}}
export const chargerPietons=async()=>{const L=await(await fetch('data/passants.json')).json();MO=L.map((q,i)=>calculer(Object.assign(q,{n:i}),STY[i]));return MO.map(m=>m.pas[0])};
// longueur d'un cycle de marche ou de course du modèle 0, pour caler les pas sur la distance
export const cycle=f=>MO[0]?.pas[f]||1.4;
// c : numéro d'image dans la texture = façon d'avancer x NF + moment du cycle ; on boucle à l'intérieur de la même façon
const LU=(c,l)=>`mix(texelFetch(uPas,ivec2(gl_VertexID,int(floor(${c}))*2+${l}),0).xyz,texelFetch(uPas,ivec2(gl_VertexID,(int(floor(${c}/${NF}.))*${NF}+(int(floor(${c}))+1)%${NF})*2+${l}),0).xyz,fract(${c}))`,IMG=(f,ph)=>f*NF+Math.min(NF-.001,(((ph%1)+1)%1)*NF);

// silhouette qui marche : le fantôme, ou vous-même vu d'en haut
export function marcheur(scene,couleur,opacite){const q=MO[0],uPas={value:q.t},c_p={value:0},m=GPU?libre({transparent:true,depthWrite:false,uniforms:{uPas,c_p,cf:{value:new T.Color(couleur)},op:{value:opacite}},vertexShader:'uniform sampler2D uPas;uniform float c_p;attribute float zone;void main(){'+`vec3 p=${LU('c_p',0)};if(zone>4.5&&zone<5.5)p=vec3(0.,1.2,0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec3 cf;uniform float op;void main(){gl_FragColor=vec4(cf,op);}'}):new T.MeshBasicMaterial({color:couleur,transparent:opacite<1,opacity:opacite,depthWrite:opacite===1});if(!GPU)m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uPas,c_p});s.vertexShader='uniform highp sampler2D uPas;uniform float c_p;attribute float zone;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=${LU('c_p',0)};if(zone>4.5&&zone<5.5)transformed=vec3(0.,1.2,0.);`)};m.customProgramCacheKey=()=>'marcheur3';
  const e=new T.Mesh(q.g.clone(),m);e.visible=false;e.frustumCulled=false;scene.add(e);return(vu,x,y,z,cap,ph,fa=0)=>{e.visible=vu;if(!vu)return;c_p.value=IMG(fa,ph);e.position.set(x,y,z);e.rotation.y=-cap}}

export function passants(trot,hauts,scene,{rare=1,sac=.12,densite=()=>1,moi=null,chaud=false}={}){
  const N=mobile?46:110,E=[];
  for(const q of MO){const uni={uPas:{value:q.t}},g=q.g.clone(),A={};for(const[k,s]of[['c_h',3],['c_b',3],['c_t',3],['c_q',2],['c_v',1]]){A[k]=new T.InstancedBufferAttribute(new Float32Array(N*s),s);g.setAttribute(k,A[k])}
    const SAC='if(zone>4.5&&zone<5.5&&c_q.y<.5)transformed=vec3(0.,1.2,0.);',m=mat({uni,attr:'attribute float zone,haut;attribute vec3 c_h;attribute vec3 c_b;attribute vec3 c_t;attribute vec2 c_q;attribute vec2 rep;attribute float c_v;',vary:'varying vec3 C,Pe,C2;varying vec2 vR;varying float Zp,vH,vT;varying vec3 vL;',norm:LU('c_q.x',1),pos:`transformed=${LU('c_q.x',0)};${SAC}`,vs:'Zp=zone;vR=rep;vT=c_v;Pe=pow(c_t,vec3(2.2));C2=pow(c_b.bgr*.35+vec3(.42,.42,.40),vec3(2.2));vH=haut;vL=transformed;C=pow(zone<.5?c_t:zone<1.5?c_h:zone<2.5?c_b:zone<3.5?vec3(.13):zone<4.5?fract(c_h.x*7.)<.25?vec3(.55,.53,.50):c_t*.26+.03:zone<5.5?c_b*.5+vec3(.1,.13,.2):vec3(.16,.13,.12),vec3(2.2));',
      // tenue : 1 manches courtes, 2 short ou jupe courte, 4 rayures, 8 veste ouverte
      fs:`vec3 c=C;float z_=floor(Zp+.5),t_=floor(vT+.5);bool mc=mod(t_,2.)>.5,sh=mod(floor(t_/2.),2.)>.5,ra=mod(floor(t_/4.),2.)>.5,ve=mod(floor(t_/8.),2.)>.5;if(z_>.5&&z_<1.5&&vH<0.&&abs(vL.x)<.22&&vL.y<1.02)discard;if(z_>.5&&z_<1.5){if(vH<.045&&abs(vL.x)<.22)c*=.80;c*=.82+.36*gr(vL.xy*vec2(9.,5.)+vL.z*7.);if(vL.z<0.&&abs(vL.x)<.012)c*=.45;hb=gr(vL.xy*vec2(16.,7.)+vL.z*9.)*.03;hbk=1.;}else if(z_>1.5&&z_<2.5){c*=.85+.3*gr(vL.xy*vec2(20.,4.));hb=gr(vL.xy*vec2(18.,8.))*.02;hbk=1.;}else if(z_>3.5&&z_<4.5)c*=.7+.6*gr(vec2(atan(vL.x,vL.z)*14.,vL.y*6.));if(z_>.5&&z_<1.5){if(mc&&vR.x>.30){c=Pe*(.9+.2*gr(vL.xy*30.));hbk=0.;c*=mix(.6,1.,smoothstep(.30,.312,vR.x));}else{if(ra)c=mix(c,C2,smoothstep(-.12,.12,sin(vR.x>.2?vR.x*150.:vR.y*130.)));if(ve&&vL.z<0.&&abs(vL.x)<.055+.05*(vH)&&vR.x<.16)c=C2*(.85+.2*gr(vL.xy*20.));}}if(z_>1.5&&z_<2.5&&sh&&vR.y<.56){c=Pe*(.9+.2*gr(vL.xy*30.))*mix(1.,.55,smoothstep(.545,.56,vR.y));hbk=0.;}diffuseColor.rgb=c;`,cle:'passant6'});
    const e=new T.InstancedMesh(g,m,N);e.count=0;e.frustumCulled=false;e.castShadow=e.receiveShadow=true;const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});dm.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader='uniform highp sampler2D uPas;attribute float zone;attribute vec2 c_q;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=${LU('c_q.x',0)};${SAC}`)};e.customDepthMaterial=dm;scene.add(e);e.A=A;e.pas=q.pas;E.push(e)}
  const HA=['#23262b','#3b4a5e','#7a2f2a','#c9b48a','#5a5f52','#8a8f96','#1c1c1e','#b8553a','#2f4f4a','#d8d4cb','#4b3a5a','#a0793f'],BA=['#1b1d22','#2f3b52','#4a4a4a','#6b5d48','#26282c'],TE=['#e8b896','#c68e66','#8d5b3c','#5c3a28','#f0c8a8','#a9724c'],hx=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
  const tenue=r=>{const a=r(),c=r();return chaud?(a<.72?1:0)+(c<.42?2:0)+(r()<.18?4:0):(a<.12?1:0)+(r()<.12?4:0)+(c>.55?8:0)};
  // on sème pour la densité la plus forte ; chacun a un rang, et le réglage dit jusqu'à quel rang ils sont visibles
  const PLUS=2.5,T_=[],r=alea(4242);for(const[q,yr]of[...trot.map(q=>[q]),...hauts.map(q=>[q,1e4])]){const v=deplier(q,10),n=v.length/2,cu=[0];for(let i=1;i<n;i++)cu.push(cu[i-1]+Math.hypot(v[i*2]-v[i*2-2],v[i*2+1]-v[i*2-1]));const L=cu[n-1];
    // fa : façon d'avancer. La vitesse vient de la longueur du pas et de la cadence de chacun, comme dans la rue
    const un=(s,o,d,u,fa,cad,regard)=>{const m=fa===COURSE?(r()<.55?0:1):r()<.5?(r()<.72?0:2):r()<.75?1:3,h=.95+r()*.10;T_.push({v,cu,L,s,yr,o,d,w:(MO[m].pas[fa]||0)*h*cad,h,ph:r(),m,fa,f0:fa,cad,u,regard,arret:0,k:1,lat:0,sac:fa!==COURSE&&r()<sac,t:fa===COURSE?(r()<.75?3:1):tenue(r),c:[hx(HA[Math.floor(r()*12)]),hx(BA[Math.floor(r()*5)]),hx(TE[Math.floor(r()*6)])]});return T_[T_.length-1]};
    for(let s=r()*12;s<L;s+=(5+r()*13)*rare/PLUS){const o=(r()-.5)*(yr?2.4:1.7),d=r()<.5?1:-1,u=r()*PLUS,x=r(),cad=.84+r()*.17;
      if(x<.07){const g=r()*6.28;un(s,o*1.25,d,u,r()<.45?ARRET_TEL:ARRET,.2+r()*.08,g);if(r()<.5){const a=un(s+.75,o*1.25+(r()-.5)*.3,d,u,ARRET,.2+r()*.08,0),b=T_[T_.length-2];b.fa=b.f0=ARRET;a.ami=b;b.ami=a}}   // arrêtés, seuls ou à deux face à face
      else if(x<.115&&!yr)un(s,o*1.3,d,u,COURSE,1.28+r()*.14);
      else if(x<.18)un(s,o,d,u,TELEPHONE,cad*.93);
      else{const fa=r()<.62?MARCHE:FLANE,a=un(s,o,d,u,fa,fa?cad*.96:cad);if(r()<.22){const b=un(s+.15,o+(o>0?-.72:.72),d,u,fa,cad);b.w=a.w;b.cad=b.w/(MO[b.m].pas[fa]*b.h)}}}}   // à deux, on marche à la même vitesse, chacun avec son pas
  const HERO_T=chaud?1:0;
  let pr=[],ox=1e9,oz=0,dd=-1;const HERO={moi:1,m:0,h:1,yr:0,c:[hx('#f2a100'),hx('#2f3b52'),hx('#e8b896')],sac:true};
  const en=p=>{const{v,cu}=p;let i=1;while(i<cu.length-1&&cu[i]<p.s)i++;const l=cu[i]-cu[i-1]||1,k=(p.s-cu[i-1])/l,dx=(v[i*2]-v[i*2-2])/l,dz=(v[i*2+1]-v[i*2-1])/l;p.x=v[i*2-2]+dx*k*l-dz*p.o;p.z=v[i*2-1]+dz*k*l+dx*p.o;p.b=Math.atan2(dx*p.d,-dz*p.d)};
  return(px,pz,dt,cap)=>{const de0=densite(),sx=Math.sin(cap),sz=-Math.cos(cap);if(Math.hypot(px-ox,pz-oz)>14||de0!==dd){ox=px;oz=pz;dd=de0;pr=T_.filter(p=>{if(p.u>de0)return false;en(p);p.q=Math.hypot(p.x-px,p.z-pz);return p.q<(mobile?95:140)}).sort((a,b)=>a.q-b.q).slice(0,mobile?90:260)}
    for(const e of E)e.count=0;
    if(moi){const q=moi();if(q){const e=E[0],i=e.count++;M.makeRotationY(-q.cap).setPosition(q.x,q.y,q.z);e.setMatrixAt(i,M);e.A.c_h.setXYZ(i,...HERO.c[0]);e.A.c_b.setXYZ(i,...HERO.c[1]);e.A.c_t.setXYZ(i,...HERO.c[2]);e.A.c_q.setXY(i,IMG(q.fa||0,q.ph),1);e.A.c_v.setX(i,HERO_T)}}
    for(const p of pr){
      // au bout de la rue, on s'arrête un instant avant de repartir dans l'autre sens
      if(p.arret>0){p.arret-=dt;if(p.arret<=0){p.fa=p.f0;p.ph=0}}
      else if(p.w){p.k+=(1-p.k)*Math.min(1,dt*2);p.s+=p.d*p.w*p.k*dt;if(p.s>p.L||p.s<0){p.d=p.s<0?1:-1;p.s=Math.max(0,Math.min(p.L,p.s));if(p.f0!==COURSE){p.fa=ARRET;p.arret=2+p.u*2;p.k=.3}}}
      en(p);const mar=p.w&&p.arret<=0,e=E[p.m];
      if(!mar)p.b=p.ami?Math.atan2(p.ami.x-p.x,-(p.ami.z-p.z)):p.regard??p.b;
      const dx=p.x-px,dz=p.z-pz,d=Math.hypot(dx,dz);if(d<1.0)continue;
      // chacun s'écarte de votre passage d'avance et sans pas de côté : le corps se tourne vers là où il va
      let vise=0;const de=dx*sx+dz*sz,la=-dx*sz+dz*sx;if(de>-1&&de<14){const l=1.15*Math.min(1,(14-de)/6),m=Math.abs(la);if(m<l)vise=(la<0?-1:1)*(l-m)*(1-m/l*.3)}
      const av=p.lat;p.lat+=(vise-p.lat)*Math.min(1,dt*(de<5?3.2:1.6));const vl=dt>0?(p.lat-av)/dt:0,x=p.x-sz*p.lat,z=p.z+sx*p.lat;
      // le corps tourne sans à-coup aux angles du trottoir
      let but=p.b;if(mar&&Math.abs(vl)>.03){const vx=Math.sin(p.b)*p.w-sz*vl,vz=-Math.cos(p.b)*p.w+sx*vl;but=Math.atan2(vx,-vz)}
      if(p.a===undefined)p.a=but;p.a+=Math.atan2(Math.sin(but-p.a),Math.cos(but-p.a))*Math.min(1,dt*(mar?3.2:1.6));
      p.ph=(p.ph+dt*(mar?Math.hypot(p.w*p.k,vl)/(e.pas[p.fa]*p.h):p.w?.22:p.cad))%1;
      const na=nature(x,z,p.yr);if(na===0||na===7)continue;
      const i=e.count;if(i>=N)continue;const y=alt(x,z,p.yr);M.makeRotationY(-p.a).scale(V.set(p.h,p.h,p.h)).setPosition(x,y,z);e.setMatrixAt(i,M);e.A.c_h.setXYZ(i,...p.c[0]);e.A.c_b.setXYZ(i,...p.c[1]);e.A.c_t.setXYZ(i,...p.c[2]);e.A.c_q.setXY(i,IMG(p.fa,p.ph),p.sac?1:0);e.A.c_v.setX(i,p.t);e.count++}
    for(const e of E){e.instanceMatrix.needsUpdate=true;for(const k in e.A)e.A[k].needsUpdate=true}}}
const M=new T.Matrix4(),V=new T.Vector3();
export const modeles=()=>MO;
