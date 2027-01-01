// Très grand champ (plus de 100°) : cinq images carrées autour du regard, réunies en une seule image courbe, sans l'étirement d'une perspective ordinaire
import * as T from 'three';
import {BRUIT,SOL,AMB,OEIL} from './monde.js';
export const MARGE=1.04;   // chaque carré voit un peu plus que 90°, pour que les bords se recouvrent
// angle : champ demandé, mesuré sur le grand côté ; k : 0 = perspective, 1 = projection stéréographique
export function forme(fov,w,h){const v=Math.max(100,Math.min(200,fov)),asp=w/h,a0=asp>1?2*Math.atan(Math.tan(50*Math.PI/180)*asp)*180/Math.PI:100,A=a0+(v-100)/100*(200-a0),k=Math.min(1,.35+(v-100)/60),t=A/2*Math.PI/180,r=Math.sin(t)/(k+Math.cos(t));return{k,x:asp>1?r:r*asp,y:asp>1?r/asp:r,r}}
const TOURS=[[0,0],[0,-90],[0,90],[90,0],[-90,0]].map(([x,y])=>new T.Quaternion().setFromEuler(new T.Euler(x*Math.PI/180,y*Math.PI/180,0)));
// les cinq caméras ; devant est refait à chaque image, les côtés deux par deux : chacun garde son orientation, et rien ne se décale
export function visages(){const C=TOURS.map(()=>{const c=new T.PerspectiveCamera(2*Math.atan(MARGE)*180/Math.PI,1,.15,9000);c.matrixAutoUpdate=true;return c}),M=TOURS.map(()=>({value:new T.Matrix4()})),nf={value:new T.Vector2(.15,9000)};let n=0,neuf=true;
  return{C,M,nf,refaire(){neuf=true},suivre(cam,tout){cam.updateMatrixWorld();if(C[0].far!==cam.far||C[0].near!==cam.near)for(const c of C){c.near=cam.near;c.far=cam.far;c.updateProjectionMatrix();neuf=true}nf.value.set(cam.near,cam.far);const L=neuf||tout?[0,1,2,3,4]:n++%2?[0,1,2]:[0,3,4];neuf=false;for(const i of L){const c=C[i];c.position.copy(cam.position);c.quaternion.copy(cam.quaternion).multiply(TOURS[i]);c.updateMatrixWorld();M[i].value.copy(c.matrixWorldInverse)}return L}}}
