/* Balades en plein écran : l'image occupe tout l'écran, les fenêtres se posent dessus.
   Elles se déplacent et s'agrandissent sur une grille aimantée, s'ajoutent, se retirent, et leur transparence se règle.
   Chaque personne garde trois dispositions, chacune avec une version par forme d'écran.
   X : ce que app.js prête à ce fichier (séance en cours, réglages, envoi à la vue 3D…). */
const PleinEcran = X => {
'use strict';
const {$, esc} = X, cp = x => JSON.parse(JSON.stringify(x)), borne = (v, a, b) => Math.max(a, Math.min(b, v)), nb = v => String(v).replace('.', ',');
const L = X.L, RACINE = document.documentElement, CORPS = document.body;

/* ---------- fenêtres et dispositions ---------- */
const GRILLE = {c:[24,25], p:[12,26], l:[28,13]}; // colonnes et lignes : c presque carré (tablette), p debout (téléphone), l couché (téléphone, télé)
const FNOM = {c:'tablette', p:'téléphone debout', l:'écran couché'};
// nom, taille minimale et taille à l'ajout, en cases
const FEN = {etape:['Étape en cours',[3,3],[5,6]], vit:['Vitesse',[2,1],[4,3]], inc:['Pente',[2,1],[4,3]], hr:['Cardio',[2,1],[4,3]], dist:['Distance',[2,1],[4,3]], temps:['Temps restant',[2,1],[4,3]], reste:['Distance restante',[2,1],[6,3]], profil:['Dénivelé du parcours',[5,1],[10,2]], tapis:['Vitesse et pente + / −',[4,2],[10,2]], cmd:['Commandes',[4,2],[10,2]], outils:['Outils',[3,2],[8,2]], plan:['Plan',[3,3],[5,5]], lieu:['Nom du lieu',[4,1],[7,2]], photo:['Photo du lieu',[3,3],[5,5]], kcal:['Calories',[2,1],[4,2]], dplus:['Dénivelé gravi',[2,1],[4,2]], allure:['Allure en min/km',[2,1],[4,2]], fant:['Écart avec le fantôme',[2,1],[4,2]], heure:['Heure',[2,1],[4,2]], mus:['Musique ou radio',[4,1],[7,2]]};
const FIXES = ['cmd','outils']; // jamais retirées : on doit toujours pouvoir arrêter le tapis et retrouver les réglages
const PRE = {
  chiffres:{n:'Gros chiffres',
    c:{vit:[0,0,5,2],temps:[8,0,8,5],hr:[16,0,8,5],inc:[0,17,6,3],dist:[18,17,6,3],profil:[0,20,24,2],cmd:[0,22,10,3],tapis:[10,22,6,3],outils:[16,22,8,3],plan:[0,2,5,5],lieu:[17,5,7,2],photo:[5,5,5,5],kcal:[13,5,4,2],dplus:[0,7,4,2],allure:[20,7,4,2],fant:[16,7,4,2],mus:[17,9,7,2],heure:[12,7,4,2],etape:[0,9,5,6]},
    p:{vit:[0,0,6,4],hr:[6,0,6,4],temps:[0,4,6,3],inc:[6,4,6,3],outils:[10,7,2,9],profil:[0,20,12,2],tapis:[0,22,12,2],cmd:[0,24,12,2]},
    l:{vit:[0,0,8,4],temps:[10,0,8,4],hr:[20,0,8,4],inc:[0,7,5,2],dist:[23,7,5,2],profil:[0,9,28,2],cmd:[0,11,12,2],tapis:[12,11,8,2],outils:[20,11,8,2]}},
  tableau:{n:'Tableau de bord',
    c:{etape:[0,0,6,8],vit:[19,0,5,3],inc:[19,3,5,3],outils:[21,6,3,8],hr:[0,18,5,3],dist:[19,18,5,3],profil:[0,21,24,2],tapis:[0,23,10,2],cmd:[10,23,14,2]},
    p:{etape:[0,0,5,6],vit:[8,0,4,3],inc:[8,3,4,3],outils:[10,6,2,9],hr:[0,17,4,3],dist:[8,17,4,3],profil:[0,20,12,2],tapis:[0,22,12,2],cmd:[0,24,12,2]},
    l:{etape:[0,0,5,5],outils:[15,0,9,2],vit:[24,0,4,2],inc:[24,2,4,2],dist:[24,4,4,2],hr:[0,6,5,3],profil:[0,9,28,2],tapis:[0,11,10,2],cmd:[10,11,18,2]}},
  cinema:{n:'Cinéma',
    c:{lieu:[0,0,8,2],outils:[16,0,8,2],profil:[0,22,24,1],cmd:[0,23,10,2],temps:[10,23,4,2],vit:[14,23,3,2],inc:[17,23,3,2],hr:[20,23,4,2]},
    p:{lieu:[0,0,6,2],outils:[6,0,6,2],profil:[0,21,12,1],vit:[0,22,3,2],inc:[3,22,3,2],temps:[6,22,3,2],hr:[9,22,3,2],cmd:[0,24,12,2]},
    l:{lieu:[0,0,8,2],outils:[19,0,9,2],profil:[0,10,28,1],cmd:[0,11,12,2],temps:[12,11,4,2],vit:[16,11,4,2],inc:[20,11,4,2],hr:[24,11,4,2]}},
  groupe:{n:'Regroupée',
    c:{outils:[0,0,10,2],etape:[18,0,6,7],vit:[18,7,6,3],inc:[18,10,6,3],hr:[18,13,6,3],dist:[18,16,6,3],tapis:[18,19,6,3],cmd:[18,22,6,3],plan:[0,20,5,5],profil:[5,23,13,2]},
    p:{outils:[10,0,2,9],etape:[0,14,5,6],plan:[8,14,4,4],profil:[5,18,7,2],vit:[0,20,3,2],inc:[3,20,3,2],hr:[6,20,3,2],dist:[9,20,3,2],tapis:[0,22,12,2],cmd:[0,24,12,2]},
    l:{outils:[0,0,9,2],etape:[21,0,7,4],vit:[21,4,4,2],inc:[25,4,3,2],hr:[21,6,4,2],dist:[25,6,3,2],tapis:[21,8,7,2],cmd:[21,10,7,3],plan:[0,9,4,4],profil:[4,11,17,2]}}};
const depart = () => ({a:0, op:85, verrou:false, d:['chiffres','tableau','cinema'].map(pre => ({n:PRE[pre].n, pre, D:{}, T:{}}))});
const P = () => { const s = X.S.settings; if (!s.pe || !Array.isArray(s.pe.d) || s.pe.d.length !== 3) s.pe = depart(); return s.pe; };
let fmt = 'c', barres = false, mod = false, on = null, volet = false, rub = 'Image', g = null, muet = 0, passe = [], tPh = 0, lieux = [], airs = [['lieu','Selon le lieu']], place = '', prevu = '';
const D = () => P().d[P().a], disp = () => D().D[fmt] || PRE[D().pre][fmt], propre = () => D().D[fmt] = D().D[fmt] || cp(disp());
const actif = () => !!$('#pez'), alpha = k => 1 - (D().T[fmt + k] ?? P().op)/100;

/* ---------- dessin ---------- */
const IC = {vue:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', son:'<path d="M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 0 1 0 8"/>', fen:'<rect x="3" y="4" width="8" height="7" rx="1"/><rect x="13" y="4" width="8" height="7" rx="1"/><rect x="3" y="13" width="18" height="7" rx="1"/>', reg:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', x:'<path d="M5 5l14 14M19 5L5 19"/>', plein:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', cadenas:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'};
IC.car = '<path d="M9 4 3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"/>'; IC.vue3 = '<path d="M12 3 4 7.500v9L12 21l8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>';
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const pst = q => `<i class="pst" data-l="${q}"></i>`; // pastille de connexion : tapis ou cardio
const metr = (n, id, u, id2) => `<small>${n}</small><strong><span id="${id}">–</span>${u ? `<i>${u}</i>` : ''}</strong>${id2 ? `<small class="s" id="${id2}"></small>` : ''}`;
const CONTENU = {
  etape: () => `<svg viewBox="0 0 220 220" class="ring" aria-hidden="true"><circle cx="110" cy="110" r="98" class="ring-bg"/><circle cx="110" cy="110" r="98" class="ring-fg" id="rfg" transform="rotate(-90 110 110)"/><circle r="11" id="rdot" cx="110" cy="12"/>
    <text x="110" y="74" text-anchor="middle" class="ring-sm" id="rstep"></text><text x="110" y="128" text-anchor="middle" class="ring-big" id="rrem"></text><text x="110" y="162" text-anchor="middle" class="ring-sm" id="rtot"></text></svg><small><b id="llabel"></b><br><span id="lnext"></span></small>`,
  vit: () => metr(pst('tapis') + 'Vitesse', 'mv', 'km/h', 'mvt'), inc: () => metr(pst('tapis') + 'Pente', 'mi', '%', 'mit'),
  hr: () => metr(pst('cardio') + 'Cardio', 'mh', 'bpm', 'mht') + '<span class="zonestrip"><i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i><i class="z5"></i><b id="mhz"></b></span>',
  dist: () => metr('Distance', 'md', 'km', 'pdist'), temps: () => metr('Temps restant', 'ptemps', '', 'parr'), reste: () => metr('Distance restante', 'preste', 'km', 'prestes'),
  kcal: () => metr('Calories', 'pkcal', 'kcal'), dplus: () => metr('Dénivelé gravi', 'pdp', 'm', 'pdps'), allure: () => metr('Allure', 'pall', 'min/km'),
  fant: () => metr('Fantôme', 'pfan', 's', 'pfans'), heure: () => metr('Heure', 'pheure', ''),
  lieu: () => '<strong id="plieu"></strong><small id="plieus"></small>', mus: () => '<small id="pmust"></small><strong id="pmus"></strong>',
  photo: () => '<img id="pph" alt="" hidden><small id="pphs">Photo des lieux</small>', plan: () => '', profil: () => profil(),
  tapis: () => `<div class="bt adj">${[['v-','− 0,5','km/h'],['v+','+ 0,5','km/h'],['i-','− 1','% pente'],['i+','+ 1','% pente']].map(x => `<button data-a="${x[0]}">${x[1]}<small>${x[2]}</small></button>`).join('')}</div>`,
  cmd: () => `<div class="bt"><button class="go" id="lplay"></button><button id="lskip">Suivante</button><button class="fin" id="lstop">Terminer</button><button id="lmic" class="micro" aria-pressed="false" aria-label="Commande vocale">${ic('mic')}</button></div>`,
  outils: () => `<div class="bt">${[['vue','Vue'], ...(X.wk() ? [['car','Carte']] : []),['son','Son'],['fen','Fenêtres'],['reg','Réglages'],['x','Quitter']].map(x => `<button data-o="${x[0]}">${ic(x[0])}<span>${x[1]}</span></button>`).join('')}</div>`};
/* profil complet, dessiné une fois ; seule la position change ensuite */
function profil(){
  const s = L.sess.gpx; if (!s) return `<svg class="sprof" id="sprof" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true">${X.ringBg()}</svg>`;
  const pts = s.pts, km = s.km || 1, es = pts.map(p => p[2]), a = Math.min(...es), b = Math.max(...es, a + 20), l = pts.map(p => `${(p[3]/km*1000).toFixed(1)},${(88 - (p[2] - a)/(b - a)*74).toFixed(1)}`).join(' ');
  const segs = L.sess.steps.filter(x => x.endKm != null).map(x => `<rect x="${x.startKm/km*1000}" width="${Math.max(1, (x.endKm - x.startKm)/km*1000)}" y="92" height="8" fill="var(--z${x.i >= 8 ? 4 : x.i >= 4 ? 3 : x.i > 0 ? 2 : 1})"/>`).join('');
  return `<svg class="g" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,100 ${l} 1000,100" fill="#4fc1c6" opacity=".35"/><polyline points="${l}" fill="none" stroke="#4fc1c6" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${segs}<rect id="pfait" height="100" width="0" fill="#f7e463" opacity=".22"/><path id="pgh" d="" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/><path id="pici" d="" stroke="#f7e463" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><small class="alt">${Math.round(b)} m</small>`;
}
function html(){
  return `<div class="live gfs pe" id="lfit"><div id="gmap" class="gmapfs"></div><div id="gcarte" class="gmapfs" hidden></div>
    <div class="pez" id="pez"><div class="gr"></div>${Object.keys(FEN).map(k => `<div class="pf k_${k}" data-k="${k}" role="group" aria-label="${FEN[k][0]}"${k === 'etape' ? ' id="lnow"' : ''} hidden><div class="b">${CONTENU[k]()}</div><button class="x" data-x="${k}" aria-label="Retirer la fenêtre ${FEN[k][0]}"></button><u></u></div>`).join('')}</div>
    <div hidden><span id="lstepn"></span><span id="mk"></span><button id="llock"></button><button id="lsteplist"></button><svg><g id="sdeck"></g></svg></div>
    <button id="gfollow" hidden>Recentrer la carte</button><figure id="pevue" hidden><img alt=""><figcaption></figcaption></figure>
    <aside id="peanec" aria-live="polite" hidden></aside><p class="gtxt" id="gtxt" role="status" hidden></p><small id="vheard" aria-live="polite"></small>
    <div id="pebar" hidden></div><section id="pepan" aria-label="Réglages de la balade" hidden></section>
    <div class="lock" id="lockov" hidden><div class="lockbox">${ic('cadenas')}<p>Écran verrouillé</p><button class="primary" id="lkplay"></button><button class="hold" id="lkopen"><i></i><span>Maintenir pour déverrouiller</span></button></div></div></div>`;
}
/* place chaque fenêtre selon la forme de l'écran, et prévient la vue 3D de l'endroit du plan */
function poser(){
  const z = $('#pez'); if (!z) return; const r = z.getBoundingClientRect(), q = r.width/(r.height || 1), f = q < .75 ? 'p' : q > 1.45 ? 'l' : 'c';
  if (f !== fmt) { fmt = f; on = null; passe = []; if (mod) barre(); }
  const l = disp(), [C, R] = GRILLE[fmt];
  z.querySelectorAll('.pf').forEach(d => { const k = d.dataset.k, p = l[k]; d.hidden = !p; if (!p) return;
    d.style.cssText = `left:${p[0]/C*100}%;top:${p[1]/R*100}%;width:${p[2]/C*100}%;height:${p[3]/R*100}%;--a:${alpha(k)}`;
    d.classList.toggle('on', mod && on === k); d.classList.toggle('sup', mod && Object.entries(l).some(([n, o]) => n !== k && p[0] < o[0] + o[2] && o[0] < p[0] + p[2] && p[1] < o[1] + o[3] && o[1] < p[1] + p[3])); if (mod) d.tabIndex = 0; else d.removeAttribute('tabindex'); });
  z.classList.toggle('ed', mod); z.style.setProperty('--gc', 100/C + '%'); z.style.setProperty('--gl', 100/R + '%'); plan();
}
function plan(){
  const d = document.querySelector('#pez .k_plan .b'), m = $('#gmap'); if (!d || !m) return; let p = null;
  if (disp().plan && !X.enCarte() && !fondPlan()) { const a = d.getBoundingClientRect(), b = m.getBoundingClientRect(); p = [a.left - b.left, a.top - b.top, a.width, a.height].map(Math.round).concat(alpha('plan')); }
  const j = JSON.stringify(p); if (j !== prevu && X.poste({plan:p})) prevu = j; planCarte();
}
/* fond du plan : celui choisi dans l'onglet « Carte ». Rien dans les mondes imaginaires, sans internet, ou si le plan dessiné est préféré : la vue 3D dessine alors son propre plan */
let planCle = '', planKo = 0;
const fondPlan = () => { const t = X.traj(); return t && X.WS().pfond !== 'dessin' && Date.now() - planKo > 60000 ? X.baseIci(t) : null; };
function planCarte(){
  const d = document.querySelector('#pez .k_plan .b'); if (!d) return; const fond = fondPlan(), t = disp().plan && (fond || X.enCarte()) && X.traj(), w = d.clientWidth, h = d.clientHeight;
  if (!t || !w) { if (planCle) { planCle = ''; d.innerHTML = ''; } return; }
  const o = X.WS(), p0 = t.pts[0], R = Math.PI/180, c0 = Math.cos(p0[0]*R), MM = 40075016.686*c0, my = a => Math.log(Math.tan(Math.PI/4 + a*R/2))/2/Math.PI, y0m = my(p0[0]), M = p => [(p[1] - p0[1])/360*MM, (y0m - my(p[0]))*MM], km = X.walkKm(), ici = M(X.eleAt(t.pts, km));
  const cle = [t.walk || t.rid, t.off || 0, w, h, o.plan, fond, lieux.length].join(), neuf = cle !== planCle;
  if (neuf) { planCle = cle; const l = t.pts.map(p => M(p).map(v => v.toFixed(1)).join()).join(' '), po = lieux.map(q => q[1]/1000 - (t.off || 0)).filter(k => k >= 0 && k <= t.km).map(k => M(X.eleAt(t.pts, k)));
    d.innerHTML = `${fond ? '<div class="fd"></div>' : ''}<svg class="g" viewBox="0 0 ${w} ${h}" aria-hidden="true"><g fill="none" stroke-linejoin="round" stroke-linecap="round"><polyline points="${l}" stroke="#0b1433" stroke-width="7" vector-effect="non-scaling-stroke"/><polyline points="${l}" stroke="#4fc1c6" stroke-width="4" vector-effect="non-scaling-stroke"/><polyline class="fait" stroke="#f7e463" stroke-width="4" vector-effect="non-scaling-stroke"/>${fond && t.walk ? po.map(q => { const v = `M${q[0].toFixed(1)} ${q[1].toFixed(1)}h.01`; return `<path d="${v}" stroke="#fff" stroke-width="10" vector-effect="non-scaling-stroke"/><path d="${v}" stroke="#00623f" stroke-width="7" vector-effect="non-scaling-stroke"/>`; }).join('') : ''}</g><path d="M0-10 6.300 6.600 0 3.400-6.300 6.600z" fill="#e8452c" stroke="#fff" stroke-width="2"/></svg>${fond ? `<em>${X.BASES[fond].a.replace(/ \(.*?\)/, '')}</em>` : ''}`; }
  const s = d.querySelector('svg'), G = s.children[0], F = d.querySelector('.fd'), a = M(X.eleAt(t.pts, Math.max(0, km - .02))), b = M(X.eleAt(t.pts, Math.min(t.km, km + .04)));
  let cap = Math.atan2(b[0] - a[0], a[1] - b[1])*180/Math.PI; if (!neuf && d.cap != null) cap = d.cap + ((cap - d.cap) % 360 + 540) % 360 - 180; d.cap = cap; // sans demi-tour brusque au passage du nord
  G.children[2].setAttribute('points', t.pts.filter(p => p[3] <= km).map(M).concat([ici]).map(q => q.map(v => v.toFixed(1)).join()).join(' '));
  let k, cx, cy, q, rot = 0, rm = cap;
  if (o.plan === 'entier') { const m = t.pts.map(M), xs = m.map(q => q[0]), ys = m.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); k = Math.min((w - 24)/(x1 - x0 || 1), (h - 24)/(y1 - y0 || 1)); q = [(x0 + x1)/2, (y0 + y1)/2]; cx = w/2; cy = h/2; }
  else { const T = o.plan === 'tourne'; k = w/o.zoom; q = ici; cx = w/2; cy = T ? h*.66 : h/2; if (T) { rot = -cap; rm = 0; } }
  const tr = `translate(${cx}px,${cy}px) rotate(${rot}deg) scale(${k}) translate(${-q[0]}px,${-q[1]}px)`;
  for (const e of [G, F, s.children[1]]) if (e) e.style.transition = neuf ? 'none' : '';
  G.style.transform = tr; s.children[1].style.transform = `translate(${cx + (ici[0] - q[0])*k}px,${cy + (ici[1] - q[1])*k}px) rotate(${rm}deg)`;
  if (F) { F.style.transform = tr; dalles(F, X.BASES[fond], {k, q, r:Math.hypot(w/2, Math.max(cy, h - cy))/k + 40, x0:(p0[1] + 180)/360, y0:.5 - y0m, MM}); }
}
/* images du fond autour du point q (mètres), dans un rayon r ; celles qui sortent sont retirées */
function dalles(F, b, {k, q, r, x0, y0, MM}){
  let z = Math.round(Math.log2(MM*k*Math.min(2, window.devicePixelRatio || 1)/256) + .2); z = Math.max(2, Math.min(b.mz, z));
  const n = 2**z, T = MM/n, X0 = x0*n, Y0 = y0*n, veut = new Set(), D = F.D = F.D || new Map();
  for (let i = Math.floor(X0 + (q[0] - r)/T); i <= X0 + (q[0] + r)/T; i++) for (let j = Math.max(0, Math.floor(Y0 + (q[1] - r)/T)); j <= Math.min(n - 1, Y0 + (q[1] + r)/T); j++) {
    const c = z + '/' + i + '/' + j; veut.add(c); if (D.has(c)) continue;
    const e = new Image(); e.alt = ''; e.draggable = false; e.style.cssText = `left:${(i - X0)*T}px;top:${(j - Y0)*T}px;width:${T*1.004}px;height:${T*1.004}px`;
    e.onload = () => { F.ok = 1; e.classList.add('la'); }; e.onerror = () => { e.remove(); F.ko = (F.ko || 0) + 1; if (!F.ok && F.ko >= 3 && F.isConnected) { planKo = Date.now(); plan(); } };
    e.src = b.u.replace('{z}', z).replace('{x}', ((i % n) + n) % n).replace('{y}', j); D.set(c, e); F.append(e); }
  for (const [c, e] of D) if (!veut.has(c) && (c.split('/')[0] === String(z) || [...veut].every(v => D.get(v).complete))) { e.remove(); D.delete(c); }
}
const txt = (id, t) => { const e = $('#' + id); if (e && e.textContent !== t) e.textContent = t; };
/* une fois par seconde, après drawLive */
function dessine(){
  if (!actif()) return; const v = X.curV(), G = L.sess.gpx, T = G || L.sess.decor, co = X.liens(), km = X.walkKm(), rem = X.totalRem(), o = X.WS(), gi = o.fant ? X.ghostInfo() : null, d = new Date(), hm = x => `${x.getHours()}:${String(x.getMinutes()).padStart(2, '0')}`;
  txt('mv', nb(v.toFixed(1))); txt('mvt', nb($('#mvt').textContent)); txt('mht', $('#mht').textContent.replace('zone visée', 'zone')); txt('lnext', nb($('#lnext').textContent)); txt('md', nb(L.dist.toFixed(2))); txt('pdist', `sur ${nb(X.r1(T.km))} km${L.saut > .005 ? `, ${nb(L.saut.toFixed(2))} passé` : ''}`);
  document.querySelectorAll('#pez .pst').forEach(e => { const ok = co[e.dataset.l], n = e.dataset.l === 'tapis' ? 'Tapis' : 'Cardio', f = e.closest('.pf'); if (e.dataset.ok === String(ok)) return; e.dataset.ok = ok; e.title = `${n} ${ok ? 'connecté' : 'non connecté'}`; f.classList.toggle('deco', !ok); f.setAttribute('aria-label', `${FEN[f.dataset.k][0]}, ${n.toLowerCase()} ${ok ? 'connecté' : 'non connecté, toucher pour connecter'}`); });
  const rs = X.resteKm(); txt('preste', nb(rs.km.toFixed(2))); txt('prestes', rs.jour != null ? `étape : ${nb(rs.jour.toFixed(2))} km` : rs.tot ? `sur ${nb(X.r1(rs.tot))} km` : 'pour la séance');
  txt('ptemps', X.fh(rem)); txt('parr', 'arrivée ' + hm(new Date(+d + rem*1000))); txt('pheure', hm(d)); txt('pkcal', String(Math.round(L.kcal))); txt('pdp', String(Math.round(L.elev || 0))); txt('pdps', G ? `sur ${G.dplus} m` : '');
  txt('pall', v > .5 ? X.fmin(3600/v) : '–'); txt('pfan', gi && gi.gapS != null ? (gi.gapS >= 0 ? '+' : '−') + Math.abs(gi.gapS) : '–'); txt('pfans', !o.fant ? 'désactivé' : L.saut ? 'étape passée' : !gi ? 'pas de record' : gi.gapS >= 0 ? 'vous êtes devant' : 'il est devant');
  const m = km*1000 + (G && G.off || 0)*1000, pres = lieux.find(l => Math.abs(l[1] - m) < 60), suiv = lieux.find(l => l[1] > m), k = nb((m/1000).toFixed(1));
  txt('plieu', pres ? pres[0] : suiv ? suiv[0] : T.name); txt('plieus', pres ? `vous y êtes, km ${k}` : suiv ? `dans ${suiv[1] - m > 950 ? nb(((suiv[1] - m)/1000).toFixed(1)) + ' km' : Math.max(10, Math.round((suiv[1] - m)/10)*10) + ' m'}` : `km ${k}`);
  const R = X.radioNom(); txt('pmust', R ? 'Radio en direct' : 'Musique'); txt('pmus', R || (!o.mus || !X.wk() ? 'Coupée' : o.air === 'lieu' ? 'Air de ce lieu' : (airs.find(a => a[0] === o.air) || airs[0])[1]));
  if (G && $('#pfait')) { const x = km/(G.km || 1)*1000; $('#pfait').setAttribute('width', x); $('#pici').setAttribute('d', `M${x} 0V100`); $('#pgh').setAttribute('d', gi ? `M${gi.km/(G.km || 1)*1000} 0V100` : ''); }
  plan();
}
/* anecdote sur le lieu : une carte au bas de l'écran, le temps de la lire */
let tAn = 0;
function anecdote(a){
  const d = $('#peanec'); if (!d) return; clearTimeout(tAn);
  d.innerHTML = `<small>${esc(a.genre)}</small><b>${esc(a.titre)}</b><p>${esc(a.texte)}</p><i>Source : ${esc(a.source)}</i><div class="li"><button data-n="autre">Une autre</button><button data-n="ferme">Fermer</button></div>`; d.hidden = false;
  tAn = setTimeout(() => d.hidden = true, borne(a.texte.length*110, 14000, 32000)); if (volet) pan();
}
function photo(p){
  const f = !!disp().photo, im = f ? $('#pph') : $('#pevue').querySelector('img'), leg = f ? $('#pphs') : $('#pevue').querySelector('figcaption'), sec = borne(+p.s || 7, 3, 30);
  const cache = () => { $('#pph') && ($('#pph').hidden = true); $('#pphs') && ($('#pphs').textContent = 'Photo des lieux'); $('#pevue') && ($('#pevue').hidden = true); const d = document.querySelector('.k_photo'); d && d.classList.remove('vue'); };
  clearTimeout(tPh); cache(); im.onload = () => { if (!im.isConnected) return; im.hidden = false; leg.innerHTML = `<b>${esc(p.nom)}</b><i>${esc(p.credit)}</i>`; if (f) document.querySelector('.k_photo').classList.add('vue'); else $('#pevue').hidden = false; clearTimeout(tPh); tPh = setTimeout(cache, sec*1000); };
  im.alt = p.nom; im.src = p.src;
}

