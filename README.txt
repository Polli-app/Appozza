PHYSIOFLOW - Gestionale personale per fisioterapista

Modifiche della versione 3:
- verde dei riquadri fattura più brillante: #BFE8C5, con testo verde scuro;
- schede Pazienti, Fatture, Salvadanaio fiscale e Riepiloghi ora sono veri pulsanti;
- cliccando una scheda si apre la relativa schermata introduttiva, con pulsante per tornare alla Home;
- le funzioni interne delle quattro sezioni non sono ancora implementate;
- aggiornata la cache del service worker per distribuire la nuova versione.

ATTENZIONE:
Nel progetto attuale non esiste ancora il generatore PDF né il layout completo della fattura.
Le classi CSS invoice-meta-box e invoice-total-box definiscono il colore desiderato per i
due riquadri quando verrà aggiunto il modello PDF.

Aggiornamento:
1. Estrai lo ZIP.
2. Sostituisci i file del repository GitHub con quelli contenuti nella cartella physioflow_v2.
3. Attendi GitHub Pages.
4. Chiudi completamente la PWA e riaprila. Se non aggiorna, ricarica il sito da Chrome.

I dati sono conservati localmente sul dispositivo. Non inserire dati reali dei pazienti
finché non saranno implementati adeguati controlli di sicurezza, backup e protezione.
