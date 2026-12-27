// Points de vue : yeux, épaule, face, ras du sol, drone, verticale, tour du monument, réalisation automatique ; la caméra glisse de l'un à l'autre
export const VUES=[['yeux','À hauteur des yeux'],['epaule','Par-dessus l’épaule'],['face','De face'],['ras','Au ras du sol'],['drone','Drone suiveur'],['zenith','À la verticale'],['orbite','Tour du monument'],['auto','Réalisation automatique']];
// enchaînement de la réalisation automatique : vue et durée en secondes ; on revient aux yeux entre deux plans
const FILM=[['yeux',16],['epaule',10],['yeux',14],['drone',11],['yeux',14],['ras',8],['yeux',14],['face',8],['yeux',14],['zenith',7]];
const ec=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),doux=u=>u*u*(3-2*u),TR=1.8;
export function vues({libre,sol,hauteur}){let act='yeux',de=null,k=1,L=0,plan=0,tPlan=0,tour=0,rec=1;const P={x:0,y:0,z:0,cap:0,inc:0};
  // recul freiné par les murs : la caméra ne traverse pas les façades
  const recul=(o,fx,fz,d,h)=>{let m=.6;for(let r=.6;r<=d;r+=.4){if(!libre(o.x+fx*r,o.z+fz*r,o.y))break;m=r}return m};
  function cible(v,o,cap,inc,dC,dI,lieu,dt){const F=[Math.sin(cap),-Math.cos(cap)],R=[Math.cos(cap),Math.sin(cap)],y=o.y;
    if(v==='epaule'||v==='ras'){const b=v==='ras',cote=b?.45:.75,q=recul(o,-F[0],-F[1],b?2.7:3.1);rec+=(q-rec)*Math.min(1,dt*4||1);const x=o.x-F[0]*rec+R[0]*cote,z=o.z-F[1]*rec+R[1]*cote;return{x,z,y:Math.max(sol(x,z,y),y-.6)+(b?.34:2.05),cap,inc:(b?.13:-.08)+dI}}
    if(v==='face'){const q=recul(o,F[0],F[1],3.7);rec+=(q-rec)*Math.min(1,dt*4||1);const x=o.x+F[0]*rec+R[0]*.5,z=o.z+F[1]*rec+R[1]*.5;return{x,z,y:Math.max(sol(x,z,y),y-.6)+1.62,cap:cap+Math.PI-.13,inc:-.06+dI}}
    if(v==='drone'){const x=o.x-F[0]*26,z=o.z-F[1]*26;return{x,z,y:Math.max(y+35.7,hauteur(x,z)+14),cap,inc:-.62+dI*.6}}
    if(v==='zenith'){return{x:o.x-F[0]*1.5,z:o.z-F[1]*1.5,y:y+24,cap,inc:-1.5}}
    if(v==='orbite'){tour+=dt*.13;const c=lieu||{x:o.x,z:o.z,y:y+1,r:9},r=Math.min(170,Math.max(9,c.r*1.25)),x=c.x+Math.sin(tour)*r,z=c.z-Math.cos(tour)*r,h=c.y+(lieu?Math.max(18,r*.42):5),yy=Math.max(h,hauteur(x,z)+6);return{x,z,y:yy,cap:tour+Math.PI+dC,inc:-Math.atan2(yy-c.y-(lieu?r*.16:0),r)+dI}}
    return{x:o.x,z:o.z,y:y+1.68,cap,inc}}
  return{get active(){return act},get loin(){return act!=='yeux'||k<1},
    choisir(v){if(v===act)return;de={...P};act=v;k=0;L=0;rec=1},
    // position de la caméra pour cette image
    poser(o,cap,inc,dC,dI,lieu,dt,voulue){if(voulue==='auto'){tPlan-=dt;if(tPlan<=0){plan=(plan+1)%FILM.length;tPlan=FILM[plan][1];this.choisir(FILM[plan][0]==='yeux'&&lieu&&lieu.pres?'orbite':FILM[plan][0])}}else this.choisir(voulue);
      const c=cible(act,o,cap,inc,dC,dI,lieu,dt);if(k<1){if(!L)L=Math.max(TR,Math.min(6,Math.hypot(c.x-de.x,c.y-de.y,c.z-de.z)/22));k=Math.min(1,k+dt/L);const u=doux(k);for(const n of['x','y','z','inc'])c[n]=de[n]+(c[n]-de[n])*u;c.cap=de.cap+ec(c.cap,de.cap)*u;if(k<1&&act!=='yeux'&&Math.abs(de.y-c.y)<6)c.y=Math.max(c.y,sol(c.x,c.z,o.y)+.3)}
      return Object.assign(P,c)},
    raz(){k=1;de=null;act='yeux';plan=0;tPlan=FILM[0][1]}}}
