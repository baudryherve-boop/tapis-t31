// Immeubles : murs extrudés, toits, corniches. Les façades sont dessinées au pixel selon un style.
// Styles : 0 brique, 1 pierre calcaire, 2 verre, 3 bandes verticales, 4 bandes horizontales, 5 brownstone, 6 fonte, 7 monument, 8 support d'écrans.
import * as T from 'three';
import {FIN,mat,ba,terrain,deplier,SOL} from './monde.js';
import {PRE,lmFacades} from './precalc.js';

// ---- intérieur des boutiques : une vraie petite pièce (sol, plafond à spots, murs), rayonnages, portants ou comptoir, et des objets en vitrine
const VITRINE=`
vec3 teint(float h){return h<.16?vec3(.55,.10,.08):h<.30?vec3(.08,.20,.42):h<.44?vec3(.72,.62,.42):h<.56?vec3(.10,.30,.20):h<.70?vec3(.75,.73,.68):h<.82?vec3(.10,.10,.11):h<.92?vec3(.70,.42,.12):vec3(.45,.20,.38);}
vec3 vitrine(vec2 q,vec3 V,float w,float k,float s,vec3 li){vec2 d=V.xy/max(-V.z,.08);float Z=3.2+s*2.,t=Z,m=0.,a;
if(d.y<-.001){a=(.12-q.y)/d.y;if(a<t){t=a;m=1.;}}else if(d.y>.001){a=(3.05-q.y)/d.y;if(a<t){t=a;m=2.;}}
if(abs(d.x)>.001){a=(sign(d.x)*(w+.4)-q.x)/d.x;if(a<t){t=a;m=3.;}}
vec3 P=vec3(q+d*t,t),c;float g=hz(vec2(k,s*37.)),n=1.-smoothstep(.02,.09,fwidth(q.x)*(1.+t));
if(m>.5&&m<1.5){c=g<.5?vec3(.36,.24,.14)*(.75+.4*hz(vec2(floor(P.x/.14),k))):vec3(.42,.41,.39)*(.85+.2*mod(floor(P.x/.6)+floor(P.z/.6),2.));c*=.55;}
else if(m>1.5&&m<2.5){vec2 f=fract(P.xz/vec2(1.15,1.05)+k*.37)-.5;c=vec3(.40)+9.*smoothstep(.10,.05,length(f));}
else{float u=(m>2.5?P.z:P.x)+k*7.3,y=P.y;vec3 mu=mix(vec3(.62,.58,.50),mix(vec3(.24,.18,.14),vec3(.22,.28,.27),hz(vec2(g,k))),step(.45,g));c=mu*(.55+.25*y/3.);
 float mo_=abs(fract(u/1.3)-.5);
 if(s<.55){if(y<2.35){float e=y/.39,r=floor(e),f=e-r,l=.13+.12*hz(vec2(r,k+floor(u/1.3)*3.)),x=u/l,i=floor(x),h=hz(vec2(i,r+k*5.));c=mu*.16;if(f<.36+.52*h&&abs(fract(x)-.5)<.43&&h>.06){c=teint(hz(vec2(i*3.+r,k)))*(.65+.5*abs(fract(x)-.3));if(abs(f-.26)<.07)c=mix(c,vec3(.75),.6);}c=mix(teint(hz(vec2(floor(u/.5),r+k)))*.35+.05,c,n);if(f<.07)c=vec3(.55,.47,.36);if(mo_>.475)c=vec3(.30,.25,.19);}}
 else if(s<.8){float r=y<1.15?0.:1.;float yy=y-r*1.05;float x=u/.075,i=floor(x),h=hz(vec2(i,k+r));if(y<2.2&&yy<1.0&&yy>.95-.30-.35*hz(vec2(floor(u/.6),r))&&mo_<.44){c=teint(hz(vec2(floor(u/.6)+h*1.4,k+r)))*(.45+.6*abs(sin(x*3.14)));}if(abs(yy-1.0)<.018&&y<2.2)c=vec3(.6);}
 else{if(y<1.08){c=vec3(.30,.19,.11)*(.8+.3*step(.08,abs(fract(u/.45)-.5)*2.));if(y>1.02)c=vec3(.55);}else if(y>1.45&&y<2.4&&mo_<.40){float e=(y-1.45)/.34,f=fract(e),x=u/.09,h=hz(vec2(floor(x),floor(e)+k));c=mu*.35;if(f<.5+.35*h&&abs(fract(x)-.5)<.34)c=teint(h*.99)*.8;if(f<.06)c=vec3(.5,.38,.25);}else if(y>2.45&&mo_<.42){c=vec3(.03);if(abs(fract(y*9.)-.5)<.2&&fract(u*2.3)<.7&&hz(vec2(floor(u*14.),floor(y*9.)))>.3)c=vec3(.6);}}
 c*=.85+.35*smoothstep(1.2,2.6,y);}
c*=li*.42*exp(-t*.07);
vec2 f=q+d*.55;float pl=.42+.3*g;if(abs(f.x)<w){if(f.y<pl){if(f.y>.0)c=li*mix(vec3(.50,.48,.44),vec3(.16,.11,.08),step(.5,hz(vec2(k,9.))))*(.22+.30*smoothstep(pl-.06,pl,f.y));}
 else{float r_=f.x/.78+k*.37,i=floor(r_),h=hz(vec2(i,k*3.+s*11.)),x=(fract(r_)-.5)*.78,y=f.y-pl,al=0.;vec3 o=teint(hz(vec2(i+4.,k)));
  if(s>=.55&&s<.8){float l=y<.75?.13+.05*(.75-y):y<1.18?.10+.20*(y-.75):y<1.32?.19-1.0*(y-1.18):.045;al=step(abs(x),l)*step(y,1.40);if(y<.72)o=teint(hz(vec2(i+9.,k)));if(length(vec2(x,y-1.50)*vec2(1.15,.9))<.10){al=1.;o=vec3(.72,.66,.58);}al*=step(.35,h);}
  else{float l=.07+.15*h,H_=.12+.42*hz(vec2(i,k+2.));bool vase=hz(vec2(i,k+6.))>.5;al=vase?step(abs(x),l*.55*(.65+.5*sin(y/H_*3.)))*step(y,H_):step(abs(x),l)*step(y,H_);if(!vase&&abs(y-H_*.55)<H_*.12)o=mix(o,vec3(.8),.7);al*=step(.2,h);}
  o*=.75+.35*smoothstep(.2,-.2,x);c=mix(c,li*o*(.30+.12*y),al*n);}}
return c;}
`;
// ---- façades d'ailleurs : 11 enduit et volets, 12 cube blanc des Cyclades, 13 chalet, 14 mur de pierre sans toit
const AILLEURS=`
vec3 N_=normalize(vNm),e_=vMonde-cameraPosition;vec3 R_=vec3(-N_.z,0.,N_.x);vec3 V=vec3(dot(e_,R_),e_.y,dot(e_,N_));float dist=length(e_);vec3 vd=e_/dist;
float ty=floor(K2.x+.5),sd=floor(K2.y+.5)/255.;bool aveu=K2.z>1.5;vec3 mur=pow(K1,vec3(2.2));float u=Q.x,v=Q.y,L=Q.z,H=Q.w,px=max(fwidth(u),fwidth(v)),h=H-v;vec3 c,so=vec3(0.);
float pr_=1.-smoothstep(.01,.04,px);vec3 r=reflect(vd,N_);float cs=clamp(dot(-vd,N_),0.,1.),fr=.06+.7*pow(1.-cs,3.);vec3 env=(uEnvOn>.5?reflet(r,2.):mix(vec3(.16,.155,.15),cielV(r),smoothstep(-.1,.4,r.y)))*fr;
if(ty>16.5){ // 17 maison à oriels de San Francisco, 18 Art déco de Miami, 19 maison de Copenhague
 bool bout=K2.z>.5&&K2.z<1.5,sf=ty<17.5,md=ty>17.5&&ty<18.5;vec3 t_=ph2(1.,vec2(u,v)*.35);float s0=hz(vec2(sd*91.,3.)),s1=hz(vec2(sd*57.,8.));
 float gf=min(sf?3.6:md?3.9:4.0,H*.45),fh0=sf?3.35:md?3.2:3.3,co=sf?1.2:md?1.1:.5,nf=max(1.,floor((H-gf-co)/fh0+.5)),fh=(H-gf-co)/nf,tb=sf?3.7:md?3.3:2.05,n=max(1.,floor(L/tb+.5)),bw=L/n;
 vec3 blc=vec3(.66,.645,.60);c=mur*mix(vec3(1.),t_,md?.18:.3)*(.86+.2*fb(vec2(u*.25,v*.18)+sd*40.));c*=1.-.16*smoothstep(.5,.85,gr(vec2(u*1.3,v*.09)+sd*7.));if(sf&&!aveu){float p=abs(fract(v/.17)-.5);c*=1.-.28*smoothstep(.38,.48,p)*(1.-smoothstep(.03,.1,px));}hb=t_.g*.006*pr_;hbk=1.;
 if(!aveu&&L>1.8){
  if(v<gf){float n2=max(1.,floor(L/(bout&&s1>.45?5.:3.1)+.5)),b2=L/n2,k=floor(u/b2);vec2 q=vec2(u-(k+.5)*b2,v);float s2=hz(vec2(k,sd*77.)),s3=hz(vec2(k+9.,sd*31.));vec3 bo=s3<.25?vec3(.03,.07,.05):s3<.5?vec3(.16,.025,.02):s3<.75?vec3(.02,.04,.09):vec3(.30,.27,.22);
   if(bout&&s1>.45){float w=b2*.5-.3;if(abs(q.x)<w&&v<gf-.35){c=bo*1.2;if(v>.5&&v<gf-1.05&&abs(abs(q.x)-w*.5)>.05&&abs(q.x)<w-.12){vec3 li=mix(vec3(1.,.82,.60),vec3(.95,.95,.92),step(.7,s2));so=vitrine(q,V,w,k+sd*50.,hz(vec2(k+2.,sd*41.)),li)*(1.-clamp(fr*1.2,0.,.8))+env*1.2;so*=.45+.55*smoothstep(.0,.30,gf-1.05-v);c=vec3(.01);}if(v>gf-.95)c=mix(bo*1.6,vec3(.5),.12+.5*step(.5,fract(u*1.2))*step(.75,s2));}}
   else if(sf){bool ga=s2<.5;float w=ga?1.25:.55,y=ga?2.3:2.5;float e=max(abs(q.x)-w,v-y);if(e<.14&&e>0.)c=blc;if(e<0.){c=ga?blc*.8*(1.-.35*step(.44,abs(fract(v/.55)-.5))):bo;if(!ga&&v>1.7){c=vec3(.03);so+=env;}}if(ga&&v>y&&v<y+.14)c=blc;}
   else{float w=s2<.24?.62:.5;bool po=s2<.24;float e=po?max(abs(q.x)-w,v-2.55):max(abs(q.x)-w,abs(v-2.05)-.85);if(e<.12&&e>0.)c=blc;if(e<0.){if(po){c=bo*(.8+.4*step(.06,abs(abs(q.x)-.3)));}else{c=vec3(.03);so+=env*1.4+vec3(1.,.75,.45)*uNuit*.3*step(.4,s3);if(min(abs(q.x),abs(v-2.3))<.035)c=blc;}}}
   if(!sf&&v<.55)c=mix(mur*.45,vec3(.2),.5);if(abs(v-gf+.1)<.1)c=md?blc:mix(mur,blc,.6);
  }else if(h>co){vec2 k=vec2(floor(u/bw),min(nf-1.,floor((v-gf)/fh)));vec2 f=vec2(u-(k.x+.5)*bw,v-gf-k.y*fh);float i=hz(k+sd*61.),i2=hz(k*1.7+sd*23.);
   if(sf){ // oriel : trois fenêtres, pans ombrés, corps mouluré
    bool or_=mod(k.x+floor(s0*2.),2.)<.5||n<2.;float hw=or_?bw*.40:.5;float a=abs(f.x);if(or_&&a<hw+.12){float pan=step(hw*.52,a);c*=mix(1.12,f.x<0.?.72:.92,pan);if(a>hw)c*=.45;}
    float x=or_?(a<hw*.52?a:a-hw*.77):a,w=or_?(a<hw*.52?hw*.36:hw*.15):.45;float e=max(abs(x)-w,abs(f.y-1.75)-.88);if(e<.13&&e>0.)c=blc*(or_&&a>hw*.52&&f.x<0.?.75:1.);if(e<0.){c=vec3(.025,.03,.035);if(i2>.35){float rx_=smoothstep(w*.25,w*.95,abs(x));c=mix(c,vec3(.40,.38,.34)*(.7+.3*sin(x*70.)),rx_*.7);}so+=env*1.3+vec3(1.,.74,.42)*uNuit*step(.5,i)*.4;{float o_=smoothstep(.0,-.10,e)*.6+.4;c*=o_;so*=o_;}if(abs(f.y-1.75)<.035)c=blc;else if(f.y>1.75&&i2>.5)c=mix(c,vec3(.4,.38,.34),.6);}
    if(f.y<.42&&f.y>.30||f.y>fh-.16)c=blc;if(f.y<.30&&or_&&a<hw)c=mix(mur,blc,.35)*(.75+.35*step(.18,abs(fract(f.x*1.6)-.5)));
   }else if(md){ // bandeaux, casquettes, travée centrale
    float mid=abs(u-L*.5);bool ax=mid<min(1.9,L*.12)&&L>7.;vec3 ac=s0<.3?vec3(.10,.44,.46):s0<.55?vec3(.66,.28,.30):s0<.8?vec3(.70,.50,.14):vec3(.18,.30,.55);vec2 a2=abs(f-vec2(0.,1.65))-vec2(bw*.40,.72);float e=max(a2.x,a2.y);
    if(f.y>2.45&&f.y<2.62)c=blc;else if(f.y>2.28&&f.y<=2.45)c*=.52;if(abs(f.y-.72)<.05)c=mix(mur,ac,.55);
    if(ax){c=mix(mur*1.05,ac,step(abs(abs(mid)-.55),.14)+step(abs(mid),.12));}else if(e<0.){c=vec3(.03,.05,.055);so+=env*1.5+vec3(1.,.74,.42)*uNuit*step(.5,i)*.35;{float o_=smoothstep(.0,-.10,e)*.6+.4;c*=o_;so*=o_;}if(min(abs(abs(f.x)-bw*.14),abs(f.y-1.75))<.03)c=blc;if(i2>.6)c=mix(c,vec3(.45,.43,.38),.55*step(f.y,2.4-i));}
    so+=uNuit*(s1<.5?vec3(.9,.12,.45):vec3(.1,.6,.85))*(smoothstep(.10,.0,abs(f.y-2.53))*.8*step(.35,s0)+(ax?smoothstep(.09,0.,abs(mid-.55))*1.2:0.));
   }else{ // petites fenêtres à carreaux
    vec2 a2=abs(f-vec2(0.,1.72))-vec2(.50,.82);float e=max(a2.x,a2.y);if(e<.11&&e>0.)c=mix(mur*1.12,blc,.55);if(f.y<.86&&f.y>.76&&abs(f.x)<.66)c=vec3(.45,.43,.39);if(e<0.){c=vec3(.025,.03,.035);so+=env*1.3+vec3(1.,.74,.42)*uNuit*step(.42,i)*.45;float m=min(min(abs(f.x),abs(f.y-2.05)),min(.5-abs(f.x),.82-abs(f.y-1.72)));m=min(m,abs(f.y-1.45)+.012);if(m<.04)c=blc,so*=.1;}}
  }else{c=sf?blc*(.72+.4*step(.35,h)):md?mix(mur,blc,step(.35,abs(fract(h/.36)-.5)*2.)*.7):mur*(.7+.4*step(.2,h));if(sf&&h>.35&&h<.8&&abs(fract(u/.55)-.5)<.2)c*=.6;}}
}else
if(ty>15.5){vec3 t_=ph2(1.,vec2(u,v)*.4);vec2 b=vec2(u/1.3,v/.7);b.x+=.5*mod(floor(b.y),2.);vec2 a=abs(fract(b)-.5);c=mur*t_*(.70+.45*fb(vec2(u,v)*.35+sd*30.))*(1.-.25*max(smoothstep(.485,.495,a.x),smoothstep(.47,.49,a.y))*(1.-smoothstep(.02,.09,px)));c*=1.-.25*smoothstep(.5,.85,gr(vec2(u*1.7,v*.12)+sd*7.));hb=t_.g*.012*pr_;hbk=1.;}
else if(ty>14.5){ // comble en zinc, lucarnes, souches de cheminée
 float gen=K2.z;if(gen<.5||gen>4.5){float j=abs(fract(u/.62)-.5);c=vec3(.215,.235,.25)*(.80+.3*fb(vec2(u,v)*.6+sd*20.))*(1.-.35*smoothstep(.46,.49,j)*(1.-smoothstep(.03,.12,px)));if(sd<.35)c=mix(vec3(.13,.14,.155),c,.25)*(.85+.25*hz(floor(vec2(u/.24+.5*mod(floor(v/.13),2.),v/.13)))*pr_);so+=env*.35;}
 else if(gen<2.5){c=mur*(.7+.4*fb(vec2(u,v)*.7+sd*9.));}
 else{vec2 f=vec2(u-L*.5,h);float e=max(abs(f.x)-L*.5+.16,max(.22-h,h-1.62));c=vec3(.56,.52,.45)*(.85+.2*gr(vec2(u,v)*3.));if(h<.2)c=vec3(.25,.27,.29);if(e<0.){c=vec3(.03,.033,.038);so+=env*1.5+vec3(1.,.72,.4)*uNuit*step(.6,hz(vec2(floor(vMonde.x*.7),floor(vMonde.z*.7))))*.5;if(min(abs(f.x),min(-e,abs(h-1.2)))<.035)c=vec3(.52,.51,.48);}}
}else if(ty<10.5){ // pierre de taille haussmannienne
 float gf=min(4.3,H*.5),nf=max(1.,floor((H-gf-.8)/3.15+.5)),fh=(H-gf-.8)/nf,n=max(1.,floor(L/2.35+.5)),bw=L/n;bool bout=K2.z>.5&&K2.z<1.5;vec3 t_=ph2(1.,vec2(u,v)*.4);
 if(aveu){c=mur*.82*(.62+.6*fb(vec2(u*.2,v*.13)+sd*40.));c*=1.-.3*smoothstep(.5,.85,gr(vec2(u*1.3,v*.07)+sd*7.));hb=t_.g*.01*pr_;hbk=1.;}
 else{vec2 b=vec2(u/1.1,v/.52);b.x+=.5*mod(floor(b.y),2.);vec2 a=abs(fract(b)-.5);float j=max(smoothstep(.485,.495,a.x),smoothstep(.468,.49,a.y))*(1.-smoothstep(.02,.09,px));c=mur*(.80+.25*fb(vec2(u,v)*.2+sd*40.))*(.93+.12*hz(floor(b)))*mix(vec3(1.),t_,.55);c*=1.-.13*j;c*=1.-.22*smoothstep(.5,.85,gr(vec2(u*1.3,v*.09)+sd*7.));hb=-j*.004*pr_+t_.g*.006*pr_;hbk=1.;
 if(v<gf){float n2=max(1.,floor(L/4.7+.5)),b2=L/n2,k=floor(u/b2);vec2 q=vec2(u-(k+.5)*b2,v);float s2=hz(vec2(k,sd*77.)),s3=hz(vec2(k+9.,sd*31.));
  float r_=abs(fract(v/.5)-.5);if(!bout||s2>.8)c*=1.-.3*smoothstep(.43,.49,r_)*(1.-smoothstep(.02,.1,px));
  if(bout&&s2<.8){vec3 bo=s3<.22?vec3(.02,.06,.045):s3<.40?vec3(.14,.018,.022):s3<.58?vec3(.02,.03,.075):s3<.74?vec3(.02):s3<.88?vec3(.34,.30,.23):vec3(.10,.055,.03);float w=b2*.5-.22;
   if(abs(q.x)<w&&v<3.75){c=bo*(.85+.3*gr(vec2(u,v)*4.));if(v>3.6||v<3.02&&v>2.97)c=bo*1.8+.02;float w2=w-.22,pa=abs(abs(q.x)-w2*.36);bool cad=pa<.05||v>2.9||v<.62||abs(q.x)>w2;
    if(!cad){vec3 li=mix(vec3(1.,.82,.60),vec3(.95,.94,.90),step(.7,s2));c=vec3(.01);so=vitrine(q,V,w,k+sd*50.,hz(vec2(k+2.,sd*41.)),li)*(1.-clamp(fr*1.2,0.,.8))+env*1.2;so*=.45+.55*smoothstep(.0,.30,2.9-v);}
    float au=step(.55,s3);if(au>.5&&v>2.45&&v<3.05&&abs(q.x)<w)c=mix(bo*1.5+.03,vec3(.55,.52,.46),step(.5,fract(u*1.6))*step(.8,s3)),so=vec3(0.);}}
  else{float w=.72;float e=s2>.9?max(abs(q.x)-1.35,v-3.4):max(abs(q.x)-w,abs(v-2.25)-1.15);if(e<.18&&e>0.)c=mur*1.08;if(e<0.){if(s2>.9){c=s3<.5?vec3(.02,.06,.045):vec3(.05,.035,.025);c*=.75+.4*step(.06,abs(abs(fract(q.x/.67)-.5)-.38));if(abs(q.x)<.02)c*=.4;}else{c=vec3(.03);so+=env*1.4+vec3(1.,.75,.45)*uNuit*.25*step(.5,s3);if(min(abs(q.x),abs(v-2.8))<.035)c=vec3(.5);if(v<2.1&&abs(fract(q.x*7.)-.5)>.4)c=vec3(.02),so*=.2;}}}
  if(abs(v-gf+.12)<.13)c=mur*1.12;else if(v>gf-.45)c*=.8;
 }else if(h>.8){vec2 k=vec2(floor(u/bw),min(nf-1.,floor((v-gf)/fh)));vec2 f=vec2(u-(k.x+.5)*bw,v-gf-k.y*fh);float i=hz(k+sd*61.),i2=hz(k*1.7+sd*23.);bool nob=abs(k.y-1.)<.5&&nf>2.5,der=k.y>nf-1.5;float hw=min(.60,bw*.3),y1=min(fh-.45,2.5);
  float e=max(abs(f.x)-hw,max(.06-f.y,f.y-y1));if(e<.17&&e>0.)c=mur*1.10*(e<.03||e>.14?.8:1.);
  float ct=max(abs(f.x)-hw-.26,abs(f.y-y1-.28)-.09);if(ct<0.&&!der)c=mur*(f.y>y1+.28?1.18:.72);if(nob){float co=max(abs(abs(f.x)-hw-.2)-.09,abs(f.y-y1-.05)-.28);if(co<0.)c=mur*.88*(1.+.3*sin(f.y*30.));}
  if(k.y>.5&&f.y<.16&&f.y>0.)c=mur*(f.y>.1?.75:1.12);
  if(e<0.){vec2 q=f+V.xy/max(-V.z,.05)*.24;if(abs(q.x)>hw)c=mur*.62;else{vec3 rid=vec3(.42,.40,.36);float rd_=step(hw*(.45+.5*i2),abs(f.x));c=mix(vec3(.022,.026,.032),rid*(.8+.3*sin(f.x*60.)),rd_*step(.3,i)*.75);so+=env*(1.3+.4*i2)+vec3(1.,.74,.42)*uNuit*step(.52,i)*(.25+.35*i2);if(min(min(abs(f.x),hw-abs(f.x)),min(abs(f.y-y1+.62),y1-f.y))<.04||abs(f.y-.95)<.03)c=vec3(.55,.54,.50),so*=.15;}
   if(!nob&&!der&&f.y<1.02){float ba_=min(abs(fract(f.x*7.5)-.5)*.13,min(abs(f.y-.98),abs(f.y-.12)));float gr_=abs(length(vec2((fract(f.x*2.5)-.5)*.4,f.y-.52))-.15);float g_=mix(1.-smoothstep(.012,.024,min(ba_,gr_)),.38,smoothstep(.01,.05,px));c=mix(c,vec3(.014),g_);so*=1.-g_;}}
 }else{c=mur*(.62+.55*step(.45,h));if(h>.45&&abs(fract(u/.5)-.5)<.22&&h<.75)c*=.62;}}
}else 
if(ty>13.5){vec3 t_=ph(6.,vec2(u,v)*.55);c=mur*t_*(.75+.5*fb(vec2(u,v)*.8+sd*9.));c=mix(c,vec3(.10,.115,.06),smoothstep(.55,.75,fb(vec2(u*.9,v*.7)+sd*30.))*.5);hb=t_.g*.05*pr_;hbk=1.;}
else if(ty>12.5){float b_=v/.19,p=abs(fract(b_)-.5);float soc=smoothstep(1.35,1.3,v);vec3 bois=mur*(.72+.5*gr(vec2(u*.6,floor(b_)*3.1+sd*50.)))*(.85+.3*gr(vec2(u*9.,v*40.)))*(1.-.55*smoothstep(.40,.48,p)*(1.-smoothstep(.03,.1,px)));vec3 t_=ph(6.,vec2(u,v)*.6);c=mix(bois,vec3(.34,.33,.31)*t_,soc);hb=-smoothstep(.4,.5,p)*.02*pr_*(1.-soc);hbk=1.;
 float n=max(1.,floor(L/2.7+.5)),bw=L/n,fh=2.75;vec2 k=vec2(floor(u/bw),floor(h/fh));vec2 f=vec2(u-(k.x+.5)*bw,h-(k.y+.5)*fh);if(L>2.2&&v>1.2&&h>.6){vec2 a=abs(f)-vec2(.52,.6);float e=max(a.x,a.y);if(e<.10)c=vec3(.55,.52,.46);float vo=max(abs(abs(f.x)-.86)-.24,abs(f.y)-.62);if(vo<0.)c=mix(vec3(.20,.05,.035),vec3(.05,.12,.07),step(.5,sd))*(.8+.3*step(.5,fract(f.y*7.)));if(e<0.){c=vec3(.025);so+=env*1.6+vec3(1.,.72,.4)*uNuit*step(.45,hz(k+sd*80.))*.35;if(min(abs(f.x),abs(f.y+.1))<.03)c=vec3(.5);}
  float fl_=max(abs(f.x)-.62,abs(f.y+.0-.72)-.09);if(fl_<0.&&hz(k+3.)>.4)c=mix(vec3(.55,.04,.05),vec3(.10,.22,.05),step(.5,gr(vec2(u*14.,v*14.))));}}
else if(ty>11.5){c=mur*(.93+.07*fb(vec2(u,v)*.5+sd*7.))*(1.-.10*smoothstep(.55,.9,gr(vec2(u*1.1,v*.12+sd*9.))));vec3 t_=ph(1.,vec2(u,v)*.3);c*=mix(vec3(1.),t_,.28);hb=t_.g*.012*pr_;hbk=1.;
 float n=max(1.,floor(L/3.3+.5)),bw=L/n,fh=3.25,h1=h-.45;vec2 k=vec2(floor(u/bw),floor(h1/fh));vec2 f=vec2(u-(k.x+.5)*bw,(k.y+1.)*fh-h1);float i=hz(k+sd*61.),i2=hz(k*1.7+sd*23.);vec3 bo=sd<.45?vec3(.03,.12,.36):sd<.6?vec3(.10,.28,.42):sd<.8?vec3(.20,.10,.05):vec3(.06,.16,.12);
 if(!aveu&&L>2.4&&h1>0.){bool po=i<.34;vec2 c0=po?vec2(0.,1.08):vec2(0.,1.62),w_=po?vec2(.5,1.08):vec2(.42,.52);vec2 a=abs(f-c0)-w_;float e=max(a.x,a.y);if(po&&f.y>1.7)e=max(e,length(vec2(f.x,f.y-1.66))-.5);
  if(i<.86){if(e<.09)c=mix(c,vec3(.86,.85,.82),.7);if(e<0.){if(po){c=bo*(.8+.35*step(.08,abs(fract(f.x*4.)-.5)*2.));if(abs(f.x)<.02)c*=.5;}else{c=vec3(.025,.03,.035);so+=env*1.5+vec3(1.,.75,.45)*uNuit*step(.4,i2)*.4;if(abs(f.x)<.03||abs(f.y-1.7)<.025)c=bo;if(max(abs(abs(f.x)-.0),0.)>.38)c=bo;}}
   float vo=max(abs(abs(f.x)-.66)-.21,abs(f.y-1.62)-.54);if(!po&&vo<0.&&i2<.55)c=bo*(.75+.4*step(.4,fract(f.y*9.)));}
  float b_=max(abs(f.x-bw*.5)-.5,0.);if(i2>.90&&f.y<1.6&&b_<=0.&&gr(vec2(u*5.,v*5.))>.42)c=mix(vec3(.50,.05,.22),vec3(.07,.15,.04),step(.52,gr(vec2(u*13.,v*13.))));}
 if(h<.18)c*=.92;}
else{vec3 t_=ph(1.,vec2(u,v)*.3);c=mur*(.72+.5*fb(vec2(u*.22,v*.16)+sd*40.))*mix(vec3(1.),t_,.5);c*=1.-.28*smoothstep(.5,.85,gr(vec2(u*1.3,v*.09)+sd*7.));hb=t_.g*.012*pr_;hbk=1.;float n=max(1.,floor(L/3.1+.5)),bw=L/n,fh=3.6,rz=4.4;vec2 k=vec2(floor(u/bw),floor((v-rz)/fh));vec2 f=vec2(u-(k.x+.5)*bw,v-rz-(k.y+.5)*fh);float i=hz(k+sd*61.),i2=hz(k*1.7+sd*23.);vec3 bo=sd<.45?vec3(.045,.10,.07):sd<.75?vec3(.13,.075,.045):vec3(.17,.17,.16);
 if(!aveu&&L>2.2&&h>.9){if(v>rz){vec2 a=abs(f)-vec2(.55,.95);float e=max(a.x,a.y);if(e<.16)c=mix(mur*1.15,vec3(.50,.47,.41),.6);if(abs(f.x)<.78&&abs(f.y-1.16)<.09)c=vec3(.50,.47,.41);if(e<0.){c=vec3(.025,.028,.03);so+=env*1.5+vec3(1.,.72,.4)*uNuit*step(.45,i2)*.4;c=mix(c,vec3(.42,.40,.36),step(min(abs(f.x),abs(f.y-.3)),.035)*(1.-smoothstep(.02,.06,px)));}
   float vo=i<.3?max(abs(f.x)-.54,abs(f.y)-.94):max(abs(abs(f.x)-.86)-.27,abs(f.y)-.95);if(vo<0.){c=bo*(.65+.55*mix(step(.35,fract(f.y*11.)),.65,smoothstep(.012,.04,px)))*(1.-.4*step(.24,abs(abs(abs(f.x)-(i<.3?.28:.86))-.0)));so=vec3(0.);}}
  else{float w=bw*.33;float e=max(abs(f.x)-w,v-2.4);float ar=length(vec2(f.x,max(0.,v-2.2)))-w;e=v>2.2?ar:abs(f.x)-w;if(v<.7&&e>0.)c*=.75;if(e<.2)c=vec3(.42,.39,.34)*(.85+.25*gr(vec2(u,v)*3.));if(e<0.){c=i<.45?bo*(.7+.4*step(.1,abs(fract(f.x*3.)-.5)*2.)):vec3(.02);if(i>=.45)so+=env*1.4+mix(vec3(1.,.78,.5),vec3(.9,.95,1.),i2)*(.05+.5*uNuit)*smoothstep(.2,2.5,v);}
   if(abs(v-rz+.25)<.14)c=mur*1.15;}}
 if(h<.5){c=mur*(.55+.7*step(.25,h));}}
if(v<0.)c*=.7;emi=so*mix(.45,1.,ciV);diffuseColor.rgb=c;
`;
const FACADE=`
if(K2.x>9.5){
#AILLEURS
}else{
vec3 N_=normalize(vNm),e_=vMonde-cameraPosition;vec3 R_=vec3(-N_.z,0.,N_.x);vec3 V=vec3(dot(e_,R_),e_.y,dot(e_,N_));float dist=length(e_);vec3 vd=e_/dist;
float ty=floor(K2.x+.5),sd=floor(K2.y+.5)/255.;bool bout=mod(floor(K2.z+.5),2.)>.5,aveu=K2.z>1.5;vec3 mur=pow(K1,vec3(2.2));
float u=Q.x,v=Q.y,L=floor(Q.z*20.+.5)/20.,H=floor(Q.w*20.+.5)/20.;float px=max(fwidth(u),fwidth(v));
float tb=ty<.5?2.5:ty<1.5?2.9:ty<2.5?1.55:ty<3.5?1.75:ty<4.5?2.2:ty<5.5?1.9:ty<6.5?2.7:5.2;tb*=.88+.3*sd;
float fh0=ty<1.5?3.7:ty<2.5?3.95:ty<4.5?3.7:ty<5.5?3.5:ty<6.5?4.3:11.;
float gf=min(H,ty>4.5&&ty<5.5?3.4:ty>6.5?1.5:ty>1.5&&ty<4.5?5.6:4.7),co=ty<1.5||(ty>4.5&&ty<6.5)?1.1:ty>6.5?3.:.7;
float nb=max(1.,floor(L/tb+.5)),bw=L/nb,nf=max(1.,floor((H-gf-co)/fh0+.5)),fh=max(2.,(H-gf-co)/nf);
vec2 ce=vec2(floor(u/bw),floor((v-gf)/fh)),f=vec2(u-(ce.x+.5)*bw,v-gf-(ce.y+.5)*fh);float id=hz(ce+sd*91.),id2=hz(ce*1.7+sd*37.+5.);
vec2 h=ty<.5?vec2(min(.62,bw*.3),fh*.29):ty<1.5?vec2(min(.95,bw*.33),fh*.33):ty<2.5?vec2(bw*.47,fh*.475):ty<3.5?vec2(bw*.31,fh*.5):ty<4.5?vec2(bw*.5,fh*.27):ty<5.5?vec2(.52,fh*.32):ty<6.5?vec2(bw*.41,fh*.4):vec2(bw*.24,fh*.4);
// matière du mur
float g1=fb(vec2(u,v)*.16+sd*40.),g2=gr(vec2(u,v)*2.7),pres=1.-smoothstep(.006,.022,px);vec3 c=mur*(.82+.26*g1+.08*g2);
if(ty<.5||aveu&&ty<1.5){vec3 t_=ph(2.,vec2(u,v)/1.05);float pb=1.-smoothstep(.02,.09,px);c*=mix(vec3(1.),t_,pb);c*=.8+.4*fb(vec2(u,v)*vec2(.5,.18)+sd*9.);hb=dot(t_,vec3(.33))*.008*pres;hbk=1.;${FIN?'if(pb>0.){vec2 ub=vec2(u,v)/1.05;vec3 tb=fc(6.,ub),xb=(fr3(6.,ub)*2.-1.)*1.3;float lb=dot(tb,vec3(.33));c=mix(c,mur*(.82+.26*g1)*mix(vec3(lb),tb,.45)*1.05,pb*.9);nf_=normalize(N_+R_*xb.x+vec3(0.,xb.y,0.));nfk_=pb;hbk=0.;}':''}}
else if(ty<1.5||ty>5.5){vec2 b=vec2(u/1.25,v/.62);b.x+=.5*mod(floor(b.y),2.);vec2 a=abs(fract(b)-.5);float j=max(smoothstep(.485,.495,a.x),smoothstep(.47,.49,a.y));c*=1.-.28*j*(1.-smoothstep(.02,.09,px));vec3 t_=ph2(1.,vec2(u,v)*.4)*mix(vec3(1.),ph2(0.,vec2(u,v)*.5),.35);if(ty>4.5&&ty<5.5||v<gf&&ty<1.5&&!bout)t_=ph(4.,vec2(u,v)/3.6);c*=t_*(.9+.2*hz(floor(b)));hb=-j*.02*(1.-smoothstep(.01,.05,px))+t_.g*.008*pres;hbk=1.;}
c*=1.-.25*smoothstep(.5,.85,gr(vec2(u*1.3,v*.09)))*smoothstep(H-14.,H,v);
float cs=clamp(-V.z/dist,0.,1.),fr=.07+.75*pow(1.-cs,3.);vec3 r=reflect(vd,N_);
float vis=smoothstep(.06,.42,r.y+.25*(gr(vMonde.xz*.05+r.xz*3.)-.5)+min(v,160.)*.003);
vec3 env=uEnvOn>.5?reflet(normalize(r+(vec3(gr(vec2(u,v)*.6),gr(vec2(u,v)*.6+9.),.5)-.5)*.05),ty>1.5&&ty<2.5?1.:2.)*mix(1.,.0,.55*vis)+cielV(r)*.62*vis:mix(vec3(.16,.155,.15)*CIELT*(.6+.8*gr(vec2(r.x*9.+u*.03,r.y*14.+v*.05))),cielV(r)*.95,vis);
vec3 so=vec3(0.);
if(v<gf&&bout&&v>=0.){${FIN?'nfk_=0.;':''} // boutique : bandeau, vitrine éclairée, poteaux
  float n2=max(1.,floor(L/6.2+.5)),b2=L/n2;float k=floor(u/b2);vec2 q=vec2(u-(k+.5)*b2,v);float s2=hz(vec2(k,sd*77.));vec3 cad=s2<.4?vec3(.025):s2<.6?vec3(.10,.09,.08):s2<.8?mur*.5:vec3(.05,.07,.06);
  float h2=min(gf-1.15,3.4),w2=b2*.5-.32;c=mur*(.75+.3*g2);
  if(abs(q.x)<w2&&v<gf-.25){c=cad*1.3;if(v<h2&&v>.35){float pan=abs(fract(q.x/(w2*2./3.)+.5)-.5)*(w2*2./3.);bool cadre=pan>w2/3.-.04||v>h2-.06||abs(v-2.5)<.035||v<.41;
    if(!cadre){vec3 t=mix(vec3(1.,.82,.60),vec3(.90,.95,1.),step(.7,s2));c=vec3(.01);so=vitrine(q,V,w2,k+sd*50.,hz(vec2(k+2.,sd*41.)),t)*(1.-clamp(fr*1.2,0.,.8))+env*clamp(fr*1.4,0.,.8);so*=.45+.55*smoothstep(.0,.30,h2-v);}}}
  c=mix(c,mur*.45,smoothstep(.9,3.,px));
}else if(!aveu||ty>1.5&&ty<2.5){
  float dx=abs(f.x)-h.x,dy=abs(f.y)-h.y;bool haut=v>H-co||v<gf&&ty<1.5||v<0.;float e=haut?1.:max(dx,dy);
  if(ty>6.5){float a=f.y-h.y+h.x*1.3;if(a>0.)e=haut?1.:length(vec2(abs(f.x)+h.x*.35,a))-h.x*1.35;}
  else if(ty>5.5&&f.y>h.y-h.x*.5&&!haut)e=max(e,length(vec2(f.x/1.,(f.y-h.y+h.x*.5)*2.))-h.x);
  if(v<gf&&!haut){f=vec2(f.x,v-gf*.5);h=vec2(bw*.46,gf*.44);e=max(abs(f.x)-h.x,abs(f.y)-h.y);}
  float pf=ty>1.5&&ty<2.5?.05:ty>2.5&&ty<4.5?.18:.26;
  // corniches, allèges, bandeaux
  if(ty<1.5||ty>4.5&&ty<6.5){float ba=v-gf;c*=1.-.35*smoothstep(.0,-.25,ba)*step(-.5,ba);c=mix(c,mur*1.12,step(abs(ba-.12),.14));if(ty>.5&&e>0.&&e<.14)c*=1.12;if(e>0.&&abs(f.x)<h.x+.12&&f.y<-h.y&&f.y>-h.y-.16)c=mix(mur,vec3(.6,.56,.48),.5)*1.05;if(ty<.5&&e>0.&&abs(f.x)<h.x+.1&&f.y>h.y&&f.y<h.y+.24)c=mix(mur*.9,vec3(.58,.53,.45),step(.45,sd));}
  if(ty>2.5&&ty<3.5&&abs(f.x)<h.x){float t=abs(f.y)-(fh*.5-.62);if(t>0.)c=mur*.42*(.8+.4*g2);h.y=fh*.5-.62;e=max(abs(f.x)-h.x,t);if(haut)e=1.;}
  if(ty>1.5&&ty<2.5){c=mur*.5+.03;}
  float moy=clamp(4.*h.x*h.y/(bw*fh),0.,.92),loin=smoothstep(.22*tb,.62*tb,px);vec3 cm=c,sm=vec3(0.);
  if(!haut){vec3 ve=mix(vec3(.022,.026,.032),mur*.25,ty>1.5&&ty<2.5?.7:.1);cm=mix(c,ve,moy);sm=env*(ty>1.5&&ty<2.5?.30+.5*fr:.09+fr*.6)*moy;sm+=mix(vec3(1.,.72,.38),vec3(.95,.9,.8),step(.7,id2))*uNuit*moy*mix(step(.62,id)*.30*(.2+id2*id2*1.6),.06,smoothstep(1.5,5.,px));}
  if(e<0.)${FIN?'nfk_=0.':''};if(e<0.&&loin<1.){vec2 q=f+V.xy/max(-V.z,.04)*pf;float e2=max(abs(q.x)-h.x,abs(q.y)-h.y);
    if(e2>0.&&pf>.1){c=mur*(q.y>h.y?.42:q.y<-h.y?1.05:.66);}
    else{float store=step(.52,id)*step(h.y*(1.-1.7*id2),f.y);vec3 inte=mix(vec3(.020,.022,.026),mix(vec3(.42,.39,.33),vec3(.30,.31,.31),id2),store*(ty>1.5&&ty<2.5?.12:.75));
      if(id>mix(.90,.62,uNuit)&&id2>.4*(1.-uNuit))so+=mix(vec3(1.,.72,.38),vec3(.95,.9,.8),step(.7,id2))*mix(.16,.34*(.2+id2*id2*1.6),uNuit)*(.55+.45*gr(q*2.+id*40.))*(1.-.55*store);
      float cad=ty<1.5||ty>4.5&&ty<5.5?min(min(h.x-abs(f.x),h.y-abs(f.y))-.01,abs(f.y)-.0):ty>5.5?min(min(h.x-abs(f.x),h.y-abs(f.y)),abs(abs(f.x)-h.x*.33)):min(h.x-abs(f.x),h.y-abs(f.y));
      float k=(1.-smoothstep(.035,.06,cad))*(1.-smoothstep(.03,.12,px));c=mix(inte,(ty<1.5?vec3(.22,.21,.19):mur*.35+.02),k);
      vec3 rr=env*(1.+.25*(id2-.5));so+=rr*(ty>1.5&&ty<2.5?.32+.55*fr:.10+fr*.7)*(1.-k);if(ty>1.5&&ty<2.5)c=mix(c,mur*.30,.6);}
  }
  c=mix(c,cm,loin);so=mix(so,sm,loin);
}
if(v<0.)c=mur*.5;
emi=so*mix(mix(.45,1.,omV*.5+.5)*(.35+.65*ciV),1.6,uNuit);if(uEnvOn>.5&&ty>1.5&&ty<2.5){vec3 h_=normalize(uSol-vd);emi+=vec3(1.,.9,.75)*pow(max(dot(h_,N_),0.),2600.)*.8*omV*step(.5,1.-uNuit);}c*=.72+.28*smoothstep(0.,3.,v);diffuseColor.rgb=c;}`.replace('#AILLEURS',AILLEURS);