/* ---------- plein écran ---------- */
function plein(v){ // v : cacher ou non les barres du téléphone, ou celles du navigateur
  if (window.t31Plein) return window.t31Plein(v);
  try { if (v && !document.fullscreenElement && RACINE.requestFullscreen) RACINE.requestFullscreen({navigationUI:'hide'}).catch(() => {}); else if (!v && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch(e) {}
}
function etat(){ // l'écran Séance d'une balade est affiché, ou non
  const a = actif() && L.on && (location.hash === '#live'), f = a && !barres, avant = CORPS.classList.contains('pe');
  CORPS.classList.toggle('pe', f); CORPS.classList.toggle('peb', a && barres); if (avant !== f) plein(f);
  if (!a) mod = volet = false;
  if (!L.on) { const v = $('#gmap iframe'); if (v) v.remove(); } // séance finie : la vue 3D ne doit plus rien calculer
  const b = document.querySelector('[data-o=x]'); if (b) b.innerHTML = barres ? ic('plein') + '<span>Plein écran</span>' : ic('x') + '<span>Quitter</span>';
}
const outils = () => { const b = document.querySelector('[data-o=car]'), c = X.enCarte(); if (b) b.innerHTML = ic(c ? 'vue3' : 'car') + `<span>${c ? 'Vue 3D' : 'Carte'}</span>`; };
function basculeBarres(){ barres = !barres; volet = mod = false; pan(); barre(); etat(); X.fitLive(); }

/* ---------- modification des fenêtres ---------- */
const memoriser = () => { passe.push(JSON.stringify(P())); if (passe.length > 30) passe.shift(); };
const garde = () => { X.save(); poser(); if (mod) barre(); };
function libre(w, h){ // première place libre en partant du haut, au plus près du centre
  const [C, R] = GRILLE[fmt], l = Object.values(disp()); let b = null;
  for (let y = 0; y <= R - h; y++) for (let x = 0; x <= C - w; x++) if (!l.some(o => x < o[0] + o[2] && o[0] < x + w && y < o[1] + o[3] && o[1] < y + h)) { const d = Math.hypot(x + w/2 - C/2, (y + h/2 - R/2)*.8); if (!b || d < b[2]) b = [x, y, d]; }
  return b ? [b[0], b[1], w, h] : null;
}
function bascule(k){
  if (FIXES.includes(k)) return; memoriser(); const l = propre();
  if (l[k]) { delete l[k]; if (on === k) on = null; }
  else { const [C, R] = GRILLE[fmt], m = FEN[k][1], t = FEN[k][2]; l[k] = libre(Math.min(t[0], C), t[1]) || libre(m[0], m[1]) || [Math.floor((C - m[0])/2), Math.floor((R - m[1])/2), m[0], m[1]]; on = k; }
  garde();
}
function redim(k, s){ if (!k || !disp()[k]) return; memoriser(); const p = propre()[k], [C, R] = GRILLE[fmt], m = FEN[k][1]; p[2] = borne(p[2] + s, m[0], C - p[0]); p[3] = borne(p[3] + s, m[1], R - p[1]); garde(); }
function modifier(v){ if (v && P().verrou) return X.toast('Les fenêtres sont verrouillées : voir Réglages, Fenêtres.'); mod = v; on = null; passe = []; volet = false; pan(); poser(); barre(true); }
function barre(neuve){
  const b = $('#pebar'); if (!b) return; b.hidden = !mod; if (!mod) return; const l = disp(), y = b.scrollTop;
  if (neuve) { b.style.left = b.style.top = ''; b.classList.remove('plie'); }
  b.innerHTML = `<div class="t" data-tire><b>Fenêtres, ${FNOM[fmt]}</b><button data-b="plie" aria-label="Replier ou déplier">${b.classList.contains('plie') ? '+' : '−'}</button><button data-b="fin" class="primary">Terminer</button></div>
    <div class="corps"><p>${on ? `<b>${FEN[on][0]}</b> choisie.` : 'Glissez une fenêtre pour la déplacer, tirez son coin jaune pour l\'agrandir. Touchez-la pour régler sa transparence.'}</p>
    ${on ? `<div class="li"><button data-b="moins">Plus petite</button><button data-b="plus">Plus grande</button>${FIXES.includes(on) ? '' : '<button data-b="ote">Retirer</button>'}</div><label>Transparence de cette fenêtre : <output>${D().T[fmt + on] ?? P().op} %</output><input type="range" min="0" max="100" step="5" data-t="une" value="${D().T[fmt + on] ?? P().op}"></label>` : ''}
    <label>Transparence de toutes les fenêtres : <output>${P().op} %</output><input type="range" min="0" max="100" step="5" data-t="tout" value="${P().op}"></label>
    <h4>Ajouter ou retirer</h4><div class="li">${Object.keys(FEN).filter(k => !FIXES.includes(k)).map(k => `<button data-f="${k}" aria-pressed="${!!l[k]}">${FEN[k][0]}</button>`).join('')}</div>
    ${choixDisp()}<h4>Repartir d'un modèle</h4><div class="li">${Object.entries(PRE).map(([k, p]) => `<button data-m="${k}" aria-pressed="${D().pre === k && !D().D[fmt]}">${p.n}</button>`).join('')}</div>
    <div class="li"><button data-b="annule" ${passe.length ? '' : 'disabled'}>Annuler le dernier geste</button></div></div>`;
  b.scrollTop = y;
}
const choixDisp = () => `<h4>Mes trois dispositions</h4><div class="li">${P().d.map((d, i) => `<button data-d="${i}" aria-pressed="${P().a === i}">${i + 1}. ${esc(d.n)}</button>`).join('')}</div>`;
function clicFen(d){ // boutons communs à la barre et au volet ; vrai si le bouton était pour nous
  if (d.d) { P().a = +d.d; on = null; passe = []; garde(); return true; }
  if (d.f) { bascule(d.f); return true; }
  if (d.m) { memoriser(); const x = D(); x.pre = d.m; x.n = PRE[d.m].n; x.D = {}; for (const k in x.T) delete x.T[k]; on = null; garde(); return true; }
  return false;
}
function transp(t, champ){
  const v = +t.value; t.closest('label').querySelector('output').textContent = v + ' %';
  if (champ === 'une') D().T[fmt + on] = v; else { P().op = v; P().d.forEach(x => x.T = {}); }
  document.querySelectorAll('#pez .pf').forEach(e => e.style.setProperty('--a', alpha(e.dataset.k))); plan();
}

/* ---------- volet des réglages ---------- */
// curseurs de qualité et leurs valeurs par niveau : une seule liste, celle du moteur
let FINS = {CURSEURS:[], PRESETS:{}}; import('./balades/qualite.js').then(m => { FINS = m; if (volet) pan(); }).catch(() => {});
const finDe = (o, k) => o.qual === 'perso' ? o[k] ?? FINS.PRESETS.max[k] : (FINS.PRESETS[o.qual] || FINS.PRESETS.eq)[k];
const PC = (a, b, s, u) => ({a, b, s, u}), AUTO = ['lieu','moi','date'], auto = o => AUTO.includes(o.amb);
const ALL = [[3,'Flânerie, 3 km/h'],[4.2,'Marche tranquille, 4,2 km/h'],[5,'Marche normale, 5 km/h'],[6.5,'Marche rapide, 6,5 km/h'],[8,'Course tranquille, 8 km/h'],[10,'Course, 10 km/h'],[12,'Course rapide, 12 km/h']];
const AMBS = [['jour','Après-midi'],['soir','Fin de journée'],['nuit','Nuit'],['pluie','Pluie'],['neige','Neige'],['lieu','Heure du lieu'],['moi','Mon heure'],['date','Autre date']];
// clé, rubrique, nom, genre (liste, true = case, PC = curseur, 'date', 'bouton'), précision, condition
const OPTS = [
 ['amb','Image','Heure et météo',AMBS], ['date','Image','Date et heure','date','à l\'horloge du lieu',o => o.amb === 'date'], ['meteo','Image','Météo réelle du lieu',true,'avec internet, au prochain départ',o => o.amb === 'lieu'], ['met','Image','Météo',[['clair','Dégagée'],['pluie','Pluie'],['neige','Neige']],'',o => auto(o) && !(o.meteo && o.amb === 'lieu')], ['jourv','Image','Le jour avance',[['non','Non'],['quatre','4 heures par heure de marche'],['trajet','De l\'aube au soir sur le trajet']],'',auto],
 ['sais','Image','Saison',[['automne','Automne'],['hiver','Hiver'],['printemps','Printemps'],['ete','Été']],'',o => !auto(o)], ['vue','Image','Vue',X.WVUES], ['fov','Image','','fov'], ['dvoit','Image','Voitures',PC(0,200,10,' %')], ['dpiet','Image','Passants',PC(0,200,10,' %')], ['faune','Image','Animaux',true],
 ['qual','Rendu 3D','Qualité de l\'image',[['auto','Automatique'],['max','Maximale'],['eq','Équilibrée'],['eco','Légère'], ['perso','Personnalisée']],'choisissez un niveau, ou réglez les curseurs'], ['fins','Rendu 3D','','fins'], ['essai','Rendu 3D','Régler selon l\'appareil','bouton','Essayer'], ['bat','Rendu 3D','Économie de batterie',true,'30 images par seconde'], ['ips','Rendu 3D','Afficher les images par seconde',true,'60 : très fluide, 30 : correct'],
 ['v','Marche','Allure',ALL,'c\'est la vitesse demandée au tapis',() => !!L.sess.gpx], ['vp','Marche','Allure personnelle',PC(2,12,.1,' km/h'),'',() => !!L.sess.gpx], ['adapt','Marche','Effet de la pente',[['effort','Effort constant'],['rando','Randonneur'],['aucun','Aucun']],'le tapis ralentit dans les montées, et s\'incline',() => !!L.sess.gpx], ['allure','Marche','','allure'],
 ['pas','Marche','Balancement du pas',PC(0,100,10,' %')], ['ralenti','Marche','Regarder les monuments',true,'la vue se tourne vers le lieu, le tapis garde sa vitesse'],
 ['trajets','Visite','Changer de trajet','bouton','Trajets'], ['survol','Visite','Survol au départ',true,'avant que le tapis ne démarre'], ['voix','Visite','Voix',true,'lieux et passages'], ['fant','Visite','Fantôme',true,'votre meilleur passage sur ce trajet'], ['seances','Visite','Séance fractionnée','bouton','Mes séances','vos séances Coach T31, la balade en décor'],
 ['photo','Visite','Photo des lieux',true,'avec internet'], ['photot','Visite','Durée de la photo',PC(3,20,1,' s')], ['photod','Visite','Elle apparaît avant',PC(50,400,25,' m')], ['but','Visite','Étape du jour',[[0,'Tout le trajet'],[1,'1 km'],[2,'2 km'],[3,'3 km'],[4,'4 km']],'au prochain départ ; au bout, le tapis ralentit puis s\'arrête'], ['gpx','Visite','GPX du trajet','bouton','Enregistrer'],
 ['an','Anecdotes','Raconter des anecdotes',true,'sur les lieux traversés, sans répétition'], ['anth','Anecdotes','Sujets',[['tout','Tous'],['hist','Histoire et culture'],['amus','Insolite et faits divers']]], ['anfreq','Anecdotes','Une toutes les',PC(1,15,1,' min')], ['anvoix','Anecdotes','Lire à voix haute',true,'si les annonces vocales sont activées dans l\'appli'], ['anecs','Anecdotes','','anecs'],
 ['bruit','Son','Bruits du lieu',true], ['vol','Son','Volume des bruits',PC(10,100,5,' %')], ['mus','Son','Musique',true,'composée par l\'appli'], ['air','Son','Air',() => airs], ['vmus','Son','Volume de la musique',PC(5,100,5,' %')], ['radio','Son','Radio en direct',() => X.radios(),'avec internet ; elle coupe la musique'], ['rvol','Son','Volume de la radio',PC(5,100,5,' %')],
 ['c_vue','Carte','Afficher',[['non','La vue 3D'],['oui','La carte']]], ['c_mode','Carte','Carte',[['3d','En relief'],['2d','À plat']]], ['c_relief','Carte','Relief',X.RELIEFS.map(v => [v, '×' + nb(v)]),'',() => X.GS().mode === '3d'], ['c_suivi','Carte','Suivi',[['dos','Derrière vous'],['nord','Nord en haut'],['libre','Carte libre']],'pincer ou incliner la carte règle aussi le suivi'], ['c_dist','Carte','Distance du suivi',PC(60,3000,20,' m'),'',() => X.GS().suivi !== 'libre'], ['c_angle','Carte','Angle du suivi',PC(0,80,5,'°'),'',() => X.GS().suivi !== 'libre' && X.GS().mode === '3d'],
 ['c_fin','Carte','Finesse des vues aériennes',X.FINESSES,'plus fine : plus d\'images à charger, moins fluide'], ['c_base','Carte','Fond de carte',Object.entries(X.BASES).map(([k, b]) => [k, b.n]),'aussi pour le petit plan ; hors de France, IGN est remplacé par OpenStreetMap ou Satellite Esri'], ['centre','Carte','Carte déplacée au doigt','bouton','Recentrer'],
 ['plan','Plan','Orientation',[['tourne','Tourne avec vous'],['nord','Nord en haut'],['entier','Trajet entier']]], ['pfond','Plan','Fond du plan',[['carte','Comme la carte'],['dessin','Plan dessiné']],'« Comme la carte » : le fond choisi dans l\'onglet « Carte », avec internet'], ['zoom','Plan','Largeur visible',PC(200,2000,100,' m')],
 ['fenetres','Fenêtres','','fenetres'], ['seance','Séance','','seance']], LIBRES = ['fant','radio','rvol','c_mode','c_relief','c_suivi','c_dist','c_angle','c_fin','c_base','centre','plan','pfond','zoom','fenetres','seance']; // réglages d'un parcours GPX importé, qui n'a pas de vue 3D
const opts = () => X.wk() ? OPTS : OPTS.filter(o => LIBRES.includes(o[0])), RUBS = () => [...new Set(opts().map(o => o[1]))];
const valeur = (o, k) => k === 'c_vue' ? (X.enCarte() ? 'oui' : 'non') : k.startsWith('c_') ? X.GS()[k.slice(2)] : o[k];
const champ = o => o.fov || ($('#lfit').clientWidth < $('#lfit').clientHeight ? 74 : 62); // sans réglage, la vue 3D choisit selon la forme de l'écran
const VERSVUE = ['amb','date','met','jourv','sais','vue','dvoit','dpiet','faune','fov','qual','ips','bat','pas','ralenti','photo','photot','photod','vol','air','vmus','plan','zoom']; // appliqués tout de suite dans la vue 3D
function pan(){
  const d = $('#pepan'); if (!d) return; d.hidden = !volet; if (!volet) return; const RUB = RUBS(); if (!RUB.includes(rub)) rub = RUB[0]; const o = X.WS(), y = d.dataset.r === rub ? d.scrollTop : 0; d.dataset.r = rub;
  const ligne = ([k, , n, t, aide, si]) => { if (si && typeof si === 'function' && !si(o)) return ''; const lab = x => `<span>${x}${aide && t !== 'bouton' ? `<small>${aide}</small>` : ''}</span>`;
    if (t === 'fenetres') return `<label><span>Verrouiller<small>rien ne peut être déplacé</small></span><input type="checkbox" data-r="verrou" ${P().verrou ? 'checked' : ''}></label><label><span>Transparence : <output>${P().op} %</output></span><input type="range" min="0" max="100" step="5" data-t="tout" value="${P().op}"></label>${choixDisp()}<div class="li" style="margin-top:12px"><button data-b="modifier" class="primary">Modifier les fenêtres</button></div>`;
    if (t === 'fov') return `<label><span>Champ de vision : <output>${champ(o)}°</output><small>petit : effet de zoom ; grand : vue large ; au-delà de 100°, image courbe comme un objectif très grand angle, plus lourde à calculer</small></span><input type="range" min="40" max="200" step="5" data-r="fov" value="${champ(o)}"></label>${o.fov ? '<div class="li"><button data-b="fov0">Champ de vision d\'origine</button></div>' : ''}`;
    if (t === 'anecs') { X.anecCompte().then(([a, b]) => { const e = $('#ancpt'); if (e) e.textContent = b ? `${a} racontée${a > 1 ? 's' : ''} sur ${b} pour ce trajet.` : 'Pas d\'anecdote ici : ce monde est imaginaire.'; }); return '<p id="ancpt"></p><div class="li"><button data-b="anmaint" class="primary">En raconter une maintenant</button><button data-b="anoubli">Tout reprendre du début</button></div>'; }
    if (t === 'seance') return '<div class="li col"><button data-b="lient">' + (X.liens().tapis ? 'Tapis connecté' : 'Connecter le tapis') + '</button><button data-b="lienc">' + (X.liens().cardio ? 'Cardio connecté' : 'Connecter le cardio') + '</button><button data-b="etapes">Voir les étapes</button><button data-b="verrouiller">Verrouiller l\'écran</button><button data-b="vocales">Commandes vocales</button>' + (L.sess.gpx ? '' : '<button data-b="classique">Écran classique, sans balade</button>') + '</div>';
    if (t === 'fins') return '<h4>Plus fluide à gauche, plus beau à droite</h4>' + FINS.CURSEURS.map(([c, nom, info, a, b, s, dit, cout]) => { const v = finDe(o, c), q = [info, cout > 2 ? 'pèse beaucoup sur la fluidité' : ''].filter(Boolean).join(', ');
      return `<label><span>${nom} : <output>${dit(v)}</output>${q ? `<small>${q}</small>` : ''}</span><input type="range" min="${a}" max="${b}" step="${s}" data-r="${c}" value="${v}"></label>`; }).join('');
    if (t === 'allure') return L.sess.gpx ? `<div class="li"><button data-b="allure" class="primary" ${X.allureVoulue() ? '' : 'disabled'}>Appliquer au tapis</button></div>` : '<p>La séance choisie garde ses vitesses et ses pentes. La balade n\'est que le décor.</p>';
    if (t === 'bouton') return `<div class="ligne"><span>${n}${si && typeof si === 'string' ? `<small>${si}</small>` : ''}</span><button data-b="${k}">${aide}</button></div>`;
    if (t === true) return `<label>${lab(n)}<input type="checkbox" data-r="${k}" ${o[k] ? 'checked' : ''}></label>`;
    if (t === 'date') return `<label>${lab(n)}<input type="datetime-local" data-r="date" value="${esc(o.date)}"></label>`;
    if (t.u) { const v = k === 'vp' ? o.v : k === 'vol' ? Math.round(o.vol*100) : k.startsWith('c_') ? valeur(o, k) : o[k]; return `<label><span>${n} : <output>${nb(v)}${t.u}</output></span><input type="range" min="${t.a}" max="${t.b}" step="${t.s}" data-r="${k}" value="${v}"></label>`; }
    const l = (typeof t === 'function' ? t() : t).slice(), v = valeur(o, k); if (k === 'v' && !l.some(x => x[0] === v)) l.push([v, `Personnelle, ${nb(v)} km/h`]);
    return `<label>${lab(n)}<select data-r="${k}">${l.map(x => `<option value="${esc(x[0])}" ${String(x[0]) === String(v) ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select></label>`; };
  d.innerHTML = `<div class="t"><b>Réglages <small>version ${X.VERSION}</small></b><button data-b="ferme">Fermer</button></div><div class="cats">${RUB.map(r => `<button data-rub="${r}" aria-pressed="${r === rub}">${r}</button>`).join('')}</div><div class="corps">${(rub === 'Image' || rub === 'Rendu 3D') && X.enCarte() ? '<p>La carte est affichée : ces réglages se verront sur la vue 3D.</p>' : ''}${opts().filter(o_ => o_[1] === rub).map(ligne).join('')}${rub === 'Image' && place ? `<p>${esc(place)}</p>` : ''}</div>`;
  d.scrollTop = y;
}
function ouvre(r){ mod = false; barre(); volet = true; rub = r; poser(); pan(); }
function ferme(){ volet = false; pan(); }
function regle(t){ // un réglage du volet vient de changer
  const k = t.dataset.r, o = X.WS(), v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
  if (k === 'c_vue') { X.carte(v === 'oui'); outils(); return; } if (k.startsWith('c_')) { X.carteRegle(k.slice(2), v); return pan(); }
  if (k === 'verrou') { P().verrou = v; return X.save(); }
  if (k.startsWith('q_')) { for (const c of FINS.CURSEURS) o[c[0]] = finDe(o, c[0]); o.qual = 'perso'; o[k] = v; X.save(); X.poste({opt:X.options()}); return; } // toucher un curseur passe la qualité à « Personnalisée »
  if (k === 'qual' && v === 'perso') for (const c of FINS.CURSEURS) o[c[0]] = finDe(o, c[0]);
  if (k === 'vp') o.v = v; else if (k === 'v' || k === 'but') o[k] = +v; else if (k === 'vol') o.vol = v/100; else o[k] = v;
  if (k === 'amb' && v === 'date' && !o.date) o.date = new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0, 16);
  X.save(); if (VERSVUE.includes(k)) X.poste({opt:X.options()}); if (k === 'radio') X.radio(v); if (k === 'rvol') X.radioVol(); if (k === 'bruit' || k === 'mus' || k === 'fant') X.pousse();
  if ((k === 'v' || k === 'vp' || k === 'adapt') && !L.elapsed) X.reallure(); if (k === 'photo' && !v) $('#pevue').hidden = true; dessine();
}
function bouton(b){
  const non = () => { if (L.running) { X.toast('Mettez d\'abord en pause.'); return true; } if (L.elapsed >= 60) { X.toast('Terminez d\'abord la séance.'); return true; } return false; };
  if (b === 'ferme') ferme(); else if (b === 'fin') modifier(false); else if (b === 'modifier') modifier(true);
  else if (b === 'plie') { $('#pebar').classList.toggle('plie'); barre(); } else if (b === 'moins') redim(on, -1); else if (b === 'plus') redim(on, 1); else if (b === 'ote') bascule(on);
  else if (b === 'annule') { const p = passe.pop(); if (p) { X.S.settings.pe = JSON.parse(p); on = null; garde(); } }
  else if (b === 'etapes') $('#lsteplist').click(); else if (b === 'verrouiller') { ferme(); $('#llock').click(); } else if (b === 'vocales') X.voiceHelp();
  else if (b === 'classique') { volet = false; X.ecranClassique(); } else if (b === 'centre') X.recentre(); else if (b === 'fov0') { X.WS().fov = 0; X.save(); X.poste({opt:X.options()}); pan(); } else if (b === 'lient' || b === 'lienc') { if (!X.liens()[b === 'lient' ? 'tapis' : 'cardio']) X.connecte(b === 'lient' ? 'tapis' : 'cardio'); } else if (b === 'allure') { X.reallure(); X.toast('Nouvelle allure envoyée au tapis.'); pan(); }
  else if (b === 'essai') { X.toast('Réglage de l\'image, dix secondes au plus.'); X.WS().qual = 'auto'; X.save(); ferme(); X.poste({essai:1}); }
  else if (b === 'anmaint') X.anecdote(true); else if (b === 'anoubli') { X.anecOublie(); pan(); }
  else if (b === 'gpx') X.gpx(); else if (b === 'trajets') { if (!non()) X.abandon('balades'); } else if (b === 'seances') { if (!non()) X.abandon('live'); }
}

/* ---------- gestes ---------- */
function monte(){ // appelé après chaque affichage de l'écran
  const z = $('#pez'), b = $('#pebar'), E = $('#lfit'), d = $('#pepan'); prevu = ''; g = null; on = null; mod = volet = false; passe = []; lieux = []; place = '';
  $('#gfollow').onclick = X.recentre; planCle = '';
  z.addEventListener('click', e => { if (performance.now() < muet) return e.stopPropagation(); const x = e.target.closest('.x'); if (x) return bascule(x.dataset.x); if (mod) return;
    const o = e.target.closest('[data-o]'); if (o) { const k = o.dataset.o; if (k === 'vue') X.vue(); else if (k === 'car') { X.carte(); outils(); } else if (k === 'son') ouvre('Son'); else if (k === 'fen') modifier(true); else if (k === 'reg') ouvre(['Son','Fenêtres'].includes(rub) ? 'Image' : rub); else basculeBarres(); return; }
    const q = e.target.closest('.pf.deco'); if (q) { X.connecte(q.querySelector('.pst').dataset.l); return; }
    const f = e.target.closest('.k_etape,.k_mus'); if (f) { if (f.dataset.k === 'mus') ouvre('Son'); else $('#lsteplist').click(); } }, true);
  z.addEventListener('pointerdown', e => { if (!mod || g || e.target.closest('.x')) return; const f = e.target.closest('.pf'); if (!f) { on = null; poser(); barre(); return; } e.preventDefault();
    const k = f.dataset.k; on = k; poser(); g = {k, id:e.pointerId, t:e.target.tagName === 'U', x:e.clientX, y:e.clientY, p:disp()[k].slice(), z:z.getBoundingClientRect(), act:false}; z.setPointerCapture(e.pointerId); });
  z.addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; const [C, R] = GRILLE[fmt], dx = (e.clientX - g.x)/g.z.width*C, dy = (e.clientY - g.y)/g.z.height*R;
    if (!g.act) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return; g.act = true; memoriser(); z.classList.add('glisse'); }
    const l = propre(), p = l[g.k], m = FEN[g.k][1], q = g.p;
    if (g.t) { p[2] = borne(Math.round(q[2] + dx), m[0], C - p[0]); p[3] = borne(Math.round(q[3] + dy), m[1], R - p[1]); } else { p[0] = borne(Math.round(q[0] + dx), 0, C - p[2]); p[1] = borne(Math.round(q[1] + dy), 0, R - p[3]); }
    poser(); z.querySelectorAll('.rep').forEach(x => x.remove()); const o = Object.entries(l).filter(x => x[0] !== g.k).map(x => x[1]);
    for (const [i, n] of [[0, C], [1, R]]) for (const v of [p[i], p[i] + p[i + 2]]) if (o.some(a => a[i] === v || a[i] + a[i + 2] === v)) { const r = document.createElement('div'); r.className = 'rep'; r.style.cssText = i ? `top:calc(${v/n*100}% - 1px);left:0;right:0;height:2px` : `left:calc(${v/n*100}% - 1px);top:0;bottom:0;width:2px`; z.append(r); } });
  for (const t of ['pointerup','pointercancel']) z.addEventListener(t, e => { if (!g || e.pointerId !== g.id) return; const a = g.act; g = null; z.classList.remove('glisse'); z.querySelectorAll('.rep').forEach(x => x.remove()); if (a) { muet = performance.now() + 300; X.save(); } poser(); barre(); });
  z.addEventListener('keydown', e => { const k = e.target.dataset && e.target.dataset.k; if (!mod || !k) return; const q = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key];
    if (q) { memoriser(); const p = propre()[k], [C, R] = GRILLE[fmt]; p[0] = borne(p[0] + q[0], 0, C - p[2]); p[1] = borne(p[1] + q[1], 0, R - p[3]); on = k; garde(); } else if (e.key === '+' || e.key === '-') { on = k; redim(k, e.key === '+' ? 1 : -1); } else if (e.key === 'Delete') bascule(k); else return; e.preventDefault(); });
  let tire = null; // la barre de modification se déplace par son titre
  b.addEventListener('pointerdown', e => { if (!e.target.closest('[data-tire]') || e.target.closest('button')) return; const r = b.getBoundingClientRect(), q = E.getBoundingClientRect(); tire = {x:e.clientX - r.left, y:e.clientY - r.top, q}; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => { if (!tire) return; b.style.left = borne(e.clientX - tire.x - tire.q.left + b.offsetWidth/2, b.offsetWidth/2, tire.q.width - b.offsetWidth/2) + 'px'; b.style.top = borne(e.clientY - tire.y - tire.q.top, 0, tire.q.height - 60) + 'px'; });
  for (const t of ['pointerup','pointercancel']) b.addEventListener(t, () => tire = null);
  for (const e_ of [b, d]) { e_.addEventListener('click', e => { const x = e.target.closest('button'); if (!x) return; const s = x.dataset; if (s.rub) { rub = s.rub; return pan(); } if (clicFen(s)) { if (volet) pan(); return; } if (s.b) bouton(s.b); });
    e_.addEventListener('input', e => { const t = e.target; if (t.dataset.t) return transp(t, t.dataset.t); if (t.type === 'range') { const k = t.dataset.r, f = FINS.CURSEURS.find(c => c[0] === k); t.closest('label').querySelector('output').textContent = f ? f[6](+t.value) : k === 'fov' ? t.value + '°' : nb(t.value) + OPTS.find(o => o[0] === k)[3].u; if (k === 'fov') X.poste({opt:{fov:+t.value}}); if (k.startsWith('c_')) X.carteRegle(k.slice(2), +t.value, true); } });
    e_.addEventListener('change', e => { const t = e.target; if (t.dataset.t) { X.save(); return; } if (!t.dataset.r) return; regle(t); if (t.type !== 'range' || t.dataset.r === 'vp' || t.dataset.r === 'fov' || t.dataset.r.startsWith('q_')) { pan(); const n = d.querySelector(`[data-r="${t.dataset.r}"]`); if (n) n.focus({preventScroll:true}); } }); }
  $('#peanec').onclick = e => { const n = e.target.dataset.n; if (n === 'autre') X.anecdote(true); else if (n === 'ferme') $('#peanec').hidden = true; };
  $('#pevue').onclick = () => $('#pevue').hidden = true;
  etat(); outils(); X.fitLive(); poser();
}
/* fermeture par le bouton Retour d'Android ou la touche Échap ; vrai si quelque chose s'est fermé */
function retour(){ if (!actif() || !(CORPS.classList.contains('pe') || CORPS.classList.contains('peb'))) return false; if (volet) ferme(); else if (mod) modifier(false); else if (!barres) basculeBarres(); else return false; return true; }
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#modal').hidden && retour()) e.preventDefault(); });
addEventListener('hashchange', etat); window.t31PeRetour = retour;
return {html, monte, etat, poser, dessine, photo, neuve(){ barres = false; }, enPlein:() => CORPS.classList.contains('pe'),
  pret(d){ lieux = (d.lieux || []).slice().sort((a, b) => a[1] - b[1]); if (d.airs) airs = d.airs; place = d.place || ''; prevu = ''; X.poste({photos:1}); plan(); if (volet) pan(); dessine(); },
  anecdote, lieux:() => lieux, plan(){ planKo = 0; plan(); }, refait(){ if (volet && rub === 'Carte') pan(); },
  place(t){ place = t; if (volet) pan(); }, AMBS};
};
