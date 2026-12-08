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
  app.innerHTML = `<header class="topbar"><div class="brand">GESTIONALE</div><div class="pill">${step ? "CONFIGURAZIONE" : "AREA PERSONALE"}</div></header>${progress}${content}<div class="footer">Gestionale personale · dati salvati su questo dispositivo</div>`;
}
function showStep1(error="") {
  shell(`<p class="eyebrow">Passaggio 1 di 3</p><h1>Benvenuto</h1><p class="lead">Iniziamo con il tuo indirizzo email. In futuro potremo utilizzarlo per aggiungere l'accesso con password e il recupero dell'account.</p>
    <form id="step1" class="form-card">
      <div class="field"><label for="email">Indirizzo email</label><input id="email" name="email" type="email" autocomplete="email" placeholder="nome@email.it" required></div>
      ${error?`<div class="error">${escapeHTML(error)}</div>`:""}
      <div class="actions"><button class="btn primary" type="submit">Continua</button></div>
      <p class="note">Per ora l'email viene salvata solo nel profilo locale: non viene creato un account online.</p>
    </form>`,1);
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
  const name = escapeHTML(profile.fullName || "Professionista");
  const regime = profile.regime === "forfettario" ? "Forfettario" : "Ordinario";
  shell(`<section class="home-head"><p class="eyebrow">La tua attività</p><h1>Ciao, ${name.split(" ")[0]}</h1><p class="lead">Il tuo gestionale è pronto. Da qui potrai amministrare la tua attività professionale.</p></section>
    <section class="home-grid" aria-label="Sezioni del gestionale">
      <button class="tile" type="button" data-section="Pazienti"><span class="ico" aria-hidden="true">♙</span><strong>Pazienti</strong><small>Anagrafica pazienti</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
      <button class="tile" type="button" data-section="Fatture"><span class="ico" aria-hidden="true">▤</span><strong>Fatture</strong><small>Crea e consulta</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
      <button class="tile" type="button" data-section="Salvadanaio fiscale"><span class="ico" aria-hidden="true">◉</span><strong>Salvadanaio fiscale</strong><small>Stime e accantonamenti</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
      <button class="tile" type="button" data-section="Riepiloghi"><span class="ico" aria-hidden="true">▥</span><strong>Riepiloghi</strong><small>Incassi e pagamenti</small><span class="tile-arrow" aria-hidden="true">↗</span></button>
    </section>
    <h2 class="section-title">Profilo professionale</h2>
    <section class="panel">
      ${row("Email", profile.email)}
      ${row("Partita IVA", profile.vat)}
      ${row("Codice fiscale", profile.taxCode)}
      ${row("Indirizzo", [profile.address, profile.zip, profile.city, profile.province].filter(Boolean).join(" · "))}
      ${row("Regime fiscale", regime)}
    </section>
    <p class="note">Le sezioni sono già raggiungibili dal menu; le funzioni interne verranno attivate progressivamente.</p>`);
  document.querySelectorAll("[data-section]").forEach(button => {
    button.addEventListener("click", () => showSection(button.dataset.section));
  });
}
function showSection(section) {
  const descriptions = {
    "Pazienti": "Qui verrà inserita l'anagrafica dei pazienti, con i dati necessari per compilare rapidamente le fatture.",
    "Fatture": "Qui potrai creare le fatture, generare il PDF, archiviarle e registrare i pagamenti.",
    "Salvadanaio fiscale": "Qui troverai la stima degli accantonamenti fiscali e contributivi e il netto indicativo.",
    "Riepiloghi": "Qui saranno disponibili i riepiloghi mensili e annuali di fatture, incassi e pagamenti."
  };
  shell(`<button class="back-home" id="back-home" type="button">← Torna alla Home</button>
    <section class="section-screen">
      <span class="section-screen-icon" aria-hidden="true">✳</span>
      <p class="eyebrow">PHYSIO MANAGEMENT</p>
      <h1>${escapeHTML(section)}</h1>
      <p class="lead">${escapeHTML(descriptions[section] || "Sezione del gestionale.")}</p>
      <div class="coming-soon"><strong>Sezione in preparazione</strong><span>Il collegamento funziona, ma gli strumenti di questa sezione non sono ancora stati implementati.</span></div>
    </section>`);
  document.getElementById("back-home").addEventListener("click", async () => {
    try { showHome(await readProfile()); } catch (e) { showStep1("Non riesco a recuperare il profilo salvato."); }
  });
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
start();