const TOIT=`vec3 c=pow(K1,vec3(2.2));vec3 n=normalize(vNm);float d=1.-smoothstep(.04,.2,fwidth(vMonde.x));
if(K2.x>14.5&&K2.x<15.5){float jz=abs(fract((abs(n.x)>abs(n.z)?vMonde.z:vMonde.x)/.62)-.5);c=vec3(.25,.27,.285)*(.75+.35*fb(vMonde.xz*.4))*(1.-.3*smoothstep(.45,.49,jz)*d);if(K2.y>1.5&&K2.y<2.5)c=vec3(.42,.17,.09)*(.8+.4*gr(vMonde.xz*7.));}
else if(K2.x>10.5&&K2.x<15.5||K2.x>18.5){float ty=floor(K2.x+.5),fo=floor(K2.z+.5);vec2 di=normalize(n.xz+vec2(1e-4,0.));vec2 uv=n.y>.985?vMonde.xz:vec2(dot(vMonde.xz,vec2(-di.y,di.x)),vMonde.y/max(.25,sqrt(1.-n.y*n.y)));
if(ty>18.5){vec3 t_=ph(10.,uv*.42);c=(K2.y<150.?mix(vec3(.30,.115,.06),vec3(.34,.15,.09),K2.y/150.):vec3(.075,.08,.09))*t_*(.75+.5*fb(vMonde.xz*.3));if(fo<.5)c=vec3(.16,.165,.17);hb=t_.g*.04*d;hbk=1.;}
else if(ty>12.5){vec3 t_=ph(6.,uv*.8);c=vec3(.17,.165,.155)*t_*(.7+.6*fb(vMonde.xz*.6));hb=t_.g*.04;hbk=1.;}
else if(ty>11.5){c=fo==2.?vec3(.05,.16,.42)*(.9+.2*fb(vMonde.xz)):vec3(.72,.71,.68)*(.80+.25*fb(vMonde.xz*.4+K2.y));if(fo<1.5&&K2.y>205.)c=mix(c,vec3(.45,.36,.27),.7);}
else{vec3 t_=ph(10.,uv*.42);c=mix(vec3(.30,.155,.085),vec3(.34,.22,.14),K2.y/255.)*t_*(.7+.6*fb(vMonde.xz*.3));hb=t_.g*.04*d;hbk=1.;}
}else 
if(n.y>.9){float g=fb(vMonde.xz*.35+K2.y);c=mix(vec3(.16,.155,.15),mix(vec3(.42,.41,.39),vec3(.22,.12,.09),step(200.,K2.y)),step(110.,K2.y))*(.7+.6*g);}
else c*=.75+.3*step(.12,abs(fract(vMonde.y*1.6)-.5)*2.)*d+.15;diffuseColor.rgb=c;`;

