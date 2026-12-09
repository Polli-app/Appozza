PHYSIOFLOW V9 — Gestionale personale, prototipo locale

AGGIORNAMENTO DA V8
1. Estrai lo ZIP. Carica i file (non la cartella contenitore) nello stesso repository GitHub Pages, sostituendo app.js, style.css, service-worker.js, index.html, manifest.json e gli asset omonimi.
2. Mantieni lo stesso dominio e percorso della PWA. Non cancellare i dati del sito, non disinstallare l'app. Il nome, la versione e la struttura del database IndexedDB e l'identificativo PWA sono invariati.
3. Dopo la pubblicazione, apri, chiudi e riapri la PWA. Controlla “Versione 9” in Home. Il Service Worker mantiene la correzione V8 per manifesto e icone.

NOVITÀ
- OGGI: agenda della data locale, sedute effettuate, valore delle sedute, incassi effettivamente registrati, sedute da fatturare e fatture non incassate. Le tariffe mancanti sono segnalate.
- Dopo il salvataggio della fattura (bozza): PDF generato localmente senza librerie esterne, condivisibile con il menu Android se il browser supporta la condivisione di file. Seleziona la tua app email, inserisci l'indirizzo del profilo mostrato e conferma l'invio. In alternativa scarica il PDF e usa “Apri email” per aprire un messaggio con destinatario e oggetto precompilati, allegando manualmente il PDF. Nessun invio automatico, server di posta o conferma di consegna. Per caratteri non supportati dal PDF rapido usa l'anteprima e Stampa / Salva PDF.
- Area personale > Backup e ripristino: esportazione .physio di profilo e registro completo (pazienti, fatture, appuntamenti, sedute e impostazioni fiscali). Conserva i dati per rigenerare i PDF, non i singoli PDF già prodotti. Il formato è JSON con SHA-256 per rilevare errori accidentali. NON è cifrato, firmato o autenticato. Limite 50 MB.
- Ripristino: verifica formato, checksum e struttura; mostra i conteggi e chiede conferma prima di sostituire i record profile/work in una sola transazione IndexedDB. Non unisce archivi. Prima salva e verifica una copia dei dati attuali e chiudi le altre schede/installazioni che accedono allo stesso archivio. Dalla prima configurazione puoi scegliere “Ho già un backup PhysioFlow”.
- Promemoria in Home se sono passati almeno sette giorni dall'ultima esportazione (o se non ne hai mai avviata una). Il browser non può verificare il completamento del download: accertati che il file esista e sia leggibile.

PRIMO COLLAUDO CONSIGLIATO (SOLO DATI FITTIZI)
Crea una copia .physio, verifica il file nella cartella Download, poi installa su un secondo dispositivo e prova il ripristino dalla configurazione iniziale. Confronta profilo, pazienti, fatture, agenda, storico e impostazioni. Non cancellare l'installazione originale finché il ripristino non è stato verificato.

LIMITI
Backup non cifrato e PDF contenenti dati personali: usare esclusivamente dati di prova; non inviare documenti reali via email ordinaria. Il registro e i PDF restano bozze amministrative, non fatture fiscalmente validate; nessuna integrazione TS/SDI. Nessuna nuova libreria esterna; accesso selettivo al DB e misurazione RAM rinviati. Il PDF è una rappresentazione generata dai dati correnti, non un archivio immutabile.

COLLAUDO SVOLTO
Sintassi JS, manifesto, riferimenti asset, ZIP; 19 test logici (alcuni con database simulato); 10 percorsi di interfaccia su Chromium con database simulato, compresi download PDF/backup e ripristino iniziale; verifica dei PDF con un lettore PDF e rendering. Il server locale è bloccato dall'ambiente di test, quindi il collaudo di IndexedDB reale, aggiornamento PWA offline e invio via email Android non è stato completato. Verificare su smartphone prima dell'uso operativo.
