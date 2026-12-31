// Lumière précalculée par Blender (ciel caché et lumière renvoyée par les murs), relue en direct par le moteur WebGPU.
// Un seul éclairage : plein jour. Sans fichier « pre.json » pour le trajet, rien ne change.
import * as T from 'three';
const un=(r=128)=>{const t=new T.DataTexture(new Uint8Array([r,r,r,255]),1,1);t.needsUpdate=true;return t};
export const PRE={actif:false,poids:0,u:{uPre:{value:0},uPreP:{value:50},uPreA:{value:new T.Vector4()},uPreB:{value:new T.Vector4()},uPreC:{value:new T.Vector4()},uPreD:{value:new T.Vector4()},uPreS:{value:un()},uPreT:{value:un()},uPreM:{value:un()},uPreN:{value:un()},uPreV:{value:un()},uPreI:{value:un()}}};
let nature=false,murs=new Map(),AW=1,AH=1;const cle=(x,z)=>Math.round(x)*65536+Math.round(z);
async function image(f,mip,brut){const r=await fetch(f);if(!r.ok)throw Error(f+' '+r.status);const bl=await r.blob();PRE.poids+=bl.size;const b=await createImageBitmap(bl,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);const t=new T.DataTexture(new Uint8Array(x.getImageData(0,0,b.width,b.height).data.buffer),b.width,b.height);b.close();t.magFilter=T.LinearFilter;t.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;t.generateMipmaps=mip;if(brut)t.magFilter=t.minFilter=T.NearestFilter;t.anisotropy=mip?8:1;t.needsUpdate=true;return t}
export async function chargerPrecalc(id,voulu){liberer();if(!voulu)return false;const D='data/'+id+'/';let J;try{const r=await fetch(D+'pre.json');if(!r.ok)return false;J=await r.json()}catch{return false}
  nature=!!J.nature;if(nature){await poserNiveau(D,J);PRE.actif=true;PRE.u.uPre.value=1;return true}
  const L=await Promise.all([['uPreS','sol',1],['uPreT','sol-ombre',1],['uPreM','murs',1],['uPreN','murs-ombre',1],['uPreV','sondes',0]].map(async([u,n,m])=>[u,await image(D+'pre-'+n+'.webp',!!m)]));for(const[u,t]of L)PRE.u[u].value=t;
  PRE.u.uPreA.value.set(...J.A);PRE.u.uPreB.value.set(...J.B);PRE.u.uPreC.value.set(...J.C);PRE.u.uPreD.value.set(...J.D);[AW,AH]=J.atlas;
  for(const m of J.murs){const k=cle((m[0]+m[2])/2,(m[1]+m[3])/2);let l=murs.get(k);if(!l)murs.set(k,l=[]);l.push(m)}PRE.actif=true;PRE.u.uPre.value=1;return true}
async function poserNiveau(D,J){const L=await Promise.all([['uPreS','fin.webp'],['uPreT','fin-ombre.webp'],['uPreM','large.webp',1],['uPreN','large-ombre.webp',1],['uPreV','sondes.webp'],['uPreI','tuiles.png',0,1]].map(async([u,n,m,b])=>[u,await image(D+'pre-'+n,!!m,b)]));for(const[u,t]of L){PRE.u[u].value.dispose();PRE.u[u].value=t}
  const[x,z,w,h,d]=J.cad;PRE.u.uPreA.value.set(x,z,1/w,1/h);PRE.u.uPreB.value.set(...J.tuile);PRE.u.uPreC.value.set(1/J.atlas[0],1/J.atlas[1],J.sondes[2],J.max);PRE.u.uPreD.value.set(J.sondes[0],J.sondes[1],0,d)}
