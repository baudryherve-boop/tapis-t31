/* Coach T31 : plan, séance guidée (FTMS Bluetooth), journal, progrès. Données en local sur l'appareil. */
{
'use strict';
/* version d'essai : données à part (préfixe différent) et synchro Drive coupée, pour ne jamais toucher à la vraie appli */
const ESSAI = true, KP = ESSAI ? 'coachT31essai.' : 'coachT31.';
if (ESSAI) try { if (!localStorage.getItem(KP + 'copie')) { // premier lancement : copie des profils et réglages existants, sans rien modifier
  Object.keys(localStorage).filter(k => /^coachT31\.(users|v1)/.test(k)).forEach(k => localStorage.setItem(KP + k.slice(9), localStorage.getItem(k)));
  localStorage.setItem(KP + 'copie', '1'); } } catch(e) {}
const VERSION = '1.9';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAYS = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'];
const DAYSL = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MONTHS = ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const ZC = ['','var(--z1)','var(--z2)','var(--z3)','var(--z4)','var(--z5)'];
const ZN = ['','Z1 récupération','Z2 endurance','Z3 tempo','Z4 seuil','Z5 max'];

/* ---------- dates ---------- */
const ymd = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const today = () => ymd(new Date());
const fdate = s => { const d = parse(s); return `${DAYS[d.getDay()].toLowerCase()}. ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const nextMonday = () => { const d = new Date(); const k = (8 - d.getDay()) % 7; return ymd(addDays(d, k)); };
const fh = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s/3600)}:${String(Math.floor(s/60)%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`; }; // h:mm:ss, chronomètre de la séance
const fmin = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? fh(s) : `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }; // m:ss, puis h:mm:ss à partir d'une heure
const dureeDite = s => { s = Math.max(0, Math.round(s)); const n = (x, m) => x ? `${x} ${m}${x > 1 ? 's' : ''}` : ''; return [n(Math.floor(s/3600), 'heure'), n(Math.floor(s/60)%60, 'minute'), n(s%60, 'seconde')].filter(Boolean).join(' ') || '0 seconde'; };
const kmf = (x, n = 2) => x.toFixed(n).replace('.', ',') + ' km';
const r1 = x => Math.round(x*10)/10;

/* ---------- état ---------- */
const DEF = () => ({
  profile:{name:'Hervé', age:55, sex:'H', height:170, weight:97, target:88, hrRest:60, hrMax:180, vmax:14, imax:18,
    days:[2,4,5,6,0], dur:60, hour:'18:30', start:nextMonday(), months:6},
  refs:{walk:6.0, hill:5.5, run:8.0, fast:10.5},
  sessions:[], weights:[{date:today(), kg:97}], adjust:[], settings:{voice:true, beeps:true, autoCtl:true}, _fresh:true
});
/* ---------- utilisateurs (plusieurs personnes sur le même appareil) ---------- */
const AVATARS = ['🏃‍♂️','🏃‍♀️','🚶‍♂️','🚶‍♀️','🦊','🐻','🐼','🦁','🐯','🐨','🐸','🦄','🐧','🦅','⛰️','⭐'];
const UCOLORS = ['#f7e463','#4fc1c6','#e8452c','#8f7cf7','#5bd17a','#f29b38'];
function loadUsers(){
  let u = null; try { u = JSON.parse(localStorage.getItem(KP + 'users')); } catch(e) {}
  if (!u || !u.list || !u.list.length) { let nm = 'Hervé'; try { nm = JSON.parse(localStorage.getItem(KP + 'v1')).profile.name || nm; } catch(e) {}
    u = {active:'u1', list:[{id:'u1', name:nm, avatar:'🏃‍♂️', color:'#f7e463'}]}; }
  return u;
}
let USERS = loadUsers();
const saveUsers = () => { const u = USERS.list.find(x => x.id === USERS.active); try { localStorage.setItem(KP + 'users', JSON.stringify(USERS)); } catch(e) {} };
const ukey = id => id === 'u1' ? KP + 'v1' : KP + 'v1.' + id;
const lkey = id => id === 'u1' ? KP + 'live' : KP + 'live.' + id;
let KEY = ukey(USERS.active), LIVEKEY = lkey(USERS.active);
const me = () => USERS.list.find(x => x.id === USERS.active) || USERS.list[0];
function avatarHtml(u, size){ size = size || 34;
  return `<span class="avatar" style="width:${size}px;height:${size}px;background:${u.color};font-size:${Math.round(size*.58)}px">${u.photo ? `<img src="${u.photo}" alt="">` : esc(u.avatar || '🙂')}</span>`; }
function renderWho(){ const b = $('#who'); if (!b) return; const u = me(); b.innerHTML = avatarHtml(u, 30) + `<span>${esc(u.name)}</span>`; }
function switchUser(id){
  if (id === USERS.active) return closeModal();
  if (L.on && L.elapsed > 0) return toast('Terminez d\'abord la séance en cours');
  save(); USERS.active = id; saveUsers(); KEY = ukey(id); LIVEKEY = lkey(id); S = load(); L.on = false;
  if (typeof cloudPull === 'function') cloudPull();
  closeModal(); renderWho(); renderConn(); location.hash = 'today'; route(); toast('Bonjour ' + me().name + ' !');
}
function usersModal(){
  modal(`<h2>Qui s'entraîne ?</h2><div class="ulist">${USERS.list.map(u => `<div class="urow ${u.id === USERS.active ? 'cur' : ''}"><button class="upick" data-u="${u.id}">${avatarHtml(u, 48)}<span><b>${esc(u.name)}</b><small>${u.id === USERS.active ? 'profil actif' : 'toucher pour passer sur ce profil'}</small></span></button><button class="ghost" data-ue="${u.id}">Modifier</button></div>`).join('')}</div>
    ${USERS.list.length < 4 ? '<button id="uadd">+ Ajouter une personne</button>' : ''}
    <p class="mute">Chaque personne a son profil, son plan, ses séances et ses badges. Le tapis et le cardio restent connectés quand on change de profil.</p><button data-close class="ghost">Fermer</button>`);
  $('#sheet').querySelectorAll('[data-u]').forEach(b => b.onclick = () => switchUser(b.dataset.u));
  $('#sheet').querySelectorAll('[data-ue]').forEach(b => b.onclick = () => userForm(b.dataset.ue));
  if ($('#uadd')) $('#uadd').onclick = () => userForm(null);
}
/* formulaire personne : identité + profil physique ; pour une nouvelle personne, crée aussi son plan */
function userForm(id){
  const isNew = !id, u = isNew ? {id:'u' + uid(), _t:Date.now(), name:'', avatar:AVATARS[1], color:UCOLORS[1]} : {...USERS.list.find(x => x.id === id)};
  let st = null; if (!isNew) { try { st = id === USERS.active ? S : JSON.parse(localStorage.getItem(ukey(id))); } catch(e) {} }
  const p = (st && st.profile) || {age:45, sex:'F', height:165, weight:70, target:65, hrRest:65, hrMax:180, vmax:S.profile.vmax, imax:S.profile.imax, days:[1,3,6], dur:45, hour:'18:30', months:6};
  modal(`<h2>${isNew ? 'Nouvelle personne' : 'Modifier ' + esc(u.name)}</h2>
    <div class="uprev" id="uprev">${avatarHtml(u, 72)}</div>
    <label for="un">Prénom</label><input id="un" value="${esc(u.name)}" placeholder="Prénom" maxlength="20">
    <label>Avatar</label><div class="avgrid">${AVATARS.map(a => `<button class="av ${a === u.avatar && !u.photo ? 'sel' : ''}" data-av="${a}">${a}</button>`).join('')}<label class="av btn" title="Photo">📷<input type="file" id="uph" accept="image/*" hidden></label></div>
    <label>Couleur</label><div class="avgrid">${UCOLORS.map(c => `<button class="av col ${c === u.color ? 'sel' : ''}" data-col="${c}" style="background:${c}" aria-label="Couleur"></button>`).join('')}</div>
    <div class="fields" style="margin-top:10px">
      <div><label for="ua">Âge</label><input id="ua" type="number" value="${p.age}"></div>
      <div><label for="usx">Sexe</label><select id="usx"><option value="F" ${p.sex === 'F' ? 'selected' : ''}>Femme</option><option value="H" ${p.sex === 'H' ? 'selected' : ''}>Homme</option></select></div>
      <div><label for="uh">Taille (cm)</label><input id="uh" type="number" value="${p.height}"></div>
      <div><label for="uw">Poids actuel (kg)</label><input id="uw" type="number" step="0.1" value="${p.weight}"></div>
      <div><label for="ut">Poids visé (kg)</label><input id="ut" type="number" step="0.1" value="${p.target}"></div>
      <div><label for="ur">FC repos</label><input id="ur" type="number" value="${p.hrRest}"></div>
      <div><label for="um">FC max</label><input id="um" type="number" value="${p.hrMax}"></div>
      <div><label for="ud">Durée séance (min)</label><input id="ud" type="number" step="5" value="${p.dur}"></div>
    </div>
    <label>Jours d'entraînement</label><div class="days">${[1,2,3,4,5,6,0].map(d => `<label><input type="checkbox" class="uday" value="${d}" ${p.days.includes(d) ? 'checked' : ''}>${DAYS[d]}</label>`).join('')}</div>
    ${isNew ? '<small>FC max inconnue ? Laissez la valeur proposée (calculée avec l\'âge), elle s\'affinera avec le test de forme.</small>' : ''}
    <div class="row" style="margin-top:14px"><button class="primary" id="usave">${isNew ? 'Créer et commencer' : 'Enregistrer'}</button>${!isNew && id !== 'u1' ? '<button class="danger" id="udel">Supprimer</button>' : ''}<button data-close class="ghost">Annuler</button></div>`);
  const prev = () => $('#uprev').innerHTML = avatarHtml(u, 72);
  if (isNew) $('#ua').oninput = () => { const a = +$('#ua').value; if (a > 10) $('#um').value = Math.round(208 - .7*a); };
  $('#sheet').querySelectorAll('[data-av]').forEach(b => b.onclick = () => { u.avatar = b.dataset.av; delete u.photo; $('#sheet').querySelectorAll('[data-av]').forEach(x => x.classList.toggle('sel', x === b)); prev(); });
  $('#sheet').querySelectorAll('[data-col]').forEach(b => b.onclick = () => { u.color = b.dataset.col; $('#sheet').querySelectorAll('[data-col]').forEach(x => x.classList.toggle('sel', x === b)); prev(); });
  $('#uph').onchange = e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.onload = () => { const c = document.createElement('canvas'), s = 128, k = Math.min(img.width, img.height); c.width = c.height = s;
    c.getContext('2d').drawImage(img, (img.width-k)/2, (img.height-k)/2, k, k, 0, 0, s, s); u.photo = c.toDataURL('image/jpeg', .8); prev(); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(f); };
  $('#usave').onclick = () => {
    u.name = $('#un').value.trim(); if (!u.name) return toast('Indiquez un prénom');
    const days = [...$('#sheet').querySelectorAll('.uday:checked')].map(x => +x.value); if (!days.length) return toast('Choisissez au moins un jour');
    const np = {age:+$('#ua').value, sex:$('#usx').value, height:+$('#uh').value, weight:+$('#uw').value, target:+$('#ut').value, hrRest:+$('#ur').value, hrMax:+$('#um').value, dur:+$('#ud').value, days, name:u.name};
    if (isNew) {
      const d = DEF(); delete d._fresh; d._t = Date.now(); Object.assign(d.profile, np, {start:nextMonday(), vmax:S.profile.vmax, imax:S.profile.imax});
      const lvl = np.age > 60 ? .85 : 1; d.refs = {walk:r1(5.5*lvl), hill:r1(5*lvl), run:r1(7.5*lvl), fast:r1(9.5*lvl)}; d.weights = [{date:today(), kg:np.weight}];
      try { localStorage.setItem(ukey(u.id), JSON.stringify(d)); } catch(e) {}
      USERS.list.push(u); saveUsers(); switchUser(u.id);
    } else {
      u._t = Date.now(); const i = USERS.list.findIndex(x => x.id === u.id); USERS.list[i] = u; saveUsers();
      if (id === USERS.active) { Object.assign(S.profile, np); delete S._fresh; save(); route(); } else if (st) { Object.assign(st.profile, np); try { localStorage.setItem(ukey(id), JSON.stringify(st)); } catch(e) {} }
      closeModal(); renderWho(); toast('Profil enregistré');
    }
    if (typeof cloudPush === 'function') cloudPush(true);
  };
  if ($('#udel')) $('#udel').onclick = () => { const b = $('#udel'); if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confirmer : tout son historique sera effacé'; return; }
    USERS.list = USERS.list.filter(x => x.id !== id); USERS.deleted = [...(USERS.deleted || []), id]; try { localStorage.removeItem(ukey(id)); localStorage.removeItem(lkey(id)); } catch(e) {}
    if (USERS.active === id) USERS.active = USERS.list[0].id; saveUsers(); KEY = ukey(USERS.active); LIVEKEY = lkey(USERS.active); S = load(); closeModal(); renderWho(); route(); toast('Profil supprimé'); };
}

let S = load();
function load(){
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.profile) { const d = DEF(); return {...d, ...s, profile:{...d.profile, ...s.profile}, refs:{...d.refs, ...s.refs}, settings:{...d.settings, ...s.settings}}; } } catch(e) {}
  return DEF();
}
function save(){ S._t = Date.now(); if (S.sessions.length) delete S._fresh; try { localStorage.setItem(KEY, JSON.stringify(S)); save.ko = 0; } catch(e) { if (!save.ko || Date.now() - save.ko > 60000) { save.ko = Date.now(); toast('Mémoire de l\'appareil pleine : faites une sauvegarde dans Réglages, puis supprimez d\'anciennes séances.'); } } if (typeof cloudPush === 'function') cloudPush(); }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

/* ---------- synchro Google Drive (dossier caché de l'appli, réservé à Coach T31) ---------- */
const GCID = '392657847225-ppckht9ordd6f25f6m0kcn9aa8frle87.apps.googleusercontent.com';
const CLOUD = (() => { let c = {clientId:GCID, on:false, last:0}; try { c = Object.assign(c, JSON.parse(localStorage.getItem(KP + 'cloud'))); } catch(e) {} c.clientId = GCID; return c; })();
const saveCloud = () => { try { localStorage.setItem(KP + 'cloud', JSON.stringify(CLOUD)); } catch(e) {} };
const GD = {token:null, exp:0, client:null, busy:false, timer:null, files:null, wait:[]};
const DAPI = 'https://www.googleapis.com/drive/v3/files', UAPI = 'https://www.googleapis.com/upload/drive/v3/files';
function loadGis(){
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = ok; s.onerror = () => ko(new Error('Google injoignable')); document.head.appendChild(s); });
}
/* jeton d'accès : la 1re fois Google demande l'accord ; ensuite il revient sans question (il faut un geste de l'utilisateur) */
async function gdToken(interactive){
  if (GD.token && Date.now() < GD.exp - 60000) return GD.token;
  if (!CLOUD.clientId) throw new Error('Identifiant Google manquant');
  await loadGis();
  return new Promise((ok, ko) => {
    GD.client = google.accounts.oauth2.initTokenClient({client_id: CLOUD.clientId, scope:'https://www.googleapis.com/auth/drive.appdata',
      callback: r => { if (r.error) return ko(new Error(r.error)); GD.token = r.access_token; GD.exp = Date.now() + (r.expires_in || 3600)*1000; ok(GD.token); },
      error_callback: e => ko(new Error(e && e.type === 'popup_closed' ? 'Fenêtre Google fermée' : (e && e.type) || 'refus'))});
    GD.client.requestAccessToken({prompt: interactive ? 'consent' : ''});
  });
}
async function gdFetch(url, opt){
  const r = await fetch(url, Object.assign({}, opt, {headers: Object.assign({Authorization: 'Bearer ' + GD.token}, (opt && opt.headers) || {})}));
  if (r.status === 401) { GD.token = null; throw new Error('Session Google expirée'); }
  if (!r.ok) throw new Error('Drive ' + r.status);
  return r;
}
async function gdList(){ const r = await gdFetch(`${DAPI}?spaces=appDataFolder&pageSize=100&fields=files(id,name,modifiedTime)`); return (await r.json()).files || []; }
async function gdGet(id){ return (await gdFetch(`${DAPI}/${id}?alt=media`)).json(); }
async function gdPut(name, obj, files){
  const f = files.find(x => x.name === name), body = JSON.stringify(obj);
  if (f) return gdFetch(`${UAPI}/${f.id}?uploadType=media`, {method:'PATCH', headers:{'Content-Type':'application/json'}, body});
  const b = 'coach' + Date.now(), meta = JSON.stringify({name, parents:['appDataFolder']});
  const r = await gdFetch(`${UAPI}?uploadType=multipart&fields=id,name`, {method:'POST', headers:{'Content-Type':'multipart/related; boundary=' + b},
    body:`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`});
  files.push(await r.json()); return r;
}
/* fusion de deux états d'une même personne : on garde tout l'historique des deux côtés, le reste vient du plus récent */
function mergeState(a, b){
  if (!a) return b; if (!b) return a;
  const [n, o] = a._fresh && !b._fresh ? [b, a] : b._fresh && !a._fresh ? [a, b] : (b._t || 0) > (a._t || 0) ? [b, a] : [a, b], m = JSON.parse(JSON.stringify(n));
  const byId = (x, y, k) => { const map = new Map(); [...(y || []), ...(x || [])].forEach(e => map.set(e[k], e)); return [...map.values()]; };
  m.sessions = byId(n.sessions, o.sessions, 'id').filter(s => !(m.delSessions || []).concat(o.delSessions || []).includes(s.id)).sort((p, q) => p.date < q.date ? -1 : 1);
  m.delSessions = [...new Set([...(n.delSessions || []), ...(o.delSessions || [])])];
  m.weights = byId(n.weights, o.weights, 'date').sort((p, q) => p.date < q.date ? -1 : 1);
  m.badges = Object.assign({}, o.badges || {}, n.badges || {});
  m.routes = byId(n.routes, o.routes, 'id');
  m.custom = byId(n.custom, o.custom, 'id');
  if (!a._fresh || !b._fresh) delete m._fresh;
  return m;
}
const stamp = st => JSON.stringify([(st.sessions||[]).length, (st.weights||[]).length, st._t || 0]);
/* synchro complète : profils + données de chaque personne */
async function cloudSync(interactive){
  if (ESSAI) { if (interactive) toast('Synchro désactivée dans la version d\'essai'); return; }
  if (!CLOUD.on || !CLOUD.clientId) return;
  if (GD.busy) return; GD.busy = true; setCloudState('sync');
  try {
    await gdToken(interactive);
    save(); const files = await gdList();
    // liste des personnes
    const uf = files.find(f => f.name === 'users.json'); let ru = uf ? await gdGet(uf.id) : null;
    if (ru && ru.list) { const del = new Set([...(ru.deleted || []), ...(USERS.deleted || [])]); USERS.deleted = [...del];
      const map = new Map(); [...ru.list, ...USERS.list].forEach(u => { if (!del.has(u.id)) { const prev = map.get(u.id); map.set(u.id, prev && (prev._t || 0) > (u._t || 0) ? prev : u); } });
      USERS.list = [...map.values()]; if (!USERS.list.find(u => u.id === USERS.active)) USERS.active = USERS.list[0].id; saveUsers(); }
    await gdPut('users.json', {list:USERS.list, deleted:USERS.deleted || []}, files);
    // chaque personne
    let changedActive = false;
    for (const u of USERS.list) {
      const name = `user-${u.id}.json`, f = files.find(x => x.name === name);
      let loc = null; try { loc = JSON.parse(localStorage.getItem(ukey(u.id))); } catch(e) {}
      const rem = f ? await gdGet(f.id) : null, m = mergeState(loc, rem);
      if (!m) continue;
      if (!loc || stamp(m) !== stamp(loc)) { localStorage.setItem(ukey(u.id), JSON.stringify(m)); if (u.id === USERS.active) changedActive = true; }
      if (!rem || stamp(m) !== stamp(rem)) await gdPut(name, m, files);
    }
    (USERS.deleted || []).forEach(id => { const f = files.find(x => x.name === `user-${id}.json`); if (f) gdFetch(`${DAPI}/${f.id}`, {method:'DELETE'}).catch(() => {}); });
    CLOUD.last = Date.now(); saveCloud(); setCloudState('ok');
    if (changedActive && !(L.on && L.elapsed > 0)) { S = load(); renderWho(); route(); }
    else renderWho();
  } catch(e) { setCloudState('err', e.message); if (interactive) toast('Synchro Google Drive : ' + e.message); }
  finally { GD.busy = false; }
}
/* envoi différé après chaque modification */
function cloudPush(now){ if (!CLOUD.on) return; clearTimeout(GD.timer); GD.timer = setTimeout(() => { if (GD.token && Date.now() < GD.exp - 60000) cloudSync(false); else GD.pending = true; }, now ? 500 : 8000); }
function cloudPull(){ if (CLOUD.on && GD.token) cloudSync(false); }
function setCloudState(s, msg){ GD.state = s; GD.msg = msg || ''; const el = $('#cloudst'); if (el) el.innerHTML = cloudStateHtml(); const d = $('#cC'); if (d) d.className = 'pill cloud ' + s; }
function cloudStateHtml(){
  if (!CLOUD.on) return 'Synchronisation désactivée.';
  if (GD.state === 'sync') return 'Synchronisation en cours…';
  if (GD.state === 'err') return `Problème : ${esc(GD.msg)}. Touchez « Synchroniser maintenant ».`;
  return CLOUD.last ? `Dernière synchro : ${new Date(CLOUD.last).toLocaleString('fr-FR', {weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'})}` : 'Pas encore synchronisé.';
}
/* au premier geste après l'ouverture : on récupère un jeton Google sans question et on synchronise */
function cloudOnFirstTap(){
  if (!CLOUD.on || !CLOUD.clientId) return;
  const h = () => { document.removeEventListener('pointerup', h, true); if (!GD.token) cloudSync(false); };
  document.addEventListener('pointerup', h, true);
  loadGis().catch(() => {});
}
function cloudHelp(){
  modal(`<h2>Créer votre identifiant Google (une seule fois)</h2>
  <p class="mute">Il autorise Coach T31 à écrire dans un dossier caché de votre Google Drive, réservé à l'appli. Il ne voit pas vos autres fichiers.</p>
  <ol class="steps">
    <li>Sur un ordinateur, ouvrez <b>console.cloud.google.com</b> avec votre compte Google, puis créez un projet nommé « Coach T31 ».</li>
    <li>Menu <b>API et services › Bibliothèque</b> : cherchez « Google Drive API » et cliquez <b>Activer</b>.</li>
    <li>Menu <b>API et services › Écran de consentement OAuth</b> (ou « Google Auth Platform ») : type <b>Externe</b>, nom « Coach T31 », votre e-mail. Dans <b>Audience / Utilisateurs test</b>, ajoutez votre adresse et celle de la 2e personne si elle a son propre compte.</li>
    <li>Menu <b>Identifiants › Créer des identifiants › ID client OAuth</b> : type <b>Application Web</b>. Dans <b>Origines JavaScript autorisées</b>, ajoutez <b>https://baudryherve-boop.github.io</b>. Laissez les URI de redirection vides.</li>
    <li>Copiez l'<b>ID client</b> (il finit par .apps.googleusercontent.com) et collez-le dans Réglages › Synchronisation.</li>
  </ol>
  <p class="mute">Sur chaque appareil (téléphone, tablette), collez le même ID client puis connectez le même compte Google : les deux personnes et leurs historiques sont alors partagés.</p>
  <button data-close class="primary">Compris</button>`);
}

/* ---------- physiologie ---------- */
function zones(){
  const {hrRest:r, hrMax:m} = S.profile, k = m - r;
  return [null, [.5,.6],[.6,.7],[.7,.8],[.8,.9],[.9,1]].map(z => z && [Math.round(r+k*z[0]), Math.round(r+k*z[1])]);
}
function zoneOf(hr){ const z = zones(); for (let i=5;i>=1;i--) if (hr >= z[i][0]) return i; return hr ? 1 : 0; }
function kcalMin(v, inc, kg){ // équations ACSM, v km/h, inc %
  const Sm = v*1000/60, G = inc/100, run = v >= 7.5;
  const vo2 = run ? 0.2*Sm + 0.9*Sm*G + 3.5 : 0.1*Sm + 1.8*Sm*G + 3.5;
  return vo2*kg/1000*5;
}
const curWeight = () => { const w = [...S.weights].sort((a,b)=>a.date<b.date?-1:1); return w.length ? w[w.length-1].kg : S.profile.weight; };

/* ---------- plan ---------- */
const ROLES = {
  2:['fractionne','longue'], 3:['fractionne','pente','longue'], 4:['fractionne','pente','footing','longue'],
  5:['fractionne','pente','footing','marche','longue'], 6:['fractionne','pente','footing','marche','longue','marche'],
  7:['fractionne','pente','footing','marche','longue','marche','pente']
};
const RINFO = {
  fractionne:{t:'Fractionné', ref:'fast', rpe:8, d:'Accélérations courtes en Z4, récupération en marche. Développe la capacité cardio.'},
  pente:{t:'Marche en pente', ref:'hill', rpe:6, d:'Marche soutenue avec blocs en côte. Brûle beaucoup sans choc articulaire.'},
  footing:{t:'Footing endurance', ref:'run', rpe:5, d:'Course facile en Z2, on doit pouvoir parler. La base de l\'endurance.'},
  marche:{t:'Marche rapide', ref:'walk', rpe:4, d:'Marche active en Z2 avec légère pente. Séance de récupération active.'},
  longue:{t:'Endurance longue', ref:'run', rpe:6, d:'Séance la plus longue : course et marche en côte alternées en Z2.'},
  test:{t:'Test de forme + marche', ref:null, rpe:4, d:'15 min à allure fixe (6 km/h, 5 %) pour mesurer la FC à effort égal, puis marche facile.'}
};
const orderDays = days => [...days].sort((a,b) => ((a+6)%7) - ((b+6)%7)); // lundi..dimanche
function nWeeks(){ return Math.round(S.profile.months*52/12); }
function phaseOf(w){
  const N = nWeeks();
  if (w <= 4) return {n:1, t:'Fondation', c:'var(--z1)'};
  if (w <= Math.round(N*.5)) return {n:2, t:'Développement', c:'var(--z2)'};
  if (w <= Math.round(N*.85)) return {n:3, t:'Consolidation', c:'var(--z3)'};
  return {n:4, t:'Maintien', c:'var(--z4)'};
}
const isDeload = w => w % 4 === 0 && w < nWeeks();
const isTestWeek = w => w === 1 || w % 4 === 0 || w === nWeeks();
/* séquence théorique du plan (semaine par semaine) */
function planSeq(){
  const p = S.profile, N = nWeeks(), days = orderDays(p.days), roles = ROLES[days.length] || ROLES[5], out = [];
  for (let w=1; w<=N; w++) days.forEach((dow, i) => {
    let role = roles[i]; if (isTestWeek(w) && i === Math.min(1, days.length-1)) role = 'test';
    out.push({w, role, idx:i});
  });
  return out;
}
const RESCH = {auto:'recalage automatique', shift:'tout est décalé', skip:'séance sautée', ask:'je décide à chaque fois'};
const KEYROLE = r => r === 'fractionne' || r === 'longue' || r === 'test';
/* placement sur le calendrier avec recalage des séances manquées.
   st : ok | missed (manquée, perdue) | moved (manquée, reportée) | skipped (retirée par vous) */
function planDays(){
  const p = S.profile, seq = planSeq(), t = today(), mode = S.settings.reschedule || 'auto', ov = S.slotOverride || {};
  const out = [], movedOnce = {}; let k = 0, run = 0, d = parse(p.start), guard = 0, dropW = null;
  while (k < seq.length && guard++ < 3000){
    const ds = ymd(d), dow = d.getDay(); d = addDays(d, 1);
    if (!p.days.includes(dow)) continue;
    let it = seq[k];
    // séance de moindre importance retirée pour garder la date de fin après un report
    if (dropW != null && it.w !== dropW) dropW = null;
    if (dropW != null && !KEYROLE(it.role)) { dropW = null; k++; d = addDays(d, -1); continue; }
    if (ov[ds] === 'skip') { out.push({date:ds, ...it, st:'skipped'}); k++; continue; }
    if (ov[ds] === 'postpone') { out.push({date:ds, ...it, st:'moved'}); continue; }
    const done = doneOn(ds).length > 0;
    if (ds >= t || done) { out.push({date:ds, ...it, st:'ok'}); k++; run = 0; continue; }
    run++; // séance passée non faite
    let postpone = false;
    if (mode === 'shift') postpone = true;
    else if (mode === 'ask') postpone = (S.missDecisions || {})[ds] === 'postpone';
    else if (mode === 'auto') { if (run >= 3) postpone = true; else if (KEYROLE(it.role) && !movedOnce[k]) { postpone = true; movedOnce[k] = 1; dropW = it.w; } }
    if (postpone) out.push({date:ds, ...it, st:'moved'});
    else { out.push({date:ds, ...it, st:'missed'}); k++; }
  }
  return out;
}
function weekOfDate(ds){ const k = Math.floor((parse(ds) - parse(S.profile.start)) / 864e5 / 7) + 1; return k; }

function genSession(pd){
  const p = S.profile, R = S.refs, N = nWeeks(), w = pd.w;
  const L = Math.min(1, (w-1) / Math.max(1, N-1));
  let D = p.dur * (w===1 ? .7 : w===2 ? .8 : w===3 ? .9 : 1) * (isDeload(w) ? .75 : 1);
  D = Math.max(25, Math.round(D/5)*5);
  const cv = v => Math.min(p.vmax, Math.max(1, r1(v))), ci = i => Math.min(p.imax, Math.max(0, Math.round(i)));
  const steps = [];
  const add = (min, v, i, z, label, extra={}) => { if (min > 0) steps.push({d:Math.round(min*60), v:cv(v), i:ci(i), z, label, ...extra}); };
  add(5, 4.8, 1, 1, 'Échauffement : marche tranquille');
  add(5, R.walk - .3, 2, 2, 'Échauffement : marche active');
  let M = D - 15;
  const role = pd.role;
  if (role === 'fractionne'){
    const work = Math.round((1 + 3*L)*2)/2, rest = work >= 3 ? 2 : 2;
    const reps = Math.max(3, Math.min(12, Math.floor((M-2) / (work+rest))));
    add(2, R.run - .5, 1, 2, 'Petite course de mise en route');
    for (let k=1; k<=reps; k++){
      add(work, R.fast, 1, 4, `Accélération ${k}/${reps}`, {work:true});
      add(rest, R.walk, 1, 2, `Récupération ${k}/${reps}`);
    }
    M -= 2 + reps*(work+rest);
    add(M, R.walk, 2, 2, 'Marche active');
  } else if (role === 'pente'){
    const hi = 6 + 8*L, blocks = Math.floor(M/8);
    for (let k=1; k<=blocks; k++){
      add(5, R.hill, hi, 3, `Côte ${k}/${blocks} (${ci(hi)} %)`, {work:true});
      add(3, R.hill + .3, 3, 2, 'Faux plat');
    }
    add(M - blocks*8, R.hill, 4, 2, 'Marche en pente douce');
  } else if (role === 'footing'){
    if (L < .25){
      const runm = 8 + Math.round(L*16), blocks = Math.floor(M/(runm+2));
      for (let k=1;k<=blocks;k++){ add(runm, R.run, 1, 2, `Footing ${k}/${blocks}`, {work:true}); add(2, R.walk, 1, 2, 'Marche'); }
      add(M - blocks*(runm+2), R.walk, 2, 2, 'Marche active');
    } else {
      add(M - 3, R.run, 1, 2, 'Footing continu en Z2', {work:true});
      add(3, R.run + .6, 1, 3, 'Fin progressive', {work:true});
    }
  } else if (role === 'marche'){
    const blocks = Math.floor(M/10);
    for (let k=1;k<=blocks;k++){ add(5, R.walk, 2, 2, 'Marche rapide', {work:true}); add(5, R.walk - .2, 4, 2, 'Marche rapide en légère pente', {work:true}); }
    add(M - blocks*10, R.walk, 2, 2, 'Marche rapide');
  } else if (role === 'longue'){
    const runm = 8 + Math.round(L*12), walkm = 4, blocks = Math.floor(M/(runm+walkm));
    for (let k=1;k<=blocks;k++){ add(runm, R.run - .3, 1, 2, `Course ${k}/${blocks}`, {work:true}); add(walkm, R.hill, 7, 2, 'Marche en côte (7 %)', {work:true}); }
    add(M - blocks*(runm+walkm), R.walk, 2, 2, 'Marche active');
  } else if (role === 'test'){
    add(15, 6.0, 5, 2, 'TEST : allure fixe 6 km/h, 5 % (ne pas modifier)', {test:true});
    add(M - 15, R.walk, 2, 2, 'Marche rapide');
  }
  add(5, 4.5, 0, 1, 'Retour au calme');
  const info = RINFO[role];
  return {date:pd.date, w, role, title:info.t, desc:info.d, steps, total: steps.reduce((s,x)=>s+x.d,0),
    deload:isDeload(w), estKcal: Math.round(steps.reduce((s,x)=>s + kcalMin(x.v,x.i,curWeight())*x.d/60, 0)),
    estKm: r1(steps.reduce((s,x)=>s + x.v*x.d/3600, 0))};
}
const doneOn = date => S.sessions.filter(s => s.planDate === date);

function profileBars(sess){
  const vmax = S.profile.vmax;
  return `<div class="prof" role="img" aria-label="Profil de la séance">${sess.steps.map(s =>
    `<i style="flex:${s.d};height:${Math.max(8, s.v/vmax*100)}%;background:${ZC[s.z]};opacity:${.55 + s.i/S.profile.imax*.45}" title="${esc(s.label)} · ${s.v} km/h · ${s.i} %"></i>`).join('')}</div>
    <div class="legend"><span><i class="z1"></i>récup</span><span><i class="z2"></i>endurance</span><span><i class="z3"></i>tempo</span><span><i class="z4"></i>seuil</span><span>hauteur = vitesse</span></div>`;
}

/* ---------- navigation ---------- */
const VIEWS = ['today','plan','live','balades','journal','progres','reglages'];
function route(){
  let v = location.hash.slice(1); if (!VIEWS.includes(v)) v = 'today';
  VIEWS.forEach(x => { $('#v-'+x).classList.toggle('on', x===v); document.querySelector(`#tabs a[data-v=${x}]`).classList.toggle('on', x===v); });
  RENDER[v](); window.scrollTo(0,0);
}
addEventListener('hashchange', route);
function toast(t){ const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.k); toast.k = setTimeout(()=>el.hidden=true, 2600); }
function modal(html){ $('#sheet').innerHTML = html; $('#modal').hidden = false; }
function closeModal(){ $('#modal').hidden = true; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close != null) closeModal(); });

