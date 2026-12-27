// Carnet du marcheur : passeport des lieux, grand voyage cumulé, carte du monde, morceau de balade selon le temps disponible
const R=Math.PI/180,dist=(a,b)=>{const u=Math.sin((b[0]-a[0])*R/2)**2+Math.cos(a[0]*R)*Math.cos(b[0]*R)*Math.sin((b[1]-a[1])*R/2)**2;return 12742*Math.asin(Math.sqrt(u))};
// distances à vol d'oiseau d'étape en étape
export const VOYAGES=[['var','La côte, de Sanary à Marseille',[['Sanary',43.118,5.801],['Bandol',43.136,5.753],['La Ciotat',43.175,5.605],['Cassis',43.214,5.539],['Marseille',43.296,5.37]]],
['rhone','De Paris à Sanary',[['Paris',48.857,2.352],['Fontainebleau',48.405,2.702],['Auxerre',47.798,3.573],['Beaune',47.026,4.84],['Lyon',45.764,4.836],['Valence',44.933,4.892],['Avignon',43.949,4.806],['Aix-en-Provence',43.53,5.447],['Sanary',43.118,5.801]]],
['rome','De Sanary à Rome par les Cinque Terre',[['Sanary',43.118,5.801],['Nice',43.703,7.266],['Gênes',44.405,8.934],['Cinque Terre',44.127,9.71],['Florence',43.77,11.256],['Sienne',43.319,11.331],['Orvieto',42.718,12.111],['Rome',41.9,12.5]]],
['europe','De Copenhague à Santorin',[['Copenhague',55.676,12.568],['Hambourg',53.551,9.994],['Cologne',50.938,6.96],['Bâle',47.56,7.589],['Zermatt',46.021,7.749],['Venise',45.44,12.316],['Rome',41.9,12.5],['Naples',40.852,14.268],['Bari',41.117,16.872],['Athènes',37.984,23.728],['Santorin',36.417,25.432]]]];
const jour=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
// recherche sans accents ni majuscules : tous les mots doivent se trouver dans le titre, la famille ou les lieux
export const simple=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/gi,'oe').replace(/[’'-]/g,' ').toLowerCase();
export const trouve=(q,...l)=>{const t=simple(l.join(' '));return simple(q).split(/\s+/).every(m=>t.includes(m))};
export const etapes=v=>{let s=0;return v[2].map((e,i,l)=>[e[0],s+=i?dist(l[i-1].slice(1),e.slice(1)):0,e[1],e[2]])};
// le plus beau morceau pour une longueur donnée : le départ qui fait passer devant le plus de lieux
export function morceau(t,L){const T=t.km*1000,S=t.ps||[0];if(L>=T*.97)return null;let m=null;for(const a of[0,...S]){const d=Math.max(0,Math.min(a-60,T-L)),l=S.map((s,i)=>i).filter(i=>S[i]>=d&&S[i]<=d+L);if(!m||l.length>m.l.length)m={d,l}}return{d:Math.round(m.d),lieux:m.l.map(i=>t.poi[i])}}
export function carnet({memo,TRAJETS}){const lire=(k,v)=>{try{return JSON.parse(memo(k)||'null')??v}catch{return v}};let P=lire('ny-passeport',{}),K=lire('ny-cumul',{m:0,v:'var',d:0}),nEcrit=0,T=lire('ny-finis',[]),V=lire('ny-favoris',[]);
 const garder=()=>memo('ny-cumul',JSON.stringify(K)),voyage=()=>VOYAGES.find(v=>v[0]===K.v)||VOYAGES[0];
 return{P,get K(){return K},voyage,get finis(){return T},
  // trajet terminé : date, temps passé en secondes, mètres, visite accélérée ou non
  fini(id,t,m,x){T.unshift({id,j:jour(),t:Math.round(t),m:Math.round(m),...(x?{x:1}:{})});T.length=Math.min(T.length,200);memo('ny-finis',JSON.stringify(T))},
  favori:id=>V.includes(id),get favoris(){return V.length},aimer(id){V=V.includes(id)?V.filter(v=>v!==id):[...V,id];memo('ny-favoris',JSON.stringify(V))},
  // un lieu approché à pied pendant la visite : vrai si c'est la première fois
  tampon(id,i){const l=P[id]??={};if(l[i])return false;l[i]=jour();memo('ny-passeport',JSON.stringify(P));return true},
  // mètres parcourus ; renvoie l'étape atteinte, s'il y en a une
  marche(m){const E=etapes(voyage()),a=(K.m-K.d)/1000;K.m+=m;const b=(K.m-K.d)/1000;nEcrit+=m;const e=E.findIndex((q,i)=>i&&q[1]>a&&q[1]<=b);if(nEcrit>50||e>0){nEcrit=0;garder()}return e>0?{nom:E[e][0],fin:e===E.length-1,suite:E[e+1]?.[0],voyage:voyage()[1]}:null},
  choisir(v){K.v=v;K.d=K.m;garder()},garder,
  avance(){const E=etapes(voyage()),k=Math.max(0,(K.m-K.d)/1000),i=E.findIndex(q=>q[1]>k),n=i<0?E.length-1:i;return{E,k,total:E.at(-1)[1],de:E[Math.max(0,n-1)],vers:E[n],reste:Math.max(0,E[n][1]-k),fini:i<0}},
  bilan(){let l=0,n=0;for(const t of TRAJETS){n+=t.poi.length;l+=Object.keys(P[t.id]||{}).length}return{lieux:l,sur:n,km:K.m/1000}}}}
// carte du monde ; les points trop serrés se regroupent, un toucher sur le groupe l'agrandit
export function carteMonde(hote,{TRAJETS,terres,ici,fait,choisir,el}){const plein=[-1700,-840,3500,1400];let vue=[...plein],sel=ici;const X=t=>t.ll[1]*10,Y=t=>-t.ll[0]*10;
 function tracer(){const W=hote.clientWidth||340,H=Math.round(W*.62),k=Math.max(vue[2]/W,vue[3]/H),v=[vue[0]+vue[2]/2-W*k/2,vue[1]+vue[3]/2-H*k/2,W*k,H*k],G=[];
  for(const t of TRAJETS){if(!t.ll)continue;const g=G.find(g=>Math.hypot(g.x-X(t),g.y-Y(t))<30*k);if(g){g.l.push(t);g.x=g.l.reduce((s,q)=>s+X(q),0)/g.l.length;g.y=g.l.reduce((s,q)=>s+Y(q),0)/g.l.length}else G.push({x:X(t),y:Y(t),l:[t]})}
  const s=el('s:svg',{viewBox:v.join(' '),width:W,height:H,role:'group','aria-label':'Carte du monde des balades'},el('s:rect',{x:v[0],y:v[1],width:v[2],height:v[3],fill:'#c4d9e4'}),el('s:path',{d:terres,fill:'#f1ede1',stroke:'#8d9a94','stroke-width':k*.7}));
  for(const g of G){const un=g.l.length===1,r=(un?9:14)*k,act=g.l.some(t=>t.id===sel),c=el('s:g',{role:'button',tabindex:0,'aria-label':un?g.l[0].t:`${g.l.length} balades : agrandir`,style:'cursor:pointer'},el('s:circle',{cx:g.x,cy:g.y,r:22*k,fill:'transparent'}),el('s:circle',{cx:g.x,cy:g.y,r,fill:act?'#f7b500':g.l.every(t=>fait(t))?'#00623f':'#16181b',stroke:'#fff','stroke-width':2.5*k}));
   if(!un)c.append(el('s:text',{x:g.x,y:g.y+6*k,'text-anchor':'middle','font-size':17*k,'font-weight':800,fill:act?'#16181b':'#fff',texte:g.l.length}));
   const f=()=>{if(un){sel=g.l[0].id;choisir([g.l[0]]);tracer();return}const x=g.l.map(X),y=g.l.map(Y),a=Math.min(...x),b=Math.min(...y),w=Math.max(...x)-a,h=Math.max(...y)-b;if(Math.max(w,h)<4){sel=g.l[0].id;choisir(g.l);tracer();return}const m=Math.max(w,h)*.35+4;vue=[a-m,b-m,w+2*m,h+2*m];tracer()};c.onclick=f;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}};s.append(c)}
  hote.replaceChildren(s);if(vue[2]<plein[2]){const b=el('button',{texte:'Voir le monde entier'});b.onclick=()=>{vue=[...plein];tracer()};hote.append(b)}}
 tracer();return tracer}
