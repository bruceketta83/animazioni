# 📚 Lezioni

Lezioni per la scuola media, divise per materia: video, film, laboratori interattivi, quiz e flashcard.
https://bruceketta83.github.io/animazioni/

Il repo si chiama ancora `animazioni`, così gli indirizzi già condivisi restano validi. Sulle pagine il nome è «Lezioni».

## Come è fatta

- **`lezioni.json`** è l'elenco di tutto: le materie (nome, icona, colore) e le lezioni. Da questo file si creano le sezioni per materia, le schede e i riquadri della pagina iniziale del sito.
- **Una cartella per lezione** (`atomo/`, `legami/`, …) con la pagina, il video e, se ci sono, `quiz.json` e `flashcard.json`.
- **`quiz/`** e **`flashcard/`**: un solo motore per tutti i quiz e uno per tutte le flashcard. Si aprono con `quiz/?lezione=atomo` e `flashcard/?lezione=atomo`.
- **`comune/`**: stile e programmi comuni (`elenco.js` crea la pagina delle lezioni, `lezione.js` aggiunge sotto il video i riquadri «Dopo il video»).

| Lezione | Materia | Cartella | Tipo | Durata |
| :--- | :--- | :--- | :--- | :--- |
| L'Europa, penisola di penisole (in inglese) | Geografia | [`europa/`](europa/) | video | 2:00 |
| Gli insiemi | Aritmetica | [`insiemi/`](insiemi/) | schema | – |
| Le proprietà delle operazioni | Aritmetica | [`proprieta-operazioni/`](proprieta-operazioni/) | schema | – |
| Le proprietà delle potenze | Aritmetica | [`potenze/`](potenze/) | schema | – |
| MCD e mcm | Aritmetica | [`mcd-mcm/`](mcd-mcm/) | schema | – |
| I segmenti | Geometria | [`segmenti/`](segmenti/) | schema | – |
| Gli angoli | Geometria | [`angoli/`](angoli/) | schema | – |
| Addizione e sottrazione di angoli | Geometria | [`operazioni-angoli/`](operazioni-angoli/) | schema | – |
| I triangoli | Geometria | [`triangoli/`](triangoli/) | video | 1:30 |
| I quadrilateri | Geometria | [`quadrilateri/`](quadrilateri/) | film (2 film) + PDF | 0:46 + 1:24 |
| Viaggio dentro la materia: l'atomo | Scienze | [`atomo/`](atomo/) | video | 1:46 |
| Atomi e legami chimici | Scienze | [`legami/`](legami/) | video | 3:00 |
| La regola dell'ottetto | Scienze | [`ottetto/`](ottetto/) | interattivo | – |
| I verbi irregolari al presente | Spagnolo | [`verbi-spagnolo/`](verbi-spagnolo/) | interattivo + schema PDF | – |

## Come aggiungere una lezione

1. Crea la cartella con un nome corto, senza spazi (per esempio `trapezio/`). L'indirizzo diventa `.../animazioni/trapezio/`.
2. Metti la pagina:
   - **video**: copia `atomo/index.html` e cambia titolo e testi. Prepara il video senza ricodificarlo: `ffmpeg -i originale.mp4 -c copy -movflags +faststart trapezio/video.mp4`. Copertina del lettore: `ffmpeg -ss 30 -i trapezio/video.mp4 -frames:v 1 trapezio/poster.webp`. Ogni video sotto i 50 MB.
   - **film**: tieni il lettore con gli stessi `id` (`#big`, `#pp`, `#scrub`, `#tc`, `#err`), come `quadrilateri/`. Più film nella stessa lezione: un solo lettore con i pulsanti `.cap` per scegliere il film (vedi `quadrilateri/`).
   - **schema** (foglio A4 in PDF): copia `potenze/index.html` e cambia titolo e testi. Metti il PDF come `schema.pdf` e crea l'immagine: `pdftoppm -r 200 -png -singlefile schema.pdf s` e poi converti `s.png` in `schema.webp`. Nella pagina, `width` e `height` dell'immagine sono quelli del file.
   - **interattivo**: niente file da altri siti (CDN, Google Fonts). Se usa Tailwind, genera il CSS una volta e mettilo nella pagina, come `ottetto/`.
3. Crea la copertina `img/trapezio.webp` (720 × 446).
4. Aggiungi la lezione in `lezioni.json`, nella posizione giusta: dentro ogni materia, le lezioni compaiono nell'ordine del file (l'ordine delle lezioni, non la data).
   ```json
   { "id": "trapezio", "materia": "geometria", "tipo": "video",
     "titolo": "Il trapezio", "descrizione": "Basi, altezza, area.",
     "copertina": "img/trapezio.webp", "alt": "Un trapezio con le due basi colorate",
     "durata": "1:50", "quiz": false, "flashcard": false }
   ```
   Campi facoltativi: `"lingua": "In inglese"`, `"durata"`, `"schema": true` (la lezione ha anche `schema.pdf`: la scheda mostra «📄 Schema» accanto al tipo).
5. Avvia i test: `npm test`.

La pagina iniziale del sito legge `lezioni.json`: i numeri dei riquadri per materia si aggiornano da soli.

## Quiz e flashcard

1. Matteo scrive le domande in testo semplice (vedi [QUIZ.md](QUIZ.md)); poi diventano `quiz.json` nella cartella della lezione.
2. Nella lezione di `lezioni.json` metti `"quiz": true` (o `"flashcard": true`).
3. Nelle pagine video i riquadri «Dopo il video» compaiono da soli. Per un film o una pagina interattiva aggiungi alla pagina `<script src="../comune/lezione.js"></script>`.

