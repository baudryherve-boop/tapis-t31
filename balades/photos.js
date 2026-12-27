// Photos des lieux, sous licence libre (fichier joint, ou adresse Wikimedia Commons si « s » est donné) : une vignette en coin à l'approche, avec le nom de son auteur
let P=null;
export async function chargerPhotos(){if(P)return P;try{const r=await fetch('data/photos/photos.json');P=r.ok?await r.json():{}}catch{P={}}return P}
export const photo=(id,i)=>P?.[id]?.[i]?{src:P[id][i].s||`data/photos/${id}_${i}.jpg`,auteur:P[id][i].a,licence:P[id][i].l,page:P[id][i].u,date:P[id][i].d}:null;
export const credit=p=>`Photo : ${p.auteur}, ${p.licence}, Wikimedia Commons`;
