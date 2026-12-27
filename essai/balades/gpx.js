// Fabrication du GPX (trace, altitude, points d'intérêt) et enregistrement
const ech=t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// horaires : temps de passage cumulé tous les 10 m, en secondes, pauses comprises
export function horaire(P,LG,{mode,v,duree,pause},arrets){if(mode==='aucun')return null;const n=P.length-1,T=[0],v0=mode==='duree'?4:v;for(let i=0;i<n;i++){const ds=Math.min(10,LG-i*10),dz=P[i+1]-P[i];let t=ds/(v0/3.6);if(mode!=='allure'){const w=dz>0?dz/(300*v0/4)*3600:-dz/(500*v0/4)*3600;t=Math.max(t,w)+Math.min(t,w)/2}T.push(T[i]+t)}
  const A=arrets.filter(s=>s>40&&s<LG-40).sort((a,b)=>a-b),pa=pause*60;let k=1;if(mode==='duree')k=Math.max(60,duree*60-pa*A.length)/T[n];
  const sT=s=>{const u=Math.min(n-1e-6,s/10),i=Math.floor(u);return(T[i]+(T[i+1]-T[i])*(u-i))*k},total=sT(LG)+pa*A.length;
  return{total,marche:sT(LG),passage:s=>sT(s)+pa*A.filter(a=>a<s).length,position(t){let q=t;for(const a of A){const b=sT(a);if(q<=b)break;q=q<=b+pa?b:q-pa}q/=k;let a=0,b=n;while(b-a>1){const m=a+b>>1;T[m]<=q?a=m:b=m}return Math.min(LG,(a+Math.min(1,(q-T[a])/(T[b]-T[a]||1)))*10)}}}
export function gpx(C,LG,surP,altR,H=null,depart=null,pas=5){const[mx,mz,la,lo]=C.geo,ll=(x,z)=>{const u=(x-mx)/1000,v=(z-mz)/1000,b=[1,u,v,u*u,u*v,v*v],f=k=>b.reduce((s,q,i)=>s+q*k[i],0).toFixed(6);return[f(la),f(lo)]};
  const P=[],pt=(s,t)=>{const[a,b]=ll(...surP(s));P.push(`<trkpt lat="${a}" lon="${b}"><ele>${altR(s).toFixed(1)}</ele>${t===undefined?'':`<time>${new Date(+depart+t*1000).toISOString().replace(/\.\d+/,'')}</time>`}</trkpt>`)};
  if(H)for(let t=0;;t=Math.min(H.total,t+pas)){pt(t>=H.total?LG:H.position(t),t);if(t>=H.total)break}else for(let s=0;;s=Math.min(LG,s+8)){pt(s);if(s>=LG)break}
  return`<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Balades 3D" xmlns="http://www.topografix.com/GPX/1/1">
<metadata><name>${ech((C.wiki||'New York')+' : '+C.titre)}</name><desc>${ech(`${String(C.km).replace('.',',')} km à pied. Tracé et points d'intérêt © les contributeurs d'OpenStreetMap (ODbL), altitudes ${C.altsrc||'USGS'}.${H?' Horaires calculés.':''}`)}</desc></metadata>
${C.POI.map(([n,,,,a,b])=>`<wpt lat="${a}" lon="${b}"><name>${ech(n)}</name></wpt>`).join('\n')}
<trk><name>${ech(C.titre)}</name><trkseg>
${P.join('\n')}
</trkseg></trk></gpx>
`}
// archive ZIP sans compression, un seul fichier
export function zip(nom,texte){const e=new TextEncoder(),n=e.encode(nom),d=e.encode(texte);let c=~0;for(const b of d){c^=b;for(let k=0;k<8;k++)c=c>>>1^(c&1?0xEDB88320:0)}c=~c>>>0;
  const u=(...v)=>{const o=[];for(const[x,l]of v)for(let i=0;i<l;i++)o.push(x>>>8*i&255);return new Uint8Array(o)},j=new Date(),h=j.getHours()<<11|j.getMinutes()<<5|j.getSeconds()>>1,da=j.getFullYear()-1980<<9|j.getMonth()+1<<5|j.getDate(),com=[[20,2],[2048,2],[0,2],[h,2],[da,2],[c,4],[d.length,4],[d.length,4],[n.length,2],[0,2]];
  const l=u([0x04034b50,4],...com),ce=u([0x02014b50,4],[20,2],...com,[0,2],[0,2],[0,2],[0,4],[0,4]),f=u([0x06054b50,4],[0,2],[0,2],[1,2],[1,2],[ce.length+n.length,4],[l.length+n.length+d.length,4],[0,2]);
  const o=new Uint8Array(l.length+2*n.length+d.length+ce.length+f.length);let p=0;for(const a of[l,n,d,ce,n,f]){o.set(a,p);p+=a.length}return o}
let dl=null;const attente=window.claude?.use?window.claude.use('downloads').then(d=>dl=d).catch(()=>null):Promise.resolve(null);
export async function enregistrer(nom,texte){const d=dl||await Promise.race([attente,new Promise(r=>setTimeout(r,6000))]);
  if(!d){if(window.claude?.use)return"L'enregistrement n'est pas disponible ici. Utilisez « Copier le contenu », ou ouvrez la page dans un navigateur.";
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texte],{type:'application/gpx+xml'}));a.download=nom+'.gpx';a.click();return'Le fichier '+nom+'.gpx est enregistré.'}
  try{await d.save({filename:nom+'.zip',data:zip(nom+'.gpx',texte)});return`Le fichier ${nom}.zip est enregistré. Ouvrez-le pour en sortir ${nom}.gpx.`}
  catch(e){return e?.code==='declined'?"L'enregistrement a été annulé.":e?.code==='rate_limited'?'Une demande est déjà ouverte. Réessayez dans un instant.':"L'application ne peut pas enregistrer ce fichier. Utilisez « Copier le contenu », ou ouvrez la page dans un navigateur."}}
