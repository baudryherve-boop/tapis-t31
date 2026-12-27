// Heure du lieu, position du soleil, saison et affluence
const D=Math.PI/180,FUSEAU={cervin:'Europe/Zurich',canyon:'America/Phoenix',cap:'Africa/Johannesburg',machu:'America/Lima',santorin:'Europe/Athens',paris:'Europe/Paris',rome:'Europe/Rome',sanary:'Europe/Paris',sf:'America/Los_Angeles',sydney:'Australia/Sydney',vegas:'America/Los_Angeles',miami:'America/New_York',cph:'Europe/Copenhagen',sedona:'America/Phoenix',yosemite:'America/Los_Angeles',muraille:'Asia/Shanghai',petra:'Asia/Amman',islande:'Atlantic/Reykjavik',fjord:'Europe/Oslo',fitzroy:'America/Argentina/Rio_Gallegos',terre:'Europe/Rome',venise:'Europe/Rome',rio:'America/Sao_Paulo',iles:'Europe/Paris',foret:'Europe/Paris',cite:'Europe/Paris',planete:'Europe/Paris'};
export const fuseau=id=>FUSEAU[id]||'America/New_York';
// heure affichée à une horloge du lieu, rangée dans une date « UTC » pour des calculs simples
const mur=(t,tz)=>{const p={};for(const{type,value}of new Intl.DateTimeFormat('en-CA',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(t))p[type]=+value;return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)};
const instant=(m,tz)=>{let t=m;for(let i=0;i<3;i++)t+=m-mur(t,tz);return t};
// mode : lieu = heure actuelle sur place ; moi = la même heure que chez le visiteur ; date = choisie
export function moment(mode,choix,id,geo){const tz=fuseau(id);let t=Date.now();if(mode==='moi'){const n=new Date();t=instant(Date.UTC(n.getFullYear(),n.getMonth(),n.getDate(),n.getHours(),n.getMinutes()),tz)}else if(mode==='t')t=choix;else if(mode==='date'){const m=Date.parse(choix+':00Z');if(!isNaN(m))t=instant(m,tz)}
  const m=new Date(mur(t,tz)),lat=geo[2][0],lon=geo[3][0],h=m.getUTCHours()+m.getUTCMinutes()/60,we=[0,6].includes(m.getUTCDay());
  return{t,h,we,lat,...soleil(t,lat,lon),sais:saison(m,lat),texte:new Intl.DateTimeFormat('fr-FR',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}).format(m)}}
// formules de l'almanach astronomique, exactes à un centième de degré près ; azimut depuis le nord, vers l'est
export function soleil(t,lat,lon){const n=t/864e5-10957.5,L=280.46+.9856474*n,g=(357.528+.9856003*n)*D,l=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*D,e=(23.439-4e-7*n)*D,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),de=Math.asin(Math.sin(e)*Math.sin(l)),H=((18.697374558+24.06570982441908*n)*15+lon)*D-ra,p=lat*D;
  const ha=Math.asin(Math.sin(p)*Math.sin(de)+Math.cos(p)*Math.cos(de)*Math.cos(H)),az=Math.atan2(-Math.sin(H)*Math.cos(de),Math.sin(de)*Math.cos(p)-Math.cos(de)*Math.cos(H)*Math.sin(p));return{ha:ha/D,az:(az/D+360)%360}}
// lever et coucher du jour, à la minute près (null là où le soleil ne se couche pas)
export function journee(t,lat,lon){const m=t-(t%864e5)-lon/360*864e5;let a=null,b=null;for(let i=0;i<1440;i++){const u=m+i*6e4,h=soleil(u,lat,lon).ha;if(a===null&&h>-.8)a=u;if(h>-.8)b=u}return a===null||b-a<36e5?null:[a,b]}
function saison(m,lat){let j=(m.getUTCMonth()+(lat<0?6:0))%12*100+m.getUTCDate();return j<220||j>=1100?'hiver':j<510?'printemps':j<900?'ete':'automne'}
// affluence heure par heure, 1 = après-midi de semaine
const VS=[.22,.14,.10,.08,.12,.28,.6,.95,1.1,1,.95,.95,1,1,1,1.05,1.12,1.18,1.1,.9,.72,.6,.48,.34],VW=[.42,.32,.24,.16,.12,.15,.25,.35,.5,.65,.8,.9,.95,1,1,1,1,1,.98,.9,.8,.72,.65,.52],
 PS=[.10,.05,.03,.02,.03,.08,.25,.7,1.05,.85,.75,.85,1.15,1.15,.95,.95,1.05,1.3,1.25,.95,.7,.5,.34,.2],PW=[.22,.14,.08,.04,.03,.05,.1,.2,.4,.65,.9,1.1,1.2,1.3,1.35,1.35,1.25,1.15,1.05,.95,.8,.62,.48,.34],
 PN=[0,0,0,0,0,.03,.12,.35,.7,1,1.15,1.2,1.1,1,1,.95,.8,.55,.3,.12,.04,0,0,0];
const a=(L,h)=>{const i=Math.floor(h)%24,k=h%1;return L[i]*(1-k)+L[(i+1)%24]*k};
export function affluence(m,nature,mauvais){const p=nature?a(PN,m.h)*(m.we?1.3:.85)*(m.ha<-6?.1:1):a(m.we?PW:PS,m.h);return{voit:a(m.we?VW:VS,m.h),piet:p*(mauvais?.5:1)*(m.sais==='hiver'?.85:1)}}
