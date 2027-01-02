// Chaîne d'image WebGPU : lumière indirecte ou occlusion, reflets calculés, brume, anticrénelage temporel, halo, rayons, pluie, neige, étalonnage
import * as T from 'three';
import * as N from 'three/tsl';
import {ao} from 'three/addons/tsl/display/GTAONode.js';
import {ssgi} from 'three/addons/tsl/display/SSGINode.js';
import {ssr} from 'three/addons/tsl/display/SSRNode.js';
import {traa} from 'three/addons/tsl/display/TRAANode.js';
import {traa as traaFin} from './traa-fin.js';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {denoise} from 'three/addons/tsl/display/DenoiseNode.js';
import {FIN as FINB,BRUIT,SOL,AMB,OEIL} from './monde.js';
import {FINIR,reglages,TYPES,accorder,mesurer,decouper,camerasCoupees} from './large.js';
import {programme,noeud,suivreTextures,vitesse,VP} from './gpu.js';
const {pass,mrt,output,normalView,diffuseColor,vec4,vec3,vec2,float,mix,uniform,screenUV,unpackRGBToNormal,packNormalToRGB,sample,step,normalize,dot,pow,smoothstep,getViewPosition,expression,Fn,Loop,screenCoordinate,property}=N;
const BRUME=`vec3 aces(vec3 c){return c;}
void main(){sortie_=vec4(c0,1.);vec4 q_=iP*vec4(U.x*2.-1.,1.-U.y*2.,d,1.);vec3 p=q_.xyz/q_.w;vec3 vd=normalize((iV*vec4(p,0.)).xyz);float D=length(p);vec3 W=iV[3].xyz+vd*D;
if(d<1.){float f=1.-exp(-D*bri*exp(-max(0.,W.y-y0)*.004));float s=pow(max(dot(vd,sol),0.),6.);sortie_=vec4(mix(c0,brume+solC*s*.55,f),1.);}}`;
const FIN=()=>BRUIT+`
vec3 aces(vec3 c){mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
void main(){vec3 c=textureLod(tC,U,0.).rgb;{vec3 a=textureLod(tC,U+vec2(px.x,0.),0.).rgb,b=textureLod(tC,U-vec2(px.x,0.),0.).rgb,e=textureLod(tC,U+vec2(0.,px.y),0.).rgb,f=textureLod(tC,U-vec2(0.,px.y),0.).rgb;vec3 mi=min(c,min(min(a,b),min(e,f))),ma=max(c,max(max(a,b),max(e,f)));${FINB?`vec3 K=vec3(.3,.59,.11);float la=sqrt(dot(a,K)),lb=sqrt(dot(b,K)),le=sqrt(dot(e,K)),lf=sqrt(dot(f,K)),lc=sqrt(dot(c,K)),hi=max(lc,max(max(la,lb),max(le,lf))),lo=min(lc,min(min(la,lb),min(le,lf)));float bo=smoothstep(.10,.28,(hi-lo)/(hi+.08));vec3 cs=clamp(c+(c-(a+b+e+f)*.25)*nette,mi*.88,ma*1.10);
if(bo>.01){vec2 g=vec2(la-lb,le-lf),tg=vec2(-g.y,g.x)/max(length(g),1e-4)*px;vec3 l_=(textureLod(tC,U+tg*.7,0.).rgb+textureLod(tC,U-tg*.7,0.).rgb)*.3+(textureLod(tC,U+tg*1.8,0.).rgb+textureLod(tC,U-tg*1.8,0.).rgb)*.2;cs=mix(cs,l_,bo*.75*min(1.,length(g)*6.));}c=cs;`:`c=clamp(c+(c-(a+b+e+f)*.25)*nette,mi*.88,ma*1.10);`}}
c+=halo_+solC*rais_;float hy=1.-U.y;
if(plu>0.){float r=0.;for(int i=0;i<4;i++){float s=1.5+float(i)*1.6;vec2 q=vec2(U.x*asp*22.*s+hy*2.*s,hy*1.7*s+tps*4.);vec2 k=floor(q);float h=hz(k+float(i)*17.);vec2 f=fract(q);r+=step(.80,h)*smoothstep(.09,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.6,f.y)*.5/s;}c+=(brume*.5+c*.6+.04)*r*plu*.75;}
if(nei>0.){float r=0.;for(int i=0;i<6;i++){float s=5.+float(i)*6.;vec2 q=vec2(U.x*asp*s+sin(tps+float(i)*2.+hy*4.)*.3,hy*s+tps*.6);vec2 k=floor(q);vec2 o=vec2(hz(k+float(i)*31.),hz(k+float(i)*13.+5.))*.7+.15;float l=length(fract(q)-o);r+=step(.55,hz(k+3.))*smoothstep(.11,.03,l)*(.95-.1*float(i));}c=mix(c,vec3(1.1),clamp(r,0.,1.)*.8*nei);}
c*=expo*teinte;c=aces(c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.10);vec2 v=U-.5;c*=1.-dot(v,v)*.34;c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(U/px,vec2(12.99,78.23)))*43758.5)-.5)*.012;sortie_=vec4(c,1.);}`;
export function chaineGPU(rendu,R){const Q={lumiere:R.q_lum,reflets:R.q_ref,lissage:R.q_lis,halo:R.q_halo/100,rayons:R.q_halo>0};
  let pipe=null,sc0=null,cam0=null,L=[],P=null,cle='';
  const u={tps:{value:0},asp:{value:1},nette:{value:R.q_net/100},fh:{value:Q.halo},px:{value:new T.Vector2(1,1)},astre:{value:new T.Vector3()},sol:{value:SOL},iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},brume:{value:new T.Color(AMB.brume)},solC:{value:new T.Color()},teinte:{value:new T.Vector3(1,1,1)}};for(const k of['y0','mou','nui','plu','nei','expo','bri','sat'])u[k]={value:0};
  const T1={tps:'float',asp:'float',nette:'float',px:'vec2',sol:'vec3',iP:'mat4',iV:'mat4',brume:'vec3',solC:'vec3',teinte:'vec3',y0:'float',mou:'float',nui:'float',plu:'float',nei:'float',expo:'float',bri:'float',sat:'float'},ent=o=>{for(const k in T1)o[k]=[T1[k],noeud(u[k])];return o};
  const regle=()=>{for(const k of['y0','mou','nui','plu','nei','expo','bri','sat'])u[k].value=AMB[k];u.brume.value.set(AMB.brume);u.solC.value.set(AMB.solC).multiplyScalar(AMB.solI/4.3);u.teinte.value.set(...AMB.teinte)};regle();
  const clore=()=>{for(const e of L)e.dispose?.();P?.dispose();pipe?.dispose();L=[];P=pipe=null};
  function monter(scene,cam){clore();sc0=scene;cam0=cam;cle=AMB.mou>0?'m':'';pipe=new T.RenderPipeline(rendu);pipe.outputColorTransform=false;const U=screenUV,tmp=Q.lissage===2,riche=tmp||Q.lumiere||(Q.reflets&&AMB.mou>0);
    P=pass(scene,cam,{samples:Q.lissage===1?4:0});if(riche){const m={output,normal:packNormalToRGB(normalView),matiere:vec4(diffuseColor.rgb,1)};if(tmp)m.depl=vitesse;P.setMRT(mrt(m));for(const t of['normal','matiere'])P.getTexture(t).type=T.UnsignedByteType}
    const c=P.getTextureNode('output'),d=P.getTextureNode('depth');let img=c.rgb;
    if(riche){const n=P.getTextureNode('normal'),nv=sample(w=>unpackRGBToNormal(n.sample(w))),ciel=step(1,d.r);
      if(Q.lumiere>1){const g=ssgi(c,d,nv,cam);g.sliceCount.value=Q.lumiere>2?2:1;g.stepCount.value=Q.lumiere>2?12:8;g.radius.value=10;g.giIntensity.value=5;g.aoIntensity.value=1.3;g.expFactor.value=1.6;g.thickness.value=.6;L.push(g);const gn=g.getGINode(),an=g.getAONode(),px=noeud(u.px),
        // le grain du SSGI suit une trame de 4 x 4 points : une moyenne de cette taille l'efface, sans déborder d'un objet sur l'autre
        lis=Fn(()=>{const s=vec4(0).toVar(),p=float(0).toVar(),z=float(1).sub(d.r).max(1e-7);for(const i of[-1.5,.5])for(const j of[-1.5,.5]){const w=U.add(px.mul(vec2(i,j))),k=float(1.001).sub(smoothstep(.03,.12,float(1).sub(d.sample(w).r).div(z).sub(1).abs()));s.addAssign(vec4(gn.sample(w).rgb,an.sample(w).r).mul(k));p.addAssign(k)}return s.div(p)})().toVar(),gi=lis,a=lis.a;img=c.rgb.mul(mix(a,1,ciel.max(smoothstep(.8,3,N.luminance(c.rgb))))).add(P.getTextureNode('matiere').rgb.mul(gi.rgb).mul(float(1).sub(ciel)))}
      else if(Q.lumiere===1){const a=ao(d,nv,cam);a.resolutionScale=.5;a.radius.value=1.2;a.scale.value=1.15;a.samples.value=FINB?7:10;L.push(a);let an;if(FINB){const at=a.getTextureNode(),px=noeud(u.px);an=Fn(()=>{const s=float(0).toVar(),p=float(1e-4).toVar(),z=float(1).sub(d.r).max(1e-7);for(const i of[-2,2])for(const j of[-2,2]){const w=U.add(px.mul(vec2(i,j))),k=float(1.001).sub(smoothstep(.02,.10,float(1).sub(d.sample(w).r).div(z).sub(1).abs()));s.addAssign(at.sample(w).r.mul(k));p.addAssign(k)}return s.div(p)})().toVar();an={r:an}}else{an=denoise(a.getTextureNode(),d,nv,cam);an.radius.value=4}img=c.rgb.mul(mix(an.r,1,ciel.max(smoothstep(.8,3,N.luminance(c.rgb)))))}
      if(Q.reflets&&AMB.mou>0){// flaques : relief de l'eau et part mouillée calculés ici, l'image reflétée vient du SSR
        const r=ssr(c,d,nv,{metalnessNode:float(1),roughnessNode:float(.12),reflectNonMetals:true,camera:cam});r.resolutionScale=Q.reflets>1?1:.5;r.maxDistance.value=45;r.thickness.value=.4;r.quality.value=.5;L.push(r);
        const f=programme(BRUIT+`void main(){vec4 q_=iP*vec4(U.x*2.-1.,1.-U.y*2.,d,1.);vec3 p=q_.xyz/q_.w,vd=normalize((iV*vec4(p,0.)).xyz),W=iV[3].xyz+vd*length(p),n=(iV*vec4(nv,0.)).xyz;float vg=smoothstep(1.12,1.3,c0.g/max(1e-4,(c0.r+c0.b)*.5));float fl=smoothstep(.54,.68,gr(W.xz*.55)*.65+gr(W.xz*.13)*.5),co=clamp(dot(-vd,n),0.,1.),F=.03+.97*pow(1.-co,4.2);sortie_=vec4(brume*mix(1.,.7,-vd.y),d<1.?clamp(F*mix(.34,1.,fl)*mou*(1.-vg)*smoothstep(.93,.98,n.y)*1.15*smoothstep(160.,120.,length(p)),0.,.95):0.);}`,{entrees:ent({U:['vec2',U],d:['float',d.r],nv:['vec3',nv.sample(U)],c0:['vec3',c.rgb]}),seul:true,glob:{sortie_:'vec4'},sortie:['vec4','u_sortie_']})().toVar();
        img=mix(img,mix(f.rgb,r.rgb,step(.01,r.a)),f.a)}}
    const br=()=>programme(BRUME,{entrees:ent({U:['vec2',U],d:['float',d.r],c0:['vec3',img]}),seul:true,glob:{sortie_:'vec4'},sortie:['vec4','u_sortie_']})();
    let b=br(),tC;if(tmp){const t=(FINB?traaFin:traa)(b,d,P.getTextureNode('depl'),cam);L.push(t);tC=t.getTextureNode()}else tC=N.convertToTexture(b);
    let halo=vec3(0);if(Q.halo){const h=bloom(tC,uniform(0).onRenderUpdate(()=>(.10+.22*AMB.nui)*u.fh.value),.55,1);h.strength=uniform(0).onRenderUpdate(()=>(.10+.22*AMB.nui)*u.fh.value);h.threshold.value=1.1;h.resolutionScale=.5;h.threshold.onRenderUpdate?.(()=>1.1-.45*AMB.nui);L.push(h);halo=h.rgb}
    let rais=float(0);if(Q.rayons){const as=noeud(u.astre),asp=noeud(u.asp);rais=Fn(()=>{const a=float(0).toVar(),e0=U.sub(as.xy).mul(vec2(asp,1)).toVar();N.If(as.z.greaterThan(0),()=>{const pas=as.xy.sub(U).div(14).toVar(),q=U.add(pas.mul(N.interleavedGradientNoise(screenCoordinate.xy))).toVar();Loop(14,()=>{const e=q.sub(as.xy).mul(vec2(asp,1)),dans=step(0,q.x).mul(step(q.x,1)).mul(step(0,q.y)).mul(step(q.y,1));a.addAssign(step(1,d.sample(q).r).mul(dans).mul(N.exp(dot(e,e).mul(-7))));q.addAssign(pas)});a.mulAssign(as.z.div(14).mul(N.exp(dot(e0,e0).mul(-1.3))).mul(mix(1,.35,step(1,d.r))))});return a})()}
    tC.setName?.('u_tC');pipe.outputNode=programme(FIN(),{entrees:ent({U:['vec2',U],halo_:['vec3',halo],rais_:['float',rais]}),tex:{tC},genres:{tC:'sampler2D'},seul:true,glob:{sortie_:'vec4'},sortie:['vec4','u_sortie_']})()}
  const z=new T.Vector2();
  const avant=(scene,camera)=>{u.expo.value=AMB.expo*OEIL.v;if(sc0!==scene||cam0!==camera||cle!==(AMB.mou>0?'m':'')||!pipe)monter(scene,camera);suivreTextures();camera.updateMatrixWorld();rendu.getDrawingBufferSize(z);u.px.value.set(1/z.x,1/z.y);u.asp.value=z.x/z.y;u.iP.value.copy(camera.projectionMatrixInverse);u.iV.value.copy(camera.matrixWorld);
    VP.av.value.copy(VP.pret?VP.ap.value:VP.ap.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));VP.ap.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);if(!VP.pret)VP.av.value.copy(VP.ap.value);VP.pret=true;
    const p=u.astre.value.copy(SOL).multiplyScalar(4000).add(camera.position).project(camera),b=Math.max(Math.abs(p.x),Math.abs(p.y)),e=camera.matrixWorld.elements,av=-SOL.x*e[8]-SOL.y*e[9]-SOL.z*e[10],f=AMB.solI<.5||AMB.nui>.8||av<=0?0:Math.max(0,1-Math.max(0,b-1)/.8);p.set(p.x*.5+.5,.5-p.y*.5,f*Math.min(1,AMB.solI/4)*(AMB.ha<25?.34:.20)*u.fh.value)};
  const f=(scene,camera,tps)=>{avant(scene,camera);u.tps.value=tps;pipe.render()};
  f.preparer=async(scene,camera)=>{avant(scene,camera);try{await Promise.race([P.compileAsync(rendu),new Promise(r=>setTimeout(r,45000))])}catch(e){console.warn(e)}};f.regle=regle;f.fin=clore;f.fins=R=>{const h=Q.halo>0;u.nette.value=R.q_net/100;Q.halo=u.fh.value=R.q_halo/100;Q.rayons=Q.halo>0;if(h!==Q.halo>0&&sc0)pipe=(clore(),null)};return f}