/* ---------- vue Aujourd'hui ---------- */
function askMissed(){
  if ((S.settings.reschedule||'auto') !== 'ask') return [];
  const t = today(), lim = ymd(addDays(parse(t), -14)), dec = S.missDecisions || {};
  return planDays().filter(d => d.st === 'missed' && d.date >= lim && !dec[d.date]);
}
function delSession(id){ S.sessions = S.sessions.filter(s => s.id !== id); S.delSessions = [...(S.delSessions || []), id]; save(); toast('Séance supprimée'); }
function nextPlanned(){
  const t = today(), pl = planDays();
  return pl.find(d => d.st === 'ok' && d.date >= t && !(d.date === t && doneOn(t).length)) || null;
}
function weekStats(){
  const t = parse(today()), mon = addDays(t, -((t.getDay()+6)%7)), from = ymd(mon), to = ymd(addDays(mon,6));
  const ss = S.sessions.filter(s => s.date >= from && s.date <= to);
  const planned = planDays().filter(d => d.date >= from && d.date <= to && d.st !== 'skipped' && d.st !== 'moved').length;
  return {n:ss.length, planned, kcal:ss.reduce((a,s)=>a+(s.kcal||0),0), min:Math.round(ss.reduce((a,s)=>a+(s.dur||0),0)/60), km:r1(ss.reduce((a,s)=>a+(s.dist||0),0))};
}
const RENDER = {};
RENDER.today = () => {
  const p = S.profile, t = today(), np = nextPlanned(), w = np ? np.w : weekOfDate(t), N = nWeeks();
  const cw = curWeight(), lost = r1(p.weight - cw), toGo = r1(cw - p.target), ws = weekStats();
  let head;
  if (w < 1) head = `<div class="kicker">Le plan démarre ${fdate(p.start)}</div>`;
  else if (w > N) head = `<div class="kicker">Plan de ${N} semaines terminé</div>`;
  else { const ph = phaseOf(w); head = `<div class="kicker">Semaine ${w} sur ${N} · phase ${ph.t}${isDeload(w)?' · semaine allégée':''}</div>`; }
  let sessHtml = '<p>Aucune séance prévue. Vous pouvez relancer un plan dans Réglages.</p>';
  if (np){
    const s = genSession(np), isT = np.date === t;
    sessHtml = `<div class="spread"><span class="tag ${isT?'today':''}">${isT?'Aujourd\'hui':esc(fdate(np.date))}</span><small>${Math.round(s.total/60)} min · ≈ ${s.estKm} km · ≈ ${s.estKcal} kcal</small></div>
      <h1 style="margin-top:10px">${esc(s.title)}</h1><p class="mute">${esc(s.desc)}</p>${profileBars(s)}${decorHtml()}
      <div class="row" style="margin-top:14px"><button class="primary" id="go">Démarrer la séance</button><button id="det">Voir les étapes</button></div>`;
  }
  const live = loadLive();
  $('#v-today').innerHTML = `
    ${hasBT() && !BT.tread ? `<div class="note spread"><span>Tapis non connecté.</span><button id="tconn">Connecter le tapis</button></div>` : ''}
    ${askMissed().length ? `<div class="note warn"><b>${askMissed().length} séance${askMissed().length>1?'s':''} manquée${askMissed().length>1?'s':''}</b> : ${askMissed().map(d => esc(fdate(d.date)) + ' (' + esc(RINFO[d.role].t) + ')').join(', ')}.<div class="row" style="margin-top:8px"><button id="mpost">Les reporter</button><button class="ghost" id="mskip">Les laisser</button></div></div>` : ''}
    ${live ? `<div class="note warn spread"><span>Une séance a été interrompue (${fmin(live.elapsed)} effectuées).</span><button id="resume">Reprendre</button></div>` : ''}
    <div class="hero">${head}${sessHtml}</div>
    <div class="grid">
      <div class="stat"><b>${cw} kg</b><span>poids actuel${lost ? ` · ${lost>0?'−'+lost:'+'+(-lost)} kg depuis le début` : ''}</span></div>
      <div class="stat"><b>${toGo > 0 ? toGo+' kg' : 'Atteint'}</b><span>avant l'objectif de ${p.target} kg</span></div>
      <div class="stat"><b>${ws.n}/${ws.planned}</b><span>séances cette semaine · ${ws.min} min</span></div>
      <div class="stat"><b>${ws.kcal}</b><span>kcal dépensées cette semaine</span></div>
    </div>
    <div class="card" style="margin-top:14px"><h3>Pesée du jour</h3>
      <div class="row" style="margin-top:8px"><input id="wkg" type="number" step="0.1" inputmode="decimal" placeholder="${cw}" style="max-width:160px" aria-label="Poids en kg"><button id="wsave">Enregistrer</button></div>
      <small>Pesez-vous le matin à jeun, 1 à 2 fois par semaine : la tendance compte plus que le chiffre du jour.</small></div>
    ${showBilan() ? reportHtml(weekReport(lastWeekMonday()), 'Bilan de la semaine dernière') + '<div class="row" style="margin:-6px 0 14px"><button class="ghost" id="bilok">Masquer ce bilan</button></div>' : ''}
    ${backupDue() ? `<div class="note spread"><span>Pensez à sauvegarder vos données (dernière : ${S.lastBackup ? esc(fdate(S.lastBackup)) : 'jamais'}).</span><button id="bkp">Sauvegarder vers Drive</button></div>` : ''}
    ${coachTip()}`;
  bindDecor(); if (np){ $('#go').onclick = () => startFromPlan(np); $('#det').onclick = () => showSteps(genSession(np)); }
  if (live) $('#resume').onclick = () => resumeLive(live);
  if ($('#tconn')) $('#tconn').onclick = () => connectTread().then(() => location.hash === '#today' && RENDER.today());
  if ($('#bilok')) $('#bilok').onclick = () => { S.seenBilan = ymd(lastWeekMonday()); save(); RENDER.today(); };
  if ($('#bkp')) $('#bkp').onclick = backupShare;
  if (askMissed().length){ const dec = v => { S.missDecisions = S.missDecisions || {}; askMissed().forEach(d => S.missDecisions[d.date] = v); save(); RENDER.today(); toast(v === 'postpone' ? 'Plan recalé' : 'C\'est noté'); };
    $('#mpost').onclick = () => dec('postpone'); $('#mskip').onclick = () => dec('skip'); }
  $('#wsave').onclick = () => { const v = parseFloat($('#wkg').value); if (!(v > 30 && v < 300)) return toast('Poids invalide');
    S.weights = S.weights.filter(x => x.date !== t); S.weights.push({date:t, kg:v}); save(); toast('Poids enregistré'); RENDER.today(); };
};
function coachTip(){
  const last = S.adjust.slice(-2).reverse();
  const daily = Math.round((S.profile.weight - S.profile.target) * 7700 / (S.profile.months*30.4));
  return `<div class="card"><h3>Le mot du coach</h3>
    ${last.map(a => `<div class="note">${esc(fdate(a.date))} : ${esc(a.text)}</div>`).join('')}
    <p>Pour perdre ${r1(S.profile.weight - S.profile.target)} kg en ${S.profile.months} mois, il faut un déficit moyen d'environ <b>${daily} kcal par jour</b>. Les séances en couvrent une grande partie ; une alimentation légèrement réduite fait le reste. Restez surtout en Z2 : c'est là que l'endurance se construit.</p></div>`;
}
function showSteps(s){
  let t = 0;
  modal(`<div class="spread"><h2 style="margin:0">${esc(s.title)}</h2><button class="ghost" data-close>Fermer</button></div>
    <p class="mute">${esc(fdate(s.date))} · ${Math.round(s.total/60)} min</p>
    <div class="scroll"><table><thead><tr><th>Début</th><th>Étape</th><th>Durée</th><th>km/h</th><th>Pente</th></tr></thead><tbody>
    ${s.steps.map(x => { const r = `<tr><td>${fmin(t)}</td><td><span class="legend"><i style="background:${ZC[x.z]}"></i></span>${esc(x.label)}</td><td>${fmin(x.d)}</td><td>${x.v}</td><td>${x.i} %</td></tr>`; t += x.d; return r; }).join('')}
    </tbody></table></div>`);
}

/* ---------- vue Plan ---------- */
RENDER.plan = () => {
  const pl = planDays(), N = nWeeks(), t = today(), np = nextPlanned(), cw = np ? np.w : weekOfDate(t), last = pl[pl.length-1];
  const byW = {}; pl.forEach(d => (byW[d.w] = byW[d.w] || []).push(d));
  const phases = [1,2,3,4].map(n => ({n, w: Array.from({length:N},(_,i)=>i+1).filter(w=>phaseOf(w).n===n).length, ...phaseOf([1,5,Math.round(N*.5)+1,Math.round(N*.85)+1][n-1])}));
  $('#v-plan').innerHTML = `
    <h1>Plan de ${N} semaines</h1>
    <p class="mute">Du ${esc(fdate(S.profile.start))} au ${esc(fdate(last ? last.date : S.profile.start))} · ${S.profile.days.length} séances par semaine · s'ajuste après chaque séance.</p>
    <div class="phasebar">${phases.map(p => `<i style="flex:${p.w};background:${p.c}"></i>`).join('')}</div>
    <div class="legend">${phases.map(p => `<span><i style="background:${p.c}"></i>${p.t} (${p.w} sem.)</span>`).join('')}</div>
    <div class="note">Une semaine sur quatre est allégée pour assimiler le travail. Un test de forme a lieu en semaine 1, puis toutes les 4 semaines. Séances manquées : ${esc(RESCH[S.settings.reschedule||'auto'])} (modifiable dans Réglages).</div>
    <div class="row" style="margin:12px 0"><button id="ics">Ajouter les séances à mon agenda (.ics)</button></div>
    ${Object.keys(byW).map(w => { w = +w; const ph = phaseOf(w), ds = byW[w];
      const done = ds.filter(d => doneOn(d.date).length).length, cnt = ds.filter(d => d.st === 'ok' || d.st === 'missed').length;
      return `<details class="week" ${w===cw || (cw<1 && w===1) ? 'open' : ''}><summary><span><b>Semaine ${w}</b> · <span class="mute">${ph.t}${isDeload(w)?' · allégée':''}</span></span><span class="tag ${done>=cnt?'done':''}">${done}/${cnt}</span></summary>
      ${ds.map(d => { const s = genSession(d), dn = doneOn(d.date).length, past = d.date < t;
        return `<div class="day ${d.date===t?'cur':''}"><div><b>${DAYS[parse(d.date).getDay()]}</b><br><small>${parse(d.date).getDate()} ${MONTHS[parse(d.date).getMonth()]}</small></div>
          <div style="${d.st==='skipped'||d.st==='moved'?'opacity:.5;text-decoration:line-through':''}"><b>${esc(s.title)}</b><br><small>${Math.round(s.total/60)} min · ≈ ${s.estKcal} kcal</small></div>
          <div>${dn ? '<span class="tag done">Fait</span>' : d.st === 'moved' ? '<span class="tag">Reporté</span>' : d.st === 'skipped' ? `<button data-date="${d.date}" class="ghost tag" style="min-height:36px">Retirée</button>` : past ? '<span class="tag miss">Manqué</span>' : `<button data-date="${d.date}" class="ghost" aria-label="Détail">Voir</button>`}</div></div>`; }).join('')}
      </details>`; }).join('')}`;
  $('#v-plan').querySelectorAll('button[data-date]').forEach(b => b.onclick = () => {
    const pd = pl.find(d => d.date === b.dataset.date), s = genSession(pd);
    const ov = S.slotOverride = S.slotOverride || {};
    showSteps(s); $('#sheet').insertAdjacentHTML('beforeend', ov[pd.date] ? `<div class="row" style="margin-top:14px"><button class="primary" id="rest">Rétablir cette séance</button></div>` :
      `${decorHtml()}<div class="row" style="margin-top:14px"><button class="primary" id="go2">Démarrer cette séance</button><button id="mv2">Reporter</button><button class="danger" id="sk2">Retirer</button><button class="ghost" id="cp2">Enregistrer comme modèle</button></div><small>Reporter : la séance passe au jour d'entraînement suivant et le plan glisse d'un cran. Retirer : la séance est supprimée du plan.</small>`);
    const set = v => { if (v) ov[pd.date] = v; else delete ov[pd.date]; save(); closeModal(); RENDER.plan(); toast(v === 'skip' ? 'Séance retirée' : v ? 'Séance reportée' : 'Séance rétablie'); };
    bindDecor(); if (ov[pd.date]) $('#rest').onclick = () => set(null);
    else { $('#go2').onclick = () => { closeModal(); startFromPlan(pd); }; $('#mv2').onclick = () => set('postpone'); $('#cp2').onclick = () => { saveAsCustom(s); closeModal(); }; $('#sk2').onclick = () => set('skip'); }
  });
  $('#ics').onclick = exportIcs;
};
function exportIcs(){
  const [hh, mm] = S.profile.hour.split(':').map(Number), t = today();
  const st = d => d.replace(/-/g,'');
  const pad = n => String(n).padStart(2,'0');
  const ev = planDays().filter(d => d.date >= t && d.st === 'ok').map(d => { const s = genSession(d), end = hh*60+mm+Math.round(s.total/60);
    return ['BEGIN:VEVENT', `UID:${d.date}-${d.role}@coach-t31`, `DTSTAMP:${st(t)}T000000`, `DTSTART:${st(d.date)}T${pad(hh)}${pad(mm)}00`,
      `DTEND:${st(d.date)}T${pad(Math.floor(end/60)%24)}${pad(end%60)}00`, `SUMMARY:Tapis : ${s.title} (${Math.round(s.total/60)} min)`,
      `DESCRIPTION:${s.desc.replace(/[,;]/g, m => '\\'+m)}`, 'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Séance de tapis','TRIGGER:-PT30M','END:VALARM','END:VEVENT'].join('\r\n'); });
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Coach T31//FR', ...ev, 'END:VCALENDAR'].join('\r\n');
  download('seances-tapis.ics', ics, 'text/calendar');
}

/* ---------- Bluetooth : tapis FTMS + ceinture/montre cardio ---------- */
const BT = {tread:null, cp:null, hrDev:null, data:{}, hr:0, hrAt:0, ctl:false, range:null, irange:null, q:Promise.resolve()};
const hasBT = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
function parseTreadmill(dv){
  const f = dv.getUint16(0, true); let o = 2; const d = {};
  try {
    if (!(f & 1)) { d.speed = dv.getUint16(o, true)/100; o += 2; }
    if (f & 2) o += 2;
    if (f & 4) { d.dist = (dv.getUint16(o, true) | (dv.getUint8(o+2) << 16)); o += 3; }
    if (f & 8) { d.incline = dv.getInt16(o, true)/10; o += 4; }
    if (f & 16) o += 4;
    if (f & 32) o += 1;
    if (f & 64) o += 1;
    if (f & 128) { d.kcal = dv.getUint16(o, true); o += 5; }
    if (f & 256) { d.hr = dv.getUint8(o); o += 1; }
  } catch(e) {}
  Object.assign(BT.data, d, {at:Date.now()});
  if (d.hr && Date.now() - BT.hrAt > 5000) setHr(d.hr, 'tapis');
}
function setHr(v, src){ if (src !== 'tapis') BT.hrAt = Date.now(); BT.hr = v; BT.hrSrc = src; BT.lastHrAt = Date.now(); showHr(); }
function showHr(){ const b = $('#cH'); if (b && (BT.hrDev || BT.hrSrc === 'tapis')) { b.textContent = BT.hr ? `♥ ${BT.hr}${BT.hrSrc === 'tapis' ? ' poignées' : ''}` : 'Cardio…'; b.classList.add('on'); } if (L.on && !L.running) drawLive(); }
/* ordres au tapis : ORD.n change à chaque pause, fin, arrêt ou déconnexion. Un ordre préparé avant ce changement ne part plus. */
const ORD = {n:0, t:0};
const coupeOrdres = () => { ORD.n++; clearTimeout(ORD.t); };
const enMarche = () => { const n = ORD.n; return () => n === ORD.n && L.on && L.running && !L.done; };
const pilote = () => !!(BT.cp && S.settings.autoCtl);
/* envoie un ordre à son tour ; ok() est vérifié juste avant l'écriture. Rend true (accepté, ou tapis muet), false (refusé, périmé ou erreur) */
function cpWrite(bytes, ok){
  const cp = BT.cp; if (!cp) return Promise.resolve(false);
  const r = BT.q.then(() => cpEnvoi(cp, bytes, ok)).catch(e => { console.warn('FTMS', e); btLog('envoi impossible : ' + (OPN[bytes[0]] || bytes[0])); return false; });
  BT.q = r; return r;
}
async function cpEnvoi(cp, bytes, ok){
  if (cp !== BT.cp || ok && !ok()) return false;
  btLog('envoi ' + (OPN[bytes[0]] || bytes[0]) + (bytes[0] === 2 ? ' ' + ((bytes[1] | bytes[2] << 8)/100) + ' km/h' : bytes[0] === 3 ? ' ' + (((bytes[1] | bytes[2] << 8) << 16 >> 16)/10) + ' %' : ''));
  let rep; const att = new Promise(f => rep = f); BT.att = {op:bytes[0], f:rep};
  await (cp.writeValueWithResponse ? cp.writeValueWithResponse(new Uint8Array(bytes)) : cp.writeValue(new Uint8Array(bytes)));
  if (!BT.repond) return true; // ce tapis n'a encore jamais répondu : inutile d'attendre
  const x = await Promise.race([att, new Promise(f => setTimeout(f, 700, 0))]);
  return x === 0 || x === 1;
}
/* valeur la plus proche que le tapis sait faire, d'après les plages qu'il annonce [mini, maxi, pas] */
function dansPlage(v, p, pasMax){ if (!p || !(p[1] > p[0])) return v; const s = p[2] > 0 && p[2] <= pasMax ? p[2] : 0; if (s) v = Math.round((v - p[0])/s)*s + p[0]; return Math.round(Math.min(p[1], Math.max(p[0], v))*100)/100; }
const plV = v => dansPlage(v, BT.range, .5), plI = i => dansPlage(i, BT.irange, 1);
const ftms = {
  control: ok => cpWrite([0x00], ok),
  start: ok => cpWrite([0x07], ok),
  stop: () => cpWrite([0x08, 0x01]),
  pause: () => cpWrite([0x08, 0x02]),
  speed: (v, ok) => { const x = Math.round(plV(v)*100); return cpWrite([0x02, x & 255, x >> 8], ok); },
  incline: (i, ok) => { const x = Math.round(plI(i)*10) & 0xffff; return cpWrite([0x03, x & 255, x >> 8], ok); }
};
/* journal Bluetooth (diagnostic visible dans Réglages) */
const OPN = {0:'prise de contrôle', 2:'vitesse', 3:'pente', 7:'démarrage', 8:'arrêt/pause'};
const RES = {1:'OK', 2:'non pris en charge', 3:'valeur refusée', 4:'échec', 5:'contrôle refusé'};
function btLog(t){ BT.log = (BT.log || []).slice(-39); const d = new Date(); BT.log.push(`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')} ${t}`); const el = $('#btlog'); if (el) el.textContent = BT.log.slice().reverse().join('\n'); }
async function connectTread(silentDev){
  if (!hasBT()) return modal(btHelp());
  try {
    let dev = silentDev;
    if (!dev) {
      const saved = S.btTread && S.btTread.name;
      dev = await navigator.bluetooth.requestDevice(saved && !connectTread.all ? {filters:[{name:saved}, {services:[0x1826]}], optionalServices:[0x1826, 0x180d, 0x180a]} : {acceptAllDevices:true, optionalServices:[0x1826, 0x180d, 0x180a]});
    }
    toast('Connexion à ' + (dev.name || 'tapis') + '…');
    const gatt = await dev.gatt.connect();
    let svc;
    try { svc = await gatt.getPrimaryService(0x1826); }
    catch(e){ gatt.disconnect(); return modal(`<h2>Pas de protocole standard</h2><p>« ${esc(dev.name||'Appareil')} » ne propose pas le service Bluetooth standard des tapis (FTMS). L'appli fonctionne quand même en <b>mode manuel</b> : elle vous annonce vitesse et pente, vous les réglez au tapis.</p><p class="mute">Vérifiez que l'appli Merach est fermée : le tapis n'accepte souvent qu'une seule connexion à la fois.</p><button data-close class="primary">Compris</button>`); }
    const td = await svc.getCharacteristic(0x2acd);
    td.addEventListener('characteristicvaluechanged', e => parseTreadmill(e.target.value));
    await td.startNotifications();
    coupeOrdres(); BT.tread = dev; BT.cp = null; BT.ctl = false; BT.want = {}; BT.refused = {}; BT.repond = false; BT.q = Promise.resolve(); BT.range = BT.irange = null; BT.arret = 0;
    S.btTread = {name: dev.name || '', id: dev.id}; save();
    try {
      const cp = await svc.getCharacteristic(0x2ad9);
      cp.addEventListener('characteristicvaluechanged', e => { const v = e.target.value; if (v.getUint8(0) !== 0x80) return;
        const op = v.getUint8(1), r = v.getUint8(2); BT.repond = true; if (BT.att && BT.att.op === op) BT.att.f(r); if (op === 0) BT.ctl = r === 1;
        if (r !== 1 && (op === 2 || op === 3)) BT.refused[op] = r;
        if (r === 1 && (op === 2 || op === 3)) delete BT.refused[op];
        btLog(`réponse ${OPN[op] || op} : ${RES[r] || r}`); });
      await cp.startNotifications(); BT.cp = cp; await ftms.control();
    } catch(e) { BT.cp = null; btLog('pas de point de contrôle : lecture seule'); }
    try { const st = await svc.getCharacteristic(0x2ada); st.addEventListener('characteristicvaluechanged', e => { const v = e.target.value, o = v.getUint8(0);
      const names = {1:'réinitialisé', 2:'arrêté/pause', 3:'arrêté par la clé de sécurité', 4:'démarré', 5:'vitesse cible changée', 6:'pente cible changée'}; btLog('état tapis : ' + (names[o] || ('code ' + o)) + (o === 5 && v.byteLength >= 3 ? ' → ' + (v.getUint16(1,true)/100) + ' km/h' : ''));
      if (o === 4) { BT.started = Date.now(); BT.arret = 0; BT.want = {}; } if (o === 1 || o === 2) BT.arret = Date.now(); if (o === 3) arretTapis('Arrêt de sécurité du tapis.'); }); await st.startNotifications(); } catch(e) {}
    try { const r = await (await svc.getCharacteristic(0x2ad4)).readValue(); BT.range = [r.getUint16(0,true)/100, r.getUint16(2,true)/100, r.byteLength >= 6 ? r.getUint16(4,true)/100 : 0]; btLog(`plage vitesse ${BT.range[0]}–${BT.range[1]} km/h`); } catch(e) {}
    try { const r = await (await svc.getCharacteristic(0x2ad5)).readValue(); BT.irange = [r.getInt16(0,true)/10, r.getInt16(2,true)/10, r.byteLength >= 6 ? r.getUint16(4,true)/10 : 0]; btLog(`plage pente ${BT.irange[0]}–${BT.irange[1]} %`); } catch(e) {}
    // cardio des poignées : service cardio standard du tapis, s'il existe
    try { const hs = await gatt.getPrimaryService(0x180d), hc = await hs.getCharacteristic(0x2a37);
      hc.addEventListener('characteristicvaluechanged', e => { const v = e.target.value, f = v.getUint8(0), h = f & 1 ? v.getUint16(1, true) : v.getUint8(1); if (h > 30 && Date.now() - BT.hrAt > 5000) setHr(h, 'tapis'); });
      await hc.startNotifications(); BT.treadHr = true; btLog('cardio des poignées disponible'); } catch(e) { BT.treadHr = false; }
    dev.addEventListener('gattserverdisconnected', () => { coupeOrdres(); BT.tread = null; BT.cp = null; BT.ctl = false; renderConn(); btLog('tapis déconnecté'); if (L.on) say('Tapis déconnecté. Passage en mode manuel : vitesse et distance sont estimées.'); });
    renderConn(); btLog('connecté à ' + (dev.name || 'tapis')); toast(BT.cp ? 'Tapis connecté : pilotage automatique possible' : 'Tapis connecté en lecture seule');
    if (L.on && L.running) applyStep();
  } catch(e) { if (e.name !== 'NotFoundError') { toast('Connexion impossible : ' + e.message); btLog('échec connexion : ' + e.message); } }
}
/* reconnexion sans fenêtre au lancement, si Chrome le permet (appareil déjà autorisé) */
async function autoConnect(){
  if (!hasBT() || !navigator.bluetooth.getDevices || !S.btTread || BT.tread) return false;
  try {
    const devs = await navigator.bluetooth.getDevices(), dev = devs.find(d => d.id === S.btTread.id) || devs.find(d => d.name && d.name === S.btTread.name);
    if (!dev) return false;
    btLog('recherche du tapis…');
    if (dev.watchAdvertisements) {
      const ac = new AbortController();
      dev.addEventListener('advertisementreceived', () => { ac.abort(); connectTread(dev); }, {once:true});
      await dev.watchAdvertisements({signal: ac.signal});
      setTimeout(() => ac.abort(), 60000);
    } else await connectTread(dev);
    return true;
  } catch(e) { btLog('reconnexion auto impossible : ' + e.message); return false; }
}
/* vérifie chaque seconde que le tapis a bien pris la consigne, sinon la renvoie (le tapis refuse souvent pendant son compte à rebours) */
function reconcile(){
  if (!pilote() || !L.on || !L.running || !step()) return;
  const ok = enMarche(), now = Date.now(), fresh = BT.data.at && now - BT.data.at < 4000, W = BT.want = BT.want || {};
  const chk = (k, want, have, tol, send) => {
    if (!W[k] || W[k].v !== want) { W[k] = {v:want, at:now, n:0, bon:0}; return; }
    if (!fresh || have == null) return;
    if (Math.abs(have - want) <= tol) { if (now - BT.play > 12000) W[k].bon++; return; }
    if (W[k].bon >= 4) { if (!W[k].main) { W[k].main = 1; btLog(`${k === 'v' ? 'vitesse' : 'pente'} changée au pupitre : ${have}`); toast(`${k === 'v' ? 'Vitesse' : 'Pente'} réglée au tapis : gardée jusqu'à la prochaine étape`); } return; }
    const baisse = k === 'v' && have < want && (BT.arret || BT.bouge && have < .3 || have < (W[k].h ?? 0) - .05); W[k].h = have; if (baisse) return; // il ralentit ou s'arrête : surveilleArret() décide
    if (W[k].n >= 5 || now - W[k].at < 3500) return;
    W[k].n++; W[k].at = now; btLog(`renvoi ${k === 'v' ? 'vitesse ' + want + ' km/h' : 'pente ' + want + ' %'} (le tapis est à ${have})`);
    ftms.control(ok).then(() => send(want, ok));
    if (W[k].n === 5) { btLog(`le tapis n'applique pas la ${k === 'v' ? 'vitesse' : 'pente'} demandée`); toast(`Le tapis ne prend pas la ${k === 'v' ? 'vitesse' : 'pente'} : réglez-la à la main`); }
  };
  chk('v', plV(tgtV()), BT.data.speed, .25, ftms.speed);
  chk('i', plI(tgtI()), BT.data.incline, .6, ftms.incline);
}
/* tapis arrêté au pupitre : la séance se met en pause, et rien ne repart sans « Reprendre ». Les premières secondes sont ignorées (compte à rebours du tapis, fin d'un ralentissement). */
function surveilleArret(){
  if (!pilote() || !L.running) return false;
  const now = Date.now(), age = now - (BT.data.at || 0), v = BT.data.speed, depuis = now - BT.play;
  if (age < 3000 && v > .5 && depuis > 8000) BT.bouge = true;
  if (BT.arret && now - BT.arret > 15000) BT.arret = 0;
  const nul = age < 3000 && v != null && v < .3; BT.nuls = nul && BT.bouge ? BT.nuls + 1 : 0;
  if (!(BT.nuls >= 3 || BT.arret - BT.play > 3000 && now - BT.arret > 1500 && (nul || age >= 3000))) return false;
  arretTapis('Tapis arrêté. Séance en pause.'); return true;
}
function arretTapis(t){ btLog(t); coupeOrdres(); BT.arret = 0; if (L.on && L.running) pause(t); }
async function connectHr(){
  if (!hasBT()) return modal(btHelp());
  try {
    const dev = await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]});
    const ch = await (await (await dev.gatt.connect()).getPrimaryService('heart_rate')).getCharacteristic('heart_rate_measurement');
    ch.addEventListener('characteristicvaluechanged', e => { const v = e.target.value, f = v.getUint8(0); setHr(f & 1 ? v.getUint16(1, true) : v.getUint8(1), 'capteur'); });
    await ch.startNotifications(); BT.hrDev = dev; BT.hrName = dev.name || 'montre';
    setTimeout(() => { if (BT.hrDev && !(BT.lastHrAt && Date.now() - BT.lastHrAt < 10000)) modal(`<h2 style="margin-top:0">Connecté, mais aucune FC reçue</h2><p>« ${esc(BT.hrName)} » est connecté mais n'envoie pas encore de battements.</p><ul><li>Sur la montre, l'appli doit être <b>ouverte et au premier plan</b>, avec une FC affichée.</li><li>Dans ses réglages, activez <b>Always On</b>.</li><li>Fermez les autres applis qui utilisent la montre comme capteur (Zwift, Kinomap…).</li><li>Touchez « Cardio » pour déconnecter, puis reconnectez.</li></ul><button data-close class="primary">Compris</button>`); }, 15000);
    dev.addEventListener('gattserverdisconnected', () => { BT.hrDev = null; renderConn(); });
    renderConn(); toast('Cardio connecté');
  } catch(e) { if (e.name !== 'NotFoundError') toast('Cardio : ' + e.message); }
}
function btHelp(){
  return `<h2>Bluetooth indisponible ici</h2><p>La connexion au tapis passe par le Bluetooth du navigateur. Elle fonctionne dans <b>Chrome sur Android</b> (et Chrome ou Edge sur ordinateur), avec l'appli ouverte depuis son adresse web, pas dans un aperçu intégré.</p>
  <p>En attendant, la séance marche en <b>mode manuel</b> : l'appli annonce chaque changement, vous réglez le tapis vous-même.</p><button data-close class="primary">Compris</button>`;
}
function renderConn(){
  $('#conn').innerHTML = `<button class="pill ${BT.tread?'on':''}" id="cT">${BT.tread ? (BT.cp ? 'Tapis piloté' : 'Tapis (lecture)') : 'Tapis'}</button><button class="pill ${BT.hrDev?'on':''}" id="cH">${BT.hrDev ? (BT.hr ? '♥ ' + BT.hr : 'Cardio…') : 'Cardio'}</button>`;
  $('#cT').onclick = () => BT.tread ? (BT.tread.gatt.disconnect()) : connectTread();
  $('#cH').onclick = () => BT.hrDev ? (BT.hrDev.gatt.disconnect()) : connectHr();
  $('#cT').style.minHeight = $('#cH').style.minHeight = '36px';
  if (L.on) drawLive();
}