// change de niveau de détail sans recharger la balade
export async function niveau(D){PRE.poids=0;await poserNiveau(D,await(await fetch(D+'pre.json')).json());return PRE.poids}
export function liberer(){PRE.actif=false;PRE.poids=0;PRE.u.uPre.value=0;murs=new Map();for(const k of['uPreS','uPreT','uPreM','uPreN','uPreV','uPreI']){PRE.u[k].value.dispose();PRE.u[k].value=un()}}
// place d'un mur dans l'image : [u0, v0, u par longueur, v par mètre, altitude du bas, u min, u max, v max]
export function placeMur(ax,az,bx,bz,ya,yb){const mx=(ax+bx)/2,mz=(az+bz)/2;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const m of murs.get(cle(mx+i,mz+j))||[])if(Math.abs(m[0]-ax)+Math.abs(m[1]-az)+Math.abs(m[2]-bx)+Math.abs(m[3]-bz)<.1&&Math.abs(m[5]-yb)<.1&&Math.abs(Math.max(m[4],11.9)-Math.max(ya,11.9))<.1){const[x,y,w,h]=m.slice(6);return[x/AW,y/AH,w/AW,h/AH/(m[5]-m[4]),m[4],(x+.5)/AW,(x+w-.5)/AW,(y+h-.5)/AH]}return null}
// coordonnées « lm » de chaque sommet des façades (quatre sommets par mur)
export function lmFacades(p){const n=p.length/3,o=new Float32Array(n*2).fill(-1);for(let i=0;i+3<n;i+=4){const a=i*3,r=placeMur(p[a],p[a+2],p[a+3],p[a+5],p[a+1],p[a+10]);if(!r)continue;for(let k=0;k<4;k++){o[(i+k)*2]=r[0]+(k===1||k===2?r[2]:0);o[(i+k)*2+1]=r[1]+(p[a+k*3+1]-r[4])*r[3]}}return o}
// genre d'une matière : sol (image vue de dessus), mur (image des façades), sinon sondes en volume
const SOLS=['sol','bord','marq','pelouse'],MURS=['facade','relief'];
const SONDES=`vec3 preV(vec3 P,vec3 n,vec2 q){float h=P.y-uPreD.w,l=h<2.6?(h-.9)/1.7:h<6.?1.+(h-2.6)/3.4:h<12.?2.+(h-6.)/6.:h<22.?3.+(h-12.)/10.:4.+(h-22.)/20.;l=clamp(l,0.,5.);float l0=min(floor(l),4.),f=l-l0;vec2 N=uPreD.xy,c=clamp(q/uPreC.xy/uPreC.z,vec2(0.),N-1.)+.5;vec3 m=n*n;vec2 T=vec2(N.x*6.,N.y*6.);
float a=n.x>0.?0.:1.,b=n.y>0.?2.:3.,d=n.z>0.?4.:5.;vec3 s0=preX(vec2(c.x+a*N.x,c.y+l0*N.y)/T)*m.x+preX(vec2(c.x+b*N.x,c.y+l0*N.y)/T)*m.y+preX(vec2(c.x+d*N.x,c.y+l0*N.y)/T)*m.z,s1=preX(vec2(c.x+a*N.x,c.y+(l0+1.)*N.y)/T)*m.x+preX(vec2(c.x+b*N.x,c.y+(l0+1.)*N.y)/T)*m.y+preX(vec2(c.x+d*N.x,c.y+(l0+1.)*N.y)/T)*m.z;return mix(s0,s1,f);}
`;
// paysages : une image fine le long du sentier (rangée par tuiles de 48 m), une image large pour tout le relief, une nappe de sondes tous les 12 m
const SONDEN=`vec3 preV(vec3 P,vec3 n){vec2 N=uPreD.xy,c=clamp((P.xz-uPreA.xy)/uPreC.z,vec2(0.),N-1.)+.5,T=vec2(N.x*6.,N.y);vec3 m=n*n;float a=n.x>0.?0.:1.,b=n.y>0.?2.:3.,d=n.z>0.?4.:5.;return preX(vec2(c.x+a*N.x,c.y)/T)*m.x+preX(vec2(c.x+b*N.x,c.y)/T)*m.y+preX(vec2(c.x+d*N.x,c.y)/T)*m.z;}
`;
function morceauxNature(c){if(c.startsWith('nat-h')||c.startsWith('rv'))return null;const sol=/^nat-[tpb]/.test(c)||SOLS.includes(c),DEC='vec3 deP(vec3 t){return t*t*uPreC.w;}\n';
  const cadre='vec2 pr_=vMonde.xz-uPreA.xy,pq_=(pr_+uPreD.w)*uPreA.zw;vec2 pe_=min(pq_,1.-pq_);kp_=uPre*smoothstep(.004,.07,min(pe_.x,pe_.y));';
  return{tete:DEC+(sol?'':'vec3 preX(vec2 u){return deP(textureLod(uPreV,u,0.).rgb);}\n'+SONDEN),
   avant:sol?`{${cadre}float pd_=smoothstep(uPreP*.6,uPreP*.85,length(vViewPosition));vec3 so_=texture2D(uPreN,pq_).rgb;pre_=deP(texture2D(uPreM,pq_).rgb);float po_=smoothstep(.05,.9,so_.b)*(1.-smoothstep(45.,80.,length(vViewPosition)));vec2 pt_=pr_/uPreB.x,ti_=floor(texelFetch(uPreI,ivec2(floor(pt_)),0).xy*255.+.5),pa_=(ti_*uPreB.w+uPreB.z+fract(pt_)*uPreB.y)*uPreC.xy;vec3 pf_=deP(textureLod(uPreS,pa_,0.).rgb),sf_=textureLod(uPreT,pa_,0.).rgb;pre_=mix(pre_,pf_,po_);vec2 sm_=mix(so_.rr,sf_.rg,po_);omV=mix(omV,smoothstep(.15,.85,mix(sm_.y,sm_.x,pd_)),kp_);}`
    :`{${cadre}vec3 pn_=normalize(vNm);pre_=max(preV(vMonde,pn_),deP(texture2D(uPreM,pq_).rgb)*.6)${c==='feuille'?'*1.7':''};}`,apres:'emi+=diffuseColor.rgb*pre_*kp_;ciV*=1.-kp_;'}}