// brume, pluie, neige et étalonnage : le même texte pour WebGL et WebGPU. c_ : couleur, vd : direction, D : distance (négative pour le ciel), hy : hauteur dans l'image
export const FINIR=()=>BRUIT+`
vec3 aces(vec3 c){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
vec3 finir(vec3 c_,vec3 vd,float D,vec2 U,float hy){vec3 c=c_;
if(D>0.){float f=1.-exp(-D*bri*exp(-max(0.,oeil.y+vd.y*D-y0)*.004));float s=pow(max(dot(vd,sol),0.),6.);c=mix(c,brume+solC*s*.55,f);}
c+=solC*pow(max(dot(vd,sol),0.),90.)*.10*(1.-nui);
if(plu>0.){float r=0.;for(int i=0;i<4;i++){float s=1.5+float(i)*1.6;vec2 q=vec2(U.x*asp*22.*s+hy*2.*s,hy*1.7*s+tps*4.);vec2 k=floor(q);float h=hz(k+float(i)*17.);vec2 f=fract(q);r+=step(.80,h)*smoothstep(.09,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.6,f.y)*.5/s;}c+=(brume*.5+c*.6+.04)*r*plu*.75;}
if(nei>0.){float r=0.;for(int i=0;i<6;i++){float s=5.+float(i)*6.;vec2 q=vec2(U.x*asp*s+sin(tps+float(i)*2.+hy*4.)*.3,hy*s+tps*.6);vec2 k=floor(q);vec2 o=vec2(hz(k+float(i)*31.),hz(k+float(i)*13.+5.))*.7+.15;float l=length(fract(q)-o);r+=step(.55,hz(k+3.))*smoothstep(.11,.03,l)*(.95-.1*float(i));}c=mix(c,vec3(1.1),clamp(r,0.,1.)*.8*nei);}
c*=expo*teinte;c=aces(c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.10);vec2 v=U-.5;c*=1.-dot(v,v)*.30;return pow(c,vec3(1./2.2));}
`;
export const reglages=()=>({oeil:{value:new T.Vector3()},ech:{value:new T.Vector2(1,1)},k_:{value:1},vm:{value:new T.Matrix4()},tps:{value:0},asp:{value:1},px:{value:new T.Vector2(1,1)},sol:{value:SOL},brume:{value:new T.Color(AMB.brume)},solC:{value:new T.Color()},teinte:{value:new T.Vector3(1,1,1)},...Object.fromEntries(['y0','nui','plu','nei','expo','bri','sat'].map(k=>[k,{value:0}]))});
export const TYPES={oeil:'vec3',ech:'vec2',k_:'float',vm:'mat4',tps:'float',asp:'float',px:'vec2',sol:'vec3',brume:'vec3',solC:'vec3',teinte:'vec3',y0:'float',nui:'float',plu:'float',nei:'float',expo:'float',bri:'float',sat:'float'};
export function accorder(u){for(const k of['y0','nui','plu','nei','bri','sat'])u[k].value=AMB[k];u.brume.value.set(AMB.brume);u.solC.value.set(AMB.solC).multiplyScalar(AMB.solI/4.3);u.teinte.value.set(...AMB.teinte)}
export function mesurer(u,fov,cam,w,h,tps){const f=forme(fov,w,h);u.ech.value.set(f.x,f.y);u.k_.value=f.k;u.oeil.value.copy(cam.position);u.vm.value.copy(cam.matrixWorld);u.px.value.set(1/w,1/h);u.asp.value=w/h;u.tps.value=tps;u.expo.value=AMB.expo*OEIL.v;return f}
// côté des carrés : assez fin pour le centre de l'image, un peu moins sur les côtés
export const cotes=(f,w,h,fin)=>{const L=Math.max(w,h),a=Math.round(L*MARGE/(f.r*(1+f.k))*fin/16)*16;return[Math.min(2048,Math.max(256,a)),Math.min(1536,Math.max(208,Math.round(a*.94/16)*16))]};
export function chaineLarge(rendu,ech){const u=reglages(),V=visages(),q=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene(),co=new T.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;sc.add(q);let R=[],cle='',vu=100;const taille=new T.Vector2();accorder(u);
  for(let i=0;i<5;i++){u['c'+i]={value:null};u['z'+i]={value:null};u['m'+i]=V.M[i]}u.nf=V.nf;
  q.material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:u,vertexShader:'varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 U;'+Object.entries(TYPES).map(([n,t])=>`uniform ${t} ${n};`).join('')+`uniform vec2 nf;uniform mat4 m0,m1,m2,m3,m4;uniform sampler2D c0,c1,c2,c3,c4,z0,z1,z2,z3,z4;`+FINIR()+`
vec3 rayon(vec2 a){vec2 p=(a*2.-1.)*ech;float r=max(length(p),1e-6),t=atan(r)+asin(clamp(r*k_/sqrt(1.+r*r),-1.,1.));return vec3(p/r*sin(t),-cos(t));}
vec2 lieu(mat4 m,vec3 w,out float lo){vec3 l=(m*vec4(w,0.)).xyz;vec2 p=clamp(l.xy/max(-l.z,1e-4),-${MARGE},${MARGE});lo=length(vec3(p,1.));return p/${MARGE}*.5+.5;}
vec4 lire(vec3 v){vec3 w=(vm*vec4(v,0.)).xyz,a=abs(v),c;float d,lo;vec2 e;if(-v.z>=max(a.x,a.y)){e=lieu(m0,w,lo);c=textureLod(c0,e,0.).rgb;d=textureLod(z0,e,0.).r;}else if(a.x>=a.y){if(v.x>0.){e=lieu(m1,w,lo);c=textureLod(c1,e,0.).rgb;d=textureLod(z1,e,0.).r;}else{e=lieu(m2,w,lo);c=textureLod(c2,e,0.).rgb;d=textureLod(z2,e,0.).r;}}else if(v.y>0.){e=lieu(m3,w,lo);c=textureLod(c3,e,0.).rgb;d=textureLod(z3,e,0.).r;}else{e=lieu(m4,w,lo);c=textureLod(c4,e,0.).rgb;d=textureLod(z4,e,0.).r;}
return vec4(c,d>=1.?-1.:2.*nf.x*nf.y/(nf.y+nf.x-(2.*d-1.)*(nf.y-nf.x))*lo);}
void main(){vec3 v=rayon(U);vec4 e=lire(v),g=lire(rayon(U+px*vec2(.5,.5)));vec3 c=finir((e.rgb+g.rgb)*.5,normalize((vm*vec4(v,0.)).xyz),e.a,U,U.y);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`});
  const libere=()=>{for(const r of R){r.depthTexture?.dispose();r.dispose()}R=[]};
  const f=(scene,cam,tps,tout)=>{rendu.getDrawingBufferSize(taille);const w=taille.x,h=taille.y,F=mesurer(u,vu,cam,w,h,tps),[a,b]=cotes(F,w,h,1.2),c=a+'/'+b;if(c!==cle){cle=c;libere();V.refaire();for(let i=0;i<5;i++){const n=i?b:a,r=new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,samples:ech,depthTexture:new T.DepthTexture(n,n,T.UnsignedIntType)});R.push(r);u['c'+i].value=r.texture;u['z'+i].value=r.depthTexture}}
    for(const i of V.suivre(cam,tout)){rendu.setRenderTarget(R[i]);rendu.render(scene,V.C[i])}rendu.setRenderTarget(null);rendu.render(sc,co)};
  f.champ=v=>{vu=v};f.regle=()=>accorder(u);f.fins=()=>{};f.preparer=async()=>{};f.fin=()=>{libere();q.material.dispose();q.geometry.dispose()};return f}