/* ---------- voix et bips ---------- */
let AC;
function beep(f=880, ms=160, n=1){
  if (!S.settings.beeps) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    for (let k=0;k<n;k++){ const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime + k*(ms+120)/1000;
      o.frequency.value = f; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.4, t0+.02); g.gain.exponentialRampToValueAtTime(.0001, t0+ms/1000);
      o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0+ms/1000+.05); } } catch(e) {}
}
function say(t){
  if (!S.settings.voice || !window.speechSynthesis) return;
  try { const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 1.02; u.onend = () => { VC.quietUntil = Date.now() + 700; }; const v = speechSynthesis.getVoices().find(v => /^fr/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch(e) {}
}
const sayNum = x => String(x).replace('.', ' virgule ');

/* ---------- séance live ---------- */
const L = {on:false};
function startFromPlan(pd){ newLive(genSession(pd), pd.date); }
function newLive(sess, planDate){
  if (!sess.gpx && S.decor && WALKS) { const w = WALKS.find(x => x.walk === S.decor); // séance au temps : la balade sert de décor, vitesses et pentes de la séance inchangées
    if (w) sess = {...sess, decor:{walk:w.walk, name:w.name, km:w.km, from:((S.walks || {})[w.walk] || {}).at || 0}}; }
  Object.assign(L, {on:true, sess, planDate, idx:0, stepT:0, elapsed:0, running:false, done:false, dist:0, distEst:0, saut:0, kcal:0, hrs:[], hrLine:[], track:[], ann10:0, lastBeep:null, elev:0, gT0:null, gtrack:[], gLastKm:0, d0:null, locked:false, outHi:0, outLo:0, testHrs:[], offV:0, offI:0, manualV:null, manualI:null, decV:0, alertAt:0, outAt:0, workV:[], ref:null, cible:ANA.cible(sess), startedAt:new Date().toISOString()});
  PE.neuve(); location.hash = 'live'; if (location.hash === '#live') RENDER.live();
}
function loadLive(){ try { return JSON.parse(localStorage.getItem(LIVEKEY)); } catch(e) { return null; } }
function saveLive(){ try { localStorage.setItem(LIVEKEY, JSON.stringify({...L, running:false})); saveLive.ko = 0; }
  catch(e) { if (!saveLive.ko || Date.now() - saveLive.ko > 120000) { saveLive.ko = Date.now(); toast('Mémoire pleine : la séance en cours n\'est plus sauvegardée. Ne fermez pas l\'appli avant de l\'avoir enregistrée.'); } } }
function leaveLive(){ LMAP = null; fermeCarte(); if (!L.on) radioStop(); const f = $('#gmap iframe'); if (f) f.remove(); }
function clearLive(){ try { localStorage.removeItem(LIVEKEY); } catch(e) {} }
function resumeLive(x){ Object.assign(L, x, {on:true, running:false}); location.hash = 'live'; RENDER.live(); }
const step = () => L.sess.steps[L.idx];
const bornV = v => Math.min(S.profile.vmax, L.sess.gpx && L.sess.gpx.walk ? WALKVMAX : 99, Math.max(1, r1(v)));
/* vitesse prévue d'une étape ; sur un parcours, l'écart choisi avec + / − (L.decV) vaut jusqu'à la fin, sauf pour le ralentissement d'arrivée */
const vPrev = x => L.sess.gpx && !x.fin ? bornV(x.v + (L.decV || 0)) : x.v;
const tgtV = () => bornV(L.manualV ?? vPrev(step()));
const tgtI = () => Math.min(S.profile.imax, Math.max(0, (L.manualI ?? step().i)));
const mesuree = () => !!BT.tread && BT.data.speed != null && Date.now() - BT.data.at < 5000;
function curV(){ if (mesuree()) return BT.data.speed; return L.running ? tgtV() : 0; }
function curI(){ if (BT.tread && BT.data.incline != null && Date.now() - BT.data.at < 5000) return BT.data.incline; return tgtI(); }
function curHr(){ return BT.lastHrAt && Date.now() - BT.lastHrAt < 10000 ? BT.hr : 0; }
let wake = null;
async function keepAwake(on){ try { if (on && navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } else if (!on && wake) { await wake.release(); wake = null; } } catch(e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && L.running) keepAwake(true); });

async function applyStep(){
  const ok = enMarche(); if (!step() || !pilote() || !ok()) return; // en pause, rien ne part : la reprise enverra les valeurs du moment
  await ftms.control(ok); if (ok()) await ftms.speed(tgtV(), ok); if (ok()) await ftms.incline(tgtI(), ok);
}
function announce(){
  const s = step(); if (!s) return;
  beep(1046, 200, 2);
  const auto = pilote();
  say(`${s.label}${s.endKm != null ? '' : '. ' + dureeDite(s.d)}. ${!L.running ? 'À la reprise,' : auto ? 'Le tapis passe' : 'Réglez'} à ${sayNum(vPrev(s))} kilomètres heure, pente ${s.i} pour cent.`);
}
let tick = null;
function startTimer(){ clearInterval(tick); onTick.t = performance.now(); onTick.r = 0; tick = setInterval(onTick, 1000); }
setInterval(() => { if (L.on && !L.running && !L.done && $('#lnow')) drawLive(); }, 1000); // avant le départ et en pause : vitesse, heure d'arrivée et pastilles restent justes
let depart = false; // un départ est en cours : un deuxième appui ne fait rien
async function play(){
  if (!L.on || L.done || L.running || depart) return;
  depart = true; try { await partir(); } finally { depart = false; }
}
async function partir(){
  if (!BT.tread && S.btTread && hasBT() && S.settings.autoCtl && !L.askedConn) { L.askedConn = true; await connectTread(); if (!L.on || L.done) return; }
  AC = AC || (window.AudioContext ? new AudioContext() : null); try { AC && AC.resume(); } catch(e) {}
  coupeOrdres(); L.running = true; keepAwake(true); const ok = enMarche();
  BT.play = Date.now(); BT.bouge = false; BT.nuls = BT.arret = 0; BT.refused = {};
  if (pilote()){ await ftms.control(ok); await ftms.start(ok); if (!ok()) return; BT.want = {}; ORD.t = setTimeout(applyStep, 4000); }
  if (L.elapsed === 0) { say(`C'est parti : ${L.sess.title}, ${Math.round(L.sess.total/60)} minutes.`); }
  announce(); applyStep(); startTimer(); if (S.settings.autoLock && !L.locked) setLock(true); drawLive();
}
async function pause(t){ // t : texte à dire quand c'est le tapis qui s'est arrêté ; il n'y a alors rien à lui envoyer
  coupeOrdres(); L.running = false; clearInterval(tick); keepAwake(false); saveLive(); drawLive();
  garderPos(); say(t || 'Pause.'); if (t) toast(t + ' Touchez « Reprendre » pour repartir.'); else await arreter(ftms.pause);
}
/* demande l'arrêt au tapis ; un refus est retenté une fois, puis signalé */
async function arreter(f){
  if (!pilote()) return; const n = ORD.n; if (await f() || n !== ORD.n) return;
  const encore = () => n === ORD.n; await ftms.control(encore); if (!encore() || await f() || !encore()) return;
  if (mesuree() && BT.data.speed < .3) return;
  toast('Le tapis n\'a pas confirmé l\'arrêt : arrêtez-le à la main.'); say('Attention. Arrêtez le tapis à la main.');
}
/* étape passée à la main : la balade avance jusqu'au début de la suivante. L.saut = kilomètres du trajet passés sans les marcher ; L.dist reste la distance vraiment faite */
function passeEtape(){
  const s = step(); if (!s || !L.sess.gpx && !L.sess.decor) return;
  if (s.endKm != null) L.saut = (L.saut || 0) + Math.max(0, s.endKm - gd()); else if (L.sess.gpx) L.sess.gpx.warmKm = L.dist; else L.saut = (L.saut || 0) + Math.max(0, stepRem())*tgtV()/3600;
}
function nextStep(skip, trop = 0){ // trop : secondes déjà passées sur l'étape suivante, après un blocage de l'appareil
  if (skip) passeEtape();
  L.idx++; for (let x; trop > 0 && (x = L.sess.steps[L.idx]) && x.endKm == null && trop >= x.d; L.idx++) trop -= x.d;
  L.stepT = step() && step().endKm == null ? trop : 0; L.manualV = L.manualI = null; L.ann10 = 0; L.lastBeep = null;
  if (L.idx >= L.sess.steps.length) return finish();
  announce(); applyStep(); drawLive(true); if (skip) { if (!L.running) follow(true); garderPos(); saveLive(); }
}
function onTick(){
  if (!L.running) return;
  // tout suit l'horloge de l'appareil : si l'appli se fige quelques secondes, temps, distance, dénivelé et calories avancent ensemble. Au-delà de 2 minutes, l'appareil était en veille : on ne compte rien
  const now = performance.now(); let dt = Math.max(0, (now - onTick.t)/1000); onTick.t = now;
  if (dt > 120) { toast(`Appli en veille ${Math.round(dt/60)} min : ce temps n'est pas compté`); dt = 1; }
  onTick.r += dt; const n = Math.max(0, Math.round(onTick.r)); onTick.r -= n; if (surveilleArret()) return;
  const s = step(), v = curV(), i = curI(), hr = curHr(), kg = curWeight(), t0 = L.elapsed, s0 = L.stepT, tous = k => Math.floor(L.elapsed/k) > Math.floor(t0/k);
  L.elapsed += n; L.stepT += n;
  // la distance vient de la vitesse mesurée : le compteur du tapis avance par à-coups et repart de zéro après un arrêt, ce qui figeait la balade
  L.dist += v*dt/3600; if (!mesuree()) L.distEst = (L.distEst || 0) + v*dt/3600;
  L.kcal += kcalMin(v, i, kg)*dt/60; L.elev = (L.elev||0) + v/3.6*Math.max(0,i)/100*dt;
  if (!n) return;
  if (L.sess.gpx) ghostTick(t0);
  if (wk()) anecdote();
  if (hr) { L.hrs.push(hr); if (s.test && L.stepT > s.d - 300) L.testHrs.push(hr); }
  if (s.work) L.workV.push(v);
  if (tous(5)) L.track.push([L.elapsed, r1(v), r1(i), hr||0, ANA.rang(L.cible, L.idx, L.sess.gpx ? gd() : 0)]);
  if (tous(15)) saveLive();
  reconcile();
  // alertes zone cardio
  if (hr && L.stepT > 90){
    const zr = zones()[s.z];
    if (hr > zr[1] + 4) { L.outHi = (L.outHi||0) + 1; if (L.outHi > 15 && Date.now() - L.alertAt > 90000){ L.alertAt = Date.now(); beep(440, 300, 3); say(`Fréquence cardiaque ${hr}, au-dessus de la zone. Ralentissez un peu.`); } }
    else L.outHi = 0;
    if (s.z >= 2 && hr < zr[0] - 8) { L.outLo = (L.outLo||0) + 1; if (L.outLo > 60 && Date.now() - L.alertAt > 180000){ L.alertAt = Date.now(); beep(660, 150, 1); say('Vous êtes sous la zone visée, vous pouvez accélérer légèrement.'); } }
    else L.outLo = 0;
  }
  if (hr && tous(2)) (L.hrLine = L.hrLine || []).push([L.elapsed, hr]);
  if (s.endKm == null && L.sess.gpx && L.idx === 0) L.sess.gpx.warmKm = L.dist; // distance faite pendant l'échauffement
  const rem = stepRem();
  if (rem <= 10 && !L.ann10 && L.sess.steps[L.idx+1] && L.stepT > 5) { L.ann10 = 1; const n = L.sess.steps[L.idx+1]; say(`Dans 10 secondes : ${n.label}, ${sayNum(vPrev(n))} kilomètres heure.`); }
  if (rem <= 3 && rem > 0 && rem !== L.lastBeep) { L.lastBeep = rem; beep(rem === 1 ? 990 : 660, 120); }
  if (rem <= 0) return nextStep(false, s.endKm == null ? Math.round(L.stepT - s.d) : 0);
  if (s.endKm == null && s.d >= 240 && s0 < Math.floor(s.d/2) && L.stepT >= Math.floor(s.d/2)) say(`Mi-étape. ${hr ? 'Cardio ' + hr + '.' : ''}`);
  drawLive();
}
function adjust(dv, di){
  if (!L.on) return;
  if (dv) { const a = tgtV(), b = bornV(a + dv);
    if (L.sess.gpx && !step().fin) { L.decV = r1((L.decV || 0) + b - a); if (L.manualV != null) L.manualV = b; } else L.manualV = b; }
  if (di) L.manualI = Math.min(S.profile.imax, Math.max(0, (L.manualI ?? step().i) + di));
  if (pilote() && L.running){ const ok = enMarche(); if (dv) ftms.speed(tgtV(), ok); if (di) ftms.incline(tgtI(), ok); } // en pause : gardé pour la reprise
  drawLive();
}
async function finish(){
  if (VC.on) voiceStop(); setLock(false);
  coupeOrdres(); L.running = false; L.done = true; clearInterval(tick); keepAwake(false); arreter(ftms.stop);
  beep(880, 250, 3); say(`Séance terminée. Bravo ! ${r1(L.dist)} kilomètres et ${Math.round(L.kcal)} kilocalories.`);
  if (L.sess.decor) { S.walks = S.walks || {}; const w = S.walks[L.sess.decor.walk] = S.walks[L.sess.decor.walk] || {}; w.at = r1x(walkKm()); save(); } garderPos(); radioStop();
  saveLive(); feedback();
}
const ANA = Analyse({$, esc, parse, ymd, addDays, today, fdate, fmin, r1, MONTHS, S:() => S, qui:() => USERS.active, zones, zoneOf, planDays, doneOn, nWeeks, phaseOf, modal, RNAME:r => RNAME(r)}); // conformité, courbes, calendrier (analyse.js)
const dateLive = () => L.startedAt.slice(0,10) === today() ? today() : ymd(new Date(L.startedAt));
/* séance prévue le jour de la balade et pas encore faite : la balade peut la remplacer dans le plan */
function prevueLive(){ if (!L.sess.gpx || L.planDate) return null; const d = dateLive(); return doneOn(d).length ? null : planDays().find(x => x.date === d && x.st !== 'skipped') || null; }
function feedback(){
  const pv = prevueLive();
  const avg = L.hrs.length ? Math.round(L.hrs.reduce((a,b)=>a+b,0)/L.hrs.length) : '';
  modal(`<h2 style="margin-top:0">Séance terminée</h2>
   <div class="grid"><div class="stat"><b>${fmin(L.elapsed)}</b><span>durée</span></div><div class="stat"><b>${r1(L.dist)} km</b><span>distance</span></div><div class="stat"><b>${Math.round(L.kcal)}</b><span>kcal</span></div></div>
   <label>Ressenti de l'effort (1 très facile, 10 maximal)</label><div class="rpe" id="rpe">${Array.from({length:10},(_,k)=>`<button data-v="${k+1}">${k+1}</button>`).join('')}</div>
   <label for="fhr">FC moyenne (bpm) ${avg ? '· mesurée' : '· si vous l\'avez sur la montre'}</label><input id="fhr" type="number" inputmode="numeric" value="${avg}">
   <label for="fnote">Remarque (douleurs, fatigue, sensations…)</label><textarea id="fnote" rows="2"></textarea>${pv ? `
   <div class="days" style="margin-top:12px"><label><input type="checkbox" id="fplan" ${pv.role === 'test' ? '' : 'checked'}>Compter comme la séance du jour (${esc(genSession(pv).title)})</label></div>` : ''}
   <div class="row" style="margin-top:14px"><button class="primary" id="fsave">Enregistrer</button><button class="danger" id="fdrop">Ne pas enregistrer</button></div>`);
  let rpe = 0;
  $('#rpe').onclick = e => { const b = e.target.closest('button'); if (!b) return; rpe = +b.dataset.v; $('#rpe').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); };
  $('#fsave').onclick = () => { if (!rpe) return toast('Choisissez un ressenti de 1 à 10'); if (pv && $('#fplan').checked) { L.planDate = pv.date; L.ref = ANA.ref(genSession(pv)); } // la balade remplace la séance du plan : c'est à elle qu'on la compare
    recordLive(rpe, parseInt($('#fhr').value)||null, $('#fnote').value.trim()); };
  $('#fdrop').onclick = () => { clearLive(); L.on = false; closeModal(); location.hash = 'today'; };
}
function recordLive(rpe, avgHr, note){
  const testHr = L.testHrs.length > 60 ? Math.round(L.testHrs.reduce((a,b)=>a+b,0)/L.testHrs.length) : null;
  const sess = {id:uid(), date:dateLive(), planDate:L.planDate, role:L.sess.role, title:L.sess.title,
    dur:L.elapsed, dist:Math.round(L.dist*100)/100, kcal:Math.round(L.kcal), avgHr, maxHr: L.hrs.length ? Math.max(...L.hrs) : null,
    avgSpeed: L.elapsed ? r1(L.dist/(L.elapsed/3600)) : 0, workSpeed: L.workV.length ? r1(L.workV.reduce((a,b)=>a+b,0)/L.workV.length) : null,
    plannedWork: (() => { const w = L.sess.steps.filter(s=>s.work); return w.length ? r1(w.reduce((a,s)=>a+s.v*s.d,0)/w.reduce((a,s)=>a+s.d,0)) : null; })(),
    workZone: (L.sess.steps.find(s=>s.work)||{}).z || 2, plannedDur: L.sess.total, rpe, note, testHr, source:'live', track:L.track, elev:Math.round(L.elev||0)};
  if (L.cible) sess.cible = L.cible; if (L.ref) sess.ref = L.ref; const cr = ANA.criteres(sess); if (cr) sess.cr = cr;
  if (L.distEst > .05) sess.distEst = Math.round(L.distEst*100)/100; // kilomètres estimés, sans mesure du tapis
  const gh = ghostSave(); if (gh) { sess.gpxTime = gh.time; sess.ghostBeat = gh.beat; }
  S.sessions.push(sess); adapt(sess); save(); clearLive(); L.on = false; closeModal();
  toast(gh && gh.beat ? 'Record battu sur ce parcours !' : 'Séance enregistrée'); checkBadges(); location.hash = 'progres';
}
/* adaptation du plan selon ressenti, FC et vitesses réellement tenues */
function adapt(s){
  const info = RINFO[s.role]; if (!info || !info.ref) return;
  if (s.plannedDur && s.dur < s.plannedDur*.7) return; // séance écourtée : pas d'ajustement
  const key = info.ref, old = S.refs[key]; let nv = old, why = '';
  const zr = zones()[s.workZone || 2], hrHigh = s.avgHr && s.avgHr > zr[1] + 3, hrLow = s.avgHr && s.avgHr < zr[0];
  if (s.workSpeed && s.plannedWork && Math.abs(s.workSpeed - s.plannedWork) >= .3){ nv = old + (s.workSpeed - s.plannedWork)*.7; why = 'vous avez ajusté la vitesse pendant la séance'; }
  else if (s.rpe >= info.rpe + 2 || hrHigh){ nv = old - (key==='fast' ? .4 : .3); why = hrHigh ? 'FC au-dessus de la zone' : 'séance ressentie trop dure'; }
  else if (s.rpe <= info.rpe - 2 && !hrHigh){ nv = old + (key==='fast' ? .5 : .3); why = hrLow ? 'séance facile et FC sous la zone' : 'séance ressentie facile'; }
  const lim = {walk:[4,7.5], hill:[3.5,7], run:[6,S.profile.vmax-1], fast:[7,S.profile.vmax]}[key];
  nv = Math.min(lim[1], Math.max(lim[0], r1(nv)));
  if (nv !== old){
    S.refs[key] = nv;
    const name = {walk:'marche rapide', hill:'marche en pente', run:'footing', fast:'fractionné'}[key];
    S.adjust.push({date:today(), key, from:old, to:nv, text:`allure ${name} ${old} → ${nv} km/h (${why}).`});
  }
}
RENDER.live = () => {
  if (!L.on){
    document.body.classList.remove('locked');
    const np = nextPlanned(), routes = S.routes || [];
    $('#v-live').innerHTML = `<h1>Séance</h1><p class="mute">Lancez la séance du jour, une séance libre ou un parcours GPX.</p>
      <div class="card">${np ? `<h3>Prochaine séance prévue : ${esc(genSession(np).title)}</h3><p class="mute">${esc(fdate(np.date))}</p>${decorHtml()}<button class="primary" id="lgo">Démarrer</button>` : ''}</div>
      ${customHtml()}
      <div class="card"><h3>Balades 3D</h3><p class="mute">Marchez dans 30 lieux du monde et quatre mondes imaginaires. La vue avance à la vitesse du tapis.</p><div class="row"><a class="btn" href="#balades">Choisir une balade</a></div></div>
      <div class="card"><h3>Parcours GPX</h3><p class="mute">Importez la trace d'une rando ou d'une course : le tapis reproduit ses montées (les descentes passent à 0 %), avec la carte et le dénivelé pendant la séance.</p>
        <label class="btn" style="display:inline-flex;align-items:center;margin:8px 0;color:var(--ink)">Importer un fichier .gpx<input type="file" id="gpxf" accept=".gpx,application/gpx+xml,application/xml,text/xml" hidden></label>
        <div id="gpxlist">${routes.map((r,k) => `<div class="spread" style="padding:8px 0;border-top:1px solid var(--line)"><span><b>${esc(r.name)}</b><br><small>${r.km} km · D+ ${r.dplus} m${r.best ? ' · record ' + fmin(r.best.time) : ''}</small></span><span class="row"><button data-gr="${k}">Choisir</button><button class="ghost" data-gd="${k}" aria-label="Supprimer" style="padding:6px 12px">×</button></span></div>`).join('')}</div>
        <div id="gpxcfg"></div></div>
      <div class="card"><h3>Séance libre</h3><div class="fields"><div><label for="fv">Vitesse (km/h)</label><input id="fv" type="number" step="0.1" value="${S.refs.walk}"></div><div><label for="fi">Pente (%)</label><input id="fi" type="number" value="2"></div><div><label for="fd">Durée (min)</label><input id="fd" type="number" value="30"></div></div>
      ${np ? '' : decorHtml()}<div class="row" style="margin-top:12px"><button id="lfree">Démarrer la séance libre</button></div></div>
      <div class="card"><h3>Connexions</h3><p class="mute">Allumez le tapis, fermez l'appli Merach, puis touchez « Tapis » en haut. Pour la Galaxy Watch, lancez Heart for Bluetooth sur la montre puis touchez « Cardio ».</p>
      <div class="row"><button id="lct">Connecter le tapis</button><button id="lch">Connecter le cardio</button></div></div>`;
    if (np) $('#lgo').onclick = () => startFromPlan(np);
    $('#lct').onclick = () => connectTread(); $('#lch').onclick = connectHr; bindCustom(); bindDecor();
    $('#gpxf').onchange = async e => { const f = e.target.files[0]; if (!f) return;
      try { const r = parseGpx(await f.text(), f.name.replace(/\.gpx$/i,'')); S.routes = [r, ...(S.routes||[])].slice(0, 8); save(); RENDER.live(); gpxConfig(0); }
      catch(err) { toast(err.message || 'Fichier GPX illisible'); } };
    $('#v-live').querySelectorAll('[data-gr]').forEach(b => b.onclick = () => gpxConfig(+b.dataset.gr));
    $('#v-live').querySelectorAll('[data-gd]').forEach(b => b.onclick = () => { S.routes.splice(+b.dataset.gd, 1); save(); RENDER.live(); });
    $('#lfree').onclick = () => { const v = +$('#fv').value || 6, i = +$('#fi').value || 0, d = +$('#fd').value || 30;
      newLive({date:today(), role:'libre', title:'Séance libre', desc:'', total:d*60, steps:[{d:180, v:4.8, i:1, z:1, label:'Échauffement'}, {d:Math.max(60,(d-5)*60), v, i, z:2, label:'Séance libre', work:true}, {d:120, v:4.5, i:0, z:1, label:'Retour au calme'}]}, null); };
    return;
  }
  const G = L.sess.gpx, plein = !!G || !!(L.sess.decor && !S.settings.classique); // plein : vue 3D ou carte, avec les mêmes fenêtres et les mêmes réglages, voir pleinecran.js
  $('#v-live').innerHTML = plein ? PE.html() : `<div class="live fit" id="lfit">
    <div class="now" id="lnow">
      <div class="spread nowtop"><span class="kicker" id="lstepn"></span><span class="row" style="gap:6px;flex-wrap:nowrap"><button class="ghost tiny" id="llock" aria-label="Verrouiller l'écran"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" class="ico"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></button>${L.sess.decor ? '<button class="ghost tiny" id="gwalk">Balade</button>' : ''}<button class="ghost tiny" id="lsteplist">Étapes</button></span></div>
      <h2 id="llabel"></h2>
      <small id="lnext" class="mute" style="text-align:center;display:block"></small>
      <div class="ringwrap">
        <div class="rside">${runnerSvg()}<button class="ringbtn" id="lm30" aria-label="Retirer 30 secondes">−30</button></div>
        <div class="ringbox"><svg viewBox="0 0 220 220" class="ring" aria-hidden="true">
          <defs><clipPath id="rclip"><circle cx="110" cy="110" r="84"/></clipPath></defs>
          <circle cx="110" cy="110" r="86" class="ring-in"/>
          <circle cx="110" cy="110" r="98" class="ring-bg"/>
          <circle cx="110" cy="110" r="98" class="ring-fg" id="rfg" transform="rotate(-90 110 110)"/>
          <circle r="9" id="rdot" cx="110" cy="12"/>
          <text x="110" y="70" text-anchor="middle" class="ring-sm" id="rstep"></text>
          <text x="110" y="122" text-anchor="middle" class="ring-big" id="rrem"></text>
          <text x="110" y="152" text-anchor="middle" class="ring-sm" id="rtot"></text>
        </svg></div>
        <div class="rside right"><button class="ringbtn" id="lp30" aria-label="Ajouter 30 secondes">+30</button></div>
      </div>
      <svg class="sprof" id="sprof" viewBox="0 0 300 56" preserveAspectRatio="none" aria-hidden="true">${ringBg()}</svg>
      <div class="sprofleg"><span id="sp0">0:00</span><span><i class="sw-v"></i>vitesse <i class="sw-i"></i>pente</span><span id="sp1"></span></div>
      <small id="vheard" aria-live="polite"></small>
    </div>
    <div class="side">
      <div class="metrics4">
        <div class="m"><small data-u="km/h">Vitesse</small><div><span class="big" id="mv"></span><span class="unit">km/h</span></div><div class="tgt" id="mvt"></div></div>
        <div class="m"><small data-u="%">Pente</small><div class="pente"><div><span class="big" id="mi"></span><span class="unit">%</span></div>
          <svg viewBox="0 0 120 70" class="slope" aria-hidden="true"><line x1="6" y1="62" x2="114" y2="62" class="sl-ground"/><g id="sdeck"><rect x="10" y="52" width="100" height="10" rx="5" class="sl-deck"/><circle cx="96" cy="46" r="5" class="sl-man"/></g></svg></div><div class="tgt" id="mit"></div></div>
        <div class="m hr"><small data-u="bpm">Cardio</small><div><span class="big" id="mh"></span><span class="unit">bpm</span></div><div class="tgt" id="mht"></div><div class="zonestrip"><i class="z1"></i><i class="z2"></i><i class="z3"></i><i class="z4"></i><i class="z5"></i><b id="mhz"></b></div></div>
        <div class="m"><small data-u="km">Distance</small><div><span class="big" id="md"></span><span class="unit">km</span></div><div class="tgt" id="mk"></div></div>
      </div>
      <div class="card hrcard"><div class="spread"><small><b>Fréquence cardiaque</b></small><small id="hrstat"></small></div><svg class="chart" id="hrc"></svg></div>
    </div>
    <div class="lbar">
      <div class="adj"><button data-a="v-">− 0,5<small>km/h</small></button><button data-a="v+">+ 0,5<small>km/h</small></button><button data-a="i-">− 1<small>% pente</small></button><button data-a="i+">+ 1<small>% pente</small></button></div>
      <div class="ctrls"><button class="primary" id="lplay"></button><button id="lskip">Suivante</button><button class="danger" id="lstop">Terminer</button><button id="lmic" class="mic" aria-pressed="false" aria-label="Commande vocale"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span class="sr">Micro</span></button></div>
    </div>
    <div class="lock" id="lockov" hidden><div class="lockbox"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" class="ico"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
      <p>Écran verrouillé</p><button class="primary" id="lkplay"></button><button class="hold" id="lkopen"><i></i><span>Maintenir pour déverrouiller</span></button></div></div>
  </div>`;
  $('#llock').onclick = () => setLock(true);
  $('#lkplay').onclick = () => L.running ? pause() : play();
  holdButton($('#lkopen'), () => setLock(false));
  setLock(!!L.locked);
  $('#lplay').onclick = () => L.running ? pause() : play();
  $('#lskip').onclick = () => nextStep(true);
  $('#lmic').onclick = () => VC.on ? voiceStop() : voiceStart(); renderMic();
  $('#lsteplist').onclick = () => { showSteps(L.sess); $('#sheet').insertAdjacentHTML('beforeend', '<div class="row" style="margin-top:12px"><button id="vh2">Commandes vocales</button></div>'); $('#vh2').onclick = voiceHelp; };
  $('#lstop').onclick = () => { if (L.elapsed < 60) { const m = L.running; coupeOrdres(); L.running = L.on = false; keepAwake(false); if (m) arreter(ftms.stop); radioStop(); clearLive(); clearInterval(tick); location.hash = 'today'; return; } finish(); };
  if (!plein){ $('#lm30').onclick = () => shiftStep(-30); $('#lp30').onclick = () => shiftStep(30); }
  $('#v-live').querySelector('.adj').onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; adjust(a==='v+'?.5:a==='v-'?-.5:0, a==='i+'?1:a==='i-'?-1:0); };
  fermeCarte(); LMAP = null;
  if (plein) { PE.monte(); vueCarte(); } else { PE.etat(); fitLive(); if ($('#gwalk')) $('#gwalk').onclick = () => { S.settings.classique = false; save(); leaveLive(); RENDER.live(); }; }
  const hc = $('#hrc'); if (hc) new ResizeObserver(() => drawHrChart()).observe(hc);
  drawLive(true);
};
function fitLive(){
  const el = $('#lfit'); if (!el) return;
  if (PE.enPlein()) { el.style.height = ''; PE.poser(); if (CM && CM.gl) CM.gl.resize(); return; }
  window.scrollTo(0, 0);
  const top = el.getBoundingClientRect().top, pb = parseFloat(getComputedStyle(document.body).paddingBottom) + parseFloat(getComputedStyle($('main')).paddingBottom);
  el.style.height = Math.max(260, window.innerHeight - top - pb) + 'px';
  if (CM && CM.gl) CM.gl.resize();
  PE.poser();
}
addEventListener('resize', () => { fitLive(); });

