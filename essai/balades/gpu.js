// Matières du moteur pour WebGPU : les mêmes morceaux de GLSL, traduits, branchés sur les matériaux à nœuds de three.js.
// Chargé seulement si l'appareil a WebGPU ; sinon l'adresse « moteur-gpu » mène à sans-gpu.js et rien ne change.
import * as T from 'three';
import * as N from 'three/tsl';
import {traduire,wgslType} from './glsl.js';
export const GPU=true;
const {Fn,uniform,texture,cubeTexture,sampler,attribute,varyingProperty,expression,positionLocal,normalLocal,positionGeometry,normalGeometry,uv,instancedMesh,wgslFn,code,cameraPosition,cameraViewMatrix,modelWorldMatrix,modelNormalMatrix,positionView,faceDirection,diffuseColor,vertexIndex,float,vec3,vec4,mat4,bool}=N;
// ---- valeurs partagées : un nœud par objet {value}, relu à chaque image ----
const NOEUDS=new WeakMap(),SUIVIS=new Set();
const V1=(()=>{const t=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);t.needsUpdate=true;return t})(),VO=(()=>{const F=T.DataUtils.toHalfFloat,t=new T.DataTexture(new Uint16Array([F(-999),F(1),F(1),F(60)]),1,1,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})();
const V6=(()=>{const c=()=>Object.assign(document.createElement('canvas'),{width:1,height:1}),t=new T.CubeTexture(Array.from({length:6},c));t.needsUpdate=true;return t})();
export function noeud(o,genre,nom){let n=NOEUDS.get(o);if(n)return n;const v=o.value;
  if(genre==='samplerCube')n=cubeTexture(v||V6);else if(genre)n=texture(v||(/uOmb|uLamp/.test(nom)?VO:V1));
  else{n=uniform(typeof v==='boolean'?+v:v?.isColor||v?.isVector3||v?.isVector4||v?.isVector2||v?.isMatrix4?v:+v);n.onRenderUpdate(()=>o.value)}
  if(genre){n.setName?n.setName('u_'+nom):n.label?.('u_'+nom);SUIVIS.add([o,n])}NOEUDS.set(o,n);return n}
// à appeler avant chaque image : les textures remplacées (ombres, lampes, reflets) suivent
export const suivreTextures=()=>{for(const[o,n]of SUIVIS)if(o.value&&n.value!==o.value)n.value=o.value};
const typeDe=v=>v?.isTexture?(v.isDataArrayTexture?'sampler2DArray':v.isCubeTexture?'samplerCube':'sampler2D'):v?.isColor||v?.isVector3?'vec3':v?.isVector4?'vec4':v?.isVector2?'vec2':v?.isMatrix4?'mat4':'float';
// fonction WGSL : « entrees » {nom:[type,nœud]} posées en variables communes, « tex » {nom:nœud}, puis le programme
let num=0;
export function programme(src,{entrees={},tex={},genres={},sortie=['vec4','u_sortie_'],sommet=false,glob={},seul=false}){
  const g={...glob};for(const n in entrees)g[n]=entrees[n][0];const t=traduire(src,{glob:g,tex:genres,sommet}),id='pg'+num++;
  // plusieurs programmes peuvent finir dans une même passe : « seul » donne à celui-ci ses propres noms
  let pr='u_';if(seul){pr=id+'_';const T_=Object.keys(tex);t.code=t.code.replace(/\bu_(\w+)/g,(a,n)=>T_.some(x=>n===x||n===x+'_sampler')?a:pr+n);for(const f of new Set([...t.code.matchAll(/\bfn (\w+)\(/g)].map(m=>m[1]).filter(n=>!n.startsWith(pr))))t.code=t.code.replace(new RegExp('\\b'+f+'\\(','g'),pr+f+'(');sortie=[sortie[0],sortie[1].replace(/^u_/,pr)]}
  const lus=n=>new RegExp('\\b'+pr+n+'\\b').test(corps),corps=t.code.replace(/^var<private>.*$/gm,'')+' '+sortie[1];
  const E=Object.keys(entrees).filter(lus),X=Object.keys(tex).filter(n=>new RegExp('\\bu_'+n+'\\b').test(corps)),W={sampler2D:'texture_2d<f32>',samplerCube:'texture_cube<f32>',sampler2DArray:'texture_2d_array<f32>'};
  const params=[...E.map(n=>`a_${n}:${wgslType(entrees[n][0])}`),...X.flatMap(n=>[`x_${n}:${W[genres[n]]}`,...(new RegExp('u_'+n+'_sampler').test(corps)?[`y_${n}:sampler`]:[])])];
  const f=wgslFn(`fn ${id}(${params.join(', ')}) -> ${wgslType(sortie[0])} {\n${E.map(n=>`${pr}${n}=a_${n};`).join('')}${pr}main();return ${sortie[1]};}`,[code(t.code,[],'wgsl')]);
  const a={};for(const n of E)a['a_'+n]=entrees[n][1];for(const n of X){a['x_'+n]=tex[n];if(new RegExp('u_'+n+'_sampler').test(corps))a['y_'+n]=sampler(tex[n])}
  return()=>params.length?f(a):f()}
const decl=s=>{const o={};for(const m of s.matchAll(/(?:attribute|varying)\s+(\w+)\s+([^;]+);/g))for(const n of m[2].split(','))o[n.trim()]=m[1];return o};
// ---- lumière : celle de Lambert, l'ombre des immeubles coupe le soleil et le ciel caché assombrit l'ambiance ----
class Lumiere extends T.PhongLightingModel{constructor(){super(false)}
  direct(d,b){const omV=expression('u_omV','float'),li=expression('u_lisse_','float');super.direct({...d,lightColor:d.lightColor.mul(omV)},b);
    // éclat du soleil sur les matières polies
    const h=d.lightDirection.add(N.positionViewDirection).normalize(),nh=N.normalView.dot(h).clamp(),nl=N.normalView.dot(d.lightDirection).clamp(),a=float(1).sub(li).pow(2).max(.02),a2=a.mul(a),q=nh.mul(nh).mul(a2.sub(1)).add(1),D=a2.div(q.mul(q).mul(Math.PI)),F=float(1).sub(N.positionViewDirection.dot(h).clamp()).pow(5).mul(.96).add(.04);
    d.reflectedLight.directSpecular.addAssign(d.lightColor.mul(omV).mul(D.mul(F).mul(nl).mul(.25).min(6)).mul(N.step(.01,li)))}}
class Matiere extends T.MeshLambertNodeMaterial{
  constructor(p){super();this.pg=p;this.emissiveNode=expression('u_emi','vec3');this.normalNode=expression('u_nrm','vec3');this.positionNode=p.place;this.aoNode=expression('u_ciV','float')}
  setupDiffuseColor(b){diffuseColor.assign(this.pg.frag());if(b.isOpaque())diffuseColor.a.assign(1)}
  setupLightingModel(){return new Lumiere()}
  setupOutput(b,o){o=super.setupOutput(b,o);return vec4(o.rgb.min(12),o.a)}}
Object.defineProperty(Matiere,'type',{value:'Matiere'});
// déplacement à l'écran depuis l'image d'avant, pour l'anticrénelage temporel : décor supposé fixe, caméra mobile
export const VP={av:{value:new T.Matrix4()},ap:{value:new T.Matrix4()},pret:false};
const dep=w=>{const a=noeud(VP.ap).mul(vec4(w,1)),b=noeud(VP.av).mul(vec4(w,1));return a.xy.div(a.w).sub(b.xy.div(b.w))};
export const vitesse=N.vec4(dep(N.positionWorld),0,0);
// partie des sommets : reprend « transformed », la matrice d'instance, puis transmet les variables
function place({src,attr,vary,pos,vs,norm,uni,genres}){const A=decl(attr),W=decl(vary);
  return Fn((_,b)=>{const g=b.geometry,ob=b.object;tasser(g);const ent={position:['vec3',positionGeometry],normal:['vec3',g.hasAttribute('normal')?normalGeometry:vec3(0,1,0)],uv:['vec2',g.hasAttribute('uv')?uv():N.vec2(0)],cameraPosition:['vec3',cameraPosition],viewMatrix:['mat4',cameraViewMatrix],modelMatrix:['mat4',modelWorldMatrix],gl_VertexID:['int',vertexIndex.toInt()]};
    if(/instanceMatrix/.test(pos+vs+norm))ent.instanceMatrix=['mat4',ob.isInstancedMesh?N.referenceAttribute('instanceMatrix','mat4'):mat4()];
    for(const n in A)ent[n]=[A[n],g.hasAttribute(n)?attribute(n,A[n]):zero(A[n])];const tex={};for(const n in uni){if(genres[n])tex[n]=noeud(uni[n],genres[n],n);else ent[n]=[typeDe(uni[n].value),noeud(uni[n])]}
    const p=programme(`${attr}${vary}${src}\nvoid main(){transformed=position;objectNormal=${norm||'normal'};${pos}${vs}}`,{entrees:ent,tex,genres,sommet:true,glob:{transformed:'vec3',objectNormal:'vec3'},sortie:['vec3','u_transformed']})().toVar();
    positionLocal.assign(p);normalLocal.assign(expression('u_objectNormal','vec3'));if(ob.isInstancedMesh)instancedMesh(ob).toStack?.();
    for(const n in W)varyingProperty(W[n],'v_'+n).assign(expression('u_'+n,W[n]));
    varyingProperty('vec3','v_vNm').assign(normalLocal);varyingProperty('vec3','v_vMonde').assign(modelWorldMatrix.mul(positionLocal).xyz);
    return positionLocal})()}
// WebGPU n'accepte que huit tampons par objet : les attributs fixes d'une géométrie chargée se rangent dans un seul
function tasser(g){const K=Object.keys(g.attributes);if(K.length<8)return;const F=K.filter(k=>{const a=g.attributes[k];return!a.isInstancedBufferAttribute&&!a.isInterleavedBufferAttribute&&a.array instanceof Float32Array});if(F.length<2)return;const n=g.attributes[F[0]].count,s=F.reduce((a,k)=>a+g.attributes[k].itemSize,0),B=new T.InterleavedBuffer(new Float32Array(n*s),s);let o=0;for(const k of F){const a=g.attributes[k],z=a.itemSize;for(let i=0;i<n;i++)for(let c=0;c<z;c++)B.array[i*s+o+c]=a.array[i*z+c];g.setAttribute(k,new T.InterleavedBufferAttribute(B,z,o));o+=z}}
const zero=t=>t==='float'?float(0):N[t](0);
const COMMUNS={emi:'vec3',omV:'float',ciV:'float',rv:'float',hb:'float',hbk:'float',sn_:'float',lisse_:'float',nrm:'vec3',pre_:'vec3',kp_:'float',nf_:'vec3',nfk_:'float',diffuseColor:'vec4'};
// src : bruits et fonctions communes ; fs : couleur ; ombre : test qui troue l'ombre portée
export function matGPU({attr,vary,vs,pos,norm,fs,uni,fixe,opt,double,ombre},{tete,avant,apres,ville}){
  const tout={...ville,...uni},genres={};for(const n in tout){const t=typeDe(tout[n].value);if(t.startsWith('sampler'))genres[n]=t}Object.assign(genres,{uOmb:'sampler2D',uLamp:'sampler2D',uTex:'sampler2DArray',uFinC:'sampler2DArray',uFinN:'sampler2DArray',uEnv:'samplerCube'});
  const W=decl(vary),entF=()=>{const e={vMonde:['vec3',varyingProperty('vec3','v_vMonde')],vNm:['vec3',varyingProperty('vec3','v_vNm')],vViewPosition:['vec3',positionView.negate()],cameraPosition:['vec3',cameraPosition],viewMatrix:['mat4',cameraViewMatrix],face_:['float',faceDirection],normalG:['vec3',N.normalViewGeometry]};for(const n in W)e[n]=[W[n],varyingProperty(W[n],'v_'+n)];
    const tex={};for(const n in tout){if(genres[n])tex[n]=noeud(tout[n],genres[n],n);else e[n]=[typeDe(tout[n].value),noeud(tout[n])]}return{e,tex}};
  const genresV={};for(const n in uni)if(genres[n])genresV[n]=genres[n];
  const frag=()=>{const{e,tex}=entF();return programme(tete+`\nvoid main(){emi=vec3(0.);pre_=vec3(0.);kp_=0.;nf_=vec3(0.,1.,0.);nfk_=0.;rv=60.;hb=0.;hbk=0.;sn_=1.;lisse_=0.;diffuseColor=vec4(1.);vec3 normal=normalize(normalG)${fixe||!double?'':'*face_'};${avant}${fs}${apres}nrm=normal;if(hbk>0.){vec3 sx_=dFdx(vViewPosition),sy_=dFdy(vViewPosition),r1_=cross(sy_,normal),r2_=cross(normal,sx_);float dt_=dot(sx_,r1_);vec3 g_=sign(dt_)*(dFdx(hb)*r1_+dFdy(hb)*r2_);g_*=hbk/(1.+hbk*1.6*length(g_)/max(abs(dt_),1e-12));nrm=normalize(abs(dt_)*normal-g_);}if(nfk_>0.){nrm=normalize(mix(nrm,normalize((viewMatrix*vec4(nf_,0.)).xyz),nfk_));}}`,{entrees:e,tex,genres,glob:COMMUNS,sortie:['vec4','u_diffuseColor']})()};
  const m=new Matiere({frag,place:place({src:'',attr:attr.replace(/\b(float|vec\d) \w+\([^)]*\)\{.*$/s,''),vary,pos,vs,norm,uni,genres:genresV,...separer(attr)})});
  m.side=double?T.DoubleSide:T.FrontSide;m.setValues(opt||{});
  if(ombre){m.maskShadowNode=Fn(()=>{const{e,tex}=entF();delete e.face_;delete e.normalG;delete e.vViewPosition;return programme(`void main(){${ombre}ok_=1.;}`,{entrees:e,tex,genres,glob:{ok_:'float'},sortie:['float','u_ok_']})().greaterThan(.5)})()}
  return m}
// « attr » peut contenir des fonctions après les déclarations
const separer=attr=>{const i=attr.search(/\b(float|vec[234]) \w+\(/);if(i<0)return{attr,src:''};return{attr:attr.slice(0,i),src:attr.slice(i)}};
// ---- programmes complets (ciel, particules, vapeur) : gl_Position et gl_FragColor ----
class Libre extends T.MeshBasicNodeMaterial{constructor(p){super();this.pg=p;this.vertexNode=p.som}
  setupDiffuseColor(){diffuseColor.assign(this.pg.frag())}
  setup(b){this.mrtNode=b.renderer.getMRT()?this.mrtCiel??null:null;super.setup(b)}
  setupLighting(){return diffuseColor.rgb}
  setupOutput(b,o){return vec4(o.rgb.min(60),o.a)}}
Object.defineProperty(Libre,'type',{value:'Libre'});
export function libreGPU({vertexShader,fragmentShader,uniforms,ciel,...opt}){const nette=s=>s,lire=s=>{const o={};for(const m of s.matchAll(/uniform\s+(?:highp\s+)?(\w+)\s+([^;]+);/g))for(const n of m[2].split(','))o[n.trim()]=m[1];return o},W=decl(vertexShader.replace(/\bout\b/g,'varying')),A={};for(const m of vertexShader.matchAll(/attribute\s+(\w+)\s+([^;]+);/g))for(const n of m[2].split(',')){A[n.trim()]=m[1];delete W[n.trim()]}
  const brancher=(s,e)=>{const U=lire(s),genres={},tex={};for(const n in U)if(U[n].startsWith('sampler')){genres[n]=U[n];tex[n]=noeud(uniforms[n],U[n],n)}else e[n]=[U[n],noeud(uniforms[n])];return{entrees:e,genres,tex}};
  const som=Fn((_,b)=>{const g=b.geometry,ob=b.object,e={position:['vec3',positionGeometry],normal:['vec3',g.hasAttribute('normal')?normalGeometry:vec3(0,1,0)],uv:['vec2',g.hasAttribute('uv')?uv():N.vec2(0)],cameraPosition:['vec3',cameraPosition],viewMatrix:['mat4',cameraViewMatrix],modelMatrix:['mat4',modelWorldMatrix],modelViewMatrix:['mat4',N.modelViewMatrix],projectionMatrix:['mat4',N.cameraProjectionMatrix]};
    if(ob.isInstancedMesh)e.instanceMatrix=['mat4',N.referenceAttribute('instanceMatrix','mat4')];for(const n in A)e[n]=[A[n],attribute(n,A[n])];
    const r=programme(nette(vertexShader),{...brancher(vertexShader,e),sommet:true,glob:{gl_Position:'vec4'},sortie:['vec4','u_gl_Position']})().toVar();for(const n in W)varyingProperty(W[n],'v_'+n).assign(expression('u_'+n,W[n]));return r})();
  const frag=()=>{const e={cameraPosition:['vec3',cameraPosition]};for(const n in W)e[n]=[W[n],varyingProperty(W[n],'v_'+n)];return programme(fragmentShader,{...brancher(fragmentShader,e),glob:{gl_FragColor:'vec4'},sortie:['vec4','u_gl_FragColor']})()};
  const m=new Libre({som,frag});if(ciel)m.mrtCiel=N.mrt({depl:N.vec4(dep(cameraPosition.add(varyingProperty('vec3','v_P').normalize().mul(1e4))),0,0)});m.setValues(opt);m.uniforms=uniforms;return m}
export {chaineGPU,chaineLargeGPU} from './rendu-gpu.js';
