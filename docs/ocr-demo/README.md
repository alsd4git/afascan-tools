# Walkthrough OCR con dati sintetici

Questa demo usa un referto creato apposta per la documentazione. Valori, profilo, data e identificativo sono inventati e non provengono da misurazioni reali. Il campione non è un documento medico e non offre indicazioni sanitarie.

## 1. Importa il campione

Dalla schermata **Importa**, scegli [il PNG sintetico](Screenshot_20261224-143017.png). La sorgente SVG è inclusa come [file modificabile](synthetic-report.svg). Su macOS puoi rigenerare il PNG con:

```sh
sips -s format png docs/ocr-demo/synthetic-report.svg \
  --out docs/ocr-demo/Screenshot_20261224-143017.png
```

La web app non invia l'immagine a un server. La foto è disponibile nel browser soltanto durante la verifica. L'hash e l'OCR vengono elaborati localmente.

![Schermata Importa dell'app locale](captures/import.jpg)

## 2. Attendi l'OCR e controlla ogni valore

La modalità Automatica ha usato il fallback Tesseract perché il campione sintetico non corrisponde al formato riconosciuto da PaddleOCR. L'OCR ha letto data, identificativo, profilo, peso e alcune misure. Non ha trovato tutti i campi e ha restituito un valore BMI mancante. L'etichetta del motore usato appare nel modulo.

![Revisione OCR del campione con correzione manuale del BMI](captures/review-edited.jpg)

Per la demo, ho inserito manualmente il BMI sintetico `24.3` leggendo il valore nel campione a sinistra. Gli altri dati mancanti restano vuoti. Il salvataggio segnala **revisione ancora consigliata**, come previsto finché alcuni campi, in particolare la composizione segmentale, non sono disponibili. Non interpretare il risultato come analisi clinica. L'estrazione segmentale rimane tracciata separatamente nella [issue #4](https://github.com/alsd4git/afascan-tools/issues/4).

## 3. Consulta il dashboard ed esporta

Dopo il salvataggio, **Dashboard** mostra il singolo record e i campi riconosciuti. **Dati** permette di scaricare JSON, CSV e backup completo.

![Dashboard con il record sintetico salvato](captures/dashboard.jpg)

![Comandi di esportazione e informazioni di archiviazione](captures/data.jpg)

Le esportazioni di esempio sono quelle generate dalla web app durante questa prova:

- [measurements.json](exports/measurements.json) contiene il record normalizzato;
- [measurements.csv](exports/measurements.csv) contiene una riga di dati;
- [afascan-backup.json](exports/afascan-backup.json) include anche testo OCR e correzioni.

Il backup contiene la correzione BMI e il testo OCR grezzo, ma nessun payload dell'immagine. Gli screenshot e gli altri file immagine non sono archiviati in IndexedDB. I record, l'OCR grezzo, le correzioni e i metadati per deduplicazione sono invece locali. L'archivio del browser non è un backup: esporta e conserva una copia separata.

## Ricreare la prova

Dalla radice del repository avvia la web app con le [istruzioni di sviluppo](../../README.md#sviluppo-e-verifiche), poi carica il PNG sintetico e ripeti la correzione descritta sopra. Il risultato dipende dalla versione del motore OCR disponibile nel browser, quindi verifica ogni campo prima del salvataggio. I file in `exports/` documentano l'esito della sessione registrata e non sostituiscono la verifica manuale.