export function morceaux(c){if(!PRE.actif)return null;if(nature)return morceauxNature(c);const g=SOLS.includes(c)?'sol':MURS.includes(c)?'mur':'vol',DEC='vec3 deP(vec3 t){return t*t*uPreC.w;}\n';
  const cadre='vec2 pr_=vMonde.xz-uPreA.xy,pq_=vec2(dot(pr_,uPreB.xy),dot(pr_,uPreB.zw))*uPreC.xy;vec2 pe_=min(pq_,1.-pq_);kp_=uPre*smoothstep(0.,.05,min(pe_.x,pe_.y));float pd_=smoothstep(uPreP*.6,uPreP*.85,length(vViewPosition));';
  const tete=DEC+(g==='sol'?'':'vec3 preX(vec2 u){return deP(textureLod(uPreV,u,0.).rgb);}\n'+SONDES);
  const voit=n=>`{vec3 so_=texture2D(${n[0]},${n[1]}).rgb;omV=mix(omV,mix(so_.g,so_.r,pd_),kp_);}`;
  const avant=g==='sol'?`{${cadre}pre_=deP(texture2D(uPreS,pq_).rgb);${voit(['uPreT','pq_'])}}`
   :g==='mur'?`{${cadre}vec3 pn_=normalize(vNm);vec2 lu_=max(Lm.xy,vec2(0.));vec3 pm_=deP(texture2D(uPreM,lu_).rgb),so_=texture2D(uPreN,lu_).rgb;if(Lm.x<0.){pre_=preV(vMonde+pn_*1.6,pn_,pq_+vec2(dot(pn_.xz,uPreB.xy),dot(pn_.xz,uPreB.zw))*uPreC.xy*1.6);}else{kp_=uPre;pre_=pm_;${c==='relief'?'{vec3 pf_=preV(vMonde+pn_*1.5,pn_,pq_+vec2(dot(pn_.xz,uPreB.xy),dot(pn_.xz,uPreB.zw))*uPreC.xy*1.5);pre_=pn_.y<-.6?min(pf_,pm_*.8):max(pf_*.95,pm_);}':''}omV=mix(omV,mix(so_.g,so_.r,pd_),kp_${c==='relief'?'*step(abs(pn_.y),.6)':''});}}`
   :`{${cadre}vec3 pn_=normalize(vNm);pre_=preV(vMonde,pn_,pq_)${c==='feuille'?'*1.7':''};}`;
  return{tete,avant,apres:'emi+=diffuseColor.rgb*pre_*kp_;ciV*=1.-kp_;'}}
