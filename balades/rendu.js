// Chaîne d'image : occlusion ambiante, reflets sur sol mouillé, halo, brume, étalonnage, pluie et neige
import * as T from 'three';
import {BRUIT,SOL,AMB} from './monde.js';
const VX='varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}';
const COM=`varying vec2 U;uniform sampler2D tD;uniform mat4 iP,P,iV;uniform vec2 px;
float brut(vec2 u){return texture2D(tD,u).r;}
vec3 vue(vec2 u,float d){vec4 q=iP*vec4(vec3(u,d)*2.-1.,1.);return q.xyz/q.w;}
vec3 vue(vec2 u){return vue(u,brut(u));}
vec3 norm(vec2 u,vec3 p){vec3 a=vue(u+vec2(px.x,0.))-p,b=p-vue(u-vec2(px.x,0.)),c=vue(u+vec2(0.,px.y))-p,d=p-vue(u-vec2(0.,px.y));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}
`;
const AO=COM+`float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){float d=brut(U);if(d>=1.){gl_FragColor=vec4(1.);return;}vec3 p=vue(U,d),n=norm(U,p);float a=0.,w=0.,t=ig(gl_FragCoord.xy)*6.283,o=ig(gl_FragCoord.yx+7.);
for(int k=0;k<2;k++){float R=k==0?.9:5.;for(int i=0;i<14;i++){float f=(float(i)+o)/14.,b=t+float(i)*2.4;float r=R*f*f+.03;vec2 s=vec2(cos(b),sin(b))*r*vec2(P[0][0],P[1][1])*.5/max(.2,-p.z);s=clamp(s,-.35,.35);vec3 q=vue(U+s)-p;float l=length(q);float c=max(0.,dot(q/max(l,1e-4),n)-.06-.004*-p.z/max(l,.05));a+=c*smoothstep(R*2.,R*.3,l)*(k==0?1.:.8);w+=1.;}}
gl_FragColor=vec4(clamp(1.-a/w*2.6,0.,1.),-p.z,0.,1.);}`;
const FLOU=`varying vec2 U;uniform sampler2D tA;uniform vec2 pas;void main(){vec2 c=texture2D(tA,U).rg;float s=c.r,w=1.;for(int i=-4;i<=4;i++){if(i==0)continue;vec2 q=texture2D(tA,U+pas*float(i)).rg;float k=exp(-abs(q.g-c.g)/(.04*c.g+.05))*exp(-float(i*i)*.1);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`;
const FIN=COM+BRUIT+`uniform sampler2D tC,tA;uniform float y0,mou,nui,plu,nei,tps,expo,bri,sat,asp,nette;uniform vec3 brume,solC,sol,teinte;
vec3 aces(vec3 c){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
vec3 lod(vec2 u,float l){float e=exp2(l);vec2 q=px*e*.5;return(textureLod(tC,u,l).rgb*2.+textureLod(tC,u+q*vec2(1,1),l).rgb+textureLod(tC,u+q*vec2(-1,1),l).rgb+textureLod(tC,u+q*vec2(1,-1),l).rgb+textureLod(tC,u+q*vec2(-1,-1),l).rgb)/6.;}
void main(){float d=brut(U);vec3 c=texture2D(tC,U).rgb;{vec3 a=textureLod(tC,U+vec2(px.x,0.),0.).rgb,b=textureLod(tC,U-vec2(px.x,0.),0.).rgb,e=textureLod(tC,U+vec2(0.,px.y),0.).rgb,f=textureLod(tC,U-vec2(0.,px.y),0.).rgb;vec3 mi=min(c,min(min(a,b),min(e,f))),ma=max(c,max(max(a,b),max(e,f)));c=clamp(c+(c-(a+b+e+f)*.25)*nette,mi*.88,ma*1.10);}vec3 p=vue(U,d);vec3 vd=normalize((iV*vec4(p,0.)).xyz);float D=length(p);vec3 cam=iV[3].xyz,W=cam+vd*D;
if(d<1.){float a=texture2D(tA,U).r;float lu=dot(c,vec3(.3,.5,.2));c*=mix(1.,mix(.25,1.,a),mix(1.,.45,smoothstep(.5,2.,lu)));
 if(mou>0.&&D<160.){vec3 n=(iV*vec4(norm(U,p),0.)).xyz;float vg=smoothstep(1.12,1.3,c.g/max(1e-4,(c.r+c.b)*.5));if(n.y>.93&&vg<.99){float fl=smoothstep(.54,.68,gr(W.xz*.55)*.65+gr(W.xz*.13)*.5);float h=mix(.34,1.,fl)*mou*(1.-vg)*smoothstep(.93,.98,n.y);
  vec2 rp=(vec2(gr(W.xz*5.+tps),gr(W.xz*5.3-tps+9.))-.5)*mix(.10,.012,fl);vec3 nn=normalize(vec3(rp.x,1.,rp.y));vec3 rw=reflect(vd,nn);vec3 rv=(transpose(iV)*vec4(rw,0.)).xyz;float co=clamp(dot(-vd,nn),0.,1.),F=.03+.97*pow(1.-co,4.2);
  vec3 re=mix(brume*1.0,brume*.7,rw.y);float pas=.35,t=.3;bool ok=false;vec2 uh=U;for(int i=0;i<46;i++){t+=pas;pas*=1.11;vec3 q=p+rv*t;if(q.z>-.1)break;vec4 e=P*vec4(q,1.);vec2 u=e.xy/e.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float zs=vue(u).z;if(q.z<zs-.02&&q.z>zs-max(1.6,pas*2.5)){ok=true;uh=u;break;}}
  if(ok){vec2 b=smoothstep(vec2(0.),vec2(.08),uh)*smoothstep(vec2(0.),vec2(.08),1.-uh);re=mix(re,lod(uh,mix(3.4,.8,fl)),b.x*b.y);}
  c=mix(c,re,clamp(F*h*1.15,0.,.95));}}
 float f=1.-exp(-D*bri*exp(-max(0.,W.y-y0)*.004));float s=pow(max(dot(vd,sol),0.),6.);c=mix(c,brume+solC*s*.55,f);
}
vec3 b=vec3(0.);for(int i=2;i<7;i++){vec3 q=lod(U,float(i));b+=max(q-vec3(mix(1.1,.42,nui)),0.)*(i<5?1.:.8);}c+=b*mix(.05,.16,nui);
if(plu>0.){float r=0.;for(int i=0;i<4;i++){float s=1.5+float(i)*1.6;vec2 q=vec2(U.x*asp*22.*s+U.y*2.*s,U.y*1.7*s+tps*4.);vec2 k=floor(q);float h=hz(k+float(i)*17.);vec2 f=fract(q);r+=step(.80,h)*smoothstep(.09,.0,abs(f.x-.5))*smoothstep(0.,.5,f.y)*smoothstep(1.,.6,f.y)*.5/s;}c+=(brume*.5+c*.6+.04)*r*plu*.75;}
if(nei>0.){float r=0.;for(int i=0;i<6;i++){float s=5.+float(i)*6.;vec2 q=vec2(U.x*asp*s+sin(tps+float(i)*2.+U.y*4.)*.3,U.y*s+tps*.6);vec2 k=floor(q);vec2 o=vec2(hz(k+float(i)*31.),hz(k+float(i)*13.+5.))*.7+.15;float l=length(fract(q)-o);r+=step(.55,hz(k+3.))*smoothstep(.11,.03,l)*(.95-.1*float(i));}c=mix(c,vec3(1.1),clamp(r,0.,1.)*.8*nei);}
c*=expo*teinte;c=aces(c);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.10);vec2 v=U-.5;c*=1.-dot(v,v)*.34;c=pow(c,vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)*.012;gl_FragColor=vec4(c,1.);}`;
export function chaine(rendu,EQ,ECH=4){let w=0,h=0,S,A,B;const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),q=new T.Mesh(new T.PlaneGeometry(2,2)),sc=new T.Scene();q.frustumCulled=false;sc.add(q);
 const u={tD:{value:null},tC:{value:null},tA:{value:null},iP:{value:new T.Matrix4()},P:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},px:{value:new T.Vector2()},pas:{value:new T.Vector2()},tps:{value:0},asp:{value:1},nette:{value:.65},sol:{value:SOL},...Object.fromEntries(Object.entries({y0:AMB.y0,mou:AMB.mou,nui:AMB.nui,plu:AMB.plu,nei:AMB.nei,expo:AMB.expo,bri:AMB.bri,sat:AMB.sat,brume:new T.Color(AMB.brume),solC:new T.Color(AMB.solC).multiplyScalar(AMB.solI/4.3),teinte:new T.Color(...AMB.teinte)}).map(([k,v])=>[k,{value:v}]))};
 const M=f=>new T.ShaderMaterial({vertexShader:VX,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false}),mA=M(AO),mF=M(FLOU),mZ=M(FIN);
 const passe=(m,c)=>{q.material=m;rendu.setRenderTarget(c);rendu.render(sc,cam)};
 const f=(scene,camera,tps)=>{const z=rendu.getDrawingBufferSize(new T.Vector2());if(z.x!==w||z.y!==h){w=z.x;h=z.y;for(const e of[S,A,B])e?.dispose();const dt=new T.DepthTexture(w,h,T.UnsignedIntType);S=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:ECH,depthTexture:dt,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});const o={type:T.HalfFloatType,depthBuffer:false};A=new T.WebGLRenderTarget(w,h,o);B=new T.WebGLRenderTarget(w,h,o)}
  const sh=rendu.shadowMap.needsUpdate;rendu.setRenderTarget(S);rendu.render(scene,camera);const info={...rendu.info.render};u.tD.value=S.depthTexture;u.tC.value=S.texture;u.iP.value.copy(camera.projectionMatrixInverse);u.P.value.copy(camera.projectionMatrix);u.iV.value.copy(camera.matrixWorld);u.px.value.set(1/w,1/h);u.asp.value=w/h;u.tps.value=tps;
  if(EQ){rendu.setRenderTarget(A);rendu.setClearColor(0xffffff,1);rendu.clear();rendu.setRenderTarget(null)}else{passe(mA,A);u.tA.value=A.texture;u.pas.value.set(1/w,0);passe(mF,B);u.tA.value=B.texture;u.pas.value.set(0,1/h);passe(mF,A)}u.tA.value=A.texture;passe(mZ,null)};f.fin=()=>{for(const e of[S,A,B,mA,mF,mZ,q.geometry])e?.dispose();S?.depthTexture?.dispose()};return f}
