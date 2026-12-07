GESTIONALE FISIOTERAPISTA – VERSIONE 0.1

CONTENUTO
- Configurazione iniziale in tre passaggi: email, dati professionali, regime fiscale.
- Salvataggio locale dei dati con IndexedDB.
- Riapertura direttamente sulla Home dopo la configurazione.
- Service worker per la cache offline.
- Interfaccia responsive per smartphone.

IMPORTANTE
Questa è una prima base funzionante per verificare il flusso iniziale.
Le sezioni Pazienti, Fatture, PDF, pagamenti e Salvadanaio fiscale non sono ancora implementate.
I dati non sono ancora cifrati e non c'è autenticazione con password.
Non utilizzare ancora questa versione per archiviare dati reali di pazienti.

COME PROVARLA
1. Estrai lo ZIP sul computer.
2. Pubblica il contenuto su un hosting statico HTTPS oppure avvia un server locale di sviluppo.
   Per esempio, con Python installato: python -m http.server 8000
3. Apri http://localhost:8000 con Chrome.
4. Completa i tre passaggi.
5. Ricaricando la pagina, dovresti ritrovarti direttamente nella Home.

INSTALLAZIONE ANDROID
Per installarla come PWA serve un indirizzo HTTPS (localhost è un'eccezione per i test).
Apri il sito con Chrome Android, menu ⋮, quindi "Installa app" o "Aggiungi a schermata Home".

RESET DELLA DEMO
Per ripetere la configurazione, cancella i dati del sito dal browser (Impostazioni sito > Memoria > Cancella dati).
Questo elimina il profilo locale salvato.