// Paris : balcons filants, avec leur garde-corps
function balcons(t,ax,az,bx,bz,sol,H,c){const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<5)return;const gf=Math.min(4.3,H*.5),nf=Math.max(1,Math.floor((H-gf-.8)/3.15+.5)),fh=(H-gf-.8)/nf;if(nf<3)return;const nx=dz/l,nz=-dx/l,e=.62,m=.35,A=[ax+dx/l*m,az+dz/l*m],B=[bx-dx/l*m,bz-dz/l*m],L=l-2*m;
  for(const k of nf>3?[1,nf-1]:[1]){const y=sol+gf+k*fh,P=(q,o,h)=>[q[0]+nx*o,y+h,q[1]+nz*o];
    const f=(L4,N)=>{const w=t.tp.length/3;for(const p of L4){t.tp.push(...p);t.tn.push(...N);t.t1.push(...c);t.t2.push(10,0,0)}t.ti.push(w,w+2,w+1,w,w+3,w+2)};
    f([P(A,0,-.26),P(B,0,-.26),P(B,e,-.16),P(A,e,-.16)],[0,-1,0]);f([P(A,e,-.16),P(B,e,-.16),P(B,e,.02),P(A,e,.02)],[nx,0,nz]);f([P(A,e,.02),P(B,e,.02),P(B,0,.02),P(A,0,.02)],[0,.85,0]);
    for(const[p,q,w,N]of[[P(A,e-.04,.02),P(B,e-.04,.02),L,[nx,0,nz]],[P(A,0,.02),P(A,e-.04,.02),e,[-dx/l,0,-dz/l]],[P(B,e-.04,.02),P(B,0,.02),e,[dx/l,0,dz/l]]]){const b=t.gp.length/3;t.gp.push(...p,...q,q[0],q[1]+.98,q[2],p[0],p[1]+.98,p[2]);for(let i=0;i<4;i++)t.gn.push(...N);t.gq.push(0,0,w,0,w,.98,0,.98);t.gi.push(b,b+2,b+1,b,b+3,b+2)}}}
