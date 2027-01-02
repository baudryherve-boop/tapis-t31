/* Analyse des séances : conformité, courbes, calendrier, avancement du plan.
   Choix de Hervé (formulaire du 02/01/2027) : courbes empilées, moyenne simple de la durée, de la vitesse et du dénivelé, anneau,
   « conforme » de 95 à 105 %, balades comparées à leur parcours, mois, montée vers l'objectif. Les séances d'avant la 2.2 n'ont pas de pourcentage.
   Une séance enregistrée porte :
     cible = étapes prévues au départ [nom, durée s, km/h, pente %, zone, fin en km sur un parcours]
     ref   = {t, d, v, e} quand la séance du plan remplacée n'est pas celle qui a guidé le tapis (balade comptée, saisie à la main)
     cr    = {d, v, e} : part faite de la durée, de la vitesse et du dénivelé prévus (1 = conforme) ; un critère absent ne compte pas
     track = [secondes, km/h, pente, cardio, étape de la cible]
   X : ce que app.js prête à ce fichier. */
const Analyse = X => {
'use strict';
const {$, esc, parse, ymd, addDays, today, fdate, fmin, r1, MONTHS} = X, MARGE = 5, DPMIN = 20; // sous 20 m prévus, le dénivelé ne compte pas : quelques mètres feraient tout basculer
const nb = (x, n = 0) => x.toFixed(n).replace('.', ','), som = (a, f) => a.reduce((s, x) => s + f(x), 0);
const MOIS = ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'], JRS = ['lun.','mar.','mer.','jeu.','ven.','sam.','dim.'];
const S = () => X.S(), nom = s => s.title || X.RNAME(s.role);

/* ---------- cible et conformité ---------- */
const cible = sess => sess.steps.map(s => s.endKm != null ? [s.label, s.d, s.v, s.i, s.z, s.endKm] : [s.label, s.d, s.v, s.i, s.z]);
const dplus = c => som(c, e => e[2]/3.6*e[1]*Math.max(0, e[3])/100), duree = c => som(c, e => e[1]);
const ref = sess => { const c = cible(sess), d = duree(c); return {t:sess.title, d, v:Math.round(som(c, e => e[2]*e[1])/d*100)/100, e:Math.round(dplus(c))}; };
/* étape de la cible où l'on se trouve : sur un parcours elle dépend du chemin fait, car l'allure choisie en route peut redécouper les étapes */
function rang(c, idx, km){ if (!c || c.length < 1) return 0; if (c[c.length-1][5] == null || c[Math.min(idx, c.length-1)][5] == null) return Math.min(idx, c.length-1); const k = c.findIndex(e => e[5] > km); return k < 0 ? c.length-1 : k; }
/* points utiles pour juger la vitesse : sans les 15 premières secondes d'une étape, le temps que le tapis prenne sa vitesse, ni les arrêts */
function stables(s){ let j = -1, t0 = 0; return s.track.filter((p, k) => { if (p[4] !== j) { j = p[4]; t0 = k ? s.track[k-1][0] : 0; } return p[1] >= .5 && p[0] - t0 > 15; }); }
function criteres(s){
  const r = s.ref, c = s.cible, o = {}; if (!r && !c) return null;
  const D = r ? r.d : duree(c), E = r ? r.e : dplus(c); if (!(D > 0) || !s.dur) return null;
  o.d = s.dur/D;
  if (r) { if (s.dist > 0 && r.v > 0) o.v = s.dist/(s.dur/3600)/r.v; }
  else { const q = stables(s).filter(p => c[p[4]]), v = som(q, p => c[p[4]][2]); if (v > 0) o.v = som(q, p => p[1])/v; }
  if (E >= DPMIN && s.elev != null) o.e = s.elev/E;
  for (const k in o) o[k] = Math.round(o[k]*1000)/1000;
  return o;
}
const pct = s => { if (!s.cr) return null; const v = Object.values(s.cr).filter(x => x != null); return v.length ? Math.round(som(v, x => x)/v.length*100) : null; };
const coul = p => p == null ? '#a9b3dd' : p < 100 - MARGE ? 'var(--sous)' : p > 100 + MARGE ? 'var(--sur)' : 'var(--conf)';
const mot = p => p < 100 - MARGE ? 'Sous la cible' : p > 100 + MARGE ? 'Au-dessus de la cible' : 'Conforme';
const LEG = `<div class="legend"><span><i style="background:var(--sous)"></i>moins de ${100 - MARGE} %</span><span><i style="background:var(--conf)"></i>conforme</span><span><i style="background:var(--sur)"></i>plus de ${100 + MARGE} %</span></div>`;
function anneau(p, t = 58){
  const c = 2*Math.PI*23, a = Math.min(1, p/100), b = Math.max(0, Math.min(1, p/100 - 1)), g = (w, k, o) => `<circle cx="29" cy="29" r="23" stroke="${o}" stroke-width="${w}"${k == null ? '' : ` stroke-dasharray="${k*c} ${c}"`}/>`;
  return `<svg class="an-rond" viewBox="0 0 58 58" style="width:${t}px;height:${t}px" role="img" aria-label="Conformité ${p} %"><g fill="none" transform="rotate(-90 29 29)">${g(6, null, '#26366f')}${g(6, a, coul(p))}${b ? g(3, b, '#fff') : ''}</g><text x="29" y="34" text-anchor="middle">${p}</text></svg>`;
}
const ligne = (s, but) => { const p = pct(s), T = but ? 'button' : 'div';
  return `<${T} class="an-l"${but ? ` data-an="${esc(s.id)}"` : ''}><span><b>${esc(nom(s))}</b><small>${esc(fdate(s.date))} · ${fmin(s.dur)} · ${nb(+s.dist || 0, 1)} km${s.elev ? ` · ${s.elev} m` : ''}</small></span>${p == null ? '<small>sans cible</small>' : anneau(p)}</${T}>`; };
const criteresHtml = s => [['Durée','d'],['Vitesse','v'],['Dénivelé','e']].filter(x => s.cr[x[1]] != null).map(([n, k]) => { const p = Math.round(s.cr[k]*100), x = Math.max(0, Math.min(100, p - 50));
  return `<div class="an-c"><span>${n}</span><div class="an-r"><i style="left:${Math.min(50, x)}%;width:${Math.abs(x - 50)}%;background:${coul(p)}"></i><u></u></div><b>${p} %</b></div>`; }).join('');
function bilan(s){
  const p = pct(s), e = [['la durée', s.cr.d], ['la vitesse', s.cr.v], ['le dénivelé', s.cr.e]].filter(x => x[1] != null).map(x => [x[0], Math.round(x[1]*100) - 100]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
  const de = {'la durée':'de la durée', 'la vitesse':'de la vitesse', 'le dénivelé':'du dénivelé'}[e[0]];
  return `<p><b>${mot(p)} : ${p} %.</b> ${Math.abs(e[1]) < 3 ? 'La séance suit ce qui était prévu.' : `Le plus grand écart vient ${de} : ${e[1] > 0 ? '+' : '−'}${Math.abs(e[1])} %.`}</p>`;
}

/* ---------- courbes ---------- */
const MES = {hr:['Cardio','bpm','#ff7d68',0], v:['Vitesse','km/h','#4fc1c6',1], dp:['Dénivelé cumulé','m','#f7e463',0], i:['Pente','%','#a897ff',0]};
const ZC = ['#5b6fe8','#4fc1c6','#f7e463','#f39a3d','#e8452c'];
function points(s){ // points prêts à tracer ; cv, ci, cdp = cible au même moment
  let t0 = 0, dp = 0, cdp = 0; const c = s.cible, P = s.track.map(p => { const dt = Math.max(0, p[0] - t0), e = c && c[p[4]]; t0 = p[0];
    dp += p[1]/3.6*Math.max(0, p[2])/100*dt; const o = {t:p[0], dt, v:p[1], i:p[2], hr:p[3] || null, dp, j:p[4]};
    if (e) { cdp += e[2]/3.6*Math.max(0, e[3])/100*dt; o.cv = e[2]; o.ci = e[3]; o.cdp = cdp; } return o; });
  if (dp > 1 && s.elev) { const k = s.elev/dp; P.forEach(p => p.dp *= k); } // même total que celui de la séance
  return P;
}
const G = 38, D = 8;
function panneau(m, P, w, h, bas){
  const pt = 8, pb = bas ? 22 : 6, ci = P[P.length-1].cv == null ? null : {v:'cv', i:'ci', dp:'cdp'}[m], tm = P[P.length-1].t || 1, val = [];
  P.forEach(p => { if (p[m] != null) val.push(p[m]); if (ci && p[ci] != null) val.push(p[ci]); });
  let a = Math.min(...val), b = Math.max(...val); const z = X.zones(); if (m === 'i' || m === 'dp') a = 0; if (m === 'hr') a = Math.min(a, z[1][0]);
  const e = (b - a)*.08 || 1; b += e; if (a) a -= e;
  const Xp = t => G + t/tm*(w - G - D), Y = y => pt + (b - y)/(b - a)*(h - pt - pb);
  const trace = (k, o) => { const l = [[]]; P.forEach(p => { if (p[k] == null) { if (l[l.length-1].length) l.push([]); } else l[l.length-1].push(Xp(p.t).toFixed(1) + ',' + Y(p[k]).toFixed(1)); }); return l.filter(x => x.length).map(x => `<polyline fill="none" ${o} points="${x.join(' ')}"/>`).join(''); }; // cardio perdu : la courbe s'interrompt
  let g = '';
  if (m === 'hr') ZC.forEach((c, k) => { const u = Math.max(a, k ? z[k+1][0] : a), v = Math.min(b, k < 4 ? z[k+2][0] : b); if (v > u) g += `<rect x="${G}" width="${w - G - D}" y="${Y(v)}" height="${Y(u) - Y(v)}" fill="${c}" opacity=".16"/>${Y(u) - Y(v) > 12 ? `<text x="${w - D - 4}" y="${(Y(u) + Y(v))/2 + 4}" text-anchor="end">Z${k+1}</text>` : ''}`; });
  [a + (b - a)*.12, b - (b - a)*.12].forEach(y => g += `<line x1="${G}" x2="${w - D}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--line)"/><text x="${G - 5}" y="${Y(y) + 4}" text-anchor="end">${nb(y, MES[m][3])}</text>`);
  if (m === 'dp' || m === 'i') g += `<polygon fill="${MES[m][2]}" opacity=".16" points="${G},${Y(0)} ${P.map(p => Xp(p.t).toFixed(1) + ',' + Y(p[m]).toFixed(1)).join(' ')} ${Xp(tm)},${Y(0)}"/>`;
  if (bas) { const pas = [60,120,300,600,900,1800,3600].find(x => tm/x <= w/80) || 7200; for (let t = 0; t <= tm; t += pas) g += `<text x="${Xp(t)}" y="${h - 5}" text-anchor="${!t ? 'start' : t > tm*.93 ? 'end' : 'middle'}">${t/60} min</text>`; }
  return `<svg data-m="${m}" viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${MES[m][0]} pendant la séance">${g}${ci ? trace(ci, 'stroke="#eef1ff" stroke-width="1.5" stroke-dasharray="4 4" opacity=".75"') : ''}${trace(m, `stroke="${MES[m][2]}" stroke-width="2" stroke-linejoin="round"`)}<line class="cur" y1="0" y2="${h - pb}" x1="-9" x2="-9" stroke="#fff"/></svg>`;
}
function resume(m, s, P){
  if (m === 'hr') { const h = P.filter(p => p.hr); return `${s.avgHr || Math.round(som(h, p => p.hr)/h.length)} de moyenne, ${s.maxHr || Math.max(...h.map(p => p.hr))} au plus`; }
  if (m === 'dp') return `${Math.round(P[P.length-1].dp)} m au total`;
  return `${nb(som(P, p => p[m]*p.dt)/(som(P, p => p.dt) || 1), 1)} ${MES[m][1]} de moyenne`;
}
function courbes(el, s, P){ // dessine et suit la largeur ; glisser le doigt lit les quatre valeurs du même instant
  const L = ['hr','v','dp','i'].filter(m => m !== 'hr' || P.filter(p => p.hr).length > 1), W = () => Math.max(240, Math.floor(el.clientWidth));
  let w = 0; const dess = () => { if (!el.clientWidth || W() === w) return; w = W();
    el.innerHTML = L.map((m, k) => `<div class="an-t"><span><i style="background:${MES[m][2]}"></i>${MES[m][0]}</span><b data-l="${m}">${resume(m, s, P)}</b></div>${panneau(m, P, w, k === L.length-1 ? 106 : 88, k === L.length-1)}`).join('') + (L.includes('hr') ? '' : '<p class="mute">Pas de courbe cardio : aucun capteur n\'était connecté.</p>'); };
  const lit = ev => { const sv = ev.target.closest('svg[data-m]'); if (!sv) return; const r = sv.getBoundingClientRect(), tm = P[P.length-1].t || 1, t = ((ev.clientX - r.left)/r.width*w - G)/(w - G - D)*tm;
    const p = P.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a), x = G + p.t/tm*(w - G - D);
    el.querySelectorAll('.cur').forEach(l => { l.setAttribute('x1', x); l.setAttribute('x2', x); });
    el.querySelectorAll('[data-l]').forEach(b => { const m = b.dataset.l, c = {v:'cv', i:'ci', dp:'cdp'}[m]; b.textContent = `${fmin(p.t)} : ${p[m] == null ? '–' : nb(p[m], MES[m][3])} ${MES[m][1]}${c && p[c] != null ? `, cible ${nb(p[c], MES[m][3])}` : ''}`; }); };
  el.onpointermove = el.onpointerdown = lit; dess(); new ResizeObserver(dess).observe(el);
}
function etapes(s){
  if (!s.cible || !s.track.some(p => p[4] != null)) return ''; const st = stables(s);
  return `<h3>Étape par étape</h3><div class="an-e"><table><thead><tr><th>Étape</th><th>Vitesse</th><th>Cible</th><th>Cardio</th></tr></thead><tbody>${s.cible.map((e, j) => { const q = s.track.filter(p => p[4] === j), v = st.filter(p => p[4] === j), u = v.length ? v : q, h = q.filter(p => p[3]);
    return `<tr><td>${esc(e[0])}</td><td>${q.length ? nb(som(u, p => p[1])/u.length, 1) : 'pas faite'}</td><td>${nb(e[2], 1)}</td><td>${h.length ? Math.round(som(h, p => p[3])/h.length) : '–'}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function zonesHtml(P){
  const t = [0,0,0,0,0]; P.forEach(p => { if (p.hr) t[X.zoneOf(p.hr) - 1] += p.dt; }); const T = som(t, x => x); if (T < 30) return '';
  return `<h3>Temps par zone cardio</h3>${t.map((x, k) => `<div class="an-c"><span>Zone ${k+1}</span><div class="an-r"><i style="left:0;width:${x/T*100}%;background:${ZC[k]}"></i></div><b>${fmin(x)}</b></div>`).join('')}`;
}
function ouvre(id){
  const s = S().sessions.find(x => x.id === id); if (!s) return; const P = (s.track || []).length > 2 ? points(s) : null, p = pct(s);
  X.modal(`<div class="spread"><h2 style="margin:0">${esc(nom(s))}</h2><button data-close class="ghost">Fermer</button></div>
    <p class="mute">${esc(fdate(s.date))} · ${fmin(s.dur)} · ${nb(+s.dist || 0, 2)} km${s.elev ? ` · ${s.elev} m` : ''} · ${s.kcal} kcal${s.rpe ? ` · ressenti ${s.rpe}/10` : ''}</p>${s.note ? `<p>${esc(s.note)}</p>` : ''}
    ${p == null ? `<p class="mute">Pas de pourcentage : la cible de cette séance n'a pas été enregistrée.</p>` : `<div class="an-p">${anneau(p, 88)}<div>${criteresHtml(s)}</div></div>${bilan(s)}${s.ref ? `<p class="mute">Comparée à la séance du plan : ${esc(s.ref.t)}, ${fmin(s.ref.d)}, ${nb(s.ref.v, 1)} km/h de moyenne${s.ref.e >= DPMIN ? `, ${s.ref.e} m` : ''}.</p>` : ''}`}
    ${P ? `<h3>Courbes</h3><div id="ancb"></div>${s.cible ? '<p class="mute">Glissez le doigt pour lire les valeurs. Pointillé : ce qui était prévu.</p>' : '<p class="mute">Glissez le doigt pour lire les valeurs.</p>'}${zonesHtml(P)}${etapes(s)}` : '<p class="mute">Pas de courbes : cette séance n\'a pas été suivie par l\'appli.</p>'}`);
  $('#sheet').scrollTop = 0; if (P) courbes($('#ancb'), s, P);
}

/* ---------- calendrier (Journal) ---------- */
let vu = null, choisi = null, qui = null; // mois affiché, jour choisi, personne à qui ils appartiennent
function calendrier(){
  const t = today(), pl = new Map(); X.planDays().forEach(d => { if (!X.doneOn(d.date).length && d.st !== 'skipped') pl.set(d.date, d); });
  const se = new Map(); S().sessions.forEach(s => se.set(s.date, [...(se.get(s.date) || []), s]));
  const ms = d => d.getFullYear()*12 + d.getMonth(), dates = [...se.keys(), ...pl.keys(), t].sort(), m0 = ms(parse(dates[0])), m1 = ms(parse(dates[dates.length-1]));
  vu = Math.max(m0, Math.min(m1, vu)); const y = Math.floor(vu/12), m = vu%12, deb = new Date(y, m, 1), n = new Date(y, m+1, 0).getDate(); let h = '<span></span>'.repeat((deb.getDay() + 6)%7);
  const plan = d => { const e = pl.get(d); return !e ? null : d < t ? [e.st === 'moved' ? 'reportée' : 'manquée', '✕', e] : ['à venir', '○', e]; };
  for (let k = 1; k <= n; k++) { const d = ymd(new Date(y, m, k)), q = se.get(d), e = plan(d), s = q && (q.find(x => x.planDate) || q[q.length-1]), p = s && pct(s);
    h += `<button class="an-j ${q || e ? '' : 'vide'} ${d === t ? 'auj' : ''} ${d === choisi ? 'ch' : ''}" data-j="${d}" aria-pressed="${d === choisi}" aria-label="${esc(fdate(d))}${q ? `, ${esc(nom(s))}${p == null ? '' : `, ${p} %`}` : e ? `, ${esc(X.RNAME(e[2].role))}, ${e[0]}` : ''}">${k}${q ? `<b style="background:${coul(p)}">${p == null ? '✓' : p}${q.length > 1 ? '+' : ''}</b>` : `<em>${e ? e[1] : '&nbsp;'}</em>`}</button>`; }
  const q = se.get(choisi), e = plan(choisi);
  $('#ancal').innerHTML = `<div class="an-n"><button data-mo="-1" aria-label="Mois précédent" ${vu <= m0 ? 'disabled' : ''}>‹</button><b>${MOIS[m]} ${y}</b><button data-mo="1" aria-label="Mois suivant" ${vu >= m1 ? 'disabled' : ''}>›</button></div>
    <div class="an-m">${JRS.map(x => `<span>${x}</span>`).join('')}${h}</div>${LEG}<div class="legend"><span>✓ sans cible enregistrée</span><span>○ à venir</span><span>✕ manquée ou reportée</span></div>
    <div class="an-d">${q ? q.map(s => ligne(s, 1)).join('') : `<p><b>${esc(fdate(choisi))}</b><br><small>${e ? `${esc(X.RNAME(e[2].role))}, séance ${e[0]}` : 'Pas de séance'}</small></p>`}</div>`;
}
const journalHtml = () => `<h2>Calendrier</h2><div class="card" id="ancal"></div>${S().sessions.length ? `<h2>Dernières séances</h2><div class="card an-d">${[...S().sessions].reverse().sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0).slice(0, 5).map(s => ligne(s, 1)).join('')}</div><p class="mute">Touchez une séance pour voir ses courbes.</p>` : ''}`;
function journal(){
  const t = parse(today()); if (vu == null || qui !== X.qui()) { qui = X.qui(); vu = t.getFullYear()*12 + t.getMonth(); choisi = today(); }
  calendrier();
  $('#ancal').onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.mo) { vu += +b.dataset.mo; calendrier(); } else if (b.dataset.j) { choisi = b.dataset.j; calendrier(); $(`#ancal [data-j="${choisi}"]`).focus({preventScroll:true}); } };
  $('#v-journal').querySelectorAll(':scope > .an-d').forEach(x => x.addEventListener('click', clic)); $('#ancal').addEventListener('click', clic);
}
const clic = ev => { const b = ev.target.closest('[data-an]'); if (b) ouvre(b.dataset.an); };

/* ---------- avancement du plan et tendance (Progrès) ---------- */
function etatPlan(){
  const t = today(), pl = X.planDays(), tout = pl.filter(d => d.st === 'ok' || d.st === 'missed').length, faites = pl.filter(d => X.doneOn(d.date).length).length, dues = pl.filter(d => d.st !== 'skipped' && (d.date < t || d.date === t && X.doneOn(t).length)).length;
  return {tout, faites, retard:Math.max(0, dues - faites), prevu:tout ? Math.min(1, dues/tout) : 0, pos:tout ? Math.min(1, faites/tout) : 0, debut:S().profile.start > t && !faites};
}
function montee(w, e){
  const N = X.nWeeks(), p = S().profile, h = 176, Xk = k => 10 + k/N*(w - 24), Y = k => h - 28 - (k/N)**1.35*(h - 72) - Math.sin(k*1.1)*4, seg = (a, b) => { let s = ''; for (let k = a; k <= b + .01; k += .25) s += Xk(k).toFixed(1) + ',' + Y(k).toFixed(1) + ' '; return s; };
  const ph = []; for (let k = 1; k <= N; k++) { const f = X.phaseOf(k), d = ph[ph.length-1]; if (d && d.t === f.t) d.b = k; else ph.push({t:f.t, c:f.c, a:k-1, b:k}); }
  const a = e.pos*N, b = e.prevu*N, ga = Xk(a) > 60, gb = Xk(b) < w - 130;
  return `<svg class="an-g" viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="Plan réalisé à ${Math.round(e.pos*100)} %, prévu aujourd'hui ${Math.round(e.prevu*100)} %">${ph.map(f => `<polygon fill="${f.c}" opacity="${f.a < a ? .4 : .15}" points="${Xk(f.a)},${h-20} ${seg(f.a, f.b)}${Xk(f.b)},${h-20}"/><polyline fill="none" stroke="${f.c}" stroke-width="3" points="${seg(f.a, f.b)}"/>`).join('')}
    <path d="M${Xk(N)} ${Y(N)}v-24l-16 7 16 7" fill="var(--accent)" stroke="var(--accent)" stroke-width="2"/>
    ${e.debut ? '' : `<line x1="${Xk(b)}" x2="${Xk(b)}" y1="${Y(b) - 46}" y2="${h-20}" stroke="#eef1ff" stroke-dasharray="3 4"/><text x="${Xk(b) + (gb ? 6 : -6)}" y="${Y(b) - 36}" text-anchor="${gb ? 'start' : 'end'}">prévu aujourd'hui</text>`}
    <circle cx="${Xk(a)}" cy="${Y(a)}" r="8" fill="#fff" stroke="var(--bg)" stroke-width="3"/><text class="fort" x="${Xk(a) + (ga ? -12 : 0)}" y="${Y(a) - 14}" text-anchor="${ga ? 'end' : 'start'}">Vous</text>
    <text x="10" y="${h-4}">${nb(p.weight, p.weight%1 ? 1 : 0)} kg</text><text x="${w-8}" y="${h-4}" text-anchor="end">${nb(p.target, p.target%1 ? 1 : 0)} kg</text></svg><div class="legend">${ph.map(f => `<span><i style="background:${f.c}"></i>${f.t}</span>`).join('')}</div>`;
}
function semaines(){ const lu = d => { const x = parse(d); return addDays(x, -((x.getDay() + 6)%7)); }, l = S().sessions.filter(s => pct(s) != null), out = []; if (!l.length) return out;
  for (let k = 11; k >= 0; k--) { const a = addDays(lu(today()), -7*k), f = ymd(a), g = ymd(addDays(a, 6)), q = l.filter(s => s.date >= f && s.date <= g); out.push({k:11-k, a, n:q.length, p:q.length ? Math.round(som(q, pct)/q.length) : null}); }
  return out.slice(out.findIndex(x => x.n) < 0 ? out.length : out.findIndex(x => x.n)); }
function tendance(w, q){
  const v = q.filter(x => x.n), h = 150, lo = Math.min(80, ...v.map(x => x.p)) - 5, hi = Math.max(120, ...v.map(x => x.p)) + 5, N = q.length, Xk = k => N < 2 ? w/2 : 40 + k/(N-1)*(w - 62), Y = p => 8 + (hi - p)/(hi - lo)*(h - 36), dl = a => `${a.getDate()} ${MONTHS[a.getMonth()]}`;
  return `<svg class="an-g" viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="Conformité moyenne par semaine"><rect x="34" width="${w-42}" y="${Y(100 + MARGE)}" height="${Y(100 - MARGE) - Y(100 + MARGE)}" fill="var(--conf)" opacity=".16"/>${[80,100,120].map(p => `<line x1="34" x2="${w-8}" y1="${Y(p)}" y2="${Y(p)}" stroke="var(--line)"/><text x="29" y="${Y(p) + 4}" text-anchor="end">${p}</text>`).join('')}
    <polyline fill="none" stroke="#eef1ff" stroke-width="2" points="${v.map(x => Xk(q.indexOf(x)) + ',' + Y(x.p)).join(' ')}"/>${v.map(x => `<circle cx="${Xk(q.indexOf(x))}" cy="${Y(x.p)}" r="5.5" style="fill:${coul(x.p)}" stroke="var(--panel)" stroke-width="2"/>${v.length < 7 || x === v[v.length-1] ? `<text class="fort" x="${Xk(q.indexOf(x))}" y="${Y(x.p) - 11}" text-anchor="middle">${x.p}</text>` : ''}`).join('')}
    ${N < 2 ? `<text x="${w/2}" y="${h-4}" text-anchor="middle">semaine du ${dl(q[0].a)}</text>` : `<text x="34" y="${h-4}">${dl(q[0].a)}</text><text x="${w-8}" y="${h-4}" text-anchor="end">${dl(q[N-1].a)}</text>`}</svg>`;
}
function progresHtml(){ const e = etatPlan();
  return `<h2>Avancement du plan</h2><div class="card"><div class="an-k"><div><b>${Math.round(e.pos*100)} %</b>du plan réalisé</div><div><b>${e.faites} sur ${e.tout}</b>séances</div><div><b>${e.debut ? esc(fdate(S().profile.start)) : e.retard}</b>${e.debut ? 'début du plan' : e.retard > 1 ? 'séances de retard' : 'séance de retard'}</div></div><div id="anpl"></div></div>
    <h2>Conformité par semaine</h2><div class="card"><div id="ante"></div></div>`; }
function progres(){
  const e = etatPlan(), q = semaines(), suit = (el, f) => { let w = 0; const d = () => { if (el.clientWidth && el.clientWidth !== w) { w = el.clientWidth; el.innerHTML = f(w); } }; d(); new ResizeObserver(d).observe(el); };
  suit($('#anpl'), w => montee(w, e));
  if (q.length) suit($('#ante'), w => tendance(w, q) + LEG); else $('#ante').innerHTML = '<p class="mute">La courbe commencera avec votre prochaine séance.</p>';
}
return {cible, ref, rang, criteres, pct, journalHtml, journal, progresHtml, progres, ouvre};
};
