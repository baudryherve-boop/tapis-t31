// Arbres en silhouette : une planche dessinée une fois, un panneau par arbre tourné vers l'œil
import * as T from 'three';
import {mat,ba,alea} from './monde.js';
const LC=256,HC=512,N=8;   // 0-2 conifères, 3-4 feuillus, 5 pin parasol, 6 cyprès, 7 buisson
export const LARGE=[.42,.36,.5,.92,.8,1.15,.24,1.5];
let planche=null;
async function peindre(){const c=document.createElement('canvas');c.width=LC*N;c.height=HC;const x=c.getContext('2d'),r=alea(77),im=new Image();im.src='data/feuilles.png';await im.decode();
  const cell=(i,f)=>{x.save();x.translate(i*LC,0);x.beginPath();x.rect(1,1,LC-2,HC-2);x.clip();f();x.restore()},gris=v=>{v=Math.max(20,Math.min(255,Math.round(v)));return`rgb(${v},${v},${v})`};
  for(const[i,fin,pas]of[[0,1,15],[1,.86,13],[2,1.1,19]])cell(i,()=>{x.strokeStyle='rgb(70,70,70)';x.lineWidth=9;x.beginPath();x.moveTo(LC/2,HC);x.lineTo(LC/2,30);x.stroke();x.lineCap='round';
    for(let y=14;y<HC-34;y+=pas*(.45+.75*y/HC)){const t=(y-8)/(HC-42),w=(6+t*112*fin)*(.72+r()*.42);for(let q=0;q<9+t*16;q++){const s=r()<.5?-1:1,l=w*(.35+.65*r()),av=r();/* branche tombante */const x1=LC/2+s*l,y1=y+l*(.22+.22*r())+av*10*t,mx=LC/2+s*l*.5,my=y+l*.02;
        const v=60+100*av+45*(l/w)-18*t;x.lineWidth=1.6+2.2*(1-l/125);x.strokeStyle=gris(v*.8);x.beginPath();x.moveTo(LC/2,y-3);x.quadraticCurveTo(mx,my,x1,y1);x.stroke();
        const n=Math.ceil(l/5);x.lineWidth=1.5;for(let k=1;k<=n;k++){const u=k/n,X=(1-u)*(1-u)*LC/2+2*u*(1-u)*mx+u*u*x1,Y=(1-u)*(1-u)*(y-3)+2*u*(1-u)*my+u*u*y1,h=(5+7*r())*(i===2?.8:1);x.strokeStyle=gris(v+(r()-.4)*60);x.beginPath();x.moveTo(X,Y-1);x.lineTo(X+(r()-.5)*7+s*2,Y+h);x.stroke()}}}});
  const bouquet=(X,Y,d,v)=>{x.save();x.translate(X,Y);x.rotate(r()*6.28);x.filter=`brightness(${v.toFixed(2)})`;x.drawImage(im,-d/2,-d/2,d,d);x.restore()};
  const couronne=(lobes,n,d0)=>{const L=[];for(let k=0;k<n;k++){const l=lobes[Math.floor(r()*lobes.length)],a=r()*6.28,q=Math.sqrt(r());L.push([l[0]+Math.cos(a)*q*l[2],l[1]+Math.sin(a)*q*l[3],r()])}L.sort((a,b)=>a[2]-b[2]);for(const[X,Y,z]of L)bouquet(X,Y,d0*(.8+.5*r()),.5+.42*z+.35*(1-Y/HC))};
  const tronc=(y,w,b=[])=>{x.strokeStyle='rgb(78,74,70)';x.lineCap='round';x.lineWidth=w;x.beginPath();x.moveTo(LC/2,HC);x.lineTo(LC/2+4,y);x.stroke();for(const[X,Y]of b){x.lineWidth=w*.5;x.beginPath();x.moveTo(LC/2+2,y+60);x.quadraticCurveTo(LC/2+(X-LC/2)*.3,y+10,X,Y);x.stroke()}};
  cell(3,()=>{tronc(260,17,[[60,220],[200,230],[130,140]]);couronne([[128,110,62,70],[70,190,52,60],[188,180,52,64],[128,250,84,60],[60,280,40,40],[196,290,42,40]],150,74)});
  cell(4,()=>{tronc(300,14,[[80,240],[180,210]]);couronne([[138,90,46,60],[90,180,56,62],[172,210,54,70],[110,300,74,54]],130,70)});
  cell(5,()=>{tronc(190,15,[[40,170],[220,165],[90,130],[170,125]]);couronne([[128,120,92,38],[62,150,48,24],[196,148,48,24],[128,150,104,22]],120,50)});
  cell(6,()=>{couronne([[128,70,20,58],[128,190,34,90],[128,330,42,100],[128,430,36,60]],190,50)});
  cell(7,()=>{couronne([[128,380,70,70],[60,430,46,60],[196,425,48,64],[128,460,100,40]],110,80)});
  const t=new T.CanvasTexture(c);t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t}