// Paris : comble brisé en zinc, lucarnes et souches de cheminée
function comble(t,R,an,sol,h0,H,c,mur,seed,dist,hm){let ok=null;const r=R[0],n=r.length/2,m=an[0][1]||0,ar=q=>{let s=0;for(let i=0;i<q.length;i+=2){const j=(i+2)%q.length;s+=q[i]*q[j+1]-q[j]*q[i+1]}return s};
  for(const e of[1.35,.8,.4,0]){const o=[];for(let i=0;i<n;i++){const h=(i+n-1)%n,j=(i+1)%n,d=(a,b)=>{const x=r[b*2]-r[a*2],z=r[b*2+1]-r[a*2+1],l=Math.hypot(x,z)||1;return[x/l,z/l]},[ux,uz]=d(h,i),[vx,vz]=d(i,j),e1=m&&m[h]>h0+1?0:e,e2=m&&m[i]>h0+1?0:e,cr=ux*vz-uz*vx;let X,Z;
      if(Math.abs(cr)<.12){const q=Math.max(e1,e2)*(e1&&e2?1:0);X=r[i*2]-vz*q;Z=r[i*2+1]+vx*q}else{const px=-uz*e1,pz=ux*e1,qx=-vz*e2,qz=vx*e2,k=((qx-px)*vz-(qz-pz)*vx)/cr;X=r[i*2]+px+ux*k;Z=r[i*2+1]+pz+uz*k;if(Math.hypot(X-r[i*2],Z-r[i*2+1])>4*e+.01)X=NaN}o.push(X,Z)}
    let bon=o.every(v=>v===v)&&ar(o)*ar(r)>0&&Math.abs(ar(o))>.25*Math.abs(ar(r));if(bon)for(let i=0;i<n;i++){const j=(i+1)%n;if((o[j*2]-o[i*2])*(r[j*2]-r[i*2])+(o[j*2+1]-o[i*2+1])*(r[j*2+1]-r[i*2+1])<-1e-6){bon=false;break}}if(bon||!e){ok=bon?o:[...r];break}}
  const zi=[60,64,68];
  R.forEach((q,a)=>{const o=a?q:ok,k=q.length/2;for(let i=0;i<k;i++){const j=(i+1)%k,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],l=Math.hypot(bx-ax,bz-az);if(l<.05)continue;const nx=(bz-az)/l,nz=-(bx-ax)/l,vo=an[a][1]?an[a][1][i]:0;if(vo>H-.6)continue;
    const po=Math.hypot(o[i*2]-ax,o[i*2+1]-az)+Math.hypot(o[j*2]-bx,o[j*2+1]-bz),mit=vo>h0+1||po<.05,b=t.p.length/3,N=mit?[nx,0,nz]:[nx*.92,.38,nz*.92];t.p.push(ax,sol+h0,az,bx,sol+h0,bz,o[j*2],sol+H,o[j*2+1],o[i*2],sol+H,o[i*2+1]);for(let w=0;w<4;w++){t.n.push(...N);t.k1.push(...(mit?[196,184,164]:zi));t.k2.push(15,seed,mit?2:0)}t.q.push(0,h0,l,H,l,h0,l,H,l,H,l,H,0,H,l,H);t.i.push(b,b+2,b+1,b,b+3,b+2);
    const ux=(bx-ax)/l,uz=(bz-az)/l;
    if(!mit&&dist<170&&l>3&&H-h0>2.1){const nb=Math.max(1,Math.floor(l/2.35+.5)),bw=l/nb;for(let w=0;w<nb;w++){const s=(w+.5)*bw,g=.52,A=[ax+ux*(s-g)-nx*.22,az+uz*(s-g)-nz*.22],B=[ax+ux*(s+g)-nx*.22,az+uz*(s+g)-nz*.22],y0=h0+.15,y1=h0+1.95,D=.95,A2=[A[0]-nx*D,A[1]-nz*D],B2=[B[0]-nx*D,B[1]-nz*D];
      lucarne(t,A,B,sol,y0,y1,nx,nz,seed);mur(B[0],B[1],B2[0],B2[1],y0,y1,0,0,15,zi);mur(A2[0],A2[1],A[0],A[1],y0,y1,0,0,15,zi);
      const f=t.tp.length/3;for(const[x,z,y]of[[A[0]+nx*.12-ux*.1,A[1]+nz*.12-uz*.1,y1],[B[0]+nx*.12+ux*.1,B[1]+nz*.12+uz*.1,y1],[B2[0]+ux*.1,B2[1]+uz*.1,y1+.12],[A2[0]-ux*.1,A2[1]-uz*.1,y1+.12]]){t.tp.push(x,sol+y,z);t.tn.push(0,1,0);t.t1.push(...zi);t.t2.push(15,0,0)}t.ti.push(f,f+1,f+2,f,f+2,f+3)}}
    // souche sur le mur mitoyen
    if(mit&&a===0&&dist<200&&l>7){for(const s of l>15?[l*.3,l*.72]:[l*.5]){const w=1.5,e=.28,C=(p,q)=>[ax+ux*(s+p)-nx*q,az+uz*(s+p)-nz*q],P=[C(-w,.02),C(w,.02),C(w,.02+2*e),C(-w,.02+2*e)],y=H+1.5;for(let i=0;i<4;i++){const A=P[i],B=P[(i+1)%4];mur(A[0],A[1],B[0],B[1],H-1,y,2,0,15,[206,192,168])}const f=t.tp.length/3;for(const p of P){t.tp.push(p[0],sol+y,p[1]);t.tn.push(0,1,0);t.t1.push(...zi);t.t2.push(15,0,0)}t.ti.push(f,f+1,f+2,f,f+2,f+3);
      if(dist<110)for(let g=0;g<5;g++){const M=C(-w+.35+g*.58,.3),r=.12,f=t.tp.length/3;for(let q=0;q<5;q++){const an=q*Math.PI/2;for(const h of[0,.5]){t.tp.push(M[0]+Math.cos(an)*r,sol+y+h,M[1]+Math.sin(an)*r);t.tn.push(Math.cos(an),0,Math.sin(an));t.t1.push(...zi);t.t2.push(15,2,0)}if(q<4)t.ti.push(f+q*2,f+q*2+1,f+q*2+3,f+q*2,f+q*2+3,f+q*2+2)}}}}}});
  const V=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new T.Vector2(q[i],q[i+1]));return o},pts=V(ok),tr=R.slice(1).map(V);let F=[];try{F=T.ShapeUtils.triangulateShape(pts,tr)}catch{}const all=[...pts,...tr.flat()],b=t.tp.length/3;for(const p of all){t.tp.push(p.x,sol+H,p.y);t.tn.push(0,1,0);t.t1.push(...zi);t.t2.push(15,0,0)}for(const[x,y,z]of F){const A=all[x],B=all[y],D=all[z];(B.x-A.x)*(D.y-A.y)-(B.y-A.y)*(D.x-A.x)<0?t.ti.push(b+x,b+y,b+z):t.ti.push(b+x,b+z,b+y)}}
