// Allures prêtes à l'emploi et ajustement à la pente
export const ALLURES=[['flanerie','Flânerie',3],['tranquille','Marche tranquille',4.2],['normale','Marche normale',5],['rapide','Marche rapide',6.5],['footing','Course tranquille',8],['course','Course',10],['soutenue','Course rapide',12.5],['perso','Personnelle',0]];
export const ADAPT={effort:'Effort constant',rando:'Randonneur',aucun:'Aucun'};
// coût énergétique de la marche et de la course selon la pente (Minetti et coll., 2002), ou vitesse de Tobler
const cout=(c,i)=>c.reduce((a,k)=>a*i+k,0),CM=[280.5,-58.7,-76.8,51.9,19.6,2.5],CC=[155.4,-30.4,-43.3,46.3,19.5,3.6];
export function facteur(pente,v,mode){if(mode==='aucun')return 1;const i=Math.max(-.45,Math.min(.45,pente/100));if(mode==='rando')return Math.max(.25,Math.exp(-3.5*(Math.abs(i+.05)-.05)));const c=v>=7.5?CC:CM;return Math.min(1.15,Math.max(.3,c[5]/cout(c,i)))}
// cycles de marche par seconde (deux pas) et balancement de la tête
export const cadence=v=>v>=7.5?1.3+.012*(v-7.5):Math.min(1.1,.55+.085*v);
export function balance(ph,v,force){const a=force/100,course=v>=7.5,c=Math.cos(ph*4*Math.PI),l=Math.sin(ph*2*Math.PI);return{y:a*(course?.055:.026)*c,x:a*(course?.018:.022)*l,r:a*.0045*l,i:a*.0035*c}}