/* fond de l'horloge : une barre par étape (hauteur = vitesse, couleur = zone), ligne de pente, curseur */
const RB = {x0:0, x1:300, yb:56, h:52};
function ringBg(){
  const st = L.sess.steps, tot = st.reduce((a,x)=>a+x.d,0) || 1, vmax = S.profile.vmax, imax = Math.max(6, ...st.map(x=>x.i));
  let x = RB.x0, bars = '', line = [];
  st.forEach(z => { const w = z.d/tot*(RB.x1-RB.x0), h = Math.max(4, z.v/vmax*RB.h), iy = RB.yb - 3 - z.i/imax*(RB.h*.9);
    bars += `<rect x="${x.toFixed(2)}" y="${(RB.yb-h).toFixed(1)}" width="${Math.max(.6, w-.6).toFixed(2)}" height="${h.toFixed(1)}" fill="${ZC[z.z]}"/>`;
    line.push(`${x.toFixed(1)},${iy.toFixed(1)}`, `${(x+w).toFixed(1)},${iy.toFixed(1)}`); x += w; });
  return `<g class="rb-bars">${bars}</g><rect id="rbdone" x="${RB.x0}" y="0" width="0" height="${RB.yb}" class="rb-done"/>
    <polyline points="${line.join(' ')}" class="rb-inc"/><line id="rbcur" x1="${RB.x0}" x2="${RB.x0}" y1="0" y2="${RB.yb}" class="rb-cur"/>`;
}
function ringCursor(){
  const st = L.sess.steps, tot = st.reduce((a,x)=>a+x.d,0) || 1;
  let before = 0; for (let k=0;k<L.idx && k<st.length;k++) before += st[k].d;
  const f = Math.min(1, (before + (st[L.idx] ? st[L.idx].d*stepFrac() : 0))/tot), x = RB.x0 + f*(RB.x1-RB.x0);
  const c = $('#rbcur'); if (c) { c.setAttribute('x1', x); c.setAttribute('x2', x); $('#rbdone').setAttribute('width', x - RB.x0); }
  if ($('#sp1')) { $('#sp0').textContent = fh(L.elapsed); $('#sp1').textContent = 'fin ' + fh(tot); }
}
/* bonhomme pictogramme : court, marche ou s'arrête selon la séance */
function runnerSvg(){
  const leg = c => `<g class="thigh ${c}"><line x1="0" y1="0" x2="0" y2="19"/><g class="shin" transform="translate(0,19)"><g class="shinr"><line x1="0" y1="0" x2="0" y2="18"/><line x1="0" y1="18" x2="5" y2="18"/></g></g></g>`;
  const arm = c => `<g class="uarm ${c}"><line x1="0" y1="0" x2="0" y2="12"/><g transform="translate(0,12)"><g class="farm"><line x1="0" y1="0" x2="0" y2="11"/></g></g></g>`;
  return `<svg viewBox="0 0 80 110" class="runner stop" id="runner" aria-hidden="true">
    <g id="rdeck"><rect x="4" y="96" width="72" height="7" rx="3.5" class="rn-deck"/></g>
    <g class="rn-body" transform="translate(40,54)"><g class="rn-lean">
      <g transform="translate(0,0)">${leg('a')}${leg('b')}</g>
      <line x1="0" y1="0" x2="0" y2="-24" class="rn-torso"/>
      <circle cx="2" cy="-33" r="6.5" class="rn-head"/>
      <g transform="translate(0,-22)">${arm('a')}${arm('b')}</g>
    </g></g></svg>`;
}
function updRunner(){
  const r = $('#runner'); if (!r) return;
  const v = curV(), on = L.running && v > .5, mode = !on ? 'stop' : v >= 7.5 ? 'run' : 'walk';
  if (r.dataset.m !== mode) { r.setAttribute('class', 'runner ' + mode); r.dataset.m = mode; }
  const cad = mode === 'run' ? 150 + (v-7.5)*5 : 95 + Math.max(0, v-3)*9, dur = (120/cad).toFixed(2);
  if (on && Math.abs((+r.dataset.d||0) - dur) > .03) { r.style.setProperty('--dur', dur + 's'); r.dataset.d = dur; }
  const hr = curHr(), z = hr ? zoneOf(hr) : (step() ? step().z : 2);
  r.style.setProperty('--rc', ZC[z]);
  $('#rdeck').setAttribute('transform', `rotate(${(-Math.atan(curI()/100)*180/Math.PI*2.2).toFixed(1)} 76 99)`);
}
/* écran verrouillé : seuls Pause/Reprendre et un appui long fonctionnent (les commandes vocales restent actives) */
function setLock(on){
  L.locked = on; document.body.classList.toggle('locked', !!on && L.on); const o = $('#lockov'); if (!o) return;
  o.hidden = !on; drawLive();
}
function holdButton(b, done){
  let t0 = 0, raf = 0; const bar = b.querySelector('i');
  const stop = () => { cancelAnimationFrame(raf); t0 = 0; bar.style.width = '0'; };
  const step = () => { const f = Math.min(1, (performance.now() - t0)/1500); bar.style.width = f*100 + '%'; if (f >= 1) { stop(); done(); } else raf = requestAnimationFrame(step); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); t0 = performance.now(); raf = requestAnimationFrame(step); });
  ['pointerup','pointerleave','pointercancel'].forEach(ev => b.addEventListener(ev, stop));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
function shiftStep(sec){
  const s = step(); if (!s) return;
  const nd = Math.max(L.stepT + 5, s.d + sec); L.sess.total += nd - s.d; s.d = nd; drawLive();
}
/* temps restant de l'étape : au chrono, ou à la distance pour un parcours GPX */
const gd = () => L.dist + (L.saut || 0) - ((L.sess.gpx && L.sess.gpx.warmKm) || 0);
/* vitesse de l'étape en cours : celle du tapis quand il a pris la consigne, sinon la consigne (départ, pause) */
const libre = () => !!BT.tread && (!BT.cp || !S.settings.autoCtl || !!(BT.want && BT.want.v && BT.want.v.n >= 5)); // le tapis n'est pas piloté : seule sa vitesse compte
function vitEtape(){ const v = curV(), c = tgtV(); return v > .5 && (libre() || v > .8*c) ? v : c; }
function stepRem(){
  const s = step(); if (!s) return 0;
  if (s.endKm != null) return Math.max(0, Math.ceil((s.endKm - gd())/vitEtape()*3600));
  return s.d - L.stepT;
}
function stepFrac(){
  const s = step(); if (!s) return 0;
  if (s.endKm != null) return Math.min(1, Math.max(0, (gd() - s.startKm)/(s.endKm - s.startKm)));
  return Math.min(1, L.stepT/s.d);
}
/* temps restant : l'étape en cours à la vitesse du tapis, puis chaque étape suivante à la vitesse prévue pour elle */
function totalRem(){
  const v = libre() ? curV() : 0; let t = stepRem();
  for (let k = L.idx + 1; k < L.sess.steps.length; k++) { const x = L.sess.steps[k]; t += x.endKm != null ? (x.endKm - x.startKm)/(v > .5 ? v : vPrev(x))*3600 : x.d; }
  return Math.max(0, t);
}
/* distance restante : jusqu'au bout du trajet entier, ou jusqu'à la fin de la séance quand la balade n'est que le décor */
function resteKm(){
  const G = L.sess.gpx; if (G) return {km:Math.max(0, (G.tot || G.km) - (G.off || 0) - gpxKm()), tot:G.tot || G.km, jour: G.tot && G.tot > G.km + (G.off || 0) + .05 ? Math.max(0, G.km - gpxKm()) : null};
  let km = stepRem()*tgtV()/3600; for (let k = L.idx + 1; k < L.sess.steps.length; k++) { const x = L.sess.steps[k]; km += x.d*x.v/3600; } return {km, tot:null, jour:null};
}
function drawLive(full){
  if (!L.on || !$('#lnow')) return;
  const s = step(); if (!s) return;
  const n = L.sess.steps[L.idx+1], hr = curHr(), z = hr ? zoneOf(hr) : 0, zr = zones()[s.z];
  $('#lstepn').textContent = ZN[s.z];
  $('#llabel').textContent = s.label;
  $('#lnext').textContent = n ? `ensuite : ${vPrev(n)} km/h · ${n.i} %` : 'dernière étape';
  ringCursor(); updRunner();
  const C = 2*Math.PI*98, rem = 1 - stepFrac(), ang = (-90 + 360*rem) * Math.PI/180;
  const fg = $('#rfg'); fg.style.strokeDasharray = `${C*rem} ${C}`; fg.style.stroke = ZC[s.z];
  const dot = $('#rdot'); dot.setAttribute('cx', 110 + 98*Math.cos(ang)); dot.setAttribute('cy', 110 + 98*Math.sin(ang)); dot.style.fill = ZC[s.z];
  $('#rstep').textContent = `${L.idx+1}/${L.sess.steps.length}`;
  $('#rrem').textContent = s.endKm != null ? kmf(Math.max(0, s.endKm - gd())) : fh(stepRem());
  $('#rtot').textContent = fh(totalRem());
  $('#lnow').style.borderColor = ZC[s.z];
  $('#mv').textContent = r1(curV()).toFixed(1); $('#mvt').textContent = `${BT.refused && BT.refused[2] && pilote() ? 'refusée par le tapis · ' : L.running && !mesuree() ? 'estimée · ' : ''}cible ${tgtV()} km/h${L.manualV != null ? ' (ajustée)' : L.decV && L.sess.gpx && !s.fin ? ` (${L.decV > 0 ? '+' : '−'} ${String(Math.abs(L.decV)).replace('.', ',')})` : ''}`;
  const ci = curI(); $('#mi').textContent = Math.round(ci); $('#mit').textContent = `${BT.refused && BT.refused[3] && pilote() ? 'refusée par le tapis · ' : ''}cible ${tgtI()} %`;
  $('#sdeck').setAttribute('transform', `rotate(${-Math.atan(ci/100)*180/Math.PI*2.2} 12 62)`);
  $('#mh').textContent = hr || '–'; $('#mh').style.color = z ? ZC[z] : '';
  $('#mht').textContent = `zone visée ${zr[0]}–${zr[1]}`;
  const zz = zones(), lo = zz[1][0], hi = S.profile.hrMax; $('#mhz').style.left = hr ? `calc(${Math.min(100, Math.max(0, (hr-lo)/(hi-lo)*100))}% - 2px)` : '-10px';
  $('#md').textContent = r1(L.dist).toFixed(1); $('#mk').textContent = `${Math.round(L.kcal)} kcal`;
  $('#lplay').textContent = L.running ? 'Pause' : (L.elapsed ? 'Reprendre' : 'Démarrer'); if ($('#lkplay')) $('#lkplay').textContent = $('#lplay').textContent;
  if (full || L.elapsed % 2 === 0) drawHrChart();
  gpxProgress();
  PE.dessine();
  if (full && $('#lsteps')){
    let t = 0;
    $('#lsteps').innerHTML = L.sess.steps.map((x, k) => { const r = `<li style="${k<L.idx?'opacity:.45':''}${k===L.idx?';color:var(--accent);font-weight:700':''}"><span>${x.endKm != null ? r1(x.startKm)+' km' : fmin(t)} · ${esc(x.label)}</span><span>${x.v} km/h · ${x.i} %</span></li>`; t += x.d; return r; }).join('');
  }
}
/* graphique FC : 20 dernières minutes, bandes de zones en fond */
function drawHrChart(){
  const el = $('#hrc'); if (!el) return;
  const W = el.clientWidth || 600, H = Math.max(60, el.clientHeight || 120), pl = 34, pr = 8, pt = 6, pb = 18, zz = zones();
  const y0 = zz[1][0] - 10, y1 = S.profile.hrMax + 5;
  const pts = (L.hrLine || []), tEnd = Math.max(L.elapsed, 60), win = 1200, tStart = Math.max(0, tEnd - win);
  const X = t => pl + (t - tStart)/(tEnd - tStart)*(W-pl-pr), Y = v => pt + (1 - (Math.min(y1, Math.max(y0, v)) - y0)/(y1-y0))*(H-pt-pb);
  const bands = [1,2,3,4,5].map(k => `<rect x="${pl}" width="${W-pl-pr}" y="${Y(k===5?y1:zz[k][1])}" height="${Y(k===1?y0:zz[k][0]) - Y(k===5?y1:zz[k][1])}" fill="${ZC[k]}" opacity=".16"/><text x="${pl-4}" y="${Y(zz[k][0])+4}" text-anchor="end">${zz[k][0]}</text>`).join('');
  const sz = step() ? zones()[step().z] : null;
  const target = sz ? `<rect x="${pl}" width="${W-pl-pr}" y="${Y(sz[1])}" height="${Y(sz[0])-Y(sz[1])}" fill="none" stroke="var(--ink)" stroke-dasharray="4 4" opacity=".6"/>` : '';
  const vis = pts.filter(p => p[0] >= tStart);
  const line = vis.length > 1 ? `<polyline fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round" points="${vis.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}"/>` : `<text x="${W/2}" y="${H/2}" text-anchor="middle">${curHr() ? 'La courbe démarre avec la séance' : 'En attente du cardio'}</text>`;
  const last = vis[vis.length-1], dot = last ? `<circle cx="${X(last[0])}" cy="${Y(last[1])}" r="5" fill="${ZC[zoneOf(last[1])]}" stroke="var(--bg)" stroke-width="2"/>` : '';
  const xl = [tStart, tEnd].map((t,k) => `<text x="${X(t)}" y="${H-4}" text-anchor="${k?'end':'start'}">${fmin(t)}</text>`).join('');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`); el.innerHTML = bands + target + line + dot + xl;
  const hs = L.hrs || []; $('#hrstat').textContent = hs.length ? `moy. ${Math.round(hs.reduce((a,b)=>a+b,0)/hs.length)} · max ${Math.max(...hs)}` : '';
}

/* ---------- parcours GPX ---------- */
function hav(a, b){ const R = 6371, r = Math.PI/180, dLa = (b[0]-a[0])*r, dLo = (b[1]-a[1])*r; const x = Math.sin(dLa/2)**2 + Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLo/2)**2; return 2*R*Math.asin(Math.sqrt(x)); }
function parseGpx(text, fname){
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('Fichier GPX illisible');
  let nodes = [...doc.getElementsByTagName('trkpt')]; if (nodes.length < 2) nodes = [...doc.getElementsByTagName('rtept')];
  if (nodes.length < 2) throw new Error('Aucune trace dans ce fichier');
  let pts = nodes.map(n => { const e = n.getElementsByTagName('ele')[0]; return [+n.getAttribute('lat'), +n.getAttribute('lon'), e ? +e.textContent : null]; }).filter(p => isFinite(p[0]) && isFinite(p[1]));
  if (pts.every(p => p[2] == null)) throw new Error('La trace n\'a pas d\'altitudes : impossible de calculer les pentes');
  let lastE = pts.find(p => p[2] != null)[2]; pts.forEach(p => { if (p[2] == null) p[2] = lastE; else lastE = p[2]; });
  let d = 0; pts = pts.map((p, k) => { if (k) d += hav(pts[k-1], p); return [r6(p[0]), r6(p[1]), Math.round(p[2]*10)/10, Math.round(d*1000)/1000]; });
  if (pts.length > 1500) { const st = pts.length/1500; pts = Array.from({length:1500}, (_, k) => pts[Math.floor(k*st)]).concat([pts[pts.length-1]]); }
  const nm = doc.getElementsByTagName('name')[0]?.textContent?.trim() || fname || 'Parcours';
  let dplus = 0; const sm = smoothEle(pts); for (let k=1;k<sm.length;k++) if (sm[k][1] > sm[k-1][1]) dplus += sm[k][1] - sm[k-1][1];
  return {id:uid(), name: nm.slice(0, 60), km: r1(d), dplus: Math.round(dplus), pts};
}
const r6 = x => Math.round(x*1e6)/1e6;
function eleAt(pts, km){ // interpolation de l'altitude à une distance
  let k = 1; while (k < pts.length-1 && pts[k][3] < km) k++;
  const a = pts[k-1], b = pts[k], f = b[3] > a[3] ? (km - a[3])/(b[3] - a[3]) : 0; return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f, a[2]+(b[2]-a[2])*f];
}
function smoothEle(pts){ // ré-échantillonnage tous les 50 m, moyenne glissante sur 250 m
  const tot = pts[pts.length-1][3], raw = [];
  for (let km = 0; km <= tot; km += .05) raw.push([km, eleAt(pts, km)[2]]);
  return raw.map((p, k) => { const w = raw.slice(Math.max(0,k-2), k+3); return [p[0], w.reduce((a,q)=>a+q[1],0)/w.length]; });
}
/* balades : même effort en montée qu'à plat (coût énergétique de Minetti et coll., 2002) ; la descente ne change pas la consigne du tapis */
const WALKVMAX = 12;
function effort(i, v){ if (i <= 0) return 1; i = Math.min(.45, i);
  const c = v >= 7.5 ? [155.4,-30.4,-43.3,46.3,19.5,3.6] : [280.5,-58.7,-76.8,51.9,19.6,2.5];
  return Math.max(.3, c[5]/c.reduce((a, k) => a*i + k, 0)); }
const rando = i => Math.max(.25, Math.exp(-3.5*(Math.abs(i + .05) - .05))); // marcheur en montagne (Tobler), comme dans la vue 3D
function gpxSession(route, o){
  const p = S.profile, sm = smoothEle(route.pts), steps = [], segLen = .2;
  const wu = o.warm && !route.walk ? [{d:300, v:4.8, i:1, z:1, label:'Échauffement avant le parcours'}] : [];
  let cur = null;
  for (let km = 0; km < route.km - .01; km += segLen){
    const a = sm[Math.round(km/.05)] || sm[sm.length-1], b = sm[Math.min(sm.length-1, Math.round((km+segLen)/.05))];
    const len = Math.min(segLen, route.km - km), g = len > 0 ? (b[1]-a[1])/(len*1000)*100 : 0;
    const inc = Math.max(0, Math.min(p.imax, Math.round(g*o.scale)));
    let v = !o.slow ? o.v : route.walk ? Math.max(2, r1(o.v*(o.adapt === 'rando' ? rando(inc/100) : effort(inc/100, o.v)))) : Math.max(3.5, r1(o.v*(1 - inc*.03)));
    const doux = route.walk && o.warm && km < .399; if (doux) v = Math.min(v, 4.8); // balade 3D : l'échauffement se fait dans le parcours
    if (cur && cur.i === inc && cur.v === v) { cur.endKm = r1x(km + len); continue; }
    cur = {startKm:r1x(km), endKm:r1x(km+len), v:Math.min(p.vmax, route.walk ? WALKVMAX : 99, v), i:inc, z: doux ? 1 : inc >= 8 ? 3 : 2, work:!doux};
    steps.push(cur);
  }
  // fusion des tronçons trop courts (< 300 m) avec le précédent
  const merged = [];
  steps.forEach(s => { const prev = merged[merged.length-1]; if (prev && !route.walk && (s.endKm - s.startKm < .1 || s.endKm - s.startKm < .3 && Math.abs(s.i - prev.i) <= 1)) { // balade 3D : chaque montée de 200 m est gardée
    prev.endKm = s.endKm; } else merged.push(s); });
  if (o.but && merged.length) { // étape du jour : les 100 derniers mètres ralentissent, puis le tapis s'arrête
    let f = merged[merged.length-1]; if (f.endKm - f.startKm > .15) { merged.push(f = {...f, startKm:r1x(f.endKm - .1)}); merged[merged.length-2].endKm = f.startKm; }
    f.v = Math.min(3, f.v); f.z = 1; f.work = false; f.fin = true; }
  merged.forEach((s, k) => { const m = String(r1x(s.endKm - s.startKm)).replace('.', ',');
    s.label = s.i === 0 ? `Plat ou descente · ${m} km` : `${s.i >= 6 ? 'Montée' : 'Faux plat'} ${s.i} % · ${m} km`; s.d = Math.round((s.endKm - s.startKm)/s.v*3600); });
  const all = [...wu.map(x => ({...x})), ...merged];
  // l'échauffement est au chrono : décale les distances du parcours
  return {date:today(), role:'gpx', title:`${route.walk ? 'Balade' : 'Parcours'} : ${route.name}`, desc:'', steps:all, total: all.reduce((a,s)=>a+s.d,0),
    gpx:{rid:route.id, name:route.name, km:route.km, dplus:route.dplus, pts:route.pts, offsetKm: 0, warm: !!o.warm && !route.walk, walk: route.walk || null, off:route.off || 0, tot:route.tot || route.km, o}};
}
/* étape du jour : morceau d'une balade, de a à b kilomètres */
function morceau(r, a, b){
  const p = r.pts, bout = km => eleAt(p, km), pts = [[...bout(a), 0], ...p.filter(x => x[3] > a && x[3] < b).map(x => [x[0], x[1], x[2], r1x(x[3] - a)]), [...bout(b), r1x(b - a)]];
  const sm = smoothEle(pts); let dplus = 0; for (let k = 1; k < sm.length; k++) dplus += Math.max(0, sm[k][1] - sm[k-1][1]);
  return {...r, pts, km:r1x(b - a), dplus:Math.round(dplus), off:a, tot:r.km};
}
const posDe = r => { const x = ((S.walks || {})[r.walk] || {}).pos || 0; return x > .03 && x < r.km - .2 ? x : 0; };
function garderPos(){ const g = L.sess && L.sess.gpx; if (!g || !g.walk || !L.elapsed) return; const w = routeOf(g), x = r1x((g.off || 0) + gpxKm()); w.pos = x >= (g.tot || g.km) - .05 ? 0 : x; save(); }
/* nouvelle allure demandée au tapis pour le reste de la balade */
const allureVoulue = () => { const g = L.sess.gpx, o = WS(); return !!g && (!g.o || g.o.v !== o.v || (g.o.adapt || 'effort') !== o.adapt); };
function reallure(){
  const g = L.sess.gpx, w = WS(); if (!g || !g.walk) return;
  const n = gpxSession({id:g.rid, name:g.name, km:g.km, dplus:g.dplus, pts:g.pts, walk:g.walk, off:g.off, tot:g.tot}, {scale:1, warm:true, ...g.o, v:w.v, adapt:w.adapt, slow:w.adapt !== 'aucun'}), i = n.steps.findIndex(s => s.endKm > gd());
  L.sess.steps = n.steps; L.sess.total = n.total; g.o = n.gpx.o; Object.assign(L, {idx: i < 0 ? n.steps.length - 1 : i, stepT:0, manualV:null, manualI:null, decV:0, ann10:0, lastBeep:null});
  if (L.running) applyStep(); saveLive(); drawLive(true);
}
const r1x = x => Math.round(x*1000)/1000;
function gpxConfig(k, box = '#gpxcfg'){ // k : rang dans S.routes, ou balade 3D
  const r = typeof k === 'object' ? k : S.routes[k]; if (!r) return;
  ['#gpxcfg', '#walkcfg'].forEach(x => { if ($(x)) $(x).innerHTML = ''; });
  $(box).innerHTML = `<div class="note"><b>${esc(r.name)}</b> · ${r1(r.km)} km · D+ ${r.dplus} m</div>
    <div class="fields"><div><label for="gv">Vitesse (km/h)</label><input id="gv" type="number" step="0.1" value="${r.walk ? WS().v : S.refs.walk}"></div>
    <div><label for="gs">Intensité des pentes</label><select id="gs"><option value="1">100 % (réelles)</option><option value="0.75">75 %</option><option value="0.5">50 %</option><option value="1.5">150 %</option></select></div>${r.walk ? `
    <div><label for="gad">Effet de la pente</label><select id="gad">${[['effort','Effort constant'],['rando','Randonneur'],['aucun','Aucun']].map(x => `<option value="${x[0]}" ${WS().adapt === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div>
    <div><label for="gbut">Étape du jour</label><select id="gbut">${[0,1,2,3,4].filter(x => x < r.km).map(x => `<option value="${x}" ${WS().but === x ? 'selected' : ''}>${x ? x + ' km' + (posDe(r) ? `, depuis le km ${r1(posDe(r))}` : '') : 'Tout le trajet'}</option>`).join('')}</select></div>` : ''}</div>
    <div class="days" style="margin-top:10px">${r.walk ? '' : '<label><input type="checkbox" id="gslow" checked>Ralentir dans les montées</label>'}<label><input type="checkbox" id="gwarm" checked>${r.walk ? '400 premiers mètres en douceur' : "5 min d'échauffement"}</label></div>${r.walk ? lumHtml() : ''}
    <svg class="chart" id="gprev" style="height:130px;margin-top:10px"></svg>
    <div class="row" style="margin-top:12px"><button class="primary" id="ggo">Démarrer ${r.walk ? 'cette balade' : 'ce parcours'}</button></div>`;
  const trajet = () => { const n = r.walk ? +$('#gbut').value : 0; if (!n) return r; const a = posDe(r); return morceau(r, a, Math.min(r.km, a + n)); };
  const prev = () => { const t = trajet(), s = gpxSession(t, opts()); drawEle($('#gprev'), t, 0, s); };
  const opts = () => { const o = {v:+$('#gv').value || (r.walk ? 4.2 : S.refs.walk), scale:+$('#gs').value || 1, warm:$('#gwarm').checked}; if (!r.walk) return {...o, slow:$('#gslow').checked};
    const w = WS(); w.v = o.v = Math.max(2, Math.min(WALKVMAX, o.v)); w.adapt = o.adapt = $('#gad').value; w.but = o.but = +$('#gbut').value; o.slow = o.adapt !== 'aucun'; return o; };
  ['gv','gs','gslow','gwarm','gad','gbut'].forEach(id => { if ($('#'+id)) $('#'+id).onchange = () => { prev(); if (r.walk) save(); }; }); prev(); if (r.walk) bindLum();
  $('#ggo').onclick = () => { const s = gpxSession(trajet(), opts()); newLive(s, null); };
  $(box).scrollIntoView({behavior:'smooth', block:'start'});
}
/* profil d'altitude + pentes appliquées + position */
function drawEle(el, route, km, sess){
  const W = el.clientWidth || 600, H = Math.max(60, el.clientHeight || parseInt(getComputedStyle(el).height) || 150), pl = 36, pr = 8, pt = 8, pb = 20;
  const pts = route.pts, tot = route.km || pts[pts.length-1][3], es = pts.map(p => p[2]);
  const e0 = Math.min(...es), e1 = Math.max(...es), pad = Math.max(5, (e1-e0)*.1);
  const X = d => pl + d/tot*(W-pl-pr), Y = e => pt + (1 - (e - e0 + pad)/(e1 - e0 + 2*pad))*(H-pt-pb);
  const path = pts.map(p => `${X(p[3]).toFixed(1)},${Y(p[2]).toFixed(1)}`).join(' ');
  const done = pts.filter(p => p[3] <= km).map(p => `${X(p[3]).toFixed(1)},${Y(p[2]).toFixed(1)}`);
  const here = eleAt(pts, Math.min(km, tot));
  const segs = (sess ? sess.steps.filter(s => s.endKm != null) : []).map(s => `<rect x="${X(s.startKm)}" width="${Math.max(1, X(s.endKm)-X(s.startKm))}" y="${H-pb}" height="5" fill="${s.i >= 8 ? 'var(--z4)' : s.i >= 4 ? 'var(--z3)' : s.i > 0 ? 'var(--z2)' : 'var(--z1)'}"/>`).join('');
  el.setAttribute('viewBox', `0 0 ${W} ${H}`);
  el.innerHTML = `<text x="${pl-4}" y="${Y(e1)+4}" text-anchor="end">${Math.round(e1)}</text><text x="${pl-4}" y="${Y(e0)+4}" text-anchor="end">${Math.round(e0)}</text>
    <polygon points="${X(0)},${H-pb} ${path} ${X(tot)},${H-pb}" fill="var(--teal)" opacity=".18"/>
    ${done.length ? `<polygon points="${X(0)},${H-pb} ${done.join(' ')} ${X(km)},${Y(here[2])} ${X(km)},${H-pb}" fill="var(--accent)" opacity=".35"/>` : ''}
    <polyline points="${path}" fill="none" stroke="var(--teal)" stroke-width="2"/>${segs}
    ${km > 0 ? `<line x1="${X(km)}" x2="${X(km)}" y1="${pt}" y2="${H-pb}" stroke="var(--accent)" stroke-width="2"/><circle cx="${X(km)}" cy="${Y(here[2])}" r="5" fill="var(--accent)"/>` : ''}
    <text x="${pl}" y="${H-4}">0 km</text><text x="${W-pr}" y="${H-4}" text-anchor="end">${r1(tot)} km</text>`;
}
const gpxKm = () => (step() && step().endKm == null && L.idx === 0) ? 0 : Math.max(0, Math.min(L.sess.gpx.km, gd()));
let LMAP = null, CM = null; // LMAP : vue 3D de la balade ; CM : carte
function loadLeaflet(){
  if (window.L_) return Promise.resolve(window.L_);
  return new Promise((ok, ko) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => { window.L_ = window.L; ok(window.L); }; s.onerror = ko; document.head.appendChild(s);
  });
}
/* tracé de la séance, qu'il vienne d'un fichier GPX, d'une balade ou d'une balade en décor */
function traj(){ const g = L.sess.gpx, d = L.sess.decor; if (g || !d) return g || null; const w = (WALKS || []).find(x => x.walk === d.walk); return w ? {...d, pts:w.pts} : null; }
const enCarte = () => !wk() || !!S.settings.walkMap || !hasWebGL();
function fermeCarte(){ if (!CM) return; cancelAnimationFrame(CM.raf); if (CM.stop) CM.stop.abort(); try { CM.gl ? CM.gl.remove() : CM.m && CM.m.remove(); } catch(e) {} CM = null; }
/* montre la carte ou la vue 3D. En mode carte, la vue 3D ne dessine plus rien mais continue de suivre la marche : lieux, photos, voix, bruits et musique restent */
async function vueCarte(){
  const box = $('#gcarte'); if (!box) return; const c = enCarte(); box.hidden = !c; $('#lfit').classList.toggle('carte', c); if (!c) $('#gfollow').hidden = true;
  if (wk() && hasWebGL() && !LMAP && !(c && vueCarte.ko)) walkOpen(L.sess.gpx || L.sess.decor, $('#gmap')); else vuePoste({dort: c ? 1 : 0});
  PE.poser(); PE.dessine(); if (!c || CM) return;
  if (!L.sess.gpx) await loadWalks().catch(() => {}); if (box.isConnected && enCarte() && !CM) gpxMap3(box);
}
async function gpxMap(box){ // carte à plat, quand la carte en relief n'est pas disponible
  const g = traj(), ll = g.pts.map(p => [p[0], p[1]]); box.innerHTML = '';
  try {
    const Lf = await loadLeaflet(); if (!box.isConnected) return;
    const m = Lf.map(box, {zoomControl:false, attributionControl:true});
    Lf.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:18, attribution:'© OpenStreetMap'}).addTo(m);
    const line = Lf.polyline(ll, {color:'#4fc1c6', weight:5}).addTo(m);
    const doneL = Lf.polyline([], {color:'#f7e463', weight:6}).addTo(m);
    const me = Lf.circleMarker(ll[0], {radius:8, color:'#0b1433', weight:3, fillColor:'#f7e463', fillOpacity:1}).addTo(m);
    Lf.circleMarker(ll[ll.length-1], {radius:6, color:'#e8452c', fillOpacity:1}).addTo(m);
    m.fitBounds(line.getBounds(), {padding:[16,16]});
    CM = {m, doneL, me};
  } catch(e) { svgMap(box, g); }
  gpxProgress();
}
function svgMap(box, g){ // carte simplifiée hors ligne
  const W = box.clientWidth || 600, H = box.clientHeight || 240, la = g.pts.map(p=>p[0]), lo = g.pts.map(p=>p[1]);
  const a0 = Math.min(...la), a1 = Math.max(...la), o0 = Math.min(...lo), o1 = Math.max(...lo), k = Math.cos((a0+a1)/2*Math.PI/180);
  const sx = (W-30)/((o1-o0)*k || 1e-6), sy = (H-30)/((a1-a0) || 1e-6), s = Math.min(sx, sy);
  const P = p => [15 + (p[1]-o0)*k*s, H - 15 - (p[0]-a0)*s];
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:100%"><polyline fill="none" stroke="#4fc1c6" stroke-width="4" points="${g.pts.map(p=>P(p).join(',')).join(' ')}"/><polyline id="smdone" fill="none" stroke="#f7e463" stroke-width="5"/><circle id="smme" r="7" fill="#f7e463" stroke="#0b1433" stroke-width="3"/></svg>`;
  CM = {svg:true, P};
}
function gpxProgress(){
  if (LMAP && LMAP.walk) walkSend(walkKm());
  const g = CM && enCarte() && traj(); if (!g) return;
  const km = walkKm(), here = eleAt(g.pts, km), done = g.pts.filter(p => p[3] <= km).map(p => [p[0], p[1]]).concat([[here[0], here[1]]]);
  if (CM.gl) gl3Progress(km, here, done);
  else if (CM.m) { CM.me.setLatLng([here[0], here[1]]); CM.doneL.setLatLngs(done);
    const gi = WS().fant && ghostInfo(); if (gi) { const gh = eleAt(g.pts, gi.km); if (!CM.gh) CM.gh = window.L_.circleMarker([gh[0], gh[1]], {radius:7, color:'#ffffff', weight:3, fillOpacity:0}).addTo(CM.m); CM.gh.setLatLng([gh[0], gh[1]]); } }
  else if (CM.svg && $('#smme')) { const q = CM.P(here); $('#smme').setAttribute('cx', q[0]); $('#smme').setAttribute('cy', q[1]); $('#smdone').setAttribute('points', done.map(p => CM.P(p).join(',')).join(' ')); }
}