// ---- WebGPU : deux à cinq vues, chacune coupée à ce que l'écran montre vraiment, toutes redessinées à chaque image ----
const DISPOS=(()=>{const L=[[[0,0]]];for(let a=24;a<=50;a+=2)L.push([[-a,0],[a,0]],[[0,-a],[0,a]]);for(let a=52;a<=84;a+=4)L.push([[0,0],[-a,0],[a,0]],[[0,0],[0,-a],[0,a]]);L.push([[0,0],[90,0],[-90,0],[0,-90],[0,90]]);   // [tangage, lacet] en degrés
  return L.map(l=>l.map(([x,y])=>{const q=new T.Quaternion().setFromEuler(new T.Euler(x*Math.PI/180,y*Math.PI/180,0));return{q,i:q.clone().invert(),d:new T.Vector3(0,0,-1).applyQuaternion(q)}}))})();
const rayonJs=(F,x,y,v)=>{const px=x*F.x,py=y*F.y,r=Math.max(1e-6,Math.hypot(px,py)),t=Math.atan(r)+Math.asin(Math.min(1,r*F.k/Math.sqrt(1+r*r)));return v.set(px/r*Math.sin(t),py/r*Math.sin(t),-Math.cos(t))};
// la disposition la moins coûteuse ; rend pour chaque vue son axe, son rectangle (tangentes) et sa taille en points
function mesurerDispo(L,F,w,h,N,V){const R=L.map(()=>({l:99,r:-99,b:99,t:-99,sx:[],sy:[]})),v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),m_=1.2*2*Math.max(F.x,F.y)*(1+F.k)/N;
  for(const[c,cx,cy]of V){let k=0,m=-2;L.forEach((o,i)=>{const d=o.d.dot(c);if(d>m+1e-9){m=d;k=i}});if(m<.24)return null;const o=L[k],e=R[k];v.copy(c).applyQuaternion(o.i);a.copy(cx).applyQuaternion(o.i);b.copy(cy).applyQuaternion(o.i);const x=-v.x/v.z,y=-v.y/v.z;e.l=Math.min(e.l,x);e.r=Math.max(e.r,x);e.b=Math.min(e.b,y);e.t=Math.max(e.t,y);const ax=-a.x/a.z-x,ay=-a.y/a.z-y,bx=-b.x/b.z-x,by=-b.y/b.z-y;e.sx.push(Math.hypot(ax,bx));e.sy.push(Math.hypot(ay,by))}
  const q=s=>s.sort((m,n)=>m-n)[s.length*.35|0],O=[];let cout=0;R.forEach((e,i)=>{if(!e.sx.length)return;const l=e.l-m_*(1+e.l*e.l),r=e.r+m_*(1+e.r*e.r),bb=e.b-m_*(1+e.b*e.b),t=e.t+m_*(1+e.t*e.t),W=(r-l)/q(e.sx),H=(t-bb)/q(e.sy);cout+=W*H+w*h*.3;O.push({...L[i],l,r,b:bb,t,W,H})});return{cout,vues:O}}
