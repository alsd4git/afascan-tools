# AfaScan tools

[![CI](https://github.com/alsd4git/afascan-tools/actions/workflows/ci.yml/badge.svg)](https://github.com/alsd4git/afascan-tools/actions/workflows/ci.yml)
[![Web app](https://github.com/alsd4git/afascan-tools/actions/workflows/web.yml/badge.svg)](https://github.com/alsd4git/afascan-tools/actions/workflows/web.yml)
[![Licenza: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)](LICENSE)

Strumenti local-first per trasformare gli screenshot dei referti AfaScan in dati strutturati, esportazioni tabellari e una dashboard storica.

Sono disponibili due modalità:

- **Web app**: nessuna installazione, OCR direttamente nel browser e archivio locale in IndexedDB;
- **CLI**: Python + Tesseract locale, con JSON/CSV e dashboard HTML autosufficiente.

Il progetto organizza le misure riportate dallo strumento e non fornisce interpretazioni o indicazioni mediche.

![Preview della dashboard AfaScan con dati sintetici](docs/dashboard-preview.jpg)

Segui il [walkthrough OCR con un referto interamente sintetico](docs/ocr-demo/README.md) per riprodurre importazione, revisione, correzione manuale ed esportazione.

## Web app

[Apri la web app](https://alsd4git.github.io/afascan-tools/). Non serve installare il CLI.

Puoi trascinare, selezionare o incollare uno o più screenshot. Il browser calcola un hash SHA-256 locale, esegue OCR sul dispositivo, estrae lo stesso schema usato dal CLI, mostra i dati per la revisione e salva localmente il risultato.

- **Automatica** usa PP-OCRv6 Tiny sui ritagli dei referti standard. In revisione puoi ricontrollare con Small. Completa i campi vuoti non modificati e segnala le differenze senza sovrascrivere valori.
- **Alta precisione** usa direttamente PP-OCRv6 Small, senza caricare Tiny.
- **Leggera** usa Tesseract.js. È anche il fallback se il formato non è riconosciuto o PaddleOCR non è disponibile.

Il modello scelto (Tiny circa 4,5 MB, Small circa 21 MB) e ONNX Runtime Web (circa 14 MB non compressi) sono caricati su richiesta. Il browser può riutilizzare la cache HTTP. Verifica sempre i risultati, soprattutto con immagini ridimensionate o compresse. Il CLI continua a usare Tesseract.

### Privacy e persistenza

Gli screenshot originali **non vengono salvati** e non vengono inviati a un backend. Worker, modelli PaddleOCR, core WASM e dati lingua di Tesseract sono copiati nella build e serviti dalla stessa GitHub Page.

IndexedDB conserva soltanto:

- record normalizzato corrente;
- testo OCR grezzo, quando disponibile;
- correzioni/override;
- hash SHA-256 e metadati tecnici necessari a deduplicazione e migrazioni.

La memoria del browser non è un backup. Dalla sezione **Import / Export** puoi scaricare `measurements.json`, `measurements.csv` o `afascan-backup.json`; il backup completo include OCR e override ma mai gli screenshot.

Le preview dei branch usano namespace IndexedDB separati dalla versione canonica, così i dati di test non vengono mescolati con l'archivio principale.

## CLI — avvio rapido

Sono necessari [uv](https://docs.astral.sh/uv/) e [Tesseract OCR](https://github.com/tesseract-ocr/tesseract).

Per partire dal sorgente:

```bash
git clone https://github.com/alsd4git/afascan-tools.git
cd afascan-tools
uv sync --locked
```

Copia i PNG nella cartella `screenshots/`, preferibilmente con nomi come `Screenshot_YYYYMMDD-HHMMSS.png`, poi esegui:

```bash
uv run parse_scans.py
```

Alla prima esecuzione vengono importati gli screenshot presenti; nelle esecuzioni successive vengono processati solo quelli nuovi.

Apri poi `dashboard.html` direttamente nel browser. Non è necessario avviare un server web: la dashboard è un file HTML statico autosufficiente.

### Comandi CLI

| Comando | Uso |
| --- | --- |
| `uv run parse_scans.py` | Importa i nuovi screenshot ed esegue OCR solo quando serve. |
| `uv run parse_scans.py --no-ocr` | Rigenera JSON, CSV e dashboard senza eseguire Tesseract. |
| `uv run parse_scans.py --force-ocr` | Riesegue intenzionalmente l'OCR su tutti gli screenshot presenti. |
| `uv run parse_scans.py --help` | Mostra le opzioni disponibili. |

`--no-ocr` e `--force-ocr` sono alternativi.

### Correzioni OCR nel CLI

`data/measurements.json` è un output generato: non modificarlo direttamente. Inserisci invece le correzioni in `data/overrides.json`, usando il nome dello screenshot come chiave, poi rilancia il parser.

```json
{
  "Screenshot_20260101-120000.png": {
    "weight_kg": 80.4,
    "body_fat_percent": 21.7
  }
}
```

## Dashboard condivisa

`dashboard.template.html` rimane la sorgente della dashboard per entrambe le modalità:

- il CLI incorpora il JSON nel template e genera `dashboard.html`;
- la web app importa lo stesso template e gli passa i record conservati in IndexedDB.

Questo evita di mantenere due renderer indipendenti.

## Sviluppo e verifiche

### Python / CLI

```bash
uv sync --locked --dev
uv run ruff format --check .
uv run ruff check .
uv run pytest -q
uv run python -m compileall -q parse_scans.py tests
```

### Web app

```bash
cd web
npm ci
npm run typecheck
npm test
npm run dev
```

Dev, test e build preparano gli asset in `web/public/ocr/` (non versionata). Al primo avvio dopo `npm ci` servono circa 25 MB da Hugging Face per [Tiny](https://huggingface.co/PaddlePaddle/PP-OCRv6_tiny_rec_onnx) e [Small](https://huggingface.co/PaddlePaddle/PP-OCRv6_small_rec_onnx). Lo script verifica gli SHA-256 prima di usare i file. Per lavorare offline dopo l’installazione si possono predisporre `tiny.onnx` e `small.onnx` in `web/node_modules/.cache/paddle/`.

Durante la revisione l’app mostra lo screenshot originale a fianco dei campi; puoi aprirlo in una finestra ingrandita e usare i comandi di zoom. Sugli screenshot AfaScan con bande nere esterne, il passaggio OCR prova a ritagliare automaticamente solo l’area del referto; se il rilevamento non è abbastanza netto usa l’immagine originale.

Le fixture in `tests/fixtures/` sono condivise tra Python e TypeScript e mantengono allineato il comportamento dei due parser.

## GitHub Pages e preview dei branch

Il workflow `.github/workflows/web.yml` valida build e test sulle PR. Un push su un branch del repository pubblica inoltre una preview stabile sotto una directory derivata dal nome del branch, ad esempio:

```text
feat/web-app
→ https://alsd4git.github.io/afascan-tools/feat-web-app/
```

`main` aggiorna anche la root canonica `/afascan-tools/`. Il workflow conserva le build dei branch in uno stato `gh-pages` interno e pubblica il risultato tramite **GitHub Actions Pages**; le PR provenienti da fork non ricevono permessi di pubblicazione.

Per pubblicare un fork, configura **Settings → Pages → Source → GitHub Actions** e adatta gli URL al tuo account.

## Struttura

```text
parse_scans.py              # importazione OCR CLI e generazione output
dashboard.template.html     # dashboard condivisa CLI/web
web/                        # web app TypeScript + Vite + PaddleOCR + Tesseract.js
docs/dashboard-preview.jpg  # preview con dati sintetici
screenshots/                # screenshot originali (locale)
data/                       # OCR, measurements e override locali
tests/                      # test e fixture condivise
```

I dati personali e gli artefatti generati dal CLI sono esclusi dal repository tramite `.gitignore`.

## Licenza

Distribuito con licenza [MIT](LICENSE).
