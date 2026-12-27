// Séances fractionnées : suites de blocs [durée en secondes, facteur appliqué à l'allure choisie, nom]
const rep=(n,...b)=>Array.from({length:n},()=>b).flat();
export const SEANCES=[['aucune','Aucune',[]],
['douce','Réveil : 6 fois 1 min rapide, 2 min calmes',[[300,.9,'Échauffement'],...rep(6,[60,1.35,'Rapide'],[120,.9,'Calme']),[180,.8,'Retour au calme']]],
['trente','30/30 : 12 fois 30 s rapides, 30 s calmes',[[420,.9,'Échauffement'],...rep(12,[30,1.5,'Rapide'],[30,.85,'Calme']),[300,.8,'Retour au calme']]],
['pyramide','Pyramide : 1, 2, 3, 2 et 1 min rapides',[[300,.9,'Échauffement'],...[1,2,3,2,1].flatMap(m=>[[m*60,1.35,'Rapide'],[90,.85,'Calme']]),[240,.8,'Retour au calme']]],
['tempo','Tempo : 3 fois 5 min soutenues, 2 min calmes',[[360,.9,'Échauffement'],...rep(3,[300,1.2,'Soutenu'],[120,.85,'Calme']),[240,.8,'Retour au calme']]]];
export const dureeSeance=id=>(SEANCES.find(s=>s[0]===id)?.[2]||[]).reduce((s,b)=>s+b[0],0);
// déroulé : avance le temps, donne le bloc en cours et signale les changements
export function deroule(id,dire){const B=SEANCES.find(s=>s[0]===id)?.[2]||[];let i=-1,r=0,fini=!B.length;const mn=s=>s>=60?`${Math.floor(s/60)} min${s%60?' '+s%60:''}`:`${s} secondes`;
 return{get actif(){return!fini},get facteur(){return fini||i<0?1:B[i][1]},get texte(){return fini||i<0?'':`${B[i][2]}, ${Math.floor(r/60)}:${String(Math.max(0,Math.floor(r%60))).padStart(2,'0')}`},
  avance(dt){if(fini)return;r-=dt;if(r>0)return;i++;if(i>=B.length){fini=true;dire('Séance terminée. La balade continue à votre allure.');return}r=B[i][0];dire(`${B[i][2]} : ${mn(B[i][0])}.`)}}}