### Formato di `quiz.json`

```json
{
  "titolo": "Quiz: l'atomo",
  "mescola_domande": false,
  "domande": [
    { "tipo": "scelta", "testo": "Quale particella è positiva?", "opzioni": ["Elettrone", "Protone", "Neutrone"], "giuste": [1], "spiegazione": "…" },
    { "tipo": "scelta", "testo": "Che cosa c'è nel nucleo?", "opzioni": ["Protoni", "Elettroni", "Neutroni"], "giuste": [0, 2] },
    { "tipo": "vf", "testo": "L'elettrone è più leggero del protone.", "giusta": true },
    { "tipo": "completa", "consegna": "Completa.", "testo": "Il nucleo contiene protoni e ___.", "risposte": [["neutroni"]], "opzioni": [null] },
    { "tipo": "ordina", "testo": "Dal più piccolo al più grande.", "elementi": ["Quark", "Protone", "Nucleo", "Atomo"] },
    { "tipo": "abbina", "testo": "Abbina.", "coppie": [["Protone", "positivo"], ["Elettrone", "negativo"]] },
    { "tipo": "aperta", "testo": "Chi inventò la tavola periodica?", "risposte": ["Mendeleev", "Mendeleiev"] },
    { "tipo": "numero", "testo": "Quanti protoni ha il carbonio?", "risposta": 6, "tolleranza": 0, "unita": "" }
  ]
}
```

- `giuste`: posizioni delle risposte giuste, contando da 0. Con più di una giusta, il quiz chiede «Scegli tutte le risposte giuste».
- `completa`: ogni `___` è uno spazio. `risposte` ha, per ogni spazio, la lista delle risposte accettate. `opzioni`, se c'è, dà per ogni spazio un menu a tendina (`null` = si scrive).
- `ordina`: gli elementi nell'ordine giusto; il quiz li mescola.
- `aperta` e `completa`: maiuscole, accenti e punteggiatura non contano.
- Ogni domanda può avere `"spiegazione"` (mostrata dopo la risposta) e `"immagine"` (file nella cartella della lezione) con `"alt"`.
- Il miglior punteggio resta salvato nel browser.

### Allenamento (quiz che ripete gli errori)

I quadrilateri hanno un quiz di allenamento in `quadrilateri/quiz/` al posto del quiz normale.

- In `quadrilateri/quiz.json` ogni domanda ha `"argomento"` e `"livello"` (1 riconoscere, 2 usare la formula, 3 formula inversa), e il file ha `"allenamento": { "pagina": "quiz/", "domande_per_volta": 10 }`. Con questo campo il riquadro «Quiz» della lezione apre l'allenamento.
- `quadrilateri/quiz/allenamento.js` aggiunge domande generate con numeri nuovi e con la figura, per 9 argomenti. Usa i tipi di domanda di `comune/quiz.js` (la pagina mette `window.SOLO_TIPI = true`).
- Padronanza da 0 a 5 per argomento, salvata nel browser (`lezioni-allenamento-quadrilateri`). Giusta: +1 (+0,5 con il passo passo). Due giuste di fila senza aiuto: il livello sale. Sbagliata: −2, il livello scende e l'argomento torna dopo 2 o 3 domande.
- Gli argomenti con padronanza bassa e quelli non visti da tempo escono più spesso. Alla fine la mappa mostra verde, giallo e rosso; per il rosso c'è il link alla pagina del formulario.
- Aiuti: «Passo passo» (prima la formula, poi i numeri al loro posto) e una calcolatrice (+ − × : e parentesi). Nessun timer.
- Per i test: `quadrilateri/quiz/?domande=N` cambia il numero di domande.

### Formato di `flashcard.json`

```json
{ "carte": [ { "fronte": "Isotopo", "retro": "Stesso elemento, neutroni diversi" } ] }
```

Ogni carta può avere `"immagine"` (fronte) e `"immagine_retro"`.

## File

- `index.html`: la pagina delle lezioni (le sezioni si creano da `lezioni.json`).
- `video.css`: lo stile delle pagine dei video.
- `fonts/`: Cormorant Garamond e Cormorant SC (SIL Open Font License 1.1), ridotti all'alfabeto latino. Atkinson Hyperlegible (SIL Open Font License 1.1) per le cifre dell'allenamento. Licenza di Plus Jakarta Sans, incorporato in `ottetto/`.
- `img/`: le copertine.
- `quadrilateri/`: i due film in un solo lettore, `ripasso.pdf` (presentazione 16:9), `formulario.pdf` (A4) con le loro anteprime `.webp`, e il quiz.
- `verbi-spagnolo/`: l'allenamento sui verbi e `schema.pdf` (2 pagine A4) con la sua anteprima `schema.webp`.
- `tests/`: test automatici (Playwright). Controllano `lezioni.json`, la pagina per materia, ogni lezione secondo il suo tipo, il motore dei quiz con tutti i tipi di domanda (quiz di prova in `tests/fixtures/`) e le flashcard.

## Crediti

Per i film dei quadrilateri e del parallelogramma, lo stile "Chinese Ink Wash" e il motore di pennello e carta di riso vengono dalla libreria [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) di Lemomo (LemoLab). Il codice del motore è sotto licenza MIT.

La regola dell'ottetto usa stili generati con [Tailwind CSS](https://tailwindcss.com) 3.4 (licenza MIT) e il font Plus Jakarta Sans (SIL Open Font License 1.1).

Il ripasso e il formulario dei quadrilateri usano il font Atkinson Hyperlegible (SIL Open Font License 1.1) e Lexend (SIL Open Font License 1.1), incorporati nei PDF.