const grille=(F,w,h,N)=>{const V=[];for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i/N*2-1,y=j/N*2-1;V.push([rayonJs(F,x,y,new T.Vector3()),rayonJs(F,x+2/w,y,new T.Vector3()),rayonJs(F,x,y+2/h,new T.Vector3())])}return V};
const DEJA=new Map();   // le découpage ne dépend que du champ et de la forme de l'écran ; seules les tailles suivent la définition
export function decouper(F,w,h){const cle=[F.x,F.y,F.k].map(v=>v.toFixed(2)).join();let D=DEJA.get(cle);
  if(!D){const w0=1000*Math.sqrt(w/h),h0=1000*Math.sqrt(h/w),V=grille(F,w0,h0,20);let m=null,Lm=null;for(const L of DISPOS){const d=mesurerDispo(L,F,w0,h0,20,V);if(d&&(!m||d.cout<m.cout)){m=d;Lm=L}}
    m=mesurerDispo(Lm,F,w0,h0,90,grille(F,w0,h0,90))||m;const k=Math.min(1,Math.sqrt(1.4*w0*h0/m.vues.reduce((a,v)=>a+v.W*v.H,0)));D=m.vues.map(v=>({...v,W:v.W*k/w0,H:v.H*k/h0}));DEJA.set(cle,D)}
  const t=v=>Math.min(2048,Math.max(64,Math.ceil(v/16)*16));return D.map(v=>({...v,w:t(v.W*w),h:t(v.H*h)}))}
export function camerasCoupees(){const C=Array.from({length:5},()=>{const c=new T.PerspectiveCamera(90,1,.15,9000);c.updateProjectionMatrix=function(){const v=this.coupe,n=this.near;if(v)this.projectionMatrix.makePerspective(v.l*n,v.r*n,v.t*n,v.b*n,n,this.far,this.coordinateSystem,this.reversedDepth);this.projectionMatrixInverse.copy(this.projectionMatrix).invert()};return c});
  return{C,poser(vues,cam){cam.updateMatrixWorld();vues.forEach((v,i)=>{const c=C[i];if(c.coupe?.l!==v.l||c.coupe?.r!==v.r||c.coupe?.b!==v.b||c.coupe?.t!==v.t||c.near!==cam.near||c.far!==cam.far){c.coupe=v;c.near=cam.near;c.far=cam.far;c.updateProjectionMatrix()}c.position.copy(cam.position);c.quaternion.copy(cam.quaternion).multiply(v.q);c.updateMatrixWorld()})}}}
