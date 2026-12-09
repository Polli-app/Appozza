const DB_NAME = "gestionale-fisioterapista";
const DB_VERSION = 1;
const STORE = "settings";
const app = document.getElementById("app");

function openDB() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("IndexedDB non è disponibile in questo browser."));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Apertura archivio non riuscita."));
    request.onblocked = () => reject(new Error("Archivio occupato da un'altra scheda. Chiudi le altre schede dell'app e riprova."));
  });
}
async function readProfile() {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const req = tx.objectStore(STORE).get("profile");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error("Lettura del profilo non riuscita."));
      tx.onabort = () => reject(tx.error || new Error("Lettura del profilo interrotta."));
    });
  } finally { db.close(); }
}
async function saveProfile(profile) {
  const db = await openDB();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put({ id: "profile", ...profile, setupCompleted: true, updatedAt: new Date().toISOString() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error("Salvataggio non riuscito."));
      tx.onabort = () => reject(tx.error || new Error("Salvataggio interrotto dal browser."));
    });
  } finally { db.close(); }
}
function escapeHTML(value="") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function shell(content, step=null) {
  const progress = step ? `<div class="progress" aria-label="Passaggio ${step} di 3">${[1,2,3].map(n=>`<span class="${n<=step?'active':''}"></span>`).join("")}</div>` : "";
  app.innerHTML = `<header class="topbar"><div class="brand"><img src="assets/icon.svg" width="44" height="44" alt=""><div>PhysioFlow<small>STUDIO MANAGEMENT</small></div></div>${step ? '<div class="pill">CONFIGURAZIONE</div>' : '<details class="personal-menu"><summary class="pill">AREA PERSONALE ▾</summary><div class="menu-items"><button type="button" id="editProfile">Modifica profilo</button><button type="button" id="backupMenu">Backup e ripristino</button></div></details>'}</header>${progress}${content}<div class="footer">Gestionale personale · dati salvati su questo dispositivo</div>`;
  const backupMenu = document.getElementById("backupMenu");
  if(backupMenu) backupMenu.onclick=()=>backupPage();
  const edit = document.getElementById("editProfile");
  if(edit) edit.onclick = async () => { try { const saved = await readProfile(); if(!saved) throw new Error("Profilo non trovato nell’archivio locale."); data = undefined; editProfile(saved); } catch(e) { alert(e.message); } };
}
function showStep1(error="") {
  shell(`<p class="eyebrow">Passaggio 1 di 3</p><h1>Benvenuto</h1><p class="lead">Iniziamo con il tuo indirizzo email. In futuro potremo utilizzarlo per aggiungere l'accesso con password e il recupero dell'account.</p>
    <form id="step1" class="form-card">
      <div class="field"><label for="email">Indirizzo email</label><input id="email" name="email" type="email" autocomplete="email" placeholder="nome@email.it" required></div>
      ${error?`<div class="error">${escapeHTML(error)}</div>`:""}
      <div class="actions"><button class="btn primary" type="submit">Continua</button></div>
      <p class="note">Per ora l'email viene salvata solo nel profilo locale: non viene creato un account online.</p>
    </form><button class="btn secondary wide" id="restoreSetup" type="button">Ho già un backup PhysioFlow</button>`,1);
  document.getElementById("restoreSetup").onclick=()=>backupPage(true);
  document.getElementById("step1").addEventListener("submit", e => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showStep1("Inserisci un indirizzo email valido.");
    sessionStorage.setItem("setupEmail", email);
    showStep2();
  });
}
function showStep2(error="") {
  const email = sessionStorage.getItem("setupEmail") || "";
  const previous = JSON.parse(sessionStorage.getItem("setupProfessional") || "{}");
  const val = key => escapeHTML(previous[key] || "");
  shell(`<p class="eyebrow">Passaggio 2 di 3</p><h1>I tuoi dati professionali</h1><p class="lead">Queste informazioni compariranno automaticamente nelle fatture.</p>
    <form id="step2" class="form-card">
      <div class="field"><label for="fullName">Nome e cognome *</label><input id="fullName" name="fullName" autocomplete="name" required placeholder="Nome Cognome" value="${val("fullName")}"></div>
      <div class="grid2">
        <div class="field"><label for="taxCode">Codice fiscale *</label><input id="taxCode" name="taxCode" maxlength="16" required placeholder="Codice fiscale" value="${val("taxCode")}"></div>
        <div class="field"><label for="vat">Partita IVA *</label><input id="vat" name="vat" inputmode="numeric" maxlength="11" required placeholder="11 cifre" value="${val("vat")}"></div>
      </div>
      <div class="field"><label for="address">Indirizzo professionale *</label><input id="address" name="address" autocomplete="street-address" required placeholder="Via e numero civico" value="${val("address")}"></div>
      <div class="grid2">
        <div class="field"><label for="zip">CAP *</label><input id="zip" name="zip" inputmode="numeric" maxlength="5" required placeholder="00000" value="${val("zip")}"></div>
        <div class="field"><label for="city">Città *</label><input id="city" name="city" required placeholder="Città" value="${val("city")}"></div>
      </div>
      <div class="grid2">
        <div class="field"><label for="province">Provincia</label><input id="province" name="province" maxlength="2" placeholder="RM" value="${val("province")}"></div>
        <div class="field"><label for="phone">Telefono</label><input id="phone" name="phone" type="tel" autocomplete="tel" placeholder="Facoltativo" value="${val("phone")}"></div>
      </div>
      <div class="field"><label for="albo">Numero iscrizione all’albo (facoltativo)</label><input id="albo" name="albo" maxlength="60" value="${val("albo")}"></div>
      <div class="field"><label for="pec">PEC</label><input id="pec" name="pec" type="email" placeholder="Facoltativa" value="${val("pec")}"></div>
      ${error?`<div class="error">${escapeHTML(error)}</div>`:""}
      <div class="actions"><button class="btn secondary" type="button" id="back">Indietro</button><button class="btn primary" type="submit">Continua</button></div>
    </form>`,2);
  document.getElementById("back").onclick = showStep1;
  document.getElementById("step2").addEventListener("submit", e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    data.email = email;
    sessionStorage.setItem("setupProfessional", JSON.stringify(data));
    data.taxCode = data.taxCode.trim().toUpperCase();
    data.vat = data.vat.trim();
    if (!/^\d{11}$/.test(data.vat)) return showStep2("La partita IVA deve contenere 11 cifre.");
    if (!/^\d{5}$/.test(data.zip)) return showStep2("Il CAP deve contenere 5 cifre.");
    if (data.taxCode.length !== 16) return showStep2("Controlla il codice fiscale: deve contenere 16 caratteri.");
    sessionStorage.setItem("setupProfessional", JSON.stringify(data));
    showStep3();
  });
}
function showStep3() {
  shell(`<p class="eyebrow">Passaggio 3 di 3</p><h1>Il tuo regime fiscale</h1><p class="lead">Seleziona il regime fiscale attualmente applicato alla tua attività professionale.</p>
    <form id="step3" class="form-card">
      <label class="choice"><input type="radio" name="regime" value="ordinario" checked><span><strong>Regime ordinario</strong><small>Gestione IVA e imposte secondo le regole ordinarie. Per le prestazioni sanitarie esenti si applicano le specifiche disposizioni previste.</small></span></label>
      <label class="choice"><input type="radio" name="regime" value="forfettario"><span><strong>Regime forfettario</strong><small>Regime agevolato con imposta sostitutiva e regole specifiche.</small></span></label>
      <p class="note">La scelta è modificabile in seguito dalle impostazioni. Prima di emettere documenti, verifica che il regime selezionato corrisponda alla tua posizione fiscale effettiva.</p>
      <div class="actions"><button class="btn secondary" type="button" id="back">Indietro</button><button class="btn primary" type="submit">Completa configurazione</button></div>
    </form>`,3);
  document.getElementById("back").onclick = showStep2;
  document.getElementById("step3").addEventListener("submit", async e => {
    e.preventDefault();
    const button = document.querySelector('#step3 button[type="submit"]');
    button.disabled = true;
    button.textContent = "Salvataggio…";
    const professional = JSON.parse(sessionStorage.getItem("setupProfessional") || "{}");
    const regime = new FormData(e.currentTarget).get("regime");
    try {
      await saveProfile({ ...professional, regime });
      const savedProfile = await readProfile();
      if (!savedProfile || !savedProfile.setupCompleted) throw new Error("Il profilo non risulta presente nell'archivio locale.");
      sessionStorage.removeItem("setupEmail");
      sessionStorage.removeItem("setupProfessional");
      showHome(savedProfile);
    } catch (err) {
      button.disabled = false;
      button.textContent = "Riprova";
      const message = err && err.message ? err.message : "Errore non identificato.";
      const error = document.createElement("p");
      error.className = "error";
      error.textContent = `Non è stato possibile completare il salvataggio: ${message}`;
      document.getElementById("step3").insertBefore(error, document.querySelector("#step3 .actions"));
    }
  });
}
function showHome(profile) {
  data = undefined;
  prof = profile;
  const name = escapeHTML((profile.fullName || "").trim().split(/\s+/)[0] || "");
  const regime = profile.regime === "forfettario" ? "Forfettario" : "Ordinario";
  shell(`<section class="home-head"><p class="eyebrow">La tua attività</p><h1>Buongiorno${name ? ", " + name : ""}</h1><p class="lead">La tua attività, in un unico spazio.</p></section>
    <button class="today-home" type="button" data-section="OGGI"><span class="today-icon" aria-hidden="true">☀</span><span><strong>OGGI</strong><small>La tua giornata di lavoro</small></span><span aria-hidden="true">→</span></button>
    <div id="backupReminder"></div>
    <section class="home-grid" aria-label="Sezioni del gestionale">
      <button class="tile" type="button" data-section="Pazienti"><span class="ico" aria-hidden="true">♙</span><strong>Pazienti</strong><small>Anagrafica pazienti</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
      <button class="tile" type="button" data-section="Fatture"><span class="ico" aria-hidden="true">▤</span><strong>Fatture</strong><small>Crea e consulta</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
      <button class="tile" type="button" data-section="Salvadanaio fiscale"><span class="ico" aria-hidden="true">◉</span><strong>Salvadanaio fiscale</strong><small>Stime e accantonamenti</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
      <button class="tile" type="button" data-section="Riepiloghi"><span class="ico" aria-hidden="true">▥</span><strong>Riepiloghi</strong><small>Incassi e pagamenti</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
    </section>
    <button class="planbar" data-section="PLAN">▦ &nbsp; PLAN <small>Agenda appuntamenti</small> →</button>
    <p class="note">Versione 9 · prototipo locale</p>`);
  updateBackupReminder();
  document.querySelectorAll("[data-section]").forEach(button => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });
}
function editProfile(profile){
  prof=profile; data=undefined;
  page('Profilo professionale',form(field('Nome e cognome','fullName',profile.fullName||'','text',true)+field('Numero iscrizione all’albo (facoltativo)','albo',profile.albo||'')+field('Email','email',profile.email||'','email',true)+field('Partita IVA','vat',profile.vat||'','text',true)+field('Codice fiscale','taxCode',profile.taxCode||'','text',true)+field('Indirizzo','address',profile.address||'')+field('CAP','zip',profile.zip||'')+field('Città','city',profile.city||'')+field('Provincia','province',profile.province||'')+field('Telefono','phone',profile.phone||'','tel')+field('PEC','pec',profile.pec||'','email')+`<div class="field"><label>Regime fiscale<select name="regime"><option value="ordinario" ${profile.regime==='ordinario'?'selected':''}>Ordinario</option><option value="forfettario" ${profile.regime==='forfettario'?'selected':''}>Forfettario</option></select></label></div>`));
  submit(async v=>{v.fullName=v.fullName.trim();v.vat=v.vat.trim();v.taxCode=v.taxCode.trim().toUpperCase();if(!v.fullName||!/^\d{11}$/.test(v.vat)||v.taxCode.length!==16||(v.zip&&!/^\d{5}$/.test(v.zip)))return alert('Controlla nome, partita IVA, codice fiscale e CAP.');const btn=document.querySelector('#edit button[type="submit"]');btn.disabled=true;try{const updated={...profile,...v};await saveProfile(updated);showHome(updated)}catch(e){alert(e.message);btn.disabled=false}});
}
function row(label, value) { return `<div class="profile-row"><span>${escapeHTML(label)}</span><strong>${escapeHTML(value || "—")}</strong></div>`; }
async function start() {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
  }
  try {
    const profile = await readProfile();
    if (profile && profile.setupCompleted) showHome(profile);
    else showStep1();
  } catch (e) {
    app.innerHTML = `<h1>Errore di avvio</h1><p>Il browser non supporta il database locale necessario. Apri l'app con Chrome aggiornato.</p>`;
  }
}