/* ---------- carte en relief ---------- */
const BASES = {
  ignplan: {n:'IGN Plan', u:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/png', a:'© IGN', mz:19},
  ignphoto: {n:'IGN Photo aérienne', u:'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg', a:'© IGN', mz:19},
  otm: {n:'OpenTopoMap', u:'https://tile.opentopomap.org/{z}/{x}/{y}.png', a:'© OpenTopoMap (CC-BY-SA), © OpenStreetMap', mz:17},
  esri: {n:'Satellite Esri', u:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?blankTile=false', a:'© Esri, Maxar, Earthstar', mz:19},
  osm: {n:'OpenStreetMap', u:'https://tile.openstreetmap.org/{z}/{x}/{y}.png', a:'© OpenStreetMap', mz:19},
};
/* les fonds de l'IGN s'arrêtent à la France : ailleurs, le fond équivalent prend le relais */
const FRANCE = [[51.15,2.3],[50.2,4.3],[49.5,6],[49.2,7.1],[48.98,8.25],[47.55,7.6],[47.3,6.95],[46.45,6.05],[46.15,5.95],[46.42,6.8],[45.9,7.05],[45.1,7.15],[44.1,7.7],[43.7,7.6],[42.9,6.5],[43.2,4],[42.42,3.3],[42.4,1.7],[42.7,.6],[43.35,-1.85],[46.2,-2.6],[47.9,-5.3],[48.8,-5.3],[49.8,-2],[50.9,1.4]];
const OUTREMER = [[15.8,18.2,-63.2,-60.9],[14.3,15,-61.3,-60.7],[2,5.9,-54.7,-51.5],[-21.5,-20.8,55.1,55.9],[-13.1,-12.5,44.9,45.4],[41.3,43.1,8.5,9.6]];
const enFrance = (a, o) => { let d = false; for (let i = 0, j = FRANCE.length - 1; i < FRANCE.length; j = i++) { const p = FRANCE[i], q = FRANCE[j]; if (p[0] > a !== q[0] > a && o < (q[1] - p[1])*(a - p[0])/(q[0] - p[0]) + p[1]) d = !d; } return d || OUTREMER.some(b => a > b[0] && a < b[1] && o > b[2] && o < b[3]); };
const baseLieu = g => { const b = GS().base, p = g.pts[0]; return !BASES[b] ? 'osm' : b.startsWith('ign') && !enFrance(p[0], p[1]) ? (b === 'ignplan' ? 'osm' : 'esri') : b; };
/* fond du petit plan ; null dans les mondes imaginaires, qui sont posés au milieu de l'océan */
const baseIci = g => ['iles','foret','cite','planete'].includes(g.walk) ? null : baseLieu(g);
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
/* relief : par endroits, le service ne donne que des images vides aux niveaux les plus fins, et le sol disparaissait sous le coureur. Les trous sont comblés avec l'image du niveau au-dessus, agrandie */
const RELIEF = new Map();
const alti = async buf => { const b = await createImageBitmap(new Blob([buf]), {colorSpaceConversion:'none', premultiplyAlpha:'none'}), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(b, 0, 0); return {c, x, d:x.getImageData(0, 0, b.width, b.height)}; };
async function reliefLit(z, x, y, signal){
  const rep = await fetch(DEM.replace('{z}', z).replace('{x}', x).replace('{y}', y), {signal}); if (!rep.ok) throw new Error('relief ' + rep.status);
  const buf = await rep.arrayBuffer(), t = await alti(buf), p = t.d.data; let trou = false; for (let i = 0; i < p.length; i += 4) if (p[i] < 64) { trou = true; break; } // moins de -16 000 m : pas de mesure
  if (!trou) return {buf, t}; if (z < 9) throw new Error('relief vide');
  const m = (await reliefPere(z - 1, x >> 1, y >> 1)).t.d, W = m.width, q = m.data, H = (i, j) => { const k = (j*W + i)*4; return q[k]*256 + q[k+1] + q[k+2]/256; }, ox = (x & 1)*W/2, oy = (y & 1)*W/2;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const k = (j*W + i)*4; if (p[k] >= 64) continue;
    const u = Math.max(0, Math.min(W - 1.001, ox + (i + .5)/2 - .5)), v = Math.max(0, Math.min(W - 1.001, oy + (j + .5)/2 - .5)), a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b, h = (H(a, b)*(1 - f) + H(a + 1, b)*f)*(1 - g) + (H(a, b + 1)*(1 - f) + H(a + 1, b + 1)*f)*g;
    p[k] = h >> 8; p[k+1] = h & 255; p[k+2] = (h % 1)*256; p[k+3] = 255; }
  t.x.putImageData(t.d, 0, 0); const png = await new Promise(ok => t.c.toBlob(ok, 'image/png')); return {buf: await png.arrayBuffer(), t};
}
function reliefPere(z, x, y){ const c = [z, x, y].join('/'); if (!RELIEF.has(c)) { const r = reliefLit(z, x, y); r.catch(() => RELIEF.delete(c)); RELIEF.set(c, r); if (RELIEF.size > 24) RELIEF.delete(RELIEF.keys().next().value); } return RELIEF.get(c); }
const RELIEFS = [1, 1.5, 2, 2.5, 3];
function loadMaplibre(){
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  return new Promise((ok, ko) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'lib/maplibre-gl.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = 'lib/maplibre-gl.js'; s.onload = () => window.maplibregl ? ok(window.maplibregl) : ko(new Error('MapLibre')); s.onerror = ko; document.head.appendChild(s);
  });
}
function hasWebGL(){ if (hasWebGL.v == null) try { const c = document.createElement('canvas'), x = c.getContext('webgl2') || c.getContext('webgl'); hasWebGL.v = !!x; const p = x && x.getExtension('WEBGL_lose_context'); if (p) p.loseContext(); } catch(e) { hasWebGL.v = false; } return hasWebGL.v; }
const GS = () => (S.settings.map = Object.assign({base:'ignplan', mode:'3d', relief:1.5, fin:2, suivi:'dos', dist:500, angle:65}, S.settings.map || {}));
/* finesse des vues : taille des dalles d'image demandées (plus petites = photos plus fines), netteté de l'écran, finesse du plaquage sur le relief */
const FINESSES = [[0,'Légère'],[1,'Normale'],[2,'Fine'],[3,'Maximale']];
const finesse = () => { const n = GS().fin, d = window.devicePixelRatio || 1; return [{px:256, dpr:1, qf:2}, {px:256, dpr:d, qf:2}, {px:128, dpr:d, qf:2}, {px:64, dpr:Math.max(d, 2), qf:3}][n] || {px:128, dpr:d, qf:2}; };
async function gpxMap3(box){
  const g = traj(); if (!g) return;
  if (!hasWebGL()) return gpxMap(box);
  let ml; try { ml = await loadMaplibre(); } catch(e) { return gpxMap(box); }
  if (!box.isConnected || CM) return;
  if (!loadMaplibre.relief) { loadMaplibre.relief = 1; ml.addProtocol('relief', async (p, ab) => { const [z, x, y] = p.url.slice(9).split('/').map(Number); return {data:(await reliefLit(z, x, y, ab && ab.signal)).buf.slice(0)}; }); }
  const cfg = GS(), fond = baseLieu(g), fin = finesse(), sources = {}, layers = [{id:'fond', type:'background', paint:{'background-color':'#dfe5ea'}}];
  Object.entries(BASES).forEach(([k, b]) => { sources['b-' + k] = {type:'raster', tiles:[b.u], tileSize:fin.px, maxzoom:b.mz, attribution:b.a};
    layers.push({id:'b-' + k, type:'raster', source:'b-' + k, layout:{visibility: k === fond ? 'visible' : 'none'}}); });
  sources.dem = {type:'raster-dem', tiles:['relief://{z}/{x}/{y}'], tileSize:256, maxzoom:15, encoding:'terrarium', attribution:'Relief : Mapzen/AWS Terrain Tiles'};
  sources.hs = {type:'raster-dem', tiles:['relief://{z}/{x}/{y}'], tileSize:256, maxzoom:15, encoding:'terrarium'};
  layers.push({id:'hs', type:'hillshade', source:'hs', paint:{'hillshade-exaggeration':.35, 'hillshade-shadow-color':'#1d2a4a'}});
  const coords = g.pts.map(p => [p[1], p[0]]);
  sources.route = {type:'geojson', data:{type:'Feature', geometry:{type:'LineString', coordinates:coords}}};
  sources.done = {type:'geojson', data:{type:'Feature', geometry:{type:'LineString', coordinates:[coords[0], coords[0]]}}};
  layers.push({id:'route-case', type:'line', source:'route', layout:{'line-join':'round', 'line-cap':'round'}, paint:{'line-color':'#0b1433', 'line-width':9, 'line-opacity':.55}});
  layers.push({id:'route', type:'line', source:'route', layout:{'line-join':'round', 'line-cap':'round'}, paint:{'line-color':'#4fc1c6', 'line-width':5}});
  layers.push({id:'done', type:'line', source:'done', layout:{'line-join':'round', 'line-cap':'round'}, paint:{'line-color':'#f7e463', 'line-width':6}});
  let m;
  try {
    m = new ml.Map({container:box, style:{version:8, sources, layers, sky:{'sky-color':'#6fa8e0', 'horizon-color':'#cfe0f0', 'fog-color':'#dde7f1', 'sky-horizon-blend':.6, 'horizon-fog-blend':.5, 'fog-ground-blend':.75, 'atmosphere-blend':['interpolate', ['linear'], ['zoom'], 0, 1, 12, 0]}},
      bounds: coordsBounds(coords), fitBoundsOptions:{padding:40}, attributionControl:{compact:true}, maxPitch:80, pixelRatio:fin.dpr, pitchWithRotate:true, centerClampedToGround:false});
  } catch(e) { return gpxMap(box); }
  const dot = (cls) => { const d = document.createElement('div'); d.className = 'gmk ' + cls; return d; };
  const me = new ml.Marker({element:dot('me'), opacityWhenCovered:'1'}).setLngLat(coords[0]).addTo(m);
  new ml.Marker({element:dot('end')}).setLngLat(coords[coords.length-1]).addTo(m);
  const cm = CM = {gl:m, me, bearing:null, user:0, ml};
  m.on('error', e => { if (!cm.errs) { cm.errs = 1; console.warn('carte', e && e.error && e.error.message); } });
  // dès que le doigt se pose, la caméra lâche la carte. Pincer ou incliner change le suivi lui-même (distance et angle gardés) ; déplacer la carte met le suivi en attente 15 secondes
  let debut = null, tFin = 0;
  const tient = () => { clearTimeout(tFin); cancelAnimationFrame(cm.raf); cm.user = Date.now(); if (!debut) { const c = m.getCenter(); debut = {d:zoomDist(m), p:m.getPitch(), b:m.getBearing(), c, x:m.project(c)}; } };
  const lache = () => { clearTimeout(tFin); tFin = setTimeout(() => { if (CM !== cm || !debut) return; if (m.isMoving()) return lache(); const g = GS(), a = debut, d = zoomDist(m), p = m.getPitch(), q = m.project(a.c), parti = Math.hypot(q.x - a.x.x, q.y - a.x.y) > 40; debut = null; cm.user = Date.now();
    const regle = g.suivi !== 'libre' && (Math.abs(d/a.d - 1) > .04 || g.mode === '3d' && Math.abs(p - a.p) > 2);
    if (regle) { g.dist = Math.max(60, Math.min(3000, Math.round(d/20)*20)); if (g.mode === '3d') g.angle = Math.min(80, Math.round(p/5)*5); save(); PE.refait(); cm.user = Date.now() - 14000; }
    else if (parti || Math.abs(m.getBearing() - a.b) > 3) { if (g.suivi !== 'libre' && $('#gfollow')) $('#gfollow').hidden = false; } else cm.user = Date.now() - 14900; }, 400); };
  for (const e of ['pointerdown', 'touchstart', 'wheel']) box.addEventListener(e, tient, {passive:true, capture:true, signal:(cm.stop = cm.stop || new AbortController()).signal});
  for (const e of ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'wheel']) box.addEventListener(e, lache, {passive:true, capture:true, signal:cm.stop.signal});
  m.on('load', () => { if (CM !== cm) return; applyMapMode(true); gpxProgress(); setTimeout(() => box.querySelectorAll('.maplibregl-compact-show').forEach(e => e.classList.remove('maplibregl-compact-show')), 4000); });
  devoile(cm, box, coords);
  window.coachMap = () => CM;
}
function coordsBounds(c){ let a = [180, 90, -180, -90]; c.forEach(p => { a[0] = Math.min(a[0], p[0]); a[1] = Math.min(a[1], p[1]); a[2] = Math.max(a[2], p[0]); a[3] = Math.max(a[3], p[1]); }); return [[a[0], a[1]], [a[2], a[3]]]; }
function applyMapMode(first){
  if (!CM || !CM.gl) return; const m = CM.gl, cfg = GS();
  try { m.setTerrain(cfg.mode === '3d' ? {source:'dem', exaggeration:cfg.relief} : null); const q = finesse().qf, p = m.painter, R = p && p.renderToTexture; if (m.terrain && R && q !== m.terrain.qualityFactor) { m.terrain.qualityFactor = q; R.destruct(); p.renderToTexture = new R.constructor(p, m.terrain); } } catch(e) {}
  if (first && !L.running && !CM.suite) { const b = coordsBounds(traj().pts.map(p => [p[1], p[0]])); m.fitBounds(b, {padding:50, pitch: cfg.mode === '3d' ? 55 : 0, bearing:0, duration: 0}); }
  else follow(true);
}
/* réglages de la carte : mode (2d, 3d), relief, base (fond), voir le volet « Carte » de pleinecran.js */
function carteRegle(k, v, vif){
  const c = GS(); c[k] = ['relief','fin','dist','angle'].includes(k) ? +v : v; if (!vif) save(); if (k === 'base') PE.plan(); if (!CM || !CM.gl) return;
  if (k === 'fin') { fermeCarte(); $('#gcarte').innerHTML = ''; return gpxMap3($('#gcarte')).then(() => { if (CM) CM.suite = 1; }); }
  if (k === 'base') { const f = baseLieu(traj()); Object.keys(BASES).forEach(x => CM.gl.setLayoutProperty('b-' + x, 'visibility', x === f ? 'visible' : 'none')); }
  else { CM.user = 0; applyMapMode(); }
}
const recentre = () => { if ($('#gfollow')) $('#gfollow').hidden = true; if (CM && CM.gl) { CM.user = 0; CM.recentre = 1; follow(true); CM.recentre = 0; } else if (CM && CM.m) CM.m.setView(CM.me.getLatLng(), Math.max(15, CM.m.getZoom())); };
/* distance de la caméra au coureur, en mètres, pour un zoom donné, et l'inverse */
const mzoom = m => 1.5*(m.getContainer().clientHeight || 600)*40075016/512, zoomDist = m => mzoom(m)*Math.cos(m.getCenter().lat*Math.PI/180)/2**m.getZoom(), distZoom = (m, d, lat) => Math.log2(mzoom(m)*Math.cos(lat*Math.PI/180)/d);
/* vrai si le relief passe entre la caméra (position, altitude) et un point du sol */
const solA = (m, lo, la) => { try { const h = m.queryTerrainElevation([lo, la]); return h < -1000 ? null : h; } catch(e) { return null; } };
function cacheA(m, cam, p, n = 14, tol = 0){ for (let i = 1; i < n; i++) { const f = (i/n)**1.5, t = solA(m, p.lng + (cam.lng - p.lng)*f, p.lat + (cam.lat - p.lat)*f); if (t != null && p.alt + (cam.alt - p.alt)*f < t - tol) return true; } return false; }
/* angle le plus proche de celui demandé qui garde la caméra au-dessus du relief, le coureur en vue, et si possible la suite du parcours */
function angleLibre(m, c, el, d, a, av){
  const r = Math.PI/180;
  for (; a > 5; a -= 5) { let ok = true; const S = Math.sin(a*r), K = Math.cos(a*r);
    for (const f of [1, .85, .7, .55, .4, .3, .2, .12, .06]) { const h = d*f*S, t = solA(m, c.lng - Math.sin(c.br*r)*h/(111320*Math.cos(c.lat*r)), c.lat - Math.cos(c.br*r)*h/110540); if (t != null && el + d*f*K < t + f*(6 + d*.02)) { ok = false; break; } }
    if (ok) { const h = d*S, cam = {lng:c.lng - Math.sin(c.br*r)*h/(111320*Math.cos(c.lat*r)), lat:c.lat - Math.cos(c.br*r)*h/110540, alt:el + d*K}; ok = !cacheA(m, cam, {lng:c.lng, lat:c.lat, alt:el + 1.5}, 40) && !(av && a > 45 && cacheA(m, cam, av)); }
    if (ok) break; }
  return Math.max(0, a);
}
/* le trajet reste visible à travers le relief : les parties cachées sont redessinées en pointillé par-dessus la carte */
function devoile(cm, box, coords){
  const m = cm.gl, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.className = 'cache'; m.getCanvasContainer().insertBefore(cv, m.getCanvas().nextSibling);
  let P = [], tc = 0, attente = 0;
  const calcul = () => { attente = 0; if (CM !== cm) return; tc = performance.now(); P = []; const q = m.transform; if (!m.terrain || !q.getCameraLngLat) return;
    const l = q.getCameraLngLat(), cam = {lng:l.lng, lat:l.lat, alt:q.getCameraAltitude()}, g = traj(); if (!g) return; const km = walkKm(), z = Math.max(.4, zoomDist(m)/1000*2.5), a = Math.max(0, km - z), b = Math.min(g.km, km + z), N = 110;
    for (let i = 0; i <= N; i++) { const k = a + (b - a)*i/N, e = eleAt(g.pts, k), t = solA(m, e[1], e[0]); P.push({lng:e[1], lat:e[0], alt:(t || 0) + 3, fait:k <= km, c: t != null && cacheA(m, cam, {lng:e[1], lat:e[0], alt:t + 3}, 24, 2)}); } };
  const trace = () => { if (CM !== cm) return; if (performance.now() - tc > 250) calcul(); else if (!attente) attente = setTimeout(() => { calcul(); trace(); }, 260);
    const r = window.devicePixelRatio || 1, W = box.clientWidth, H = box.clientHeight; if (cv.width !== Math.round(W*r) || cv.height !== Math.round(H*r)) { cv.width = Math.round(W*r); cv.height = Math.round(H*r); }
    x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W, H); if (!P.some(p => p.c)) return;
    // un point derrière la caméra se projette n'importe où : on ne garde que ceux qui sont devant
    const br = m.getBearing()*Math.PI/180, l = m.transform.getCameraLngLat(), kx = Math.cos(l.lat*Math.PI/180), S = P.map(p => { if ((p.lng - l.lng)*kx*Math.sin(br) + (p.lat - l.lat)*Math.cos(br) <= 0 && m.getPitch() > 20) return null; const s = m.project([p.lng, p.lat]); return Math.abs(s.x) < 4*W && Math.abs(s.y) < 4*H ? s : null; });
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [w, coul] of [[8, () => 'rgba(11,20,51,.6)'], [4.5, p => p.fait ? '#f7e463' : '#4fc1c6']]) { x.lineWidth = w; x.setLineDash([3, 10]);
      for (const f of [true, false]) { x.beginPath(); let u = false; for (let i = 1; i < P.length; i++) { const A = S[i-1], B = S[i]; if (!A || !B || P[i].fait !== f || !(P[i].c || P[i-1].c)) { u = false; continue; } if (!u) x.moveTo(A.x, A.y); x.lineTo(B.x, B.y); u = true; } x.strokeStyle = coul({fait:f}); x.stroke(); } } };
  cm.trace = trace; cm.caches = () => P.filter(p => p.c).length; m.on('render', trace);
}
/* caméra de poursuite : derrière le coureur, orientée vers la suite du parcours, à la distance et à l'angle choisis */
function follow(now){
  if (CM && CM.gl && GS().suivi === 'libre' && !(now && CM.recentre)) return;
  if (!CM || !CM.gl || (CM.user && Date.now() - CM.user < 15000)) return;
  if (CM.user) { CM.user = 0; const f = $('#gfollow'); if (f) f.hidden = true; }
  const g = traj(), m = CM.gl, km = walkKm(), here = eleAt(g.pts, km), ahead = eleAt(g.pts, Math.min(g.km, km + .15)), back = eleAt(g.pts, Math.max(0, km - .05));
  const cfg = GS(), three = cfg.mode === '3d';
  let br = bearingOf(km + .15 > g.km ? back : here, km + .15 > g.km ? here : ahead);
  if (CM.bearing == null) CM.bearing = br; else { let d = ((br - CM.bearing + 540) % 360) - 180; CM.bearing = (CM.bearing + d*.35 + 360) % 360; }
  const H = m.getContainer().clientHeight || 600, tgt = {lng:here[1], lat:here[0], br: cfg.suivi === 'nord' ? 0 : CM.bearing}, D = cfg.dist, z = distZoom(m, D, here[0]);
  if (three) { let el = 0; try { el = m.queryTerrainElevation([tgt.lng, tgt.lat]) || 0; } catch(e) {} const s = eleAt(g.pts, Math.min(g.km, km + Math.min(.12, D*.0003))), t = solA(m, s[1], s[0]); const an = angleLibre(m, tgt, el, D, cfg.angle, t == null ? null : {lng:s[1], lat:s[0], alt:t + 4}); CM.an = now || CM.an == null ? an : Math.min(an, CM.an + 2); tgt.an = CM.an; } // redresse tout de suite, se recouche doucement else tgt.an = 0;
  tgt.z = z; const c0 = m.getCenter(), from = {lng:c0.lng, lat:c0.lat, br:m.getBearing(), z:m.getZoom(), an:m.getPitch()}, t0 = performance.now(), dur = now ? 600 : 1000;
  cancelAnimationFrame(CM.raf);
  const stepCam = t => { const k = Math.max(0, Math.min(1, (t - t0)/dur)), d = ((tgt.br - from.br + 540) % 360) - 180;
    const c = {lng: from.lng + (tgt.lng - from.lng)*k, lat: from.lat + (tgt.lat - from.lat)*k, br: (from.br + d*k + 360) % 360, z: from.z + (tgt.z - from.z)*k, an: from.an + (tgt.an - from.an)*k}; CM.cam = c;
    let el = 0; if (three) { try { el = m.queryTerrainElevation([c.lng, c.lat]) || 0; } catch(e) {} }
    try { m.jumpTo({center:[c.lng, c.lat], elevation: el, zoom: c.z, pitch: c.an, bearing: c.br, padding:{top: H*.42*Math.min(1, c.an/70), bottom:0, left:0, right:0}}); } catch(e) {}
    if (k < 1) CM.raf = requestAnimationFrame(stepCam); };
  CM.raf = requestAnimationFrame(stepCam);
}
function bearingOf(a, b){ const r = Math.PI/180, y = Math.sin((b[1]-a[1])*r)*Math.cos(b[0]*r), x = Math.cos(a[0]*r)*Math.sin(b[0]*r) - Math.sin(a[0]*r)*Math.cos(b[0]*r)*Math.cos((b[1]-a[1])*r); return (Math.atan2(y, x)/r + 360) % 360; }
function gl3Progress(km, here, done){
  const m = CM.gl; CM.me.setLngLat([here[1], here[0]]);
  const src = m.getSource && m.getSource('done'); if (src) src.setData({type:'Feature', geometry:{type:'LineString', coordinates: done.length > 1 ? done.map(p => [p[1], p[0]]) : [[here[1], here[0]], [here[1], here[0]]]}});
  const gi = WS().fant && ghostInfo();
  if (gi) { const gh = eleAt(L.sess.gpx.pts, gi.km); if (!CM.gh) { const d = document.createElement('div'); d.className = 'gmk ghost'; CM.gh = new CM.ml.Marker({element:d}).setLngLat([gh[1], gh[0]]).addTo(m); } CM.gh.setLngLat([gh[1], gh[0]]); }
  if (L.running && km > 0) follow();
}

