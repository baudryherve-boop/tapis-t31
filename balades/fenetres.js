// Fenêtres déplaçables et redimensionnables : positions en parts d'écran, une disposition debout et une couchée
const T0={debout:{info:[.03,.02,.94,.085],allure:[.03,.732,.94,.05],plan:[.0276,.79,.29,.1],profil:[.34,.79,.63,.1],bts:[.03,.905,.94,.075]},couche:{info:[.015,.03,.45,.14],allure:[.69,.68,.295,.1],plan:[.015,.72,.15,.24],profil:[.179,.72,.5,.24],bts:[.69,.8,.295,.16]}},
C0={debout:{info:[.03,.02,.94,.075],allure:[.03,.61,.94,.05],vit:[.03,.67,.455,.115],inc:[.515,.67,.455,.115],profil:[.03,.8,.94,.1],bts:[.03,.915,.94,.065]},couche:{vit:[.015,.03,.2,.24],inc:[.785,.03,.2,.24],info:[.26,.03,.48,.14],allure:[.71,.71,.275,.1],profil:[.015,.76,.68,.21],bts:[.71,.83,.275,.14]}},
M0={debout:{info:[.03,.02,.6,.07],bts:[.03,.91,.94,.07]},couche:{info:[.015,.03,.35,.13],bts:[.6,.82,.385,.15]}};
export const MODELES={depart:T0,course:C0,mini:M0};
const MIN={info:[120,44],plan:[64,54],profil:[120,54],vit:[80,50],inc:[80,50],allure:[170,34],bts:[230,44]},cp=x=>JSON.parse(JSON.stringify(x)),borne=(v,a,b)=>Math.max(a,Math.min(b,v)),$=i=>document.getElementById(i);
export function fenetres({lire,garder,change}){
  let D=cp(T0),verrou=false,g=null,muet=0;try{const m=JSON.parse(lire()||'null');if(m?.D?.debout&&m.D.couche){D=m.D;verrou=!!m.verrou}}catch{}
  const sens=()=>innerWidth<innerHeight?'debout':'couche',F=k=>$('f_'+k),sauver=()=>garder(JSON.stringify({D,verrou}));
  const minis=k=>[Math.min(1,MIN[k][0]/innerWidth),Math.min(1,MIN[k][1]/innerHeight)];
  function placer(k){const p=D[sens()][k],d=F(k);d.hidden=!p;if(!p)return;const m=minis(k),w=borne(p[2],m[0],1),h=borne(p[3],m[1],1);d.style.width=w*100+'%';d.style.height=h*100+'%';d.style.left=borne(p[0],0,1-w)*100+'%';d.style.top=borne(p[1],0,1-h)*100+'%'}
  function tout(){for(const k in MIN)placer(k);document.body.classList.toggle('verrou',verrou);change()}
  const guides=l=>{document.querySelectorAll('.repere').forEach(e=>e.remove());for(const[v,p]of l){const e=document.createElement('div');e.className='repere';e.style.cssText=v?`left:${p*100}%;top:0;bottom:0;width:2px`:`top:${p*100}%;left:0;right:0;height:2px`;document.body.append(e)}};
  const fin=e=>{if(!g||e.pointerId!==g.id)return;const q=g;g=null;q.d.classList.remove('act');guides([]);if(q.act){muet=performance.now();sauver();change()}else if(q.t&&e.type==='pointerup'){q.u.style.pointerEvents='none';document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.click();q.u.style.pointerEvents=''}};
  for(const k in MIN){const d=F(k),u=document.createElement('u');d.append(u);
    d.addEventListener('pointerdown',e=>{if(verrou||g||e.target.type==='range')return;const p=D[sens()][k];if(!p)return;const r=d.getBoundingClientRect();g={d,k,u,t:e.target===u,x:e.clientX,y:e.clientY,id:e.pointerId,p:[r.left/innerWidth,r.top/innerHeight,r.width/innerWidth,r.height/innerHeight]}});
    addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id||g.d!==d)return;const W=innerWidth,H=innerHeight,dx=(e.clientX-g.x)/W,dy=(e.clientY-g.y)/H;if(!g.act){if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<(g.t?4:10))return;g.act=true;d.setPointerCapture(e.pointerId);d.classList.add('act')}
      let[x,y,w,h]=g.p;const m=minis(k),mg=[8/W,8/H],mx=8/W,my=8/H,G=[],A=Object.entries(D[sens()]).filter(a=>a[0]!==k).map(a=>a[1]),L=[mg[0],1-mg[0],...A.flatMap(a=>[a[0],a[0]+a[2],a[0]-mg[0],a[0]+a[2]+mg[0]])],T=[mg[1],1-mg[1],...A.flatMap(a=>[a[1],a[1]+a[3],a[1]-mg[1],a[1]+a[3]+mg[1]])],pres=(c,l,s)=>{let b=null;for(const p of l)if(Math.abs(p-c)<s&&(b===null||Math.abs(p-c)<Math.abs(b-c)))b=p;return b};
      if(g.t){const r=pres(x+w+dx,L,mx),b=pres(y+h+dy,T,my);w=borne((r??x+w+dx)-x,m[0],1-x);h=borne((b??y+h+dy)-y,m[1],1-y);if(r!==null)G.push([1,r]);if(b!==null)G.push([0,b])}
      else{x+=dx;y+=dy;let a=pres(x,L,mx),b=pres(x+w,L,mx);if(a!==null){x=a;G.push([1,a])}else if(b!==null){x=b-w;G.push([1,b])}a=pres(y,T,my);b=pres(y+h,T,my);if(a!==null){y=a;G.push([0,a])}else if(b!==null){y=b-h;G.push([0,b])}x=borne(x,0,1-w);y=borne(y,0,1-h)}
      D[sens()][k]=[x,y,w,h];placer(k);guides(G);change()});
    d.addEventListener('click',e=>{if(performance.now()-muet<350){e.stopPropagation();e.preventDefault()}},true);
    d.addEventListener('keydown',e=>{if(e.target!==d||verrou)return;const p=D[sens()][k],q={ArrowLeft:[-.02,0],ArrowRight:[.02,0],ArrowUp:[0,-.02],ArrowDown:[0,.02]}[e.key],m=minis(k);if(q){p[0]=borne(p[0]+q[0],0,1-p[2]);p[1]=borne(p[1]+q[1],0,1-p[3])}else if(e.key==='+'||e.key==='-'){const f=e.key==='+'?1.1:.9;p[2]=borne(p[2]*f,m[0],1-p[0]);p[3]=borne(p[3]*f,m[1],1-p[1])}else return;e.preventDefault();e.stopPropagation();placer(k);sauver();change()})}
  for(const t of['pointerup','pointercancel'])addEventListener(t,fin);addEventListener('resize',tout);
  return{tout,modele(n){D[sens()]=cp(MODELES[n][sens()]);tout();sauver()},get verrou(){return verrou},set verrou(v){verrou=v;tout();sauver()},get bouge(){return!!g?.act},get D(){return D}}}