const E=escapeHTML, uid=()=>crypto.randomUUID ? crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
let data, prof, day=localDay(), period=day.slice(0,7);
function localDay(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function shift(d,n){let x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return localDay(x)}
async function loadData(){let db=await openDB();try{return await new Promise((ok,no)=>{let r=db.transaction(STORE).objectStore(STORE).get('work');r.onsuccess=()=>ok(r.result||{id:'work',patients:[],invoices:[],appointments:[],rate:30});r.onerror=()=>no(r.error)})}finally{db.close()}}
let saving=false;
async function commit(next,view){if(saving)return; saving=true;try{let db=await openDB();try{await new Promise((ok,no)=>{let t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put(next);t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error)})}finally{db.close()}data=next;view()}catch(e){alert('Salvataggio non riuscito: '+e.message)}finally{saving=false}}
const currency=new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'});
const money=n=>currency.format(Number(n)), patient=id=>data.patients.find(p=>p.id===id), pname=id=>patient(id)?.name||'Paziente archiviato';
function page(title,body){shell(`<button class="back-home" id="home">← Home</button><h1>${E(title)}</h1>${body}`);document.querySelector('#home').onclick=()=>showHome(prof)}
function field(label,name,value='',type='text',required=false){return `<div class="field"><label>${label}<input name="${name}" type="${type}" ${type==='number'?'min="0" step="0.01"':''} value="${E(value)}" ${required?'required':''}></label></div>`}
function form(body){return `<form id="edit" class="panel">${body}<button type="submit" class="btn primary">Salva</button></form>`}
function submit(fn){document.querySelector('#edit').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))}}
function options(id){return data.patients.map(p=>`<option value="${E(p.id)}" ${id===p.id?'selected':''}>${E(p.name)}</option>`).join('')}
function bind(sel,fn){document.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b.dataset.id))}
let opening=false;
async function showSection(section){if(opening||saving)return;opening=true;try{if(!prof)prof=await readProfile();data=await loadData();({'Pazienti':patients,'Fatture':invoices,'Salvadanaio fiscale':savings,'Riepiloghi':reports,'PLAN':plan,'OGGI':todayView}[section])()}catch(e){alert(e.message)}finally{opening=false}}
function renderRecords(items,render,empty,open){let host=document.querySelector('#records'),offset=0;function draw(){const end=Math.min(offset+30,items.length);host.innerHTML=items.slice(offset,end).map(render).join('')||`<p>${empty}</p>`;if(items.length>30)host.insertAdjacentHTML('beforeend',`<div class="pager"><button class="btn secondary" id="older" ${offset===0?'disabled':''}>‹</button><small>${offset+1}–${end} / ${items.length}</small><button class="btn secondary" id="newer" ${end===items.length?'disabled':''}>›</button></div>`);const prev=host.querySelector('#older'),next=host.querySelector('#newer');if(prev)prev.onclick=()=>{offset-=30;draw()};if(next)next.onclick=()=>{offset+=30;draw()};}host.onclick=e=>{const b=e.target.closest('.record');if(b)open(b.dataset.id)};draw()}
function patients(){page('Pazienti',`<button class="btn primary" id="add">+ Nuovo paziente</button><input id="search" placeholder="Cerca paziente" class="search"><div id="records"></div>`);document.querySelector('#add').onclick=()=>editPatient();function refresh(q=''){renderRecords(data.patients.filter(p=>[p.name,p.phone,p.cf].some(v=>String(v||'').toLowerCase().includes(q))),p=>`<button class="record" data-id="${E(p.id)}"><strong>${E(p.name)}</strong><small>${E(p.phone||p.cf||'')}</small></button>`,'Nessun paziente.',id=>patientCard(id))}document.querySelector('#search').oninput=e=>refresh(e.target.value.toLowerCase());refresh()}
function editPatient(p={}){page('Anagrafica',form(field('Nome e cognome','name',p.name,'text',true)+field('Codice fiscale','cf',p.cf)+field('Indirizzo','address',p.address)+field('CAP','zip',p.zip)+field('Città','city',p.city)+field('Telefono','phone',p.phone,'tel')+field('Email','email',p.email,'email')+field('Tariffa domiciliare (€)','homeRate',p.homeRate,'number')+field('Tariffa studio (€)','studioRate',p.studioRate,'number')+`<div class="field"><label>Durata abituale<select name="usualDuration">${[30,45,60,90].map(n=>`<option ${Number(p.usualDuration||30)===n?'selected':''}>${n}</option>`).join('')}</select></label></div>`)+`<button class="back-home" id="cancel">← Pazienti</button>`);document.querySelector('#cancel').onclick=patients;submit(v=>commit({...data,patients:[...data.patients.filter(x=>x.id!==p.id),{...p,...v,id:p.id||uid()}]},()=>p.id?patientCard(p.id):patients()))}
function totals(prefix){let issued=0,paid=0,due=0;for(const i of data.invoices){if(i.date.startsWith(prefix)){issued+=i.amount;if(!i.paid)due+=i.amount}if(i.paid&&i.paid.startsWith(prefix))paid+=i.amount}return {issued,paid,due}}
function savings(){let t=totals(localDay().slice(0,4));page('Salvadanaio fiscale',`<div class="panel"><p>Incassi anno: <strong>${money(t.paid)}</strong></p><h2>${money(t.paid*data.rate/100)}</h2><p>Accantonamento indicativo (${data.rate}%)</p><p>Residuo stimato: ${money(t.paid*(1-data.rate/100))}</p></div>`+form(`<div class="field"><label>Percentuale prudenziale (%)<input type="number" name="rate" min="0" max="100" step="1" value="${data.rate}" required></label></div>`)+`<p class="note">Percentuale manuale, non calcolo fiscale. Valore iniziale 30% puramente illustrativo.</p>`);submit(v=>commit({...data,rate:Number(v.rate)},savings))}
function reports(){let t=totals(period),y=totals(period.slice(0,4));page('Riepiloghi',`<input type="month" id="period" value="${period}"><div class="panel"><h3>Mese</h3>${row('Fatturato',money(t.issued))}${row('Incassi',money(t.paid))}${row('Bozze non incassate',money(t.due))}<h3>Anno</h3>${row('Fatturato',money(y.issued))}${row('Incassi',money(y.paid))}${row('Bozze non incassate',money(y.due))}</div><p class="note">Importi del registro bozze, non rendiconto fiscale.</p>`);document.querySelector('#period').onchange=e=>{if(e.target.value){period=e.target.value;reports()}}}
function occurs(a,d){return d>=a.date&&(!a.until||d<=a.until)&&!(a.skip||[]).includes(d)&&(a.date===d||(a.repeat&&Math.round((Date.parse(d)-Date.parse(a.date))/86400000)%7===0))}
function time(m){return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`}
function plan(){let list=data.appointments.filter(a=>occurs(a,day));page('PLAN',`<div class="daynav"><button id="prev">‹</button><input type="date" id="day" value="${day}"><button id="next">›</button></div><div class="agenda">${Array.from({length:22},(_,n)=>{let m=480+n*30;return `<button class="slot" data-id="${m}">${time(m)} <span>＋</span></button>`}).join('')}${list.map(a=>`<button class="event" data-id="${a.id}" style="top:${(a.start-480)*1.6}px;height:${a.duration*1.6-2}px"><strong>${E(pname(a.patient))}</strong><small>${time(a.start)}–${time(a.start+a.duration)} · ${E(a.place)} ${a.repeat?'↻':''} ${sessionFor(a,day)?'· ✓ Effettuata':''}</small></button>`).join('')}</div>`);document.querySelector('#prev').onclick=()=>{day=shift(day,-1);plan()};document.querySelector('#next').onclick=()=>{day=shift(day,1);plan()};document.querySelector('#day').onchange=e=>{if(e.target.value){day=e.target.value;plan()}};bind('.slot',m=>editAppointment(Number(m)));bind('.event',id=>appointmentCard(list.find(a=>a.id===id)))}
function editAppointment(m,a){if(a&&sessionFor(a,day))return appointmentCard(a);if(!data.patients.length){alert('Inserisci prima un paziente.');return patients()}let x=a||{start:m,duration:Number(data.patients[0]?.usualDuration)||30,place:'Domiciliare'};page('Appuntamento',form(`<p>${E(day)}</p><div class="field"><label>Paziente<select name="patient">${options(x.patient)}</select></label></div><div class="field"><label>Orario<input type="time" name="start" value="${time(x.start)}" min="08:00" max="18:30" step="900" required></label></div><div class="field"><label>Durata<select name="duration">${[30,45,60,90].map(n=>`<option ${x.duration===n?'selected':''}>${n}</option>`).join('')}</select></label></div><div class="field"><label>Luogo<select name="place">${['Domiciliare','Studio'].map(p=>`<option ${p===x.place?'selected':''}>${p}</option>`).join('')}</select></label></div><label class="choice"><input type="checkbox" name="repeat" ${x.repeat?'checked':''}>Appuntamento fisso settimanale</label>${field('Fine ricorrenza (facoltativa)','until',x.until,'date')}${a?.repeat?'<label class="choice"><input type="checkbox" name="series">Modifica tutta la serie</label>':''}`)+(a?'<button class="btn secondary" id="delete">Elimina seduta</button>':'')+(a?.repeat?'<button class="btn secondary" id="stop">Interrompi serie da oggi</button>':''));if(!a){const f=document.querySelector('#edit');f.elements.patient.onchange=()=>{f.elements.duration.value=patient(f.elements.patient.value)?.usualDuration||30}}submit(v=>{let [h,min]=v.start.split(':').map(Number),start=h*60+min,duration=Number(v.duration),series=!!v.series;if(series&&sessions().some(s=>s.appointment===a.id))return alert('Serie con sedute già registrate: modifica solo la singola seduta futura.');let date=series?a.date:day,repeat=!!v.repeat&&(!a?.repeat||series);let next={id:series||a&&!a.repeat?a.id:uid(),date,start,duration,patient:v.patient,place:v.place,repeat,until:repeat?v.until:'',skip:series?a.skip||[]:[]};if(start<480||start+duration>1140||next.until&&next.until<date)return alert('Controlla orario e data finale');let others=data.appointments.flatMap(b=>b.id!==a?.id?[b]:a.repeat&&!series?[{...b,skip:[...(b.skip||[]),day]}]:[]);if(others.some(b=>{if(!(start<b.start+b.duration&&b.start<start+duration))return false;if(!next.repeat)return occurs(b,date);if(!b.repeat)return occurs(next,b.date);let d=date>b.date?date:b.date;for(let j=0;j<7;j++,d=shift(d,1))if(occurs(b,d)&&occurs(next,d))return true;return false}))return alert('Sovrapposizione con un appuntamento');commit({...data,appointments:[...others,next]},plan)});if(a)document.querySelector('#delete').onclick=()=>{if(confirm('Eliminare questa seduta?'))commit({...data,appointments:data.appointments.flatMap(b=>b.id!==a.id?[b]:b.repeat?[{...b,skip:[...(b.skip||[]),day]}]:[])},plan)};if(a?.repeat)document.querySelector('#stop').onclick=()=>{if(confirm('Interrompere la serie da questa data?'))commit({...data,appointments:data.appointments.map(b=>b.id===a.id?{...b,until:shift(day,-1)}:b)},plan)}}
// Release detached views on genuine unload; keep state on bfcache restores.


function sessions(){return data.sessions||[]}
function sessionFor(a,d){return sessions().find(x=>x.appointment===a.id&&x.date===d)}
function linked(id){return data.invoices.find(i=>(i.sessionIds||[]).includes(id))}
function appointmentCard(a,returnView=plan){if(!a)return returnView();const done=sessionFor(a,day),p=patient(a.patient)||{};page('Seduta',`<div class="panel"><h2>${E(p.name)}</h2><p>${E(day)} · ${time(a.start)} · ${a.duration} min · ${E(a.place)}</p>${done?`<p>Effettuata · ${money(done.amount)} · ${linked(done.id)?'Fatturata':'Da fatturare'}</p>`:''}</div>${done?'<button class="btn secondary" id="undo">Annulla registrazione seduta</button>':form(`<div class="field"><label>Tariffa (€)<input name="amount" type="number" min="0" step="0.01" required value="${E(a.place==='Studio'?p.studioRate??'':p.homeRate??'')}"></label></div><p>Salva per registrare la seduta come effettuata.</p>`)+'<button class="btn secondary" id="change">Modifica / elimina appuntamento</button>'}<button class="back-home" id="returnPlan">← ${returnView===todayView?'OGGI':'PLAN'}</button>`);document.querySelector('#returnPlan').onclick=returnView;if(done){document.querySelector('#undo').onclick=()=>{if(linked(done.id))return alert('Seduta collegata a una fattura.');if(confirm('Annullare la registrazione?'))commit({...data,sessions:sessions().filter(x=>x.id!==done.id)},returnView)}}else{document.querySelector('#change').onclick=()=>editAppointment(0,a);submit(v=>{if(day>localDay())return alert('Non puoi registrare una seduta futura come effettuata.');return commit({...data,sessions:[...sessions(),{id:uid(),appointment:a.id,patient:a.patient,date:day,start:a.start,duration:a.duration,place:a.place,amount:Number(v.amount)}]},returnView)})}}
function patientCard(id,tab='storico'){let p=patient(id);if(!p)return patients();let ss=sessions().filter(x=>x.patient===id).sort((a,b)=>b.date.localeCompare(a.date));let pending=ss.filter(x=>!linked(x.id));page(p.name,`<div class="panel">${row('Sedute effettuate',String(ss.length))}${row('Da fatturare',money(pending.reduce((n,x)=>n+x.amount,0)))}</div><div class="tabs">${['anagrafica','storico','fatture','agenda'].map(t=>`<button data-tab="${t}" class="btn ${tab===t?'primary':'secondary'}">${t}</button>`).join('')}</div><div id="records"></div><button class="back-home" id="backPatients">← Pazienti</button>`);document.querySelector('#backPatients').onclick=patients;document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>patientCard(id,b.dataset.tab));let host=document.querySelector('#records');if(tab==='anagrafica'){host.innerHTML=`<div class="panel">${row('Codice fiscale',p.cf)}${row('Telefono',p.phone)}${row('Email',p.email)}${row('Indirizzo',p.address)}${row('Tariffa domicilio',p.homeRate?money(p.homeRate):'—')}${row('Tariffa studio',p.studioRate?money(p.studioRate):'—')}<button class="btn primary" id="editPatient">Modifica anagrafica</button></div>`;host.querySelector('button').onclick=()=>editPatient(p)}else if(tab==='storico'){host.insertAdjacentHTML('beforebegin',`<button class="btn primary" id="billSessions" ${pending.length?'':'disabled'}>Genera fattura dalle sedute</button>`);document.querySelector('#billSessions').onclick=()=>editInvoice({patient:id},true);renderRecords(ss,x=>`<div class="panel session-row"><strong>${E(x.date)} · ${money(x.amount)}</strong><small>${E(x.place)} · ${x.duration} min · ${linked(x.id)?'Fatturata':'Da fatturare'}</small></div>`,'Nessuna seduta effettuata.',()=>{})}else if(tab==='fatture'){renderRecords(data.invoices.filter(i=>i.patient===id),invoiceRow,'Nessuna fattura.',k=>editInvoice(data.invoices.find(i=>i.id===k)))}else{let upcoming=[];for(let j=0;j<90;j++){let d=shift(localDay(),j);for(let a of data.appointments)if(a.patient===id&&occurs(a,d)&&!sessionFor(a,d))upcoming.push({...a,occurrence:d})}renderRecords(upcoming,a=>`<div class="panel session-row"><strong>${E(a.occurrence)} · ${time(a.start)}</strong><small>${E(a.place)} · ${a.duration} min</small></div>`,'Nessun appuntamento nei prossimi 90 giorni.',()=>{})}}
function sequence(i){let m=String(i.number||'').trim().match(/^(\d+)(?:\s*\/\s*\d{4})?$/);return m?Number(m[1]):null}
function numbering(year){let all=data.invoices.filter(i=>String(i.date).slice(0,4)===year);let last=all.slice().sort((a,b)=>String(b.createdAt||b.date).localeCompare(String(a.createdAt||a.date))||((sequence(b)||0)-(sequence(a)||0)))[0];let max=all.reduce((n,i)=>Math.max(n,sequence(i)||0),0);return {last:last?.number||'nessuna',next:String(max+1).padStart(3,'0')+'/'+year}}
function calculate(base,riv,bol){let cents=Math.round(Number(base)*100);let due=cents+(riv?Math.round(cents*4/100):0)>7747;let stamp=due&&bol?200:0;let levy=riv?Math.round((cents+stamp)*4/100):0;return {base:cents/100,due,stamp:stamp/100,levy:levy/100,total:(cents+stamp+levy)/100}}
function invoiceRow(i){return `<button class="record" data-id="${E(i.id)}"><strong>${E(i.number)} · ${E(pname(i.patient))}</strong><small>${money(i.amount)} · ${i.paid?'Incassata':'Da incassare'} · ${E(i.date)}</small></button>`}
function invoices(){page('Fatture',`<p class="note">Registro documenti amministrativi · non invia al Sistema TS o SDI.</p><button class="btn primary" id="add">+ Nuova fattura</button><div id="records"></div>`);document.querySelector('#add').onclick=()=>editInvoice();renderRecords(data.invoices.slice().sort((a,b)=>b.date.localeCompare(a.date)),invoiceRow,'Nessuna fattura.',id=>editInvoice(data.invoices.find(i=>i.id===id)))}
function editInvoice(i={},fromSessions=false){if(!data.patients.length){alert('Inserisci prima un paziente.');return patients()}let date=i.date||localDay(),num=numbering(date.slice(0,4)),manual=!!i.id;page('Fattura',form(`<div class="field"><label>Paziente<select name="patient" ${i.id&&(i.sessionIds||[]).length?'disabled':''}>${options(i.patient)}</select></label></div>`+field('Numero fattura','number',i.number||num.next,'text',true)+`<p class="note" id="lastNumber">Ultima registrata: ${E(num.last)}</p>`+field('Data','date',date,'date',true)+`<details id="sessionPicker" ${fromSessions?'open':''}><summary>Seleziona sedute effettuate</summary><div id="sessionChoices"></div></details><div class="field"><label>Prestazione<textarea name="description" rows="3" required>${E(i.description||'Prestazione fisioterapica')}</textarea></label></div><div class="field"><label>Importo prestazioni (€)<input type="number" name="base" min="0.01" step="0.01" required value="${E(i.base??i.amount??'')}"></label></div><label class="choice"><input type="checkbox" name="riv" ${i.riv?'checked':''}> Rivalsa INPS 4%</label><label class="choice"><input type="checkbox" name="bol" ${i.bol?'checked':''}> Addebita bollo 2 €</label><p class="note" id="stampHint"></p><div class="panel" id="calc"></div>`+field('Data incasso (vuota se non pagata)','paid',i.paid||'','date'))+(i.id?'<button type="button" class="btn secondary wide" id="preview">PDF e invio email della fattura salvata</button>':''));let f=document.querySelector('#edit'),selected=new Set(i.sessionIds||[]);let effectivePatient=()=>f.elements.patient.value||i.patient;function update(){let c=calculate(f.elements.base.value||0,f.elements.riv.checked,f.elements.bol.checked);f.elements.bol.disabled=!c.due;if(!c.due)f.elements.bol.checked=false;document.querySelector('#stampHint').textContent=c.due?'Bollo dovuto: addebito facoltativo al paziente.':'Bollo non dovuto (soglia 77,47 €).';document.querySelector('#calc').innerHTML=row('Prestazioni',money(c.base))+row('Rivalsa',money(c.levy))+row('Bollo addebitato',money(c.stamp))+`<div class="invoice-total-box">Totale ${money(c.total)}</div>`}function choices(){let available=sessions().filter(x=>x.patient===effectivePatient()&&(!linked(x.id)||linked(x.id).id===i.id));document.querySelector('#sessionChoices').innerHTML=available.map(x=>`<label class="choice"><input type="checkbox" value="${E(x.id)}" ${selected.has(x.id)?'checked':''}>${E(x.date)} · ${money(x.amount)}</label>`).join('')||'<p>Nessuna seduta disponibile.</p>';document.querySelector('#sessionChoices').onchange=e=>{if(e.target.checked)selected.add(e.target.value);else selected.delete(e.target.value);applySessions()}}function applySessions(){let ss=sessions().filter(x=>selected.has(x.id));f.elements.base.value=ss.length?ss.reduce((n,x)=>n+Math.round(x.amount*100),0)/100:'';f.elements.description.value=ss.length?'Prestazioni fisioterapiche\n'+ss.map(x=>x.date+' · '+x.place+' · '+x.duration+' min').join('\n'):'Prestazione fisioterapica';update()}f.elements.patient.onchange=()=>{if(selected.size){selected.clear();applySessions()}choices()};f.elements.number.oninput=()=>manual=true;f.elements.date.onchange=()=>{let n=numbering(f.elements.date.value.slice(0,4));document.querySelector('#lastNumber').textContent='Ultima registrata: '+n.last;if(!manual)f.elements.number.value=n.next};f.oninput=e=>{if(['base','riv','bol'].includes(e.target.name))update()};choices();update();submit(v=>{v.patient=effectivePatient();v.number=v.number.trim();let c=calculate(v.base,!!v.riv,!!v.bol);if(!v.number||!Number.isFinite(c.total)||c.base<=0)return alert('Controlla numero e importo.');if(v.paid&&v.paid<v.date)return alert('Data incasso precedente alla fattura.');if(data.invoices.some(x=>x.id!==i.id&&x.date.slice(0,4)===v.date.slice(0,4)&&(String(x.number).trim().toLowerCase()===v.number.toLowerCase()||(sequence(x)!==null&&sequence(x)===sequence(v)))))return alert('Numero già presente per questo anno.');if([...selected].some(k=>!sessions().some(x=>x.id===k&&x.patient===v.patient)||linked(k)&&linked(k).id!==i.id))return alert('Seduta non disponibile.');const saved={...i,...v,id:i.id||uid(),createdAt:i.createdAt||new Date().toISOString(),base:c.base,amount:c.total,levy:c.levy,stamp:c.stamp,riv:!!v.riv,bol:!!v.bol&&c.due,sessionIds:[...selected]};commit({...data,invoices:[...data.invoices.filter(x=>x.id!==i.id),saved]},()=>invoiceSaved(saved))});if(i.id)document.querySelector('#preview').onclick=()=>preview(i)}
function preview(i){let p=patient(i.patient)||{};page('Anteprima',`<article class="invoice"><h2>${E(prof.fullName)}</h2><p>${E(prof.address)} · ${E(prof.city)}<br>P.IVA ${E(prof.vat)} · CF ${E(prof.taxCode)}${prof.albo?`<br>Iscrizione albo n. ${E(prof.albo)}`:''}</p><div class="invoice-meta-box">BOZZA · ${E(i.number)} · ${E(i.date)}</div><h3>Destinatario</h3><p>${E(p.name)}<br>${E(p.cf)}<br>${E(p.address)} ${E(p.zip)} ${E(p.city)}</p><p class="description">${E(i.description)}</p>${row('Prestazioni',money(i.base??i.amount))}${i.riv?row('Rivalsa INPS 4%',money(i.levy)):''}${i.bol?row('Bollo',money(i.stamp)):''}<div class="invoice-total-box">Totale ${money(i.amount)}</div><p>Bozza non fiscale: verificare IVA, bollo e adempimenti.</p></article><div class="invoice-actions">${invoiceActions(i)}</div><button class="back-home" id="returnInvoice">← Fattura</button>`);bindInvoiceActions(i);document.querySelector('#returnInvoice').onclick=()=>editInvoice(i)}

// V9 - OGGI, PDF locale, backup e ripristino. Nessun servizio esterno.
const BACKUP_FORMAT='PhysioFlow';
const BACKUP_SCHEMA=1;
const BACKUP_LIMIT=50*1024*1024;
const BACKUP_WEEK=7*24*60*60*1000;
function defaultWork(){return {id:'work',patients:[],invoices:[],appointments:[],sessions:[],rate:30}}
function dateIT(d){return new Date(d+'T12:00:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}
function tariffFor(a){const p=patient(a.patient)||{};const v=a.place==='Studio'?p.studioRate:p.homeRate;return v==null||v===''||!Number.isFinite(Number(v))?null:Number(v)}
function todayModel(d){
  const appointments=data.appointments.filter(a=>occurs(a,d)).sort((a,b)=>a.start-b.start);
  const completed=sessions().filter(s=>s.date===d);
  const pending=sessions().filter(s=>!linked(s.id));
  const unpaid=data.invoices.filter(i=>!i.paid);
  let expected=completed.reduce((n,s)=>n+Math.round(Number(s.amount)*100),0),unknown=0;
  for(const a of appointments){if(sessionFor(a,d))continue;const rate=tariffFor(a);if(rate===null)unknown++;else expected+=Math.round(rate*100)}
  return {appointments,completed,pending,unpaid,expected:expected/100,unknown};
}
function todayView(){
  day=localDay();const d=day,m=todayModel(d);
  const upcoming=m.appointments.map(a=>({a,s:sessionFor(a,d)}));
  const pendingByPatient=new Map();
  for(const s of m.pending){const p=pendingByPatient.get(s.patient)||{id:s.patient,count:0,cents:0};p.count++;p.cents+=Math.round(Number(s.amount)*100);pendingByPatient.set(s.patient,p)}
  const paidToday=data.invoices.filter(i=>i.paid===d).reduce((n,i)=>n+Math.round(Number(i.amount)*100),0)/100;
  page('OGGI',`<p class="lead today-date">${E(dateIT(d))}</p><div class="today-stats">
    <div><small>Appuntamenti</small><strong>${m.appointments.length}</strong></div><div><small>Sedute effettuate</small><strong>${m.completed.length}</strong></div>
    <div><small>Valore sedute di oggi*</small><strong>${money(m.expected)}</strong></div><div><small>Incassi registrati oggi</small><strong>${money(paidToday)}</strong></div></div>
    <p class="note">* Tariffe delle sedute, non pagamenti ricevuti. ${m.unknown?`${m.unknown} appuntamenti senza tariffa esclusi dal totale.`:'Prima di bollo e rivalsa.'}</p>
    <div class="section-heading"><h2>Agenda di oggi</h2><button class="btn secondary compact" id="todayPlan">Apri PLAN</button></div>
    <div id="todayAppointments">${upcoming.map(({a,s})=>`<div class="panel today-item"><div><strong>${time(a.start)} · ${E(pname(a.patient))}</strong><small>${E(a.place)} · ${a.duration} min · ${s?money(s.amount):tariffFor(a)===null?'Tariffa da inserire':money(tariffFor(a))}</small><small class="${s?'status-ok':'status-pending'}">${s?'✓ Effettuata':'Da effettuare'}</small></div><button class="btn ${s?'secondary':'primary'} compact" data-today-app="${E(a.id)}">${s?'Dettagli':'Registra seduta'}</button></div>`).join('')||'<p class="note">Nessun appuntamento programmato per oggi.</p>'}</div>
    <h2>Da completare</h2><div class="panel"><h3>${m.pending.length} ${m.pending.length===1?'seduta':'sedute'} da fatturare</h3><p class="note">Tutte le sedute effettuate non ancora collegate a una fattura.</p><div id="todayBilling"></div></div>
    <div class="panel"><h3>${m.unpaid.length} ${m.unpaid.length===1?'fattura':'fatture'} da incassare · ${money(m.unpaid.reduce((n,i)=>n+Math.round(Number(i.amount)*100),0)/100)}</h3><div id="todayUnpaid"></div></div>`);
  document.querySelector('#todayPlan').onclick=()=>{day=d;plan()};
  document.querySelectorAll('[data-today-app]').forEach(b=>b.onclick=()=>{day=d;appointmentCard(m.appointments.find(a=>a.id===b.dataset.todayApp),todayView)});
  // Reuse a paged list without loading or rendering additional pages of DOM.
  const billing=document.querySelector('#todayBilling');let bs=[...pendingByPatient.values()];
  renderMiniList(billing,bs,p=>`<button class="record" data-id="${E(p.id)}"><strong>${E(pname(p.id))} · ${money(p.cents/100)}</strong><small>${p.count} ${p.count===1?'seduta':'sedute'} · Crea fattura →</small></button>`,id=>editInvoice({patient:id},true),'Tutto in regola.');
  renderMiniList(document.querySelector('#todayUnpaid'),m.unpaid.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))),invoiceRow,id=>editInvoice(data.invoices.find(i=>i.id===id)),'Nessuna fattura da incassare.');
}
function renderMiniList(host,items,render,open,empty){
  let pageIndex=0;const limit=15;
  function draw(){let start=pageIndex*limit,end=Math.min(start+limit,items.length);host.innerHTML=items.slice(start,end).map(render).join('')||`<p class="note">${E(empty)}</p>`;if(items.length>limit){host.insertAdjacentHTML('beforeend',`<div class="pager"><button class="btn secondary compact" data-prev ${start===0?'disabled':''}>‹</button><small>${start+1}–${end} / ${items.length}</small><button class="btn secondary compact" data-next ${end===items.length?'disabled':''}>›</button></div>`);host.querySelector('[data-prev]').onclick=()=>{pageIndex--;draw()};host.querySelector('[data-next]').onclick=()=>{pageIndex++;draw()}}}
  host.onclick=e=>{const b=e.target.closest('.record');if(b)open(b.dataset.id)};draw();
}

// Backup: snapshot in una singola transazione, checksum SHA-256, ripristino atomico.
// Il checksum rileva corruzione accidentale; NON è cifratura né autenticazione.
async function readArchive(){const db=await openDB();try{return await new Promise((ok,no)=>{const tx=db.transaction(STORE,'readonly'),s=tx.objectStore(STORE),p=s.get('profile'),w=s.get('work');tx.oncomplete=()=>ok({profile:p.result||null,work:w.result||defaultWork()});tx.onabort=tx.onerror=()=>no(tx.error||new Error('Lettura archivio interrotta.'))})}finally{db.close()}}
async function readBackupMeta(){const db=await openDB();try{return await new Promise((ok,no)=>{const t=db.transaction(STORE,'readonly'),r=t.objectStore(STORE).get('backupMeta');t.oncomplete=()=>ok(r.result||null);t.onabort=t.onerror=()=>no(t.error||new Error('Lettura backup non riuscita.'))})}finally{db.close()}}
async function putBackupMeta(meta){const db=await openDB();try{await new Promise((ok,no)=>{const t=db.transaction(STORE,'readwrite');t.objectStore(STORE).put({id:'backupMeta',...meta});t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error||new Error('Salvataggio promemoria non riuscito.'))})}finally{db.close()}}
async function digestText(s){if(!globalThis.crypto?.subtle)throw new Error('Apri PhysioFlow tramite HTTPS per verificare il backup.');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('')}
function isRecord(x){return x!==null&&typeof x==='object'&&!Array.isArray(x)}
function validDay(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s}
function validTimestamp(s){return typeof s==='string'&&Number.isFinite(Date.parse(s))}
function validAmount(v){return (typeof v==='number'||typeof v==='string'&&v.trim()!=='')&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=Number.MAX_SAFE_INTEGER/100}
function textFields(x,keys){return keys.every(k=>x[k]===undefined||x[k]===null||typeof x[k]==='string')}
function optionalAmount(v){return v===undefined||v===null||v===''||validAmount(v)}
function validId(s){return typeof s==='string'&&/^[A-Za-z0-9_-]{1,200}$/.test(s)}
function validateRows(arr,label,check){if(!Array.isArray(arr))throw new Error(label+': elenco mancante o non valido.');let ids=new Set();for(const r of arr){if(!isRecord(r)||!validId(r.id)||ids.has(r.id)||!check(r))throw new Error(label+': contiene un elemento non valido o duplicato.');ids.add(r.id)}return ids}
function validateArchive(a){
  if(!isRecord(a)||!isRecord(a.profile)||!isRecord(a.work))throw new Error('Archivio o profilo mancante.');
  const p=a.profile,w=a.work;
  if(p.id!=='profile'||p.setupCompleted!==true||typeof p.fullName!=='string'||!p.fullName.trim()||typeof p.email!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)||!['ordinario','forfettario'].includes(p.regime)||!textFields(p,['vat','taxCode','address','zip','city','province','phone','pec','albo']))throw new Error('Profilo professionale incompleto o non valido.');
  if(w.id!=='work'||!validAmount(w.rate)||Number(w.rate)>100)throw new Error('Impostazioni del gestionale non valide.');
  const patientIds=validateRows(w.patients,'Pazienti',x=>typeof x.name==='string'&&!!x.name.trim()&&textFields(x,['cf','address','zip','city','phone','email'])&&optionalAmount(x.homeRate)&&optionalAmount(x.studioRate)&&(x.usualDuration==null||x.usualDuration===''||[30,45,60,90].includes(Number(x.usualDuration))));
  const appointmentIds=validateRows(w.appointments,'Appuntamenti',x=>validId(x.patient)&&patientIds.has(x.patient)&&validDay(x.date)&&Number.isInteger(x.start)&&x.start>=480&&[30,45,60,90].includes(x.duration)&&x.start+x.duration<=1140&&['Studio','Domiciliare'].includes(x.place)&&(!x.until||validDay(x.until))&&(!x.skip||Array.isArray(x.skip)&&x.skip.every(validDay)));
  // Le sedute rimangono valide anche se l'appuntamento di origine non esiste più.
  const sessionRows=w.sessions===undefined?[]:w.sessions;
  const sessionIds=validateRows(sessionRows,'Sedute',x=>validId(x.appointment)&&patientIds.has(x.patient)&&validDay(x.date)&&Number.isInteger(x.start)&&[30,45,60,90].includes(x.duration)&&['Studio','Domiciliare'].includes(x.place)&&validAmount(x.amount));
  const sessionById=new Map(sessionRows.map(s=>[s.id,s]));const billed=new Set();
  validateRows(w.invoices,'Fatture',x=>{if(!validId(x.patient)||!patientIds.has(x.patient)||!validDay(x.date)||typeof x.number!=='string'||!x.number.trim()||!validAmount(x.amount)||!textFields(x,['description','paid','createdAt'])||!optionalAmount(x.base)||!optionalAmount(x.levy)||!optionalAmount(x.stamp)||x.paid&&!validDay(x.paid)||x.sessionIds!==undefined&&!Array.isArray(x.sessionIds))return false;for(const id of x.sessionIds||[]){if(!sessionIds.has(id)||sessionById.get(id).patient!==x.patient||billed.has(id))return false;billed.add(id)}return true});
  return {patients:patientIds.size,appointments:appointmentIds.size,sessions:sessionIds.size,invoices:w.invoices.length};
}
async function createBackup(a,createdAt=new Date().toISOString()){
  // Conserva tutte le proprietà dei due record originali, comprese quelle future.
  validateArchive(a);const payload=JSON.stringify({createdAt,profile:a.profile,work:a.work});
  const result=JSON.stringify({format:BACKUP_FORMAT,schema:BACKUP_SCHEMA,checksum:await digestText(payload),payload});
  if(new Blob([result]).size>BACKUP_LIMIT)throw new Error('Archivio oltre 50 MB: esportazione non eseguita.');return result;
}
async function decodeBackup(text){
  let f;try{f=JSON.parse(text)}catch{throw new Error('File non leggibile: non è un backup PhysioFlow valido.')}
  if(!isRecord(f)||f.format!==BACKUP_FORMAT||f.schema!==BACKUP_SCHEMA||typeof f.payload!=='string'||typeof f.checksum!=='string'||!/^[a-f0-9]{64}$/.test(f.checksum))throw new Error('Formato o versione del backup non supportati.');
  if(await digestText(f.payload)!==f.checksum)throw new Error('Controllo integrità non superato. Il file è danneggiato o modificato.');
  let a;try{a=JSON.parse(f.payload)}catch{throw new Error('Contenuto del backup non leggibile.')}
  if(!isRecord(a)||!validTimestamp(a.createdAt))throw new Error('Data del backup non valida.');
  const counts=validateArchive(a);return {archive:a,counts};
}
async function restoreArchive(a){
  validateArchive(a);const db=await openDB();try{await new Promise((ok,no)=>{const t=db.transaction(STORE,'readwrite'),s=t.objectStore(STORE);t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error||new Error('Ripristino annullato: archivio precedente conservato.'));try{s.put(a.profile);s.put(a.work);s.put({id:'backupMeta',lastExport:a.createdAt,lastRestore:new Date().toISOString()})}catch(e){try{t.abort()}catch{}no(e)}})}finally{db.close()}
}
function downloadBlob(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}}
function displayStamp(s){if(!validTimestamp(s))return 'Mai';return new Date(s).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'})}
function backupIsDue(meta,now=Date.now()){const stamp=Date.parse(meta?.lastExport||'');return !Number.isFinite(stamp)||stamp>now||now-stamp>=BACKUP_WEEK}
async function updateBackupReminder(){const el=document.querySelector('#backupReminder');if(!el)return;try{let meta=await readBackupMeta();if(!el.isConnected)return;if(backupIsDue(meta)){el.innerHTML=`<button class="backup-reminder" id="backupReminderButton" type="button"><strong>Backup consigliato</strong><small>${meta?.lastExport?'Ultima esportazione: '+E(displayStamp(meta.lastExport)):'Non hai ancora creato una copia.'} · Apri →</small></button>`;el.querySelector('button').onclick=()=>backupPage()}else{el.innerHTML=`<p class="backup-ok">Ultima esportazione: ${E(displayStamp(meta.lastExport))}</p>`}}catch{if(el.isConnected)el.textContent='Impossibile leggere la data dell’ultimo backup.'}}
async function backupPage(setup=false){
  if(saving||opening)return;data=undefined;
  if(setup){shell(`<h1>Ripristina il tuo archivio</h1><p class="lead">Hai già un file .physio? Puoi recuperare il profilo e tutte le informazioni senza ripetere la configurazione.</p>${backupControls(true)}<button class="back-home" id="backSetup">← Configurazione</button>`,1);document.querySelector('#backSetup').onclick=showStep1}
  else page('Backup e ripristino',backupControls(false));
  const root=document.querySelector('#backupControls'),status=root.querySelector('#backupStatus'),file=root.querySelector('#backupFile'),inspect=root.querySelector('#inspectBackup');
  const message=(s,error=false)=>{status.textContent=s;status.className=error?'error':'note'};
  let busy=false,version=0;
  if(!setup){const stamp=root.querySelector('#lastBackup');readBackupMeta().then(meta=>{if(stamp.isConnected)stamp.textContent=displayStamp(meta?.lastExport)}).catch(()=>{if(stamp.isConnected)stamp.textContent='Non disponibile'});
    root.querySelector('#createBackup').onclick=async()=>{if(busy||saving)return;if(!confirm('Il backup V9 NON è cifrato. Usalo solo con dati dimostrativi. Creare la copia?'))return;busy=true;const b=root.querySelector('#createBackup');b.disabled=true;inspect.disabled=true;try{const a=await readArchive(),createdAt=new Date().toISOString();const text=await createBackup(a,createdAt);if(!root.isConnected)return;downloadBlob(new Blob([text],{type:'application/octet-stream'}),'PhysioFlow_Backup_'+localDay()+'_'+createdAt.slice(11,19).replace(/:/g,'')+'.physio');message('Download avviato. Controlla che il file sia presente nella cartella Download.');try{await putBackupMeta({lastExport:createdAt});if(stamp.isConnected)stamp.textContent=displayStamp(createdAt)}catch(e){message('Download avviato, ma data del backup non salvata: '+e.message,true)}}catch(e){message(e.message,true)}finally{busy=false;b.disabled=false;inspect.disabled=false}};
  }
  file.onchange=()=>{version++;root.querySelector('#restoreReview').replaceChildren();message('')};
  inspect.onclick=async()=>{if(busy||saving)return;const chosen=file.files[0];if(!chosen)return message('Seleziona un file .physio.',true);if(chosen.size>BACKUP_LIMIT)return message('File superiore al limite di 50 MB.',true);busy=true;const v=++version;inspect.disabled=true;file.disabled=true;const create=root.querySelector('#createBackup');if(create)create.disabled=true;root.querySelector('#restoreReview').replaceChildren();try{const {archive,counts}=await decodeBackup(await chosen.text());if(!root.isConnected||v!==version)return;message('Controllo integrità superato. Nessun dato è stato ancora modificato.');const review=root.querySelector('#restoreReview');review.innerHTML=`<div class="restore-summary"><strong>Backup del ${E(displayStamp(archive.createdAt))}</strong>${row('Professionista',archive.profile.fullName)}${row('Pazienti',String(counts.patients))}${row('Fatture',String(counts.invoices))}${row('Appuntamenti / serie',String(counts.appointments))}${row('Sedute registrate',String(counts.sessions))}<p class="warning-text">Il ripristino sostituisce il profilo e l’intero archivio locale. Non unisce i dati. Prima salva una copia dell’archivio attuale e chiudi le altre schede di PhysioFlow.</p><label class="choice"><input type="checkbox" id="confirmReplace"> Ho capito che i dati attuali verranno sostituiti.</label><button class="btn primary wide" id="restoreNow" disabled>Ripristina archivio</button></div>`;
    const check=review.querySelector('#confirmReplace'),restore=review.querySelector('#restoreNow');check.onchange=()=>restore.disabled=!check.checked;
    // Do not retain decoded archive in the DOM closure while the user decides.
    restore.onclick=async()=>{if(busy||saving||!check.checked||v!==version||!root.isConnected)return;if(!confirm('Confermi la sostituzione completa dell’archivio?'))return;busy=true;saving=true;restore.disabled=true;file.disabled=true;inspect.disabled=true;if(create)create.disabled=true;try{const decoded=await decodeBackup(await chosen.text());if(!root.isConnected)return;await restoreArchive(decoded.archive);data=undefined;prof=decoded.archive.profile;try{sessionStorage.removeItem('setupEmail');sessionStorage.removeItem('setupProfessional')}catch{}showHome(prof);alert('Ripristino completato. Profilo e archivio recuperati.')}catch(e){message('Ripristino non riuscito: '+e.message,true);restore.disabled=false}finally{busy=false;saving=false;file.disabled=false;inspect.disabled=false;if(create)create.disabled=false}};
  }catch(e){message(e.message+' Nessun dato è stato modificato.',true)}finally{busy=false;inspect.disabled=false;file.disabled=false;if(create)create.disabled=false}};
}
function backupControls(setup){return `<div id="backupControls">${setup?'':`<div class="panel"><h2>Crea una copia</h2><p>Ultima esportazione avviata: <strong id="lastBackup">…</strong></p><p class="note">Una copia contiene profilo, pazienti, fatture, agenda, storico sedute e impostazioni fiscali. Contiene i dati per rigenerare i PDF, non copie separate dei PDF.</p><button class="btn primary wide" id="createBackup">Crea backup .physio</button></div>`}<div class="panel"><h2>Recupera una copia</h2><label for="backupFile">File di backup .physio</label><input id="backupFile" class="file-input" type="file" accept=".physio,application/octet-stream,application/json"><button class="btn secondary wide" id="inspectBackup">Verifica file</button><div id="restoreReview"></div></div><p class="warning-text">Versione di prova: il file NON è cifrato. Non esportare dati reali dei pazienti né condividerlo via email.</p><p role="status" aria-live="polite" id="backupStatus" class="note"></p></div>`}

// Generazione PDF locale: PDF 1.4, font standard Helvetica, senza librerie.
// Testo italiano/occidentale WinAnsi; per caratteri non rappresentabili, usare stampa del browser.
const winExtra=new Map([['€',128],['‚',130],['ƒ',131],['„',132],['…',133],['†',134],['‡',135],['ˆ',136],['‰',137],['Š',138],['‹',139],['Œ',140],['Ž',142],['‘',145],['’',146],['“',147],['”',148],['•',149],['–',150],['—',151],['˜',152],['™',153],['š',154],['›',155],['œ',156],['ž',158],['Ÿ',159]]);
function pdfString(text){let out='';for(const ch of String(text??'').normalize('NFC')){const cp=ch.codePointAt(0);let b=winExtra.get(ch)??cp;if(ch==='\t')b=32;if(b<32||b>255||b>=127&&b<=159&&!winExtra.has(ch))throw new Error('Il testo contiene caratteri non supportati dal PDF rapido. Usa Stampa / Salva PDF.');out+=b>126||b===40||b===41||b===92?'\\'+b.toString(8).padStart(3,'0'):String.fromCharCode(b)}return '('+out+')'}
function wrapPdf(text,max=51){const lines=[];for(const paragraph of String(text??'').normalize('NFC').replace(/\r\n?/g,'\n').replace(/\t/g,' ').split('\n')){let remaining=Array.from(paragraph);if(!remaining.length){lines.push('');continue}while(remaining.length>max){let cut=max;for(let i=max;i>0;i--)if(remaining[i]===' '){cut=i;break}lines.push(remaining.slice(0,cut).join('').trimEnd());remaining=remaining.slice(cut);while(remaining[0]===' ')remaining.shift()}lines.push(remaining.join(''))}return lines}
function invoicePdf(i,p,professional){
  let pages=[],commands=[],y=780;
  function newPage(){if(commands.length)pages.push(commands.join('\n'));commands=[];y=780;commands.push('0.08 0.17 0.23 rg');commands.push(`BT /F2 12 Tf 42 808 Td ${pdfString('PhysioFlow - Documento di prova')} Tj ET`);commands.push(`BT /F1 9 Tf 450 808 Td ${pdfString('Pagina '+(pages.length+1))} Tj ET`)}
  function ensure(h){if(y-h<50)newPage()}
  function line(text,size=10,bold=false){ensure(size+6);commands.push(`0.08 0.25 0.18 rg BT /${bold?'F2':'F1'} ${size} Tf 42 ${y} Td ${pdfString(text)} Tj ET`);y-=size+6}
  function block(text,size=10,bold=false){for(const l of wrapPdf(text,size>12?34:51))line(l,size,bold)}
  function space(n=8){y-=n}
  function band(text){for(const l of wrapPdf(text,46)){ensure(34);commands.push(`0.66 0.90 0.36 rg 42 ${y-16} 511 29 re f`);commands.push(`0.09 0.29 0.20 rg BT /F2 11 Tf 52 ${y-4} Td ${pdfString(l)} Tj ET`);y-=37}}
  newPage();block(professional.fullName,17,true);block([professional.address,[professional.zip,professional.city,professional.province].filter(Boolean).join(' ')].filter(Boolean).join('\n'));block('P. IVA '+(professional.vat||'')+' - CF '+(professional.taxCode||''));if(professional.albo)block('Iscrizione albo n. '+professional.albo);space();band('BOZZA '+i.number+' - '+i.date);space();line('Destinatario',12,true);block(p.name||'Paziente archiviato');if(p.cf)block('CF '+p.cf);block([p.address,[p.zip,p.city].filter(Boolean).join(' ')].filter(Boolean).join('\n'));space();line('Prestazione',12,true);block(i.description||'Prestazione fisioterapica');space();block('Prestazioni: '+money(i.base??i.amount));if(i.riv)block('Rivalsa INPS 4%: '+money(i.levy));if(i.bol)block('Bollo addebitato: '+money(i.stamp));space();band('TOTALE: '+money(i.amount));space();block('Bozza non fiscale: verificare IVA, bollo e adempimenti.');if(commands.length)pages.push(commands.join('\n'));
  const objects=[null,'<< /Type /Catalog /Pages 2 0 R >>',null,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];const kids=[];
  for(const stream of pages){const pn=objects.length,cn=pn+1;kids.push(pn+' 0 R');objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cn} 0 R >>`);objects.push(`<< /Length ${stream.length+1} >>\nstream\n${stream}\nendstream`)}objects[2]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`;
  let body='%PDF-1.4\n',offsets=[0];for(let n=1;n<objects.length;n++){offsets.push(body.length);body+=`${n} 0 obj\n${objects[n]}\nendobj\n`}const xref=body.length;body+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([body],{type:'application/pdf'});
}
function invoiceFilename(i){return 'Fattura_'+String(i.number).replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,70)+'.pdf'}
function invoiceActions(i){return `<div class="panel email-panel"><h3>Copia PDF per il tuo archivio</h3><p class="note">Destinatario da selezionare nella tua app di posta:</p><strong class="email-address">${E(prof.email||'Email non configurata')}</strong><button class="btn secondary wide" id="copyEmail">Copia indirizzo email</button><button class="btn primary wide" id="sharePdf">Condividi PDF via email</button><p class="note">Seleziona Gmail o la tua app di posta, inserisci l’indirizzo indicato e conferma l’invio. PhysioFlow non può inviare email in autonomia né verificarne la consegna.</p><button class="btn secondary wide" id="downloadPdf">Scarica PDF</button><button class="btn secondary wide" id="openEmail">Apri email (allega il PDF scaricato)</button><p class="warning-text">Solo dati dimostrativi: l’email ordinaria non garantisce la riservatezza dei documenti.</p><p id="pdfStatus" role="status" class="note"></p></div><button class="btn secondary wide" id="print">Stampa / Salva PDF</button>`}
function invoiceSaved(i){page('Fattura salvata',`<div class="panel"><strong>Documento ${E(i.number)}</strong>${row('Paziente',pname(i.patient))}${row('Totale',money(i.amount))}<p class="note">Bozza salvata sul dispositivo. Ora puoi archiviarne una copia.</p></div><div class="invoice-actions">${invoiceActions(i)}</div><button class="btn secondary wide" id="viewSaved">Anteprima</button><button class="back-home" id="allInvoices">← Fatture</button>`);bindInvoiceActions(i,false);document.querySelector('#viewSaved').onclick=()=>preview(i);document.querySelector('#allInvoices').onclick=invoices}
function bindInvoiceActions(i,previewMode=true){
  const status=document.querySelector('#pdfStatus');const msg=(s,error=false)=>{status.textContent=s;status.className=error?'error':'note'};
  const file=()=>invoicePdf(i,patient(i.patient)||{},prof);
  const printButton=document.querySelector('#print');if(!previewMode)printButton.textContent='Apri anteprima per la stampa';printButton.onclick=()=>{if(previewMode)window.print();else preview(i)};
  document.querySelector('#copyEmail').onclick=async()=>{try{if(!prof.email)throw new Error('Inserisci l’email nel profilo.');await navigator.clipboard.writeText(prof.email);msg('Indirizzo copiato.')}catch(e){msg('Copia manualmente l’indirizzo mostrato.',true)}};
  document.querySelector('#downloadPdf').onclick=()=>{try{downloadBlob(file(),invoiceFilename(i));msg('Download avviato. Controlla la cartella Download.')}catch(e){msg(e.message,true)}};
  document.querySelector('#openEmail').onclick=()=>{if(!prof.email)return msg('Inserisci l’email nel profilo.',true);location.href='mailto:'+encodeURIComponent(prof.email).replace(/%40/g,'@')+'?subject='+encodeURIComponent('PhysioFlow | Fattura '+i.number)+'&body='+encodeURIComponent('Copia per archivio. Allega il PDF salvato da PhysioFlow.');msg('Se l’app di posta si apre, allega il PDF scaricato e conferma l’invio.')};
  document.querySelector('#sharePdf').onclick=async()=>{try{if(!prof.email)throw new Error('Inserisci l’email nel profilo.');const f=new File([file()],invoiceFilename(i),{type:'application/pdf'});if(typeof navigator.share!=='function'||typeof navigator.canShare!=='function'||!navigator.canShare({files:[f]})){downloadBlob(f,f.name);return msg('Condivisione diretta non disponibile. Download avviato: apri l’email e allega il PDF.')}await navigator.share({files:[f],title:'PhysioFlow | Fattura '+i.number});msg('Condivisione richiesta. Controlla nella tua app di posta che il messaggio sia stato inviato.')}catch(e){if(e.name==='AbortError')msg('Condivisione annullata. Nessun invio confermato.');else msg((e.message||'Condivisione non riuscita.')+' Puoi usare Scarica PDF e Apri email.',true)}};
}

start();