// très grand champ, version WebGPU : voir large.js
export function chaineLargeGPU(rendu,lis=1){const u=reglages(),K=camerasCoupees(),B=new T.Vector2(),nf={value:new T.Vector2(.15,9000)};let R=[],X=[],pipe=null,cle='',vu=100,vues=null;accorder(u);
  const clore=()=>{pipe?.dispose();pipe=null;for(const r of R){r.depthTexture?.dispose();r.dispose()}R=[]};
  const poser=()=>vues.forEach((v,i)=>{const x=X[i];x.d.value.copy(v.d);x.a.value.set(1,0,0).applyQuaternion(v.q);x.h.value.set(0,1,0).applyQuaternion(v.q);x.r.value.set(v.l,v.b,1/(v.r-v.l),1/(v.t-v.b))});
  const monter=()=>{clore();X=vues.map(()=>({d:{value:new T.Vector3()},a:{value:new T.Vector3()},h:{value:new T.Vector3()},r:{value:new T.Vector4()}}));poser();R=vues.map(v=>new T.RenderTarget(v.w,v.h,{type:T.HalfFloatType,samples:0,depthTexture:new T.DepthTexture(v.w,v.h)}));
    const U=screenUV,{If,texture}=N,n=k=>noeud(u[k]),C=R.map(r=>texture(r.texture)),Z=R.map(r=>texture(r.depthTexture)),M=X.map(x=>({d:noeud(x.d),a:noeud(x.a),h:noeud(x.h),r:noeud(x.r)})),nf_=noeud(nf);
    const rayon=a=>{const p=a.mul(2).sub(1).mul(vec2(1,-1)).mul(n('ech')).toVar(),r=p.length().max(1e-6).toVar(),t=N.atan(r).add(N.asin(r.mul(n('k_')).div(r.mul(r).add(1).sqrt()).clamp(-1,1))).toVar();return vec3(p.div(r).mul(t.sin()),t.cos().negate())};
    // chaque direction est lue dans la vue dont l'axe est le plus proche ; 4e valeur : distance, négative pour le ciel
    const lire=(v,prof)=>{const s=vec4(0).toVar(),D=M.map(m=>dot(v,m.d).toVar());const f=i=>()=>{const m=M[i],z=D[i].max(1e-4),p=vec2(dot(v,m.a),dot(v,m.h)).div(z).toVar(),q=p.sub(m.r.xy).mul(m.r.zw),e=vec2(q.x,float(1).sub(q.y)).toVar();
        if(!prof){s.assign(vec4(C[i].sample(e).level(0).rgb,0));return}const d=Z[i].sample(e).r.toVar();s.assign(vec4(C[i].sample(e).level(0).rgb,N.select(d.greaterThanEqual(1),float(-1),nf_.x.mul(nf_.y).div(nf_.y.sub(d.mul(nf_.y.sub(nf_.x)))).mul(vec3(p,1).length()))))};
      if(M.length===1)f(0)();else{let c=null;for(let i=0;i<M.length-1;i++){let t=null;for(let j=i+1;j<M.length;j++){const g=D[i].greaterThanEqual(D[j]);t=t?t.and(g):g}c=c?c.ElseIf(t,f(i)):If(t,f(i))}c.Else(f(M.length-1))}return s};
    const tout=Fn(()=>{const v=rayon(U).toVar(),px=n('px'),e=lire(v,true),c=e.rgb.toVar();
      if(lis){// bords en escalier : un lissage le long du bord, seulement là où il y en a un ; ailleurs, un peu de netteté
        const g=[[1,0],[-1,0],[0,1],[0,-1]].map(o=>lire(rayon(U.add(px.mul(vec2(...o)))).toVar()).rgb.toVar()),l=a=>dot(a,vec3(.3,.59,.11)).max(0).sqrt().toVar(),[a,b,h,k]=g.map(l),m=l(c),ma=m.max(a).max(b).max(h).max(k),mi=m.min(a).min(b).min(h).min(k),bo=smoothstep(.10,.28,ma.sub(mi).div(ma.add(.08))),moy=g[0].add(g[1]).add(g[2]).add(g[3]).mul(.25).toVar();
        c.assign(mix(c.add(c.sub(moy).mul(.25)).max(c.mul(.8)).min(c.mul(1.2)),mix(c,moy,.42),bo))}
      const ent={U:['vec2',U],cc_:['vec3',c],vw_:['vec3',normalize(n('vm').mul(vec4(v,0)).xyz)],D_:['float',e.a]};for(const k in TYPES)ent[k]=[TYPES[k],n(k)];
      return programme(FINIR()+`void main(){vec3 c=finir(cc_,vw_,D_,U,1.-U.y);c+=(fract(sin(dot(U/px,vec2(12.99,78.23)))*43758.5)-.5)*.012;sortie_=vec4(c,1.);}`,{entrees:ent,seul:true,glob:{sortie_:'vec4'},sortie:['vec4','u_sortie_']})()});
    pipe=new T.RenderPipeline(rendu);pipe.outputColorTransform=false;pipe.outputNode=tout()};
  const f=(scene,cam,tps)=>{rendu.getDrawingBufferSize(B);const F=mesurer(u,vu,cam,B.x,B.y,tps),c=vu+'/'+B.x+'/'+B.y;if(c!==cle||!pipe){cle=c;const n=vues?.length;vues=decouper(F,B.x,B.y);if(n!==vues.length||!pipe)monter();else{poser();vues.forEach((v,i)=>{if(R[i].width!==v.w||R[i].height!==v.h)R[i].setSize(v.w,v.h)})}f.points=vues.reduce((a,v)=>a+v.w*v.h,0);f.vues=vues}
    nf.value.set(cam.near,cam.far);suivreTextures();K.poser(vues,cam);vues.forEach((v,i)=>{rendu.setRenderTarget(R[i]);rendu.render(scene,K.C[i])});rendu.setRenderTarget(null);pipe.render()};
  f.champ=v=>{vu=v};f.regle=()=>accorder(u);f.fins=()=>{};f.preparer=async()=>{};f.fin=clore;return f}