function lucarne(t,A,B,sol,y0,y1,nx,nz,seed){const b=t.p.length/3,l=Math.hypot(B[0]-A[0],B[1]-A[1]);t.p.push(A[0],sol+y0,A[1],B[0],sol+y0,B[1],B[0],sol+y1,B[1],A[0],sol+y1,A[1]);for(let k=0;k<4;k++){t.n.push(nx,0,nz);t.k1.push(220,212,196);t.k2.push(15,seed,4)}t.q.push(0,y0,l,y1,l,y0,l,y1,l,y1,l,y1,0,y1,l,y1);t.i.push(b,b+2,b+1,b,b+3,b+2)}
export function immeubles(L,scene,lieu={}){
  const tuiles=new Map(),PAS=260,vol=[],murs=[];const tu=(x,z)=>{const k=Math.floor(x/PAS)+','+Math.floor(z/PAS);let t=tuiles.get(k);if(!t)tuiles.set(k,t={p:[],n:[],q:[],k1:[],k2:[],i:[],gp:[],gn:[],gq:[],gi:[],tp:[],tn:[],t1:[],t2:[],ti:[]});return t};
  for(const[st0,rgb,base,haut,mini,forme,rh,rd,dist,anneaux]of L){const nu=st0===9,st=nu?6:st0;
    const sol=base/10,H=haut/10,h0=mini/10,R=anneaux.map(a=>deplier(a[0],10)),r=R[0],n=r.length/2,seed=Math.abs(Math.round(r[0]*7.3+r[1]*3.1))%256,c=[rgb>>16,rgb>>8&255,rgb&255];
    if(!h0||h0<4)vol.push({r,top:sol+H});
    let cx=0,cz=0;for(let i=0;i<n;i++){cx+=r[i*2]/n;cz+=r[i*2+1]/n}const t=tu(cx,cz),hm=forme&&forme!==6?H-rh/10:H;
    const mur=(ax,az,bx,bz,v0,v1,fl,L0,s2=st,cc=c)=>{const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<.05||v1-v0<.05)return;const nx=dz/l,nz=-dx/l,b=t.p.length/3;t.p.push(ax,sol+v0,az,bx,sol+v0,bz,bx,sol+v1,bz,ax,sol+v1,az);for(let k=0;k<4;k++){t.n.push(nx,0,nz);t.k1.push(...cc);t.k2.push(s2,seed,fl)}if(fl<2&&dist<170&&s2!==9&&s2<20&&s2!==14&&s2!==15&&s2!==16&&!h0)murs.push([ax,az,bx,bz,sol,v0,v1,H,fl,s2,seed,cc]);t.q.push(0,v0,l,H,l,v0,l,H,l,v1,l,H,0,v1,l,H);t.i.push(b,b+2,b+1,b,b+3,b+2)};
    R.forEach((q,a)=>{const m=anneaux[a][1]||0,k=q.length/2;for(let i=0;i<k;i++){const j=(i+1)%k,ax=q[i*2],az=q[i*2+1],bx=q[j*2],bz=q[j*2+1],vo=m?m[i]:0;const v0=h0||-3;
      if(vo>=hm-1)continue;if(vo>3||nu){mur(ax,az,bx,bz,vo>3?Math.max(vo-1,v0):v0,hm,vo>3&&!nu&&hm-vo>13&&vo<hm*.62?0:2)}else mur(ax,az,bx,bz,v0,hm,a===0&&!h0&&(st<7||st===10||st>16)&&st!==5&&dist<260&&hm>4?1:0);
      if(st===10&&a===0&&!vo&&!h0&&dist<130&&hm>9)balcons(t,ax,az,bx,bz,sol,hm,c);
      // corniche saillante
      if(a===0&&!vo&&dist<150&&!forme&&!nu&&hm<130&&hm>9&&!(st===10&&h0>4)&&(st<2||st===5||st===6||st===7||st===10)){const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<2)continue;const nx=dz/l,nz=-dx/l;
        for(const[y0,y1,s]of hm>30?[[hm-1.1,hm+.5,.75],[4.75,5.15,.28]]:[[hm-.9,hm+.35,.55]]){const b=t.tp.length/3,e=s*.9,ux=dx/l*e,uz=dz/l*e,A=[ax-ux,az-uz],B=[bx+ux,bz+uz],P=[[...A,y0,0],[...B,y0,0],[...B,y0+(y1-y0)*.45,s],[...A,y0+(y1-y0)*.45,s],[...B,y1,s],[...A,y1,s],[...B,y1,-.3],[...A,y1,-.3]];
          for(const[f,N]of[[[0,1,2,3],[nx*.6,-.8,nz*.6]],[[3,2,4,5],[nx,0,nz]],[[5,4,6,7],[0,.85,0]]]){const w=t.tp.length/3;for(const k of f){const[x,z,y,o]=P[k];t.tp.push(x+nx*o,sol+y,z+nz*o);t.tn.push(...N);t.t1.push(...c);t.t2.push(st,0,0)}t.ti.push(w,w+2,w+1,w,w+3,w+2)}}}}});
    // toits
    const pt=(P,N,g=seed)=>{const b=t.tp.length/3;for(const[x,y,z]of P){t.tp.push(x,y,z);t.tn.push(...N);t.t1.push(...c);t.t2.push(st,g,forme)}return b};
    const tri=(a,b,d)=>{const u=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),w=new T.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]).cross(u);if(w.y<0){[b,d]=[d,b];w.negate()}w.normalize();const k=pt([a,b,d],[w.x,w.y,w.z]);t.ti.push(k,k+2,k+1)};
    const P2=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new T.Vector2(q[i],q[i+1]));return o};
    if(forme===6){const e=.55;for(let i=0;i<n;i++){const j=(i+1)%n,ax=r[i*2],az=r[i*2+1],bx=r[j*2],bz=r[j*2+1],l=Math.hypot(bx-ax,bz-az);if(l<.3)continue;const nx=(bz-az)/l,nz=-(bx-ax)/l,ox=-nx*e,oz=-nz*e;mur(bx+ox,bz+oz,ax+ox,az+oz,-1,H,2);const b=pt([[ax,sol+H,az],[bx,sol+H,bz],[bx+ox,sol+H,bz+oz],[ax+ox,sol+H,az+oz]],[0,1,0]);t.ti.push(b,b+1,b+2,b,b+2,b+3)}}
    if(forme===7){comble(t,R,anneaux,sol,h0,H,c,mur,seed,dist,hm);continue}
    if(!forme||forme===4||forme!==6&&h0>4){const pts=P2(r),tr=R.slice(1).map(P2);let F=[];try{F=T.ShapeUtils.triangulateShape(pts,tr)}catch{}const all=[...pts,...tr.flat()];
      let hy=()=>sol+hm;if(forme===4){const a=rd*Math.PI/180,dx=Math.sin(a),dz=-Math.cos(a);let m=1e9,M=-1e9;for(const p of pts){const s=p.x*dx+p.y*dz;m=Math.min(m,s);M=Math.max(M,s)}hy=p=>sol+H-rh/10*(p.x*dx+p.y*dz-m)/(M-m||1);
        for(let i=0;i<n;i++){const A=pts[i],B=pts[(i+1)%n],l=A.distanceTo(B),nx=(B.y-A.y)/l,nz=-(B.x-A.x)/l,b=t.p.length/3,a1=hy(A),b1=hy(B);t.p.push(A.x,sol+hm,A.y,B.x,sol+hm,B.y,B.x,b1,B.y,A.x,a1,A.y);for(let k=0;k<4;k++){t.n.push(nx,0,nz);t.k1.push(...c);t.k2.push(st,seed,0)}t.q.push(0,hm,l,H,l,hm,l,H,l,b1-sol,l,H,0,a1-sol,l,H);t.i.push(b,b+2,b+1,b,b+3,b+2)}}
      const b=pt(all.map(p=>[p.x,hy(p),p.y]),[0,1,0]);for(const[x,y,z]of F){const A=all[x],B=all[y],D=all[z],s=(B.x-A.x)*(D.y-A.y)-(B.y-A.y)*(D.x-A.x);s<0?t.ti.push(b+x,b+y,b+z):t.ti.push(b+x,b+z,b+y)}}
    if(forme===1||forme===2){const N=forme===2?5:1;for(let s=0;s<N;s++){const f=a=>forme===2?[Math.cos(a*Math.PI/2/N),Math.sin(a*Math.PI/2/N)]:[1-a,a],[k0,y0]=f(s),[k1,y1]=f(s+1),pq=(i,k,y)=>[cx+(r[i*2]-cx)*k,sol+hm+y*rh/10,cz+(r[i*2+1]-cz)*k];
      for(let i=0;i<n;i++){const j=(i+1)%n;tri(pq(i,k0,y0),pq(j,k0,y0),pq(j,k1,y1));if(k1>.01)tri(pq(i,k0,y0),pq(j,k1,y1),pq(i,k1,y1))}}}
    if(forme===3){let m=0,ux=1,uz=0;for(let i=0;i<n;i++){const j=(i+1)%n,dx=r[j*2]-r[i*2],dz=r[j*2+1]-r[i*2+1],l=Math.hypot(dx,dz);if(l>m){m=l;ux=dx/l;uz=dz/l}}let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(let i=0;i<n;i++){const a=r[i*2]*ux+r[i*2+1]*uz,b=-r[i*2]*uz+r[i*2+1]*ux;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
      const W=(a,b,y)=>[a*ux-b*uz,sol+hm+y,a*uz+b*ux],bm=(b0+b1)/2,y=rh/10;tri(W(a0,b0,0),W(a1,b0,0),W(a1,bm,y));tri(W(a0,b0,0),W(a1,bm,y),W(a0,bm,y));tri(W(a0,b1,0),W(a1,b1,0),W(a1,bm,y));tri(W(a0,b1,0),W(a1,bm,y),W(a0,bm,y));
      for(const a of[a0,a1]){const s=a===a0?-1:1,b=pt([W(a,b0,0),W(a,b1,0),W(a,bm,y)],[ux*s,0,uz*s]);t.ti.push(b,b+1,b+2,b,b+2,b+1)}}
  }
  const attr='attribute vec4 q;attribute vec3 k1;attribute vec3 k2;',vary='varying vec4 Q;varying vec3 K1;varying vec3 K2;';
  const LM=PRE.actif;const mf=mat({attr:attr+(LM?'attribute vec2 lm;':''),vary:vary+(LM?'varying vec2 Lm;':''),vs:'Q=q;K1=k1/255.;K2=k2;'+(LM?'Lm=lm;':''),fonc:VITRINE,fs:FACADE,sol:false,cle:'facade'}),mt=mat({attr:'attribute vec3 k1;attribute vec3 k2;',vary:'varying vec3 K1;varying vec3 K2;',vs:'K1=k1/255.;K2=k2;',fs:TOIT,sol:false,double:true,cle:'toit'});
  const mg=[...tuiles.values()].some(t=>t.gi.length)?mat({attr:'attribute vec2 u2;',vary:'varying vec2 U2;',vs:'U2=u2;',double:true,cle:'gardecorps',fs:'float px=max(fwidth(U2.x),fwidth(U2.y));float a=fract(U2.x*1.5)/1.5-.333,b=min(abs(fract(U2.x*9.)-.5)/9.,min(abs(U2.y-.95),abs(U2.y-.10)));b=min(b,abs(length(vec2(a,U2.y-.52))-.24));b=min(b,abs(length(vec2(a,U2.y-.52))-.12));if(b>max(.011,px*.42))discard;diffuseColor.rgb=vec3(.016,.017,.018);'}):null;
  let nt=0;for(const t of tuiles.values()){
    if(t.gi.length){const g=new T.BufferGeometry();g.setAttribute('position',ba(new Float32Array(t.gp),3));g.setAttribute('normal',ba(new Float32Array(t.gn),3));g.setAttribute('u2',ba(new Float32Array(t.gq),2));g.setIndex(ba(new Uint32Array(t.gi),1));const e=new T.Mesh(g,mg);e.matrixAutoUpdate=false;scene.add(e)}
    const g=new T.BufferGeometry();g.setAttribute('position',ba(new Float32Array(t.p),3));g.setAttribute('normal',ba(new Int8Array(t.n.map(v=>Math.round(v*127))),3,true));g.setAttribute('q',ba(new Float32Array(t.q),4));g.setAttribute('k1',ba(new Uint8Array(t.k1),3));g.setAttribute('k2',ba(new Uint8Array(t.k2),3));if(LM)g.setAttribute('lm',ba(lmFacades(g.attributes.position.array),2));g.setIndex(ba(new Uint32Array(t.i),1));
    const o=new T.BufferGeometry();o.setAttribute('position',ba(new Float32Array(t.tp),3));o.setAttribute('normal',ba(new Int8Array(t.tn.map(v=>Math.round(v*127))),3,true));o.setAttribute('k1',ba(new Uint8Array(t.t1),3));o.setAttribute('k2',ba(new Uint8Array(t.t2),3));o.setIndex(ba(new Uint32Array(t.ti),1));
    nt+=t.i.length/3+t.ti.length/3;for(const[a,m]of[[g,mf],[o,mt]]){if(!a.index.count)continue;const e=new T.Mesh(a,m);e.matrixAutoUpdate=false;scene.add(e)}}
  return{vol,nt,murs}}
