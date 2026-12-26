# Dallo screenshot alla dashboard con dati sintetici

Questa demo usa un referto creato apposta per la documentazione. Valori, profilo, data e identificativo sono inventati e non provengono da misurazioni reali. Il campione non è un documento medico e non offre indicazioni sanitarie.

## 1. Importa il campione

Scarica [il PNG sintetico](Screenshot_20261224-143017.png). Apri la [web app](https://alsd4git.github.io/afascan-tools/) in un profilo del browser separato per tenere la demo fuori dal tuo archivio. In **Importa**, lascia la modalità **Automatica** e premi **Scegli screenshot**. Puoi anche trascinare o incollare il campione.

Per rigenerare il PNG dal [file SVG modificabile](synthetic-report.svg) su macOS, esegui questo comando dalla radice del repository.

```sh
sips -s format png docs/ocr-demo/synthetic-report.svg \
  --out docs/ocr-demo/Screenshot_20261224-143017.png
```

La web app non invia l'immagine a un server. La foto è disponibile nel browser soltanto durante la verifica. L'hash e l'OCR vengono elaborati localmente.

![Schermata Importa dell'app locale](captures/import.jpg)

## 2. Attendi l'OCR e controlla ogni valore

Durante il primo utilizzo il browser scarica i modelli. La barra di avanzamento indica quale motore sta elaborando il file.

![Elaborazione locale del PNG con la barra di avanzamento di PaddleOCR Tiny](captures/ocr-progress.jpg)

In questa prova la modalità **Automatica** è passata a Tesseract. L'OCR ha letto data, identificativo, profilo, peso e alcune misure. Non ha trovato tutti i campi e ha lasciato vuoto il BMI. L'etichetta del motore usato appare nel modulo.

![Revisione OCR del campione con correzione manuale del BMI](captures/review-edited.jpg)

Per la demo, ho inserito manualmente il BMI sintetico `24.3` leggendo il valore nel campione a sinistra. Gli altri dati mancanti restano vuoti. Il salvataggio segnala **revisione ancora consigliata**, come previsto finché alcuni campi, in particolare la composizione segmentale, non sono disponibili. Non interpretare il risultato come analisi clinica. L'estrazione segmentale rimane tracciata separatamente nella [issue #4](https://github.com/alsd4git/afascan-tools/issues/4).

## 3. Salva e verifica il risultato

Salva il referto e ricarica la pagina. In **Referti** ritrovi il record con la correzione, mentre lo screenshot originale non è più disponibile. Apri **Dashboard** per vedere il risultato.

![Dashboard con il record sintetico salvato](captures/dashboard.jpg)

## 4. Esporta da **Dati**

![Comandi di esportazione e informazioni di archiviazione](captures/data.jpg)

La web app ha generato tre file durante la prova.

- [measurements.json](exports/measurements.json) contiene il record normalizzato.
- [measurements.csv](exports/measurements.csv) contiene una riga di dati.
- [afascan-backup.json](exports/afascan-backup.json) include anche testo OCR e correzioni.

Il backup contiene la correzione BMI e il testo OCR grezzo, ma nessun payload dell'immagine. Gli screenshot e gli altri file immagine non sono archiviati in IndexedDB. I record, l'OCR grezzo, le correzioni e i metadati per deduplicazione sono invece locali. Se cancelli i dati del browser puoi perdere l’archivio. Conserva una copia del backup completo fuori dal browser.

## Ricreare la prova

Dalla radice del repository avvia la web app con le [istruzioni di sviluppo](../../README.md#sviluppo-e-verifiche), poi carica il PNG sintetico e ripeti la correzione descritta sopra. Il risultato dipende dalla versione del motore OCR disponibile nel browser, quindi verifica ogni campo prima del salvataggio. I file in `exports/` documentano l'esito della sessione registrata e non sostituiscono la verifica manuale.