export const preparerSilhouettes=async()=>{planche??=await peindre()};
export function silhouettes(scene,MAX){const g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1).translate(0,.5,0);g.index=q.index;for(const k of['position','normal','uv'])g.setAttribute(k,q.attributes[k]);
  const p=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4),k=new T.InstancedBufferAttribute(new Float32Array(MAX*4),4);for(const a of[p,k])a.setUsage(T.DynamicDrawUsage);g.setAttribute('s_p',p);g.setAttribute('s_k',k);g.instanceCount=0;
  const DEC='attribute vec4 s_p;attribute vec4 s_k;',POS='vec3 dr_=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));float ce_=floor(s_k.w),mi_=fract(s_k.w)*10.-.5>0.?-1.:1.;transformed=s_p.xyz+dr_*position.x*s_p.w*la_(ce_)*mi_+vec3(0.,position.y*s_p.w,0.);',LA=`float la_(float c){${LARGE.map((l,i)=>`if(c<${i}.5)return ${l.toFixed(2)};`).join('')}return 1.;}`,UV=`U=vec2((ce_+uv.x)/${N}.,uv.y);`;
  const uni={pl_:{value:planche}};
  const m=mat({attr:DEC+LA,vary:'varying vec2 U;varying vec3 C;varying float X_;',norm:'normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])*(uv.x-.5)*(fract(s_k.w)*10.-.5>0.?-1.8:1.8)+vec3(viewMatrix[0][2],0.,viewMatrix[2][2])*.75+vec3(0.,.35+uv.y*.35,0.))',pos:POS,vs:UV+'C=s_k.rgb;X_=uv.y;',uni,double:true,fixe:true,ombre:'if(texture2D(pl_,U).a<.4)discard;',cle:'silhouette',fs:'vec4 f=texture2D(pl_,U);float px=max(fwidth(U.x)*2048.,1.);if(f.a<.45/clamp(sqrt(px),1.,2.2))discard;vec3 fr_=f.rgb/max(f.a,.3);sn_=.55;diffuseColor.rgb=C*(.10+1.9*fr_.r*fr_.r)*(.62+.5*X_);{vec3 v_=normalize(vMonde-cameraPosition);emi=C*fr_.r*(.03+.55*omV*(1.-uNuit)*pow(max(dot(v_,uSol),0.),2.))*vec3(1.,.95,.7);}'});
  const dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});dm.onBeforeCompile=s=>{s.uniforms.pl_=uni.pl_;s.vertexShader=DEC+LA+'varying vec2 U;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;'+POS+UV);s.fragmentShader='uniform sampler2D pl_;varying vec2 U;\n'+s.fragmentShader.replace('#include <map_fragment>','if(texture2D(pl_,U).a<.4)discard;')};
  const e=new T.Mesh(g,m);e.customDepthMaterial=dm;e.frustumCulled=false;e.castShadow=true;scene.add(e);let n=0;
  return{vider(){n=0},ajouter(x,y,z,h,c,v,s){if(n>=MAX)return;p.array.set([x,y,z,h],n*4);k.array[n*4]=c.r;k.array[n*4+1]=c.g;k.array[n*4+2]=c.b;k.array[n*4+3]=v+(s?.1:0);n++},fin(){g.instanceCount=n;for(const a of[p,k]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true}}}}
