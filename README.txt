PHYSIOFLOW - Gestionale personale per fisioterapista

Correzione principale: dopo il salvataggio, il codice chiamava showHome() senza passare il profilo. La Home leggeva quindi proprietà di un valore non definito e l'errore veniva mostrato erroneamente come problema di salvataggio. Ora il profilo viene riletto dal database e passato correttamente alla Home.

Altre modifiche: gestione più chiara degli errori IndexedDB, chiusura delle connessioni al database, mantenimento dei dati inseriti in caso di errori di validazione, ripristino dei dati tornando indietro e restyling blu notte + lime. Aggiornata anche la versione della cache del service worker.

NOTA FATTURA: in questo ZIP non è ancora presente una schermata di fatturazione né un modello PDF. Sono state predisposte le classi CSS invoice-meta-box e invoice-total-box con fondo verde salvia (#DCE8D9) e testo verde bosco (#244C3B), ma non esistono ancora i riquadri grafici da modificare.

AGGIORNAMENTO GITHUB: estrai lo ZIP e sostituisci nel repository i file omonimi mantenendo le cartelle. Poi attendi GitHub Pages. Su Android chiudi completamente la PWA e riaprila; se necessario apri il sito da Chrome e ricarica.

I dati restano sul dispositivo. Non inserire dati reali dei pazienti finché non saranno implementati adeguati controlli di sicurezza, backup e protezione dei dati.