/* ---------- balades 3D (dossier balades/) : la vue suit la distance et la vitesse du tapis ---------- */
let WALKS = null;
async function loadWalks(){ // liste des balades : [lat, lon, altitude, km] comme un parcours GPX
  if (!WALKS) WALKS = (await (await fetch('balades/parcours.json')).json()).map(w => ({...w, id:'balade-' + w.id, walk:w.id}));
  return WALKS;
}
/* écran Balades : filtre par famille, carte de chaque balade, réglages avant le départ */
const WFAM = {villes:'Villes du monde', ny:'New York', nature:'Paysages', reves:'Mondes imaginaires'};
let wfam = '';
RENDER.balades = () => {
  $('#v-balades').innerHTML = `<h1>Balades 3D</h1><p class="mute">La vue avance à la vitesse du tapis, qui s'incline dans les montées (les descentes passent à 0 %). Vous pouvez aussi choisir une balade comme décor d'une séance du plan.</p>
    <div id="walkcfg"></div><div class="days" id="wfam" style="margin:10px 0"></div><div id="walklist" class="walks"></div>`;
  walkList();
};
async function walkList(){
  try { const ws = await loadWalks(); if (!$('#walklist')) return;
    const fam = [...new Set(ws.map(w => w.fam))]; if (wfam && !fam.includes(wfam)) wfam = '';
    $('#wfam').innerHTML = ['', ...fam].map(f => `<button data-f="${f}" class="${f === wfam ? 'primary' : ''}" aria-pressed="${f === wfam}">${f ? WFAM[f] || f : 'Toutes'} (${f ? ws.filter(w => w.fam === f).length : ws.length})</button>`).join('');
    $('#wfam').querySelectorAll('button').forEach(x => x.onclick = () => { wfam = x.dataset.f; walkList(); });
    $('#walklist').innerHTML = ws.map((w, k) => { if (wfam && w.fam !== wfam) return ''; const s = (S.walks || {})[w.walk] || {}, n = (s.lieux || []).length;
      return `<button class="walk" data-w="${k}"><img src="balades/${w.walk}.jpg" alt="" loading="lazy"><b>${esc(w.name)}</b><small>${r1(w.km)} km · D+ ${w.dplus} m${s.best ? ' · record ' + fmin(s.best.time) : ''}${n ? ` · ${n} lieu${n > 1 ? 'x' : ''} sur ${w.lieux.length}` : ''}<br>${esc(w.desc)}</small></button>`; }).join('');
    $('#walklist').querySelectorAll('[data-w]').forEach(x => x.onclick = () => { gpxConfig(ws[+x.dataset.w], '#walkcfg'); });
  } catch(e) { if ($('#walklist')) $('#walklist').innerHTML = '<p class="mute">Les balades n\'ont pas pu se charger. Vérifiez la connexion.</p>'; }
}
/* décor d'une séance au temps (plan, séance libre, mes séances) */
function decorHtml(){ return `<div class="decor" style="margin-top:12px"><label>Balade en décor</label><select class="dsel" aria-label="Balade en décor"><option value="">Aucune</option>${(WALKS || []).map(w => `<option value="${w.walk}" ${S.decor === w.walk ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select><small class="mute">La séance garde ses vitesses et ses pentes ; la vue suit la distance et reprend où vous en étiez.</small></div>`; }
function bindDecor(){ const f = () => document.querySelectorAll('.dsel').forEach(s => { s.onchange = () => { S.decor = s.value; if (s.value) S.settings.classique = false; save(); document.querySelectorAll('.dsel').forEach(o => o.value = s.value); }; });
  f(); if (!WALKS) loadWalks().then(() => { document.querySelectorAll('.decor').forEach(d => d.outerHTML = decorHtml()); f(); }).catch(() => {}); }
const wk = () => (L.sess.gpx && L.sess.gpx.walk) || (L.sess.decor && L.sess.decor.walk);
const walkKm = () => L.sess.gpx ? gpxKm() : (L.sess.decor.from + L.dist + (L.saut || 0)) % L.sess.decor.km;
/* réglages des balades : lumière, météo, sons, radio */
const WS = () => { const o = WS0(); if (!o.v18) { o.v18 = 1; o.amb = 'jour'; o.met = 'clair'; if (o.qual === 'max') o.qual = 'auto'; } return o; }; // 1.8 : une fois, passage en plein jour, la lumière préparée avec Blender
const WS0 = () => S.settings.balade && 'anfreq' in S.settings.balade ? S.settings.balade : (S.settings.balade = Object.assign({amb:'soir', met:'clair', date:'', jourv:'non', sais:'printemps', dvoit:60, dpiet:120, faune:true, qual:'max', fov:0, ips:false, palier:-1, bat:false, v:4.2, adapt:'effort', pas:40, survol:true, voix:true, fant:true, photot:7, photod:150, but:0, vol:.5, air:'lieu', vmus:25, plan:'tourne', pfond:'carte', zoom:2000,
  meteo:false, bruit:true, mus:true, radio:'', rvol:60, photo:true, vue:'yeux', an:true, anth:'tout', anfreq:3, anvoix:true}, S.settings.balade || {}, {ralenti:false})); // 1.5 : la vue reste dans l'axe du coureur, sauf si « Regarder les monuments » est coché ensuite
// ce que la vue 3D reçoit : mêmes noms que ses propres réglages
const vueOpt = () => { const o = WS(), r = {}; for (const k of ['amb','date','jourv','sais','dvoit','dpiet','faune','vue','fov','qual','ips','palier','pgpu','bat','pas','ralenti','photo','photot','photod','vol','air','vmus','plan','zoom']) r[k] = o[k]; if (o.qual === 'perso') for (const k in o) if (k.startsWith('q_')) r[k] = o[k]; r.meteo = o.amb === 'lieu' && o.meteo ? LMAP && LMAP.met || 'clair' : o.met; return r; };
const vuePoste = m => { if (!LMAP || !LMAP.walk || !LMAP.ready || !LMAP.f || !LMAP.f.contentWindow) return false; LMAP.f.contentWindow.postMessage({tapis:null, ...m}, location.origin); return true; };
// météo réelle du lieu (Open-Meteo, sans compte) ; sans réponse en 3 s, temps dégagé
async function meteoLieu(w){
  try { const p = w.pts[0], c = new AbortController(), t = setTimeout(() => c.abort(), 3000);
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p[0].toFixed(2)}&longitude=${p[1].toFixed(2)}&current=weather_code,temperature_2m,precipitation`, {signal:c.signal}); clearTimeout(t);
    const q = (await r.json()).current, k = q.weather_code; return {t:Math.round(q.temperature_2m), m: [71,73,75,77,85,86].includes(k) ? 'neige' : (k >= 51 && k <= 67) || k >= 80 ? 'pluie' : 'clair', nuage: k === 3, brume: k === 45 || k === 48}; }
  catch(e) { return null; }
}
const MTXT = {neige:'neige', pluie:'pluie', clair:'temps sec'};
async function walkOpen(g, box){
  const o = WS(), lm = LMAP = {walk:g.walk, f:null, ready:false, son:null, mus:null, met:'clair'};
  if (o.meteo && o.amb === 'lieu') { const w = (await loadWalks().catch(() => [])).find(x => x.walk === g.walk), m = w && w.fam !== 'reves' && await meteoLieu(w); if (LMAP !== lm || !$('#gmap')) return;
    if (m) { lm.met = m.m; gtxt(`Sur place : ${m.t} °C, ${m.brume ? 'brouillard' : m.nuage ? 'couvert' : MTXT[m.m]}.`); } else gtxt('Météo indisponible : temps dégagé.'); }
  const q = {tapis:g.walk, opt:JSON.stringify({...vueOpt(), survol: o.survol && !L.elapsed && !enCarte()})};
  box.innerHTML = `<iframe title="Balade : ${esc(g.name)}" src="balades/index.html#${Object.entries(q).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')}" allow="autoplay"></iframe>`; lm.f = box.firstChild;
}
function gtxt(x){ const t = $('#gtxt'); if (t) { t.textContent = x; t.hidden = false; clearTimeout(t.k); t.k = setTimeout(() => t.hidden = true, 9000); } }
/* une fois par seconde : part du parcours faite et vitesse mesurée ; la vue avance seule entre deux envois */
function walkSend(km){
  if (!LMAP.ready || !LMAP.f || !LMAP.f.contentWindow) return;
  const o = WS(), G = L.sess.gpx, gi = o.fant ? ghostInfo() : null, m = {tapis: G ? ((G.off || 0) + km)/(G.tot || G.km) : km/L.sess.decor.km, fant: gi ? gi.km/G.km : null, v: L.running ? curV() : 0, on: L.running}, son = L.running && o.bruit, mus = L.running && o.mus && !RAD.id;
  if (son !== LMAP.son) m.son = LMAP.son = son; if (mus !== LMAP.mus) m.mus = LMAP.mus = mus;
  LMAP.f.contentWindow.postMessage(m, location.origin);
}
function walkFallback(){ if (!LMAP || !LMAP.walk) return; const c = enCarte(); if (LMAP.f) LMAP.f.remove(); LMAP = null; vueCarte.ko = true; if (c) return; toast('Vue 3D indisponible : carte affichée'); S.settings.walkMap = true; save(); vueCarte(); }
const basculeCarte = v => { S.settings.walkMap = typeof v === 'boolean' ? v : !S.settings.walkMap; vueCarte.ko = false; save(); vueCarte(); };
const ecranClassique = () => { S.settings.classique = true; save(); leaveLive(); RENDER.live(); };
function vueSuivante(){ if (enCarte()) { const m = GS().mode === '3d' ? '2d' : '3d'; carteRegle('mode', m); return toast(m === '3d' ? 'Carte en relief' : 'Carte à plat'); } const o = WS(); o.vue = WVUES[(WVUES.findIndex(v => v[0] === o.vue) + 1) % WVUES.length][0]; if (!vuePoste({vue:o.vue})) return; save(); toast(WVUES.find(v => v[0] === o.vue)[1]); }
const WVUES = [['yeux','À hauteur des yeux'],['epaule','Par-dessus l\'épaule'],['face','De face'],['ras','Au ras du sol'],['drone','Drone suiveur'],['zenith','À la verticale'],['orbite','Tour du monument'],['auto','Réalisation automatique']];
const lumHtml = () => { const o = WS(); return `<div class="fields" style="margin-top:10px"><div><label for="wlu">Heure et météo</label><select id="wlu">${PE.AMBS.filter(x => x[0] !== 'date' || o.date).map(x => `<option value="${x[0]}" ${o.amb === x[0] ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></div></div>
  <div class="days" style="margin-top:10px"><label><input type="checkbox" id="wme" ${o.meteo ? 'checked' : ''}>Météo réelle, avec « Heure du lieu »</label><label><input type="checkbox" id="wph" ${o.photo ? 'checked' : ''}>Photo des lieux</label></div>`; };
function bindLum(){ const o = WS(); $('#wlu').onchange = e => { o.amb = e.target.value; save(); }; $('#wme').onchange = e => { o.meteo = e.target.checked; save(); }; $('#wph').onchange = e => { o.photo = e.target.checked; save(); }; }
/* radios en direct : adresses du flux essayées dans l'ordre, puis annuaire public radio-browser.info */
const RADIOS = [
  ['paradise','Radio Paradise','rock et musiques du monde, sans publicité',['https://stream.radioparadise.com/mp3-192','https://stream.radioparadise.com/aac-320'],['sf','yosemite','sedona','canyon','vegas'],'https://radioparadise.com'],
  ['fip','FIP','Paris, éclectique',['https://icecast.radiofrance.fr/fip-midfi.mp3','https://icecast.radiofrance.fr/fip-hifi.aac'],['paris','sanary','cervin'],'https://www.radiofrance.fr/fip'],
  ['wqxr','WQXR','New York, classique',['https://stream.wqxr.org/wqxr.aac','https://stream.wqxr.org/wqxr'],['village','brooklyn','highline','park','downtown','midtown','harlem'],'https://www.wqxr.org'],
  ['soma','SomaFM Groove Salad','San Francisco, ambiance',['https://ice1.somafm.com/groovesalad-128-mp3','https://ice2.somafm.com/groovesalad-128-mp3'],['sf'],'https://somafm.com'],
  ['abc','ABC Jazz','Sydney, jazz',['https://mediaserviceslive.akamaized.net/hls/live/2038319/abcjazz/masterhq.m3u8','https://streaming.abc-cdn.net.au/audio/hls/abcjazz.m3u8'],['sydney'],'https://www.abc.net.au/jazz'],
  ['wdna','WDNA','Miami, jazz et musiques latines',['https://us9.streamingpulse.com/ssl/WDNA'],['miami','rio'],'https://wdna.org'],
  ['p8','DR P8 Jazz','Copenhague, jazz',['https://drliveradio1.akamaized.net/hls/live/2097651/p8jazz/playlist-320000.m3u8'],['cph'],'https://www.dr.dk/lyd/p8jazz'],
  ['rai','Rai Radio 3','Italie, culture et classique',['https://icestreaming.rai.it/3.mp3'],['rome','venise','terre'],'https://www.raiplaysound.it/radio3'],
  ['ruv','RÚV Rás 1','Islande, culture et musique',['https://ruv-radio-live.akamaized.net/streymi/ras1/ras1.m3u8'],['islande'],'https://www.ruv.is'],
  ['nrk','NRK Jazz','Norvège, jazz',['https://lyd.nrk.no/nrk_radio_jazz_mp3_h','https://lyd.nrk.no/nrk_radio_jazz_mp3_m'],['fjord'],'https://radio.nrk.no']];
const RAD = {id:'', a:null, h:null, n:0};
const rdit = x => toast(x);
function radioStop(){ RAD.n++; if (RAD.h) { RAD.h.destroy(); RAD.h = null; } if (RAD.a) { RAD.a.pause(); RAD.a.removeAttribute('src'); RAD.a.load(); } RAD.id = ''; }
function flux(u){ // joue une adresse ; se termine quand le son arrive, échoue après 9 s
  const a = RAD.a; return new Promise((ok, ko) => { const t = setTimeout(() => fin(ko), 9000), fin = f => { clearTimeout(t); a.onplaying = a.onerror = null; f(); };
    a.onplaying = () => fin(ok); a.onerror = () => fin(ko); const go = () => a.play().catch(e => { if (e.name !== 'AbortError') fin(ko); });
    if (/\.m3u8/.test(u) && !a.canPlayType('application/vnd.apple.mpegurl')) loadScript('lib/hls.light.min.js').then(() => { if (!window.Hls || !Hls.isSupported()) return fin(ko); RAD.h = new Hls(); RAD.h.on(Hls.Events.ERROR, (e, d) => d.fatal && fin(ko)); RAD.h.loadSource(u); RAD.h.attachMedia(a); go(); }, () => fin(ko));
    else { a.src = u; go(); } }); }
const loadScript = src => new Promise((ok, ko) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
async function radio(id){ radioStop(); if (!id) { rdit('Radio arrêtée.'); return; } const r = RADIOS.find(x => x[0] === id), n = RAD.n; RAD.id = id; RAD.a = RAD.a || new Audio(); RAD.a.volume = WS().rvol/100; rdit(`Connexion à ${r[1]}…`);
  const essai = async u => { if (RAD.h) { RAD.h.destroy(); RAD.h = null; } await flux(u); };
  for (const u of r[3]) { try { await essai(u); if (n === RAD.n) rdit(`${r[1]} en direct.`); return; } catch(e) { if (n !== RAD.n) return; } }
  try { const q = await (await fetch(`https://all.api.radio-browser.info/json/stations/search?name=${encodeURIComponent(r[1])}&hidebroken=true&is_https=true&order=votes&reverse=true&limit=3`)).json(); for (const s of q) { if (n !== RAD.n) return; try { await essai(s.url_resolved); if (n === RAD.n) rdit(`${r[1]} en direct.`); return; } catch(e) {} } } catch(e) {}
  if (n === RAD.n) { radioStop(); rdit(`${r[1]} ne répond pas. Essayez une autre radio.`); } }
addEventListener('message', e => {
  const d = e.data; if (e.origin !== location.origin || !d || !d.balade || !LMAP || !LMAP.walk || e.source !== LMAP.f.contentWindow) return;
  if (d.pret) { LMAP.ready = true; LMAP.son = LMAP.mus = null; if ($('#pez')) { vuePoste({opt:vueOpt()}); PE.pret(d); if (enCarte()) vuePoste({dort:1}); } walkSend(walkKm()); }
  if ($('#pez')) { if (d.photo) PE.photo(d.photo); if (d.place) PE.place(d.place); }
  if (d.essai) { const o = WS(); o.qual = 'auto'; o.palier = d.palier; o.pgpu = !!d.gpu; save(); toast(d.essai); }
  if (d.lieu != null && L.running) { S.walks = S.walks || {}; const w = S.walks[LMAP.walk] = S.walks[LMAP.walk] || {}, l = w.lieux = w.lieux || []; if (!l.includes(d.lieu)) { l.push(d.lieu); save(); } }
  if (d.echec) walkFallback();
  if (d.texte && L.running) { if (WS().voix) say(d.texte); gtxt(d.texte); }
});
/* anecdotes : balades/anecdotes.json = {trajet : [[n° du lieu ou -1, genre h c i f, texte, source]…]}. Une anecdote racontée n'est plus reprise tant qu'il en reste d'autres sur ce trajet */
let ANEC = null; const AN = {t:-1e9, id:'', dites:0};
const anecCharge = () => ANEC || (ANEC = fetch('balades/anecdotes.json').then(r => r.json()).catch(() => { ANEC = null; return {}; }));
const anecCle = t => { let h = 0; for (let i = 0; i < t.length; i++) h = h*31 + t.charCodeAt(i) | 0; return h.toString(36); };
const ANTH = {tout:'hcif', hist:'hc', amus:'if'}, ANG = {h:'Histoire', c:'Culture', i:'Insolite', f:'Fait divers'};
const anecListe = tout => { const o = WS(); return (tout && tout[wk()] || []).filter(a => ANTH[o.anth].includes(a[1])); };
async function anecdote(force){
  const o = WS(), id = wk(); if (!id || (!force && (!o.an || !L.running))) return null; if (AN.id !== id || AN.t > L.elapsed) { AN.id = id; AN.t = L.elapsed - 1e4; AN.dites = 0; }
  if (!force && (L.elapsed < 25 || L.elapsed - AN.t < o.anfreq*60)) return null;
  const tout = await anecCharge(), l = anecListe(tout), w = (await loadWalks().catch(() => [])).find(x => x.walk === id); if (wk() !== id) return null;
  if (!l.length) { if (force) toast('Ce trajet n\'a pas d\'anecdote pour ce choix.'); return null; }
  const lus = (S.anec = S.anec || {})[id] || (S.anec[id] = []); let q = l.filter(a => !lus.includes(anecCle(a[2])));
  if (!q.length) { if (AN.dites && !force) return null; S.anec[id] = lus.filter(k => !l.some(a => anecCle(a[2]) === k)); q = l; } // tout a été raconté : on repart du début, mais jamais deux fois dans la même balade sans le demander
  const m = (walkKm() + (L.sess.gpx && L.sess.gpx.off || 0))*1000, pos = PE.lieux(), nom = a => a[0] >= 0 && w ? w.lieux[a[0]] : '', ou = a => { const p = pos.find(x => x[0] === nom(a)); return p ? p[1] - m : null; };
  // le lieu où l'on est ou que l'on vient de passer, sinon une anecdote sur l'ensemble du trajet
  const rang = a => { const d = ou(a); return a[0] < 0 ? 1200 : d == null ? 9e9 : d > 0 ? (d < 160 ? d : 9e9) : d > -900 ? -d : L.elapsed - AN.t > o.anfreq*120 ? 2000 - d : 9e9; };
  let b = null, r = 9e9; for (const a of q) { const x = rang(a); if (x < r) { b = a; r = x; } }
  if (!b && (force || !pos.length)) b = q[Math.floor(Math.random()*q.length)]; if (!b) return null;
  (S.anec[id] = S.anec[id] || []).push(anecCle(b[2])); AN.t = L.elapsed; AN.dites++; save();
  const x = {titre:nom(b) || (w ? w.name : ''), genre:ANG[b[1]], texte:b[2], source:b[3]}; PE.anecdote(x); if (o.anvoix) say(x.texte); return x;
}
const anecCompte = async () => { const l = anecListe(await anecCharge()), v = (S.anec || {})[wk()] || []; return [l.filter(a => v.includes(anecCle(a[2]))).length, l.length]; };
const anecOublie = () => { if (S.anec) delete S.anec[wk()]; AN.dites = 0; save(); };
/* GPX d'une balade, avec des heures calculées à l'allure demandée */
function gpxBalade(){
  const g = L.sess.gpx || (WALKS || []).find(w => w.walk === wk()); if (!g) return toast('Trajet pas encore chargé'); const x = L.sess.gpx ? L.sess : gpxSession(g, {v:WS().v, scale:1, slow:true, adapt:'effort'}); let t = Date.now(), av = 0;
  const pts = g.pts.map(p => { const s = x.steps.find(q => q.endKm != null && q.endKm >= p[3]) || x.steps[x.steps.length-1]; t += (p[3] - av)/s.v*36e5; av = p[3]; return `<trkpt lat="${p[0]}" lon="${p[1]}"><ele>${p[2]}</ele><time>${new Date(t).toISOString().slice(0, 19)}Z</time></trkpt>`; });
  download(`balade-${wk()}.gpx`, `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Coach T31" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(g.name)}</name><trkseg>\n${pts.join('\n')}\n</trkseg></trk></gpx>`, 'application/gpx+xml'); toast('GPX enregistré');
}
/* quitte une balade à peine commencée pour choisir un autre trajet ou une séance */
function abandon(vers){ if (vers === 'live') { S.decor = wk(); S.settings.classique = false; save(); } L.on = false; radioStop(); clearLive(); clearInterval(tick); if (location.hash === '#' + vers) route(); else location.hash = vers; }
const PE = PleinEcran({$, esc, L, get S(){ return S; }, save, r1, fmin, toast, WS, WVUES, curV, walkKm, totalRem, resteKm, anecdote, anecCompte, anecOublie, FINESSES, ghostInfo, ringBg, fitLive, voiceHelp, options:vueOpt, poste:vuePoste, pousse:() => LMAP && LMAP.walk && walkSend(walkKm()), vue:vueSuivante, carte:basculeCarte, enCarte, traj, baseIci, wk, GS, BASES, RELIEFS, carteRegle, recentre, ecranClassique, vueCarte, VERSION, fh, kmf, eleAt, liens:() => ({tapis:!!BT.tread, cardio:!!BT.hrDev || curHr() > 0}), connecte:q => q === 'cardio' ? connectHr() : connectTread(), reallure, allureVoulue, abandon, gpx:gpxBalade,
  radio, radioVol:() => { if (RAD.a) RAD.a.volume = WS().rvol/100; }, radioNom:() => RAD.id ? RADIOS.find(r => r[0] === RAD.id)[1] : '', radios:() => { const id = wk(); return [['','Aucune'], ...RADIOS.slice().sort((a, b) => b[4].includes(id) - a[4].includes(id)).map(r => [r[0], r[1] + ', ' + r[2] + (r[4].includes(id) ? ' (de ce lieu)' : '')])]; }});

/* ---------- fantôme GPX ---------- */
function routeOf(g){ if (g.walk) { S.walks = S.walks || {}; return S.walks[g.walk] = S.walks[g.walk] || {}; } return (S.routes || []).find(r => r.id === g.rid) || null; }
function interp(track, x, xi, yi){ // interpolation linéaire dans une piste [[t,km],...]
  if (!track || !track.length) return null;
  if (x <= track[0][xi]) return track[0][yi];
  for (let k=1;k<track.length;k++) if (track[k][xi] >= x) { const a = track[k-1], b = track[k], f = (x - a[xi])/((b[xi]-a[xi]) || 1); return a[yi] + (b[yi]-a[yi])*f; }
  return null;
}
function ghostInfo(){
  const g = L.sess.gpx; if (!g || L.saut || g.tot && g.tot !== g.km) return null; const r = routeOf(g); if (!r || !r.best) return null;
  const t = L.elapsed - (L.gT0 ?? L.elapsed), km = gpxKm();
  const gk = Math.min(g.km, interp(r.best.track, t, 0, 1) ?? g.km), tg = interp(r.best.track, km, 1, 0);
  return {km: gk, gapM: Math.round((km - gk)*1000), gapS: tg != null ? Math.round(tg - t) : null};
}
function ghostTick(t0){
  const g = L.sess.gpx; if (!g || !step() || step().endKm == null) return;
  if (L.gT0 == null) L.gT0 = L.elapsed;
  if (Math.floor(L.elapsed/5) > Math.floor(t0/5)) (L.gtrack = L.gtrack || []).push([L.elapsed - L.gT0, Math.round(gpxKm()*1000)/1000]);
  const gi = ghostInfo(), kmi = Math.floor(gpxKm());
  if (gi && kmi > (L.gLastKm || 0)) { L.gLastKm = kmi; const s = gi.gapS;
    if (s != null) say(`${kmi} kilomètre${kmi>1?'s':''}. ${s >= 0 ? s + ' secondes d\'avance' : -s + ' secondes de retard'} sur votre fantôme.`); }
}
function ghostSave(){
  const g = L.sess.gpx; if (!g || L.saut || !L.gtrack || L.gT0 == null || g.tot && g.tot !== g.km) return null; // une étape n'est pas un record du trajet
  const r = routeOf(g); if (!r) return null;
  const done = gpxKm() >= g.km - .05, t = L.elapsed - L.gT0;
  if (!done) return null;
  const beat = r.best && t < r.best.time;
  if (!r.best || beat) { r.best = {time:t, date:today(), track:L.gtrack.concat([[t, g.km]])}; }
  return {beat, time:t};
}

/* ---------- badges et défis ---------- */
function sessElev(s){ if (s.elev != null) return s.elev; return Math.round((s.track || []).reduce((a,p)=>a + p[1]/3600*5*1000*(p[2]/100), 0)); }
function regWeeks(){ const tt = parse(today()), mon = addDays(tt, -((tt.getDay()+6)%7)); let n = 0, best = 0;
  for (let k=60;k>=1;k--){ const a = addDays(mon,-7*k), f = ymd(a), e = ymd(addDays(a,6)); if (S.sessions.filter(s=>s.date>=f&&s.date<=e).length >= Math.max(1, S.profile.days.length-1)) { n++; best = Math.max(best, n); } else n = 0; }
  return best; }
const BADGES = [
  {id:'s1', t:'Premier pas', d:'1re séance', f:x=>x.n>=1},
  {id:'s10', t:'Habitué', d:'10 séances', f:x=>x.n>=10},
  {id:'s25', t:'Assidu', d:'25 séances', f:x=>x.n>=25},
  {id:'s50', t:'Pilier', d:'50 séances', f:x=>x.n>=50},
  {id:'s100', t:'Centurion', d:'100 séances', f:x=>x.n>=100},
  {id:'k50', t:'50 km', d:'50 km cumulés', f:x=>x.km>=50},
  {id:'k100', t:'100 km', d:'100 km cumulés', f:x=>x.km>=100},
  {id:'k250', t:'250 km', d:'250 km cumulés', f:x=>x.km>=250},
  {id:'k500', t:'500 km', d:'500 km cumulés', f:x=>x.km>=500},
  {id:'d5', t:'5 km', d:'5 km en une séance', f:x=>x.maxD>=5},
  {id:'d10', t:'10 km', d:'10 km en une séance', f:x=>x.maxD>=10},
  {id:'h1', t:'Une heure', d:'60 min d\'affilée', f:x=>x.maxT>=3600},
  {id:'r4', t:'Régulier', d:'4 semaines régulières', f:x=>x.reg>=4},
  {id:'r8', t:'Métronome', d:'8 semaines régulières', f:x=>x.reg>=8},
  {id:'r12', t:'Inarrêtable', d:'12 semaines régulières', f:x=>x.reg>=12},
  {id:'w2', t:'−2 kg', d:'2 kg perdus', f:x=>x.lost>=2},
  {id:'w5', t:'−5 kg', d:'5 kg perdus', f:x=>x.lost>=5},
  {id:'wgoal', t:'Objectif !', d:'Poids visé atteint', f:x=>x.goal},
  {id:'c10', t:'10 000 kcal', d:'10 000 kcal brûlées', f:x=>x.kcal>=10000},
  {id:'c50', t:'50 000 kcal', d:'50 000 kcal brûlées', f:x=>x.kcal>=50000},
  {id:'e1', t:'Grimpeur', d:'1 000 m de D+ cumulés', f:x=>x.elev>=1000},
  {id:'e5', t:'Alpiniste', d:'4 807 m de D+ (le mont Blanc)', f:x=>x.elev>=4807},
  {id:'g1', t:'Explorateur', d:'1er parcours GPX', f:x=>x.gpx>=1},
  {id:'gh', t:'Plus fort que soi', d:'Battre son fantôme', f:x=>x.ghost}
];
function badgeStats(){
  const ss = S.sessions;
  return {n:ss.length, km:ss.reduce((a,s)=>a+(s.dist||0),0), maxD:Math.max(0,...ss.map(s=>s.dist||0)), maxT:Math.max(0,...ss.map(s=>s.dur||0)),
    reg:regWeeks(), lost:S.profile.weight - curWeight(), goal: curWeight() <= S.profile.target, kcal:ss.reduce((a,s)=>a+(s.kcal||0),0),
    elev:ss.reduce((a,s)=>a+sessElev(s),0), gpx:ss.filter(s=>s.role==='gpx').length, ghost:ss.some(s=>s.ghostBeat)};
}
function checkBadges(){
  const x = badgeStats(), got = S.badges = S.badges || {}, fresh = [];
  BADGES.forEach(b => { if (!got[b.id] && b.f(x)) { got[b.id] = today(); fresh.push(b); } });
  if (fresh.length) { save(); setTimeout(() => { toast('Nouveau badge : ' + fresh.map(b=>b.t).join(', ')); say('Nouveau badge : ' + fresh.map(b=>b.t).join(', ')); }, 900); }
  return fresh;
}
function monthChallenges(){
  const t = parse(today()), m0 = ymd(new Date(t.getFullYear(), t.getMonth(), 1)), pm0 = ymd(new Date(t.getFullYear(), t.getMonth()-1, 1));
  const cur = S.sessions.filter(s => s.date >= m0), prev = S.sessions.filter(s => s.date >= pm0 && s.date < m0);
  const pk = prev.reduce((a,s)=>a+s.dist,0), slots = planDays().filter(d => d.date >= m0 && d.date.slice(0,7) === m0.slice(0,7) && d.st !== 'skipped').length;
  const kmGoal = Math.max(30, Math.round((pk ? pk*1.1 : slots*5)/5)*5), nGoal = Math.max(8, slots), eGoal = 1000;
  const km = cur.reduce((a,s)=>a+s.dist,0), el = cur.reduce((a,s)=>a+sessElev(s),0);
  return [{t:`${kmGoal} km ce mois-ci`, v:km, g:kmGoal, u:'km'}, {t:`${nGoal} séances ce mois-ci`, v:cur.length, g:nGoal, u:'séances'}, {t:`${eGoal} m de dénivelé ce mois-ci`, v:el, g:eGoal, u:'m'}];
}
function badgesHtml(){
  const got = S.badges || {}, ch = monthChallenges();
  return `<div class="card"><h3>Défis du mois</h3>${ch.map(c => `<div class="chal"><div class="spread"><span>${esc(c.t)}</span><small>${r1(Math.min(c.v, 99999))} / ${c.g} ${c.u}</small></div><div class="bar"><i style="width:${Math.min(100, c.v/c.g*100)}%"></i></div></div>`).join('')}</div>
    <div class="card"><div class="spread"><h3>Badges</h3><small>${Object.keys(got).length} / ${BADGES.length}</small></div><div class="badges">${BADGES.map(b => `<div class="badge ${got[b.id]?'on':''}" title="${esc(b.d)}"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3L20 26.6l-9.3 4.9 1.8-10.3L5 13.9l10.4-1.5z"/></svg><b>${esc(b.t)}</b><small>${esc(b.d)}</small>${got[b.id] ? `<small class="date">${esc(fdate(got[b.id]))}</small>` : ''}</div>`).join('')}</div></div>`;
}

/* ---------- bilan de la semaine ---------- */
function weekReport(mon){
  const from = ymd(mon), to = ymd(addDays(mon, 6)), ss = S.sessions.filter(s => s.date >= from && s.date <= to);
  const pl = planDays().filter(d => d.date >= from && d.date <= to && d.st !== 'skipped' && d.st !== 'moved');
  const done = pl.filter(d => doneOn(d.date).length).length, planned = pl.length;
  const ws = [...S.weights].sort((a,b)=>a.date<b.date?-1:1), w0 = [...ws].reverse().find(w => w.date < from), w1 = [...ws].reverse().find(w => w.date <= to);
  const hrs = ss.filter(s=>s.avgHr).map(s=>s.avgHr), adj = S.adjust.filter(a => a.date >= from && a.date <= to);
  const nb = Object.entries(S.badges || {}).filter(([k,d]) => d >= from && d <= to).map(([k]) => (BADGES.find(b=>b.id===k)||{}).t).filter(Boolean);
  const next = planDays().filter(d => d.date > to && d.date <= ymd(addDays(mon, 13)) && d.st === 'ok');
  const nw = next[0] ? next[0].w : null;
  const ratio = planned ? done/planned : (ss.length ? 1 : 0);
  const head = ratio >= 1 ? 'Semaine parfaite, bravo !' : ratio >= .6 ? 'Bonne semaine.' : ss.length ? 'Semaine en demi-teinte : on repart du bon pied.' : 'Semaine sans séance : la reprise commence maintenant.';
  return {from, to, ss, done, planned, min:Math.round(ss.reduce((a,s)=>a+s.dur,0)/60), km:r1(ss.reduce((a,s)=>a+s.dist,0)), kcal:ss.reduce((a,s)=>a+s.kcal,0),
    hr: hrs.length ? Math.round(hrs.reduce((a,b)=>a+b,0)/hrs.length) : null, wd: (w0 && w1 && w1.date >= from) ? r1(w1.kg - w0.kg) : null, wk: w1 ? w1.kg : null,
    adj, nb, next, nw, head};
}
function reportHtml(r, title){
  const tip = r.nw ? (isDeload(r.nw) ? 'Semaine allégée : on récupère pour mieux progresser.' : isTestWeek(r.nw) ? 'Semaine de test : faites le test reposé pour comparer votre forme.' : `Phase ${phaseOf(r.nw).t.toLowerCase()} : restez surtout en zone 2.`) : '';
  return `<div class="card report"><div class="kicker">${esc(title)}</div><h3>${esc(r.head)}</h3>
    <div class="grid" style="margin:10px 0">
      <div class="stat"><b>${r.done}/${r.planned}</b><span>séances du plan</span></div>
      <div class="stat"><b>${r.min} min</b><span>${r.km} km</span></div>
      <div class="stat"><b>${r.kcal}</b><span>kcal</span></div>
      <div class="stat"><b>${r.wd == null ? (r.wk ? r.wk + ' kg' : '–') : (r.wd > 0 ? '+' : '') + r.wd + ' kg'}</b><span>${r.wd == null ? 'poids' : 'sur la semaine'}</span></div>
    </div>
    ${r.hr ? `<p>FC moyenne des séances : <b>${r.hr} bpm</b>.</p>` : ''}
    ${r.adj.length ? `<p>Ajustements : ${r.adj.map(a => esc(a.text)).join(' ')}</p>` : ''}
    ${r.nb.length ? `<p>Badges gagnés : <b>${r.nb.map(esc).join(', ')}</b>.</p>` : ''}
    ${r.next.length ? `<p><b>La semaine prochaine${r.nw ? ' (semaine ' + r.nw + ')' : ''}</b> : ${r.next.map(d => esc(DAYS[parse(d.date).getDay()].toLowerCase() + '. ' + RINFO[d.role].t.toLowerCase())).join(', ')}. ${esc(tip)}</p>` : ''}
  </div>`;
}
function showBilan(){ const m = ymd(lastWeekMonday()), d = parse(today()).getDay(); return (d >= 1 && d <= 3) && S.seenBilan !== m && S.sessions.some(s => s.date >= m); }
function lastWeekMonday(){ const t = parse(today()); return addDays(t, -((t.getDay()+6)%7) - 7); }

/* ---------- mes séances (éditeur + favoris) ---------- */
function customList(){ return (S.custom || []).slice().sort((a,b) => (b.fav|0) - (a.fav|0) || a.name.localeCompare(b.name)); }
function customHtml(){
  const cl = customList();
  return `<div class="card"><div class="spread"><h3>Mes séances</h3><button id="cnew">Créer une séance</button></div>
    ${cl.length ? cl.map(c => { const tot = c.steps.reduce((a,x)=>a+x.d,0); return `<div class="spread crow"><span><button class="star ${c.fav?'on':''}" data-cfav="${c.id}" aria-label="Favori"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg></button><b>${esc(c.name)}</b><br><small>${Math.round(tot/60)} min · ${c.steps.length} étapes</small></span>
      <span class="row" style="flex-wrap:nowrap;gap:6px"><button class="primary" data-cgo="${c.id}">Démarrer</button><button class="ghost" data-ced="${c.id}">Modifier</button></span></div>`; }).join('') : '<p class="mute">Créez vos propres séances, ou enregistrez une séance du plan comme modèle depuis l\'onglet Plan.</p>'}</div>`;
}
function bindCustom(){
  $('#cnew').onclick = () => editCustom(null);
  document.querySelectorAll('[data-cgo]').forEach(b => b.onclick = () => { const c = S.custom.find(x => x.id === b.dataset.cgo);
    newLive({date:today(), role:'perso', title:c.name, desc:'', steps:c.steps.map(x => ({...x})), total:c.steps.reduce((a,x)=>a+x.d,0)}, null); });
  document.querySelectorAll('[data-ced]').forEach(b => b.onclick = () => editCustom(b.dataset.ced));
  document.querySelectorAll('[data-cfav]').forEach(b => b.onclick = () => { const c = S.custom.find(x => x.id === b.dataset.cfav); c.fav = !c.fav; save(); RENDER.live(); });
}
function saveAsCustom(sess){
  S.custom = S.custom || [];
  S.custom.push({id:uid(), name:sess.title + ' (modèle)', fav:true, steps:sess.steps.filter(x => x.endKm == null).map(x => ({label:x.label, d:x.d, v:x.v, i:x.i, z:x.z, work:!!x.work}))});
  save(); toast('Séance ajoutée à « Mes séances »');
}
function editCustom(id){
  S.custom = S.custom || [];
  const src = id ? S.custom.find(x => x.id === id) : {name:'Ma séance', fav:false, steps:[{label:'Échauffement', d:300, v:4.8, i:1, z:1}, {label:'Marche rapide', d:1200, v:S.refs.walk, i:3, z:2, work:true}, {label:'Retour au calme', d:300, v:4.5, i:0, z:1}]};
  const E = {name:src.name, steps:src.steps.map(x => ({...x}))};
  const draw = () => {
    const tot = E.steps.reduce((a,x)=>a+x.d,0);
    $('#sheet').innerHTML = `<div class="spread"><h2 style="margin:0">${id ? 'Modifier' : 'Créer'} une séance</h2><button class="ghost" data-close>Fermer</button></div>
      <label for="ename">Nom</label><input id="ename" value="${esc(E.name)}">
      <div class="erows">${E.steps.map((x,k) => `<div class="erow" data-k="${k}">
        <input class="el" data-f="label" value="${esc(x.label)}" aria-label="Nom de l'étape">
        <label>min<input type="number" data-f="d" min="0.5" step="0.5" value="${r1(x.d/60)}"></label>
        <label>km/h<input type="number" data-f="v" min="1" max="${S.profile.vmax}" step="0.1" value="${x.v}"></label>
        <label>%<input type="number" data-f="i" min="0" max="${S.profile.imax}" step="1" value="${x.i}"></label>
        <label>zone<select data-f="z">${[1,2,3,4,5].map(z => `<option value="${z}" ${x.z==z?'selected':''}>Z${z}</option>`).join('')}</select></label>
        <span class="eact"><button class="ghost" data-a="up" aria-label="Monter">↑</button><button class="ghost" data-a="dup" aria-label="Dupliquer">⧉</button><button class="ghost" data-a="del" aria-label="Supprimer">×</button></span></div>`).join('')}</div>
      <div class="row"><button id="eadd">Ajouter une étape</button><button id="erep">Répéter le bloc d'avant le retour au calme</button></div>
      ${profileBars({steps:E.steps.map(x => ({...x, d:x.d||60}))})}
      <p class="mute">Durée totale : ${Math.round(tot/60)} min · ≈ ${r1(E.steps.reduce((a,x)=>a+x.v*x.d/3600,0))} km</p>
      <div class="row"><button class="primary" id="esave">Enregistrer</button>${id ? '<button class="danger" id="edel">Supprimer</button>' : ''}</div>`;
    $('#ename').oninput = e => E.name = e.target.value;
    $('#sheet').querySelectorAll('.erow').forEach(row => { const k = +row.dataset.k;
      row.querySelectorAll('[data-f]').forEach(inp => inp.onchange = () => { const f = inp.dataset.f; E.steps[k][f] = f === 'label' ? inp.value : f === 'd' ? Math.max(30, Math.round(+inp.value*60)) : +inp.value; if (f !== 'label') draw(); });
      row.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a;
        if (a === 'del' && E.steps.length > 1) E.steps.splice(k, 1);
        if (a === 'dup') E.steps.splice(k+1, 0, {...E.steps[k]});
        if (a === 'up' && k > 0) [E.steps[k-1], E.steps[k]] = [E.steps[k], E.steps[k-1]];
        draw(); }); });
    $('#eadd').onclick = () => { E.steps.splice(E.steps.length-1, 0, {label:'Nouvelle étape', d:300, v:S.refs.walk, i:2, z:2, work:true}); draw(); };
    $('#erep').onclick = () => { const n = E.steps.length; if (n >= 3) E.steps.splice(n-1, 0, {...E.steps[n-3]}, {...E.steps[n-2]}); draw(); };
    $('#esave').onclick = () => { const c = {id:id || uid(), name:(E.name || 'Ma séance').slice(0,60), fav: id ? src.fav : true, steps:E.steps.map(x => ({...x, work: x.z >= 2}))};
      if (id) S.custom[S.custom.findIndex(x => x.id === id)] = c; else S.custom.push(c); save(); closeModal(); RENDER.live(); toast('Séance enregistrée'); };
    if (id) $('#edel').onclick = e => { if (!e.target.dataset.armed) { e.target.dataset.armed = 1; e.target.textContent = 'Confirmer'; return; } S.custom = S.custom.filter(x => x.id !== id); save(); closeModal(); RENDER.live(); };
  };
  $('#modal').hidden = false; draw();
}

