// Réglages fins de l'image : chaque curseur échange de la finesse contre de la fluidité.
// Un niveau choisi (légère, équilibrée, maximale) remplit les curseurs ; en bouger un passe à « Personnalisée ».
export const PRESETS={eco:{q_def:80,q_lum:0,q_omb:1,q_ref:0,q_lis:1,q_rel:0,q_veg:70,q_halo:0,q_net:40},
 eq:{q_def:100,q_lum:1,q_omb:2,q_ref:1,q_lis:2,q_rel:80,q_veg:100,q_halo:100,q_net:45},
 max:{q_def:100,q_lum:2,q_omb:3,q_ref:2,q_lis:2,q_rel:160,q_veg:120,q_halo:100,q_net:45}};
const L=(...n)=>v=>n[v],P=v=>v+'\u00a0%';
// clé, nom, précision, min, max, pas, texte de la valeur, coût (0 à 3), WebGPU seulement
export const CURSEURS=[
 ['q_def',"Définition de l'image",'',50,150,10,P,3],
 ['q_lum','Lumière indirecte','couleurs qui se renvoient entre les murs',0,3,1,L('aucune','contacts','complète','fine'),3],
 ['q_omb','Ombres du soleil','finesse et portée autour de vous',0,4,1,L('réduites','simples','nettes','fines','très fines'),2],
 ['q_ref','Reflets','flaques, sol mouillé et vitres',0,2,1,L('aucun','sol mouillé','sol et vitres'),2],
 ['q_lis','Lissage des contours','',0,2,1,L('aucun','simple','temporel'),1],
 ['q_rel','Relief des façades','encadrements, volets et devantures en volume',0,200,20,v=>v?'jusqu\u2019à '+v+' m':'aucun',1],
 ['q_veg','Feuillage','nombre de feuilles des arbres',40,160,10,P,2],
 ['q_halo','Halos et rayons du soleil','',0,200,20,P,1],
 ['q_net','Netteté','',0,100,5,P,0]];
export const CLES=CURSEURS.map(c=>c[0]),BORNES=Object.fromEntries(CURSEURS.map(c=>[c[0],[c[3],c[4]]]));
export const OMBRES=[[1024,26],[2048,34],[3072,42],[4096,50],[4096,38]];
export function dessinerCurseurs(ou,gpu){ou.append(...CURSEURS.map(([k,n,d,a,b,p,,c])=>{const s=document.createElement('span');s.append(n+'\u00a0: ',Object.assign(document.createElement('output'),{id:'o_'+k}));if(d||c>1){const q=document.createElement('small');q.textContent=[d,c>2?'pèse beaucoup sur la fluidité':''].filter(Boolean).join(', ');if(q.textContent)s.append(q)}const i=Object.assign(document.createElement('input'),{id:'r_'+k,type:'range',min:a,max:b,step:p}),l=document.createElement('label');l.append(s,i);l.hidden=!gpu&&k==='q_halo';return l}))}