/* ---------- sauvegarde vers Google Drive (partage Android) ---------- */
/* un seul fichier pour toutes les personnes : profil, plan, séances, pesées, badges, records, réglages et dispositions de chacune */
function toutSauver(){
  save(); const etats = {};
  USERS.list.forEach(u => { let st = null; try { st = u.id === USERS.active ? S : JSON.parse(localStorage.getItem(ukey(u.id))); } catch(e) {} if (st && st.profile) etats[u.id] = st; });
  return {coachT31:2, version:VERSION, date:new Date().toISOString(), users:USERS, etats};
}
function noterSauvegarde(){ // la date de sauvegarde vaut pour toutes les personnes
  S.lastBackup = today(); save();
  USERS.list.forEach(u => { if (u.id !== USERS.active) try { const st = JSON.parse(localStorage.getItem(ukey(u.id))); if (st) { st.lastBackup = today(); localStorage.setItem(ukey(u.id), JSON.stringify(st)); } } catch(e) {} });
}
/* restaure un fichier : toutes les personnes (nouveau format), ou la personne active seulement (ancien format) */
function restaurer(d){
  if (d && d.coachT31 === 2 && d.users && Array.isArray(d.users.list) && d.etats) {
    const l = d.users.list.filter(u => u && u.id && d.etats[u.id] && d.etats[u.id].profile && Array.isArray(d.etats[u.id].sessions) && d.etats[u.id].sessions.every(s => s && s.date)); if (!l.length) throw 0;
    const rates = d.users.list.filter(u => !l.includes(u)).map(u => esc(u && u.name || 'sans nom'));
    modal(`<h2 style="margin-top:0">Restaurer cette sauvegarde ?</h2><p>Elle date du ${new Date(d.date).toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'})} et contient :</p><ul>${l.map(u => `<li><b>${esc(u.name)}</b>, ${d.etats[u.id].sessions.length} séance${d.etats[u.id].sessions.length > 1 ? 's' : ''}</li>`).join('')}</ul><p>Les données de ces personnes sur cet appareil seront remplacées. Les autres personnes ne changent pas.</p>${rates.length ? `<p><b>Données illisibles dans ce fichier, non restaurées : ${rates.join(', ')}.</b></p>` : ''}<div class="row"><button class="primary" id="rok">Restaurer</button><button class="ghost" data-close>Annuler</button></div>`);
    $('#rok').onclick = () => {
      if (L.on && L.elapsed > 0) return toast('Terminez d\'abord la séance en cours');
      // tout ou rien : au premier échec, chaque donnée d'avant est remise
      save(); const ids = l.map(u => u.id), cles = [...ids.map(ukey), KP + 'users'], avant = cles.map(k => localStorage.getItem(k)), anciens = {...USERS};
      try { l.forEach(u => localStorage.setItem(ukey(u.id), JSON.stringify(d.etats[u.id]))); USERS.list = [...USERS.list.filter(u => !ids.includes(u.id)), ...l].sort((a, b) => (a.id === 'u1' ? -1 : b.id === 'u1' ? 1 : 0)); USERS.deleted = (USERS.deleted || []).filter(id => !ids.includes(id));
        localStorage.setItem(KP + 'users', JSON.stringify(USERS)); }
      catch(e) { Object.assign(USERS, anciens); cles.forEach(k => localStorage.removeItem(k)); cles.forEach((k, j) => { if (avant[j] != null) localStorage.setItem(k, avant[j]); }); return toast('Mémoire de l\'appareil pleine : rien n\'a été restauré, vos données n\'ont pas changé'); }
      S = load(); L.on = false; closeModal(); renderWho(); RENDER.reglages(); toast('Données restaurées'); };
    return;
  }
  if (!d || !d.profile || !d.sessions) throw 0;
  S = {...DEF(), ...d}; save(); toast(`Données restaurées pour ${me().name}`); RENDER.reglages();
}
async function backupShare(){
  const name = `coach-t31-${today()}.json`, text = JSON.stringify(toutSauver());
  try {
    const f = new File([text], name, {type:'application/json'});
    if (navigator.canShare && navigator.canShare({files:[f]})) { await navigator.share({files:[f], title:'Sauvegarde Coach T31'}); noterSauvegarde(); toast('Sauvegarde envoyée'); RENDER.today && location.hash === '#today' && RENDER.today(); return; }
  } catch(e) { if (e.name === 'AbortError') return; }
  download(name, text, 'application/json'); noterSauvegarde(); toast('Sauvegarde téléchargée');
}
const backupDue = () => { const d = S.settings.backupDays ?? 7; return d > 0 && (!S.lastBackup || (parse(today()) - parse(S.lastBackup))/864e5 >= d) && S.sessions.length > 0; };

/* ---------- commande vocale ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const VC = {on:false, rec:null, quietUntil:0};
const NUMW = {'zéro':0,'zero':0,'un':1,'une':1,'deux':2,'trois':3,'quatre':4,'cinq':5,'six':6,'sept':7,'huit':8,'neuf':9,'dix':10,'onze':11,'douze':12,'treize':13,'quatorze':14,'quinze':15,'seize':16,'dix-sept':17,'dix sept':17,'dix-huit':18,'dix huit':18};
function voiceNum(t){
  t = t.replace(/\b(dix[- ]sept|dix[- ]huit|zéro|zero|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize)\b/g, w => NUMW[w]);
  t = t.replace(/(\d+)\s*(?:,|\.|virgule|point)\s*(\d)/, '$1.$2');
  const m = t.match(/(\d+(?:\.\d+)?)(\s*et\s*demie?)?/); if (!m) return null;
  return parseFloat(m[1]) + (m[2] ? .5 : 0);
}
function voiceCmd(raw){
  const t = raw.toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim(), n = voiceNum(t);
  const has = re => re.test(t);
  if (has(/termin|fin de (la )?séance|arrête la séance/)) return {a:'finish'};
  if (has(/\bpause\b|attends?\b/)) return {a:'pause'};
  if (has(/repren|reprise|démarr|demarr|c est parti|\bgo\b|lance/)) return {a:'play'};
  if (has(/suivant|étape d après|passe l étape/)) return {a:'next'};
  if (has(/cardio|fréquence|pouls|battement/)) return {a:'hr'};
  if (has(/combien|temps|reste/)) return {a:'time'};
  if (has(/pente|inclin|côte/)) {
    if (n != null && !has(/plus de|moins de|augmente|baisse|diminue|réduis/)) return {a:'i', v:n};
    if (has(/plus|augmente|monte|davantage/)) return {a:'di', v:n || 1};
    if (has(/moins|baisse|diminue|réduis|descend/)) return {a:'di', v:-(n || 1)};
  }
  if (has(/plus vite|accél|accel|augmente/)) return {a:'dv', v:n || .5};
  if (has(/moins vite|ralenti|doucement|diminue|réduis/)) return {a:'dv', v:-(n || .5)};
  if (has(/\bmonte\b|plus haut/)) return {a:'di', v:n || 1};
  if (has(/descend|plus bas|à plat|a plat/)) return has(/plat/) ? {a:'i', v:0} : {a:'di', v:-(n || 1)};
  if (n != null && has(/vitesse|kilom|km|à l heure|allure/)) return {a:'v', v:n};
  if (n != null && /^\d+(\.\d+)?( et demie?)?$/.test(t.replace(/\b(dix[- ]sept|dix[- ]huit|zéro|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize)\b/g, '0').trim())) return {a:'v', v:n};
  return null;
}
function setSpeed(v){
  v = Math.min(S.profile.vmax, Math.max(1, r1(v)));
  if (L.on && step()) { L.manualV = v; }
  if (pilote() && (!L.on || L.done)) ftms.speed(v); else if (pilote() && L.running) ftms.speed(v, enMarche());
  drawLive(); return v;
}
function setIncline(i){
  i = Math.min(S.profile.imax, Math.max(0, Math.round(i)));
  if (L.on && step()) { L.manualI = i; }
  if (pilote() && (!L.on || L.done)) ftms.incline(i); else if (pilote() && L.running) ftms.incline(i, enMarche());
  drawLive(); return i;
}
const curTgtV = () => (L.on && step()) ? tgtV() : (BT.data.speed || S.refs.walk);
const curTgtI = () => (L.on && step()) ? tgtI() : (BT.data.incline || 0);
function runVoice(c){
  const auto = BT.cp && S.settings.autoCtl, manu = !auto ? ' Réglez le tapis.' : L.on && !L.done && !L.running ? ' Ce sera fait à la reprise.' : '';
  switch (c.a){
    case 'v': return say(`Vitesse ${sayNum(setSpeed(c.v))}.${manu}`);
    case 'dv': if (L.on && step() && L.sess.gpx) { adjust(c.v, 0); return say(`Vitesse ${sayNum(tgtV())}.${manu}`); } return say(`Vitesse ${sayNum(setSpeed(curTgtV() + c.v))}.${manu}`);
    case 'i': return say(`Pente ${setIncline(c.v)} pour cent.${manu}`);
    case 'di': return say(`Pente ${setIncline(curTgtI() + c.v)} pour cent.${manu}`);
    case 'pause': return L.on && L.running ? pause() : (auto && ftms.pause());
    case 'play': return L.on && !L.running ? play() : (auto && ftms.start());
    case 'next': return L.on && L.running && nextStep(true);
    case 'finish': return L.on && (L.elapsed >= 60 ? finish() : say('Séance trop courte pour être enregistrée.'));
    case 'hr': { const h = curHr(); return say(h ? `Cardio ${h}, ${ZN[zoneOf(h)].split(' ')[0].replace('Z','zone ')}.` : 'Pas de cardio reçu.'); }
    case 'time': return L.on && say(`Encore ${dureeDite(stepRem())} sur cette étape, ${dureeDite(Math.round(totalRem()/60)*60)} au total.`);
  }
}
const VCMDS = [
  {k:'v', t:'Régler la vitesse', ex:'« vitesse 8 », « 8 et demi », « 9 virgule 5 »'},
  {k:'dv', t:'Plus vite, moins vite', ex:'« plus vite », « accélère de 1 », « ralentis »'},
  {k:'i', t:'Régler la pente', ex:'« pente 6 », « inclinaison 10 », « à plat »'},
  {k:'di', t:'Plus ou moins de pente', ex:'« plus de pente », « monte », « descends »'},
  {k:'pause', t:'Pause', ex:'« pause »'},
  {k:'play', t:'Démarrer ou reprendre', ex:'« reprends », « c\'est parti »'},
  {k:'next', t:'Étape suivante', ex:'« étape suivante »'},
  {k:'finish', t:'Terminer la séance', ex:'« terminer la séance »'},
  {k:'hr', t:'Annoncer le cardio', ex:'« cardio », « pouls »'},
  {k:'time', t:'Annoncer le temps restant', ex:'« combien de temps »'}];
function onHeard(alts){
  if ((window.speechSynthesis && speechSynthesis.speaking) || Date.now() < VC.quietUntil) return;
  for (const a of alts){ const c = voiceCmd(a); if (c){ if ((S.settings.vcOff||{})[c.a]) { showHeard(`« ${a} » : commande désactivée`, false); return; } showHeard(`« ${a} »`, true); beep(1320, 70); runVoice(c); return; } }
  showHeard(`« ${alts[0]} » : pas compris`, false);
}
function showHeard(t, ok){ const el = $('#vheard'); if (el) { el.textContent = t; el.style.color = ok ? 'var(--teal)' : 'var(--mute)'; } }
function voiceStart(){
  if (!SR) return modal(`<h2 style="margin-top:0">Commande vocale indisponible</h2><p>Ce navigateur ne propose pas la reconnaissance vocale. Utilisez Chrome sur Android, avec une connexion internet.</p><button data-close class="primary">Compris</button>`);
  const r = new SR(); r.lang = 'fr-FR'; r.continuous = true; r.interimResults = false; r.maxAlternatives = 3;
  r.onresult = e => { for (let k = e.resultIndex; k < e.results.length; k++) if (e.results[k].isFinal) onHeard([...e.results[k]].map(x => x.transcript.trim())); };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { VC.on = false; renderMic(); toast('Micro refusé : autorisez-le dans les réglages du site'); } };
  r.onend = () => { if (VC.on) setTimeout(() => { try { r.start(); } catch(_) {} }, 250); else renderMic(); };
  VC.rec = r; VC.on = true;
  try { r.start(); } catch(e) {}
  renderMic(); showHeard('J\'écoute… dites par exemple « vitesse 8 » ou « pente 5 ».', true);
}
function voiceStop(){ VC.on = false; try { VC.rec && VC.rec.stop(); } catch(e) {} renderMic(); showHeard('', true); }
function renderMic(){ const b = $('#lmic'); if (!b) return; b.classList.toggle('on', VC.on); b.setAttribute('aria-pressed', VC.on); b.title = VC.on ? 'Micro actif' : 'Commande vocale'; }
function voiceHelp(){
  const off = S.settings.vcOff || {};
  modal(`<div class="spread"><h2 style="margin:0">Commandes vocales</h2><button class="ghost" data-close>Fermer</button></div>
  <p class="mute">Touchez le micro une fois : l'appli écoute jusqu'à ce que vous le touchiez à nouveau. Activez ou désactivez chaque commande dans Réglages.</p>
  <table><tbody>${VCMDS.map(c => `<tr style="${off[c.k]?'opacity:.45':''}"><td><b>${c.t}</b>${off[c.k]?' (désactivée)':''}</td><td>${c.ex}</td></tr>`).join('')}</tbody></table>`);
}

/* ---------- journal ---------- */
const RNAME = r => (RINFO[r] || {t:'Séance libre'}).t;
RENDER.journal = () => {
  const ss = [...S.sessions].sort((a,b) => a.date < b.date ? 1 : -1), ws = [...S.weights].sort((a,b) => a.date < b.date ? 1 : -1);
  $('#v-journal').innerHTML = `<div class="spread"><h1>Journal</h1><button id="jadd">Ajouter une séance</button></div>
    <p class="mute">${ss.length} séance${ss.length>1?'s':''} · ${r1(ss.reduce((a,s)=>a+s.dist,0))} km · ${ss.reduce((a,s)=>a+s.kcal,0)} kcal au total</p>
    ${ANA.journalHtml()}
    <h2>Toutes les séances</h2><div class="card"><div class="scroll"><table><thead><tr><th>Date</th><th>Séance</th><th>Durée</th><th>km</th><th>kcal</th><th>FC</th><th>RPE</th><th></th></tr></thead><tbody>
    ${ss.map(s => `<tr><td>${esc(fdate(s.date))}</td><td>${esc(s.title || RNAME(s.role))}${s.note ? `<br><small>${esc(s.note)}</small>` : ''}${s.testHr ? `<br><small>Test : ${s.testHr} bpm</small>` : ''}</td><td>${fmin(s.dur)}</td><td>${s.dist}</td><td>${s.kcal}</td><td>${s.avgHr || '–'}</td><td>${s.rpe || '–'}</td><td><button class="ghost" data-del="${s.id}" aria-label="Supprimer" style="min-height:36px;padding:4px 10px">×</button></td></tr>`).join('') || '<tr><td colspan="8" class="mute">Aucune séance pour l\'instant.</td></tr>'}
    </tbody></table></div></div>
    <h2>Pesées</h2><div class="card"><div class="scroll"><table><thead><tr><th>Date</th><th>Poids</th><th></th></tr></thead><tbody>
    ${ws.map(w => `<tr><td>${esc(fdate(w.date))}</td><td>${w.kg} kg</td><td><button class="ghost" data-wdel="${w.date}" style="min-height:36px;padding:4px 10px" aria-label="Supprimer">×</button></td></tr>`).join('')}
    </tbody></table></div>
    <div class="fields" style="margin-top:10px"><div><label for="jwd">Date</label><input id="jwd" type="date" value="${today()}"></div><div><label for="jwk">Poids (kg)</label><input id="jwk" type="number" step="0.1"></div></div>
    <div class="row" style="margin-top:10px"><button id="jwadd">Ajouter la pesée</button></div></div>`;
  ANA.journal(); $('#jadd').onclick = manualSession;
  $('#v-journal').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (b.dataset.armed) { delSession(b.dataset.del); RENDER.journal(); } else { b.dataset.armed = 1; b.textContent = 'Supprimer ?'; } });
  $('#v-journal').querySelectorAll('[data-wdel]').forEach(b => b.onclick = () => { S.weights = S.weights.filter(w => w.date !== b.dataset.wdel); save(); RENDER.journal(); });
  $('#jwadd').onclick = () => { const d = $('#jwd').value, k = parseFloat($('#jwk').value); if (!d || !(k > 30)) return toast('Date ou poids manquant'); S.weights = S.weights.filter(w => w.date !== d); S.weights.push({date:d, kg:k}); save(); RENDER.journal(); };
};
function manualSession(){
  const pd = planDays().filter(d => d.date <= today() && d.st !== 'skipped' && !doneOn(d.date).length).slice(-6);
  modal(`<h2 style="margin-top:0">Ajouter une séance</h2><p class="mute">Pour une séance faite sans l'appli (par exemple avec l'appli Merach).</p>
    <div class="fields"><div><label for="md0">Date</label><input id="md0" type="date" value="${today()}"></div>
    <div><label for="mr">Type</label><select id="mr">${Object.keys(RINFO).map(k => `<option value="${k}">${RINFO[k].t}</option>`).join('')}<option value="libre">Séance libre</option></select></div>
    <div><label for="mdu">Durée (min)</label><input id="mdu" type="number" value="60"></div><div><label for="mdi">Distance (km)</label><input id="mdi" type="number" step="0.01"></div>
    <div><label for="mk0">kcal (vide = calcul)</label><input id="mk0" type="number"></div><div><label for="mhr">FC moyenne</label><input id="mhr" type="number"></div>
    <div><label for="mrpe">Ressenti 1–10</label><input id="mrpe" type="number" min="1" max="10" value="5"></div><div><label for="mpl">Séance du plan</label><select id="mpl"><option value="">Aucune</option>${pd.map(d => `<option value="${d.date}">${esc(fdate(d.date))} · ${esc(RNAME(d.role))}</option>`).join('')}</select></div></div>
    <label for="mno">Remarque</label><input id="mno">
    <div class="row" style="margin-top:14px"><button class="primary" id="msave">Enregistrer</button><button data-close class="ghost">Annuler</button></div>`);
  $('#mpl').onchange = () => { const d = pd.find(x => x.date === $('#mpl').value); if (d) { $('#md0').value = d.date; $('#mr').value = d.role; } };
  $('#msave').onclick = () => {
    const dur = (+$('#mdu').value||0)*60, dist = +$('#mdi').value || 0, v = dur ? dist/(dur/3600) : 0;
    const s = {id:uid(), date:$('#md0').value || today(), planDate:$('#mpl').value || null, role:$('#mr').value, title:RNAME($('#mr').value), dur, dist:r1(dist),
      kcal: +$('#mk0').value || Math.round(kcalMin(v, 2, curWeight())*dur/60), avgHr: +$('#mhr').value || null, rpe: +$('#mrpe').value || null, note:$('#mno').value.trim(), avgSpeed:r1(v), source:'manuel'};
    if (!dur) return toast('Indiquez la durée');
    const pp = pd.find(x => x.date === s.planDate); if (pp) { s.ref = ANA.ref(genSession(pp)); s.cr = ANA.criteres(s); }
    S.sessions.push(s); adapt({...s, workZone:2}); save(); closeModal(); RENDER.journal(); toast('Séance ajoutée'); checkBadges();
  };
}

/* ---------- progrès ---------- */
function lineChart(el, series, o={}){
  const draw = () => {
    const W = el.clientWidth || 600, H = 220, pl = 40, pr = 12, pt = 12, pb = 26;
    const all = series.flatMap(s => s.pts); if (!all.length) { el.style.height = '50px'; el.setAttribute('viewBox', `0 0 ${W} 50`); el.innerHTML = `<text x="0" y="30">Pas encore de données</text>`; return; }
    el.style.height = '';
    let x0 = Math.min(...all.map(p=>p[0])), x1 = Math.max(...all.map(p=>p[0])); if (x1 === x0) { x0 -= 864e5*3; x1 += 864e5*3; }
    let y0 = Math.min(...all.map(p=>p[1])), y1 = Math.max(...all.map(p=>p[1])); const pad = (y1-y0)*.15 || Math.abs(y1)*.1 || 1; y0 -= pad; y1 += pad;
    const X = x => pl + (x-x0)/(x1-x0)*(W-pl-pr), Y = y => pt + (1-(y-y0)/(y1-y0))*(H-pt-pb);
    const ticks = 4, g = [];
    for (let k=0;k<=ticks;k++){ const v = y0 + (y1-y0)*k/ticks; g.push(`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end">${o.fmt ? o.fmt(v) : Math.round(v)}</text>`); }
    const xl = [x0, (x0+x1)/2, x1].map((x,k) => { const d = new Date(x); return `<text x="${X(x)}" y="${H-6}" text-anchor="${['start','middle','end'][k]}">${d.getDate()} ${MONTHS[d.getMonth()]}</text>`; }).join('');
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.innerHTML = `<g class="grid">${g.join('')}</g>${xl}` + series.map(s => s.pts.length ? `<polyline fill="none" stroke="${s.c}" stroke-width="${s.w||2.5}" ${s.dash?'stroke-dasharray="6 5"':''} points="${s.pts.map(p=>`${X(p[0])},${Y(p[1])}`).join(' ')}"/>${s.dots===false?'':s.pts.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5" fill="${s.c}"/>`).join('')}` : '').join('');
  };
  draw(); new ResizeObserver(draw).observe(el);
}
function linreg(pts){ const n = pts.length; if (n < 2) return null; const mx = pts.reduce((a,p)=>a+p[0],0)/n, my = pts.reduce((a,p)=>a+p[1],0)/n;
  const b = pts.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0) / (pts.reduce((a,p)=>a+(p[0]-mx)**2,0) || 1); return {b, a: my - b*mx}; }
function weeksAgg(n){
  const t = parse(today()), mon = addDays(t, -((t.getDay()+6)%7)), out = [];
  for (let k=n-1;k>=0;k--){ const a = addDays(mon, -7*k), from = ymd(a), to = ymd(addDays(a,6)), ss = S.sessions.filter(s => s.date >= from && s.date <= to);
    out.push({label:`${a.getDate()} ${MONTHS[a.getMonth()]}`, min:Math.round(ss.reduce((x,s)=>x+s.dur,0)/60), km:r1(ss.reduce((x,s)=>x+s.dist,0)), kcal:ss.reduce((x,s)=>x+s.kcal,0), n:ss.length}); }
  return out;
}
RENDER.progres = () => {
  const p = S.profile, t = today(), ws = [...S.weights].sort((a,b)=>a.date<b.date?-1:1), pts = ws.map(w => [parse(w.date).getTime(), w.kg]);
  const recent = pts.filter(q => q[0] >= parse(t).getTime() - 35*864e5), lr = linreg(recent.length >= 2 ? recent : pts);
  let proj = 'Ajoutez des pesées pour voir la tendance.';
  if (lr && lr.b < 0){ const at = (p.target - lr.a)/lr.b, d = new Date(at), perW = r1(-lr.b*7*864e5);
    proj = `Tendance : −${perW} kg par semaine. À ce rythme, ${p.target} kg vers le <b>${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}</b>.`; }
  else if (lr) proj = 'Le poids ne baisse pas encore sur les dernières semaines : regardez la régularité et l\'alimentation.';
  const pl = planDays(), past = pl.filter(d => d.date < t && d.st !== 'skipped'), done = past.filter(d => doneOn(d.date).length).length;
  const reg = past.length ? Math.round(done/past.length*100) : 100;
  const first = [p.start, ws[0]?.date, ...S.sessions.map(s=>s.date)].filter(Boolean).sort()[0];
  const wa = weeksAgg(Math.max(1, Math.min(12, Math.ceil((parse(t) - parse(first))/6048e5) + 1))), maxMin = Math.max(60, ...wa.map(w=>w.min)), maxK = Math.max(500, ...wa.map(w=>w.kcal));
  const totK = S.sessions.reduce((a,s)=>a+s.kcal,0);
  let streak = 0; { const tt = parse(t), mon = addDays(tt, -((tt.getDay()+6)%7)); for (let k=1;k<60;k++){ const a = addDays(mon,-7*k), f = ymd(a), e = ymd(addDays(a,6)); if (S.sessions.filter(s=>s.date>=f&&s.date<=e).length >= Math.max(1, p.days.length-1)) streak++; else break; } }
  const tests = S.sessions.filter(s => s.testHr).sort((a,b)=>a.date<b.date?-1:1);
  const runs = S.sessions.filter(s => (s.role==='footing'||s.role==='longue') && s.workSpeed).sort((a,b)=>a.date<b.date?-1:1);
  const eff = S.sessions.filter(s => s.avgHr && s.avgSpeed && s.role !== 'test').sort((a,b)=>a.date<b.date?-1:1);
  $('#v-progres').innerHTML = `<h1>Progrès</h1>
    <div class="grid" style="margin-top:12px">
      <div class="stat"><b>${r1(p.weight - curWeight())} kg</b><span>perdus depuis le début</span></div>
      <div class="stat"><b>${reg} %</b><span>séances du plan réalisées</span></div>
      <div class="stat"><b>${streak}</b><span>semaines régulières d'affilée</span></div>
      <div class="stat"><b>${r1(totK/7700)} kg</b><span>équivalent graisse brûlé (${totK} kcal)</span></div>
    </div>
    ${ANA.progresHtml()}
    <h2>Badges et défis</h2>${badgesHtml()}
    <h2>Bilans des semaines</h2><div id="bilans">${[0,1,2,3].map(k => { const m = addDays(lastWeekMonday(), -7*k), r = weekReport(m); return `<details class="week"><summary><span><b>Semaine du ${esc(fdate(r.from))}</b></span><span class="tag ${r.done>=r.planned&&r.planned?'done':''}">${r.done}/${r.planned}</span></summary>${reportHtml(r, '')}</details>`; }).join('')}</div>
    <h2>Poids</h2><div class="card"><svg class="chart" id="cw"></svg><div class="legend"><span><i style="background:var(--accent)"></i>pesées</span><span><i style="background:var(--teal)"></i>trajectoire visée</span></div><p>${proj}</p></div>
    <h2>Volume par semaine</h2><div class="card"><div class="hbars">${wa.map(w => `<div class="r"><span>${w.label}</span><div class="t"><i style="width:${w.min/maxMin*100}%"></i></div><span>${w.min} min · ${w.km} km</span></div>`).join('')}</div></div>
    <h2>Calories par semaine</h2><div class="card"><div class="hbars">${wa.map(w => `<div class="r"><span>${w.label}</span><div class="t"><i style="width:${w.kcal/maxK*100}%;background:var(--z4)"></i></div><span>${w.kcal} kcal</span></div>`).join('')}</div></div>
    <h2>Forme cardio : FC à effort égal</h2><div class="card"><p class="mute">Mesurée lors des tests (15 min à 6 km/h, 5 %). Plus elle baisse, plus le cœur est efficace.</p><svg class="chart" id="ct"></svg>
      ${tests.length >= 2 ? `<p>Depuis le premier test : <b>${tests[tests.length-1].testHr - tests[0].testHr} bpm</b>.</p>` : '<p class="mute">Il faut deux tests pour comparer. Il faut aussi un cardio connecté pendant le test, ou saisir la FC moyenne.</p>'}</div>
    <h2>Allure en course</h2><div class="card"><svg class="chart" id="cs"></svg><p class="mute">Vitesse moyenne des blocs de course (footing et endurance longue).</p></div>
    <h2>Efficacité : vitesse par battement</h2><div class="card"><svg class="chart" id="ce"></svg><p class="mute">Mètres parcourus par battement de cœur sur chaque séance. Ça monte quand la forme progresse.</p></div>
    <h2>Séances enregistrées</h2><div class="card">${S.sessions.length ? `<div class="scroll"><table><tbody>${[...S.sessions].sort((a,b)=>a.date<b.date?1:-1).slice(0,30).map(x => `<tr><td>${esc(fdate(x.date))}</td><td>${esc(x.title || RNAME(x.role))}<br><small>${fmin(x.dur)} · ${x.dist} km · ${x.kcal} kcal</small></td><td style="text-align:right"><button class="danger" data-pdel="${x.id}" style="min-height:40px;padding:6px 12px">Supprimer</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">Aucune séance enregistrée.</p>'}</div>
    <h2>Ajustements du plan</h2><div class="card">${S.adjust.length ? S.adjust.slice().reverse().map(a => `<div class="note">${esc(fdate(a.date))} : ${esc(a.text)}</div>`).join('') : '<p class="mute">Aucun ajustement encore. Le plan s\'adapte après chaque séance selon votre ressenti, votre FC et les vitesses tenues.</p>'}
      <p class="mute">Allures actuelles : marche ${S.refs.walk} · pente ${S.refs.hill} · footing ${S.refs.run} · fractionné ${S.refs.fast} km/h</p></div>`;
  ANA.progres(); const st = parse(p.start).getTime(), en = st + nWeeks()*7*864e5;
  lineChart($('#cw'), [{pts:[[st, p.weight],[en, p.target]], c:'var(--teal)', dash:true, dots:false, w:2}, {pts, c:'var(--accent)'}], {fmt:v=>r1(v)});
  lineChart($('#ct'), [{pts:tests.map(s=>[parse(s.date).getTime(), s.testHr]), c:'var(--z5)'}]);
  lineChart($('#cs'), [{pts:runs.map(s=>[parse(s.date).getTime(), s.workSpeed]), c:'var(--z2)'}], {fmt:v=>r1(v)});
  $('#v-progres').querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => { if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Confirmer'; return; } delSession(b.dataset.pdel); RENDER.progres(); });
  lineChart($('#ce'), [{pts:eff.map(s=>[parse(s.date).getTime(), s.avgSpeed*1000/60/s.avgHr]), c:'var(--z3)'}], {fmt:v=>v.toFixed(2)});
};

/* ---------- réglages ---------- */
RENDER.reglages = () => {
  const p = S.profile, z = zones();
  $('#v-reglages').innerHTML = `<h1>Réglages</h1><p class="mute">Coach T31, version ${VERSION}. L'image des balades se règle pendant la balade : bouton Réglages en bas de l'écran, onglet « Rendu 3D ».</p>
    <h2>Profil et objectif</h2><div class="card"><div class="fields">
      <div><label for="pa">Âge</label><input id="pa" type="number" value="${p.age}"></div><div><label for="ph">Taille (cm)</label><input id="ph" type="number" value="${p.height}"></div>
      <div><label for="pw">Poids de départ (kg)</label><input id="pw" type="number" step="0.1" value="${p.weight}"></div><div><label for="pt">Poids visé (kg)</label><input id="pt" type="number" step="0.1" value="${p.target}"></div>
      <div><label for="pr">FC repos</label><input id="pr" type="number" value="${p.hrRest}"></div><div><label for="pm">FC max</label><input id="pm" type="number" value="${p.hrMax}"></div>
      <div><label for="pvm">Vitesse max tapis</label><input id="pvm" type="number" step="0.5" value="${p.vmax}"></div><div><label for="pim">Pente max (%)</label><input id="pim" type="number" value="${p.imax}"></div>
      <div><label for="ps">Début du plan</label><input id="ps" type="date" value="${p.start}"></div><div><label for="pmo">Durée (mois)</label><input id="pmo" type="number" min="2" max="12" value="${p.months}"></div>
      <div><label for="pd">Durée séance (min)</label><input id="pd" type="number" step="5" value="${p.dur}"></div><div><label for="pho">Heure habituelle</label><input id="pho" type="time" value="${p.hour}"></div>
    </div>
    <label>Jours d'entraînement</label><div class="days">${[1,2,3,4,5,6,0].map(d => `<label><input type="checkbox" id="day${d}" value="${d}" ${p.days.includes(d)?'checked':''}>${DAYS[d]}</label>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="primary" id="psave">Enregistrer</button></div></div>
    <h2>Zones cardio</h2><div class="card"><p class="mute">Méthode de Karvonen (FC de réserve), calculée avec FC repos ${p.hrRest} et FC max ${p.hrMax}.</p>
      <div class="hbars">${[1,2,3,4,5].map(k => `<div class="r"><span>${ZN[k].split(' ')[0]}</span><div class="t"><i style="width:${(z[k][1]-p.hrRest)/(p.hrMax-p.hrRest)*100}%;background:${ZC[k]}"></i></div><span>${z[k][0]}–${z[k][1]}</span></div>`).join('')}</div></div>
    <h2>Allures de référence</h2><div class="card"><p class="mute">Elles s'ajustent seules après chaque séance. Vous pouvez les corriger.</p><div class="fields">
      <div><label for="rw">Marche rapide</label><input id="rw" type="number" step="0.1" value="${S.refs.walk}"></div><div><label for="rh">Marche en pente</label><input id="rh" type="number" step="0.1" value="${S.refs.hill}"></div>
      <div><label for="rr">Footing</label><input id="rr" type="number" step="0.1" value="${S.refs.run}"></div><div><label for="rf">Fractionné</label><input id="rf" type="number" step="0.1" value="${S.refs.fast}"></div></div>
      <div class="row" style="margin-top:12px"><button id="rsave">Enregistrer les allures</button></div></div>
    <h2>Séances manquées</h2><div class="card"><label for="resch">Quand une séance n'est pas faite</label><select id="resch">${Object.entries({auto:'Automatique : la séance clé est reportée, le plan glisse après 3 manquées', shift:'Tout décaler : chaque séance manquée est reportée', skip:'Sauter : la séance est perdue', ask:'Me demander à chaque fois'}).map(([k,v]) => `<option value="${k}" ${ (S.settings.reschedule||'auto')===k?'selected':''}>${v}</option>`).join('')}</select>
      <small>Dans l'onglet Plan, « Voir » permet aussi de reporter ou de retirer une séance à venir.</small></div>
    <h2>Commandes vocales</h2><div class="card"><p class="mute">Décochez une commande pour qu'elle soit ignorée. Le micro s'active depuis l'écran de séance.</p>
      <div id="vcl">${VCMDS.map(c => `<label class="vrow"><input type="checkbox" data-vc="${c.k}" ${(S.settings.vcOff||{})[c.k]?'':'checked'}><span><b>${c.t}</b><br><small>${c.ex}</small></span></label>`).join('')}</div></div>
    <h2>Pendant la séance</h2><div class="card"><div class="days">
      <label><input type="checkbox" id="sv" ${S.settings.voice?'checked':''}>Annonces vocales</label><label><input type="checkbox" id="sb" ${S.settings.beeps?'checked':''}>Bips</label><label><input type="checkbox" id="sa" ${S.settings.autoCtl?'checked':''}>Piloter le tapis</label><label><input type="checkbox" id="sl" ${S.settings.autoLock?'checked':''}>Verrouiller l'écran au démarrage</label></div>
      <div class="row" style="margin-top:12px"><button id="tvoice">Tester la voix</button><button id="notif">Activer les notifications</button></div></div>
    <h2>Tapis et montre</h2><div class="card">
      <p><b>Tapis Merach T31.</b> L'appli utilise le Bluetooth standard des tapis (FTMS), celui de Kinomap ou Zwift. Fermez l'appli Merach avant de connecter : le tapis n'accepte qu'une connexion à la fois. Si le tapis ne se laisse pas piloter, l'appli passe en mode manuel et annonce les réglages.</p>
      <p><b>Galaxy Watch Ultra.</b> La montre ne diffuse pas son cardio en Bluetooth d'origine. Installez sur la montre une appli Wear OS qui le fait (cherchez « heart rate broadcast » ou « HR BLE » dans le Play Store de la montre), puis touchez « Cardio ». Sinon l'appli prend le cardio des poignées si le tapis l'envoie, ou vous saisissez la FC moyenne à la fin.</p>
      <div class="row" style="margin:8px 0"><button id="bt4">Test : démarrer à 4 km/h</button><button id="bt6">Test vitesse 6 km/h</button><button id="bti2">Test pente 2 %</button><button id="bti0">Pente 0 %</button><button class="ghost" id="btall">Choisir un autre tapis</button></div>
      <small>Diagnostic Bluetooth (les plus récents en haut) : envoyez-m'en une capture si la vitesse ou la pente ne suit pas.</small><pre id="btlog" class="btlog">${esc((BT.log || []).slice().reverse().join('\n')) || 'Rien pour le moment.'}</pre>
      <p class="mute">Bluetooth : ${hasBT() ? 'disponible dans ce navigateur.' : 'indisponible ici. Ouvrez l\'appli dans Chrome sur Android.'}</p></div>
    <h2>Synchronisation Google Drive</h2><div class="card"><p class="mute">${ESSAI ? '<b>Coupée dans cette version d\'essai</b>, pour ne pas toucher aux données de votre appli habituelle. Utilisez « Sauvegarder vers Google Drive » ci-dessous.' : 'Sauvegarde et restauration automatiques des personnes et de leur historique, pour passer du téléphone à la tablette.'}</p>
      <div class="days" style="margin-top:8px"><label><input type="checkbox" id="gcon" ${CLOUD.on && !ESSAI ? 'checked' : ''} ${ESSAI ? 'disabled' : ''}>Synchroniser automatiquement</label></div>
      <div class="row" style="margin-top:10px"><button class="primary" id="gcsync" ${ESSAI ? 'disabled' : ''}>Synchroniser maintenant</button></div>
      <small id="cloudst">${cloudStateHtml()}</small></div>
    <h2>Données</h2><div class="card"><p class="mute">Tout est stocké sur cet appareil. Une sauvegarde contient toutes les personnes : profil, plan, séances, pesées, badges, records, parcours et réglages, fenêtres des balades comprises. Seule une séance en cours n'y est pas.</p>
      <div class="row" style="margin-bottom:10px"><button class="primary" id="xdrive">Sauvegarder vers Google Drive</button></div>
      <label for="bkd">Rappel de sauvegarde</label><select id="bkd">${[[7,'Chaque semaine'],[14,'Toutes les 2 semaines'],[30,'Chaque mois'],[0,'Jamais']].map(([v,t]) => `<option value="${v}" ${(S.settings.backupDays ?? 7)==v?'selected':''}>${t}</option>`).join('')}</select>
      <small>Le bouton ouvre le partage Android : choisissez « Enregistrer dans Drive ». Dernière sauvegarde : ${S.lastBackup ? esc(fdate(S.lastBackup)) : 'jamais'}.</small>
      <div class="row" style="margin-top:10px"><button id="xjson">Sauvegarde (JSON)</button><button id="xcsv">Séances (CSV)</button><label class="btn" style="margin:0;display:inline-flex;align-items:center;color:var(--ink)">Restaurer<input type="file" id="ximp" accept=".json,application/json" hidden></label><button class="danger" id="xreset">Tout effacer</button></div>
      <textarea id="xout" rows="4" hidden aria-label="Export"></textarea></div>`;
  $('#psave').onclick = () => { delete S._fresh;
    const days = [0,1,2,3,4,5,6].filter(d => $('#day'+d).checked);
    if (days.length < 2) return toast('Choisissez au moins 2 jours');
    Object.assign(p, {age:+$('#pa').value, height:+$('#ph').value, weight:+$('#pw').value, target:+$('#pt').value, hrRest:+$('#pr').value, hrMax:+$('#pm').value,
      vmax:+$('#pvm').value, imax:+$('#pim').value, start:$('#ps').value || p.start, months:Math.min(12, Math.max(2, +$('#pmo').value||6)), dur:Math.max(25, +$('#pd').value||60), hour:$('#pho').value || '18:30', days});
    save(); toast('Profil enregistré, plan recalculé'); RENDER.reglages();
  };
  $('#rsave').onclick = () => { S.refs = {walk:+$('#rw').value, hill:+$('#rh').value, run:+$('#rr').value, fast:+$('#rf').value}; save(); toast('Allures enregistrées'); };
  ['sv','sb','sa','sl'].forEach(id => $('#'+id).onchange = () => { Object.assign(S.settings, {voice:$('#sv').checked, beeps:$('#sb').checked, autoCtl:$('#sa').checked, autoLock:$('#sl').checked}); save(); });
  $('#resch').onchange = () => { S.settings.reschedule = $('#resch').value; save(); toast('Recalage : ' + RESCH[S.settings.reschedule]); };
  $('#vcl').onchange = e => { const c = e.target.dataset.vc; if (!c) return; S.settings.vcOff = S.settings.vcOff || {}; if (e.target.checked) delete S.settings.vcOff[c]; else S.settings.vcOff[c] = true; save(); };
  $('#tvoice').onclick = () => { beep(880,150,2); say('Bonjour ! Prochaine étape : course, 8 kilomètres heure, pente 1 pour cent.'); };
  $('#notif').onclick = async () => { if (!('Notification' in window)) return toast('Notifications indisponibles ici');
    const r = await Notification.requestPermission(); toast(r === 'granted' ? 'Notifications activées' : 'Notifications refusées'); if (r === 'granted') remind(true); };
  const tst = f => async () => { if (L.on && L.running) return toast('Séance en cours : mettez d\'abord en pause'); if (!BT.cp) return toast('Connectez d\'abord le tapis (bouton Tapis en haut)'); await ftms.control(); f(); };
  $('#bt4').onclick = tst(() => { coupeOrdres(); ftms.start(); ORD.t = setTimeout(() => ftms.speed(4), 3500); }); $('#bt6').onclick = tst(() => ftms.speed(6));
  $('#bti2').onclick = tst(() => ftms.incline(2)); $('#bti0').onclick = tst(() => ftms.incline(0));
  $('#btall').onclick = () => { connectTread.all = true; connectTread().finally(() => connectTread.all = false); };
  $('#xdrive').onclick = backupShare;
  $('#gcon').onchange = () => { CLOUD.on = $('#gcon').checked; saveCloud(); setCloudState(''); if (CLOUD.on) cloudSync(true); };
  $('#gcsync').onclick = () => { CLOUD.clientId = GCID; CLOUD.on = true; $('#gcon').checked = true; saveCloud(); cloudSync(!GD.token); }; $('#bkd').onchange = () => { S.settings.backupDays = +$('#bkd').value; save(); };
  $('#xjson').onclick = () => download(`coach-t31-${today()}.json`, JSON.stringify(toutSauver(), null, 1), 'application/json');
  $('#xcsv').onclick = () => { const h = ['date','type','duree_min','km','kcal','fc_moy','fc_max','vitesse_moy','rpe','test_fc','conformite_pct','note'];
    const rows = S.sessions.map(s => [s.date, s.title, r1(s.dur/60), s.dist, s.kcal, s.avgHr||'', s.maxHr||'', s.avgSpeed||'', s.rpe||'', s.testHr||'', ANA.pct(s) ?? '', (s.note||'').replace(/[;\n]/g,' ')].join(';'));
    download(`seances-${today()}.csv`, '\ufeff' + [h.join(';'), ...rows].join('\n'), 'text/csv'); };
  $('#ximp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { restaurer(JSON.parse(await f.text())); } catch(_) { toast('Fichier invalide'); } };
  $('#xreset').onclick = e => { const b = e.target; if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Confirmer l\'effacement'; return; } S = DEF(); save(); clearLive(); toast('Données effacées'); RENDER.reglages(); };
};
function download(name, text, type){
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch(e) {}
  const o = $('#xout'); if (o && name.endsWith('.json')) { o.hidden = false; o.value = text; }
}
/* rappel : notification à l'ouverture le jour d'une séance */
function remind(force){
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const t = today(), pd = planDays().find(d => d.date === t && d.st === 'ok');
    if (!pd || doneOn(t).length) return;
    if (!force && localStorage.getItem(KP + 'notified') === t) return;
    localStorage.setItem(KP + 'notified', t);
    const s = genSession(pd), body = `${s.title} · ${Math.round(s.total/60)} min, prévue à ${S.profile.hour}`;
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification('Séance de tapis aujourd\'hui', {body, icon:'icon-192.png', tag:'seance'}));
    else new Notification('Séance de tapis aujourd\'hui', {body});
  } catch(e) {}
}

/* ---------- démarrage ---------- */
(S.routes || []).forEach(r => { if (!r.id) r.id = uid(); });
if (!S.badges) { S.badges = {}; const x = badgeStats(); BADGES.forEach(b => { if (b.f(x)) S.badges[b.id] = today(); }); save(); }
renderWho(); $('#who').onclick = usersModal; cloudOnFirstTap(); renderConn(); route(); remind(false); autoConnect();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
