// Lezioni: pagina per materia, riquadri «Dopo il video», motore dei quiz e delle flashcard.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const QUIZ = fs.readFileSync(path.join(__dirname, 'fixtures/quiz-prova.json'), 'utf8');
const CARTE = fs.readFileSync(path.join(__dirname, 'fixtures/flashcard-prova.json'), 'utf8');
const LEZIONI = JSON.parse(fs.readFileSync(path.join(__dirname, '../lezioni.json'), 'utf8'));

function watch(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith('http://localhost:4174/') && !u.startsWith('data:')) errors.push(`file esterno: ${u}`); });
  return errors;
}

// La lezione «atomo» con quiz e flashcard di prova, e «europa» senza niente (solo nei test).
async function conQuiz(page) {
  const dati = structuredClone(LEZIONI);
  const l = dati.lezioni.find(x => x.id === 'atomo');
  l.quiz = true; l.flashcard = true;
  Object.assign(dati.lezioni.find(x => x.id === 'europa'), { quiz: false, flashcard: false });
  await page.route('**/animazioni/lezioni.json', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(dati) }));
  await page.route('**/animazioni/atomo/quiz.json', r => r.fulfill({ contentType: 'application/json', body: QUIZ }));
  await page.route('**/animazioni/atomo/flashcard.json', r => r.fulfill({ contentType: 'application/json', body: CARTE }));
}

test('ogni lezione in lezioni.json ha la sua cartella, la copertina e una materia', async () => {
  const materie = LEZIONI.materie.map(m => m.id);
  const ids = new Set();
  for (const l of LEZIONI.lezioni) {
    expect(ids.has(l.id), `id doppio: ${l.id}`).toBe(false);
    ids.add(l.id);
    expect(materie, l.id).toContain(l.materia);
    expect(['video', 'film', 'interattivo', 'schema'], l.id).toContain(l.tipo);
    expect(fs.existsSync(path.join(__dirname, '..', l.id, 'index.html')), l.id).toBe(true);
    expect(fs.existsSync(path.join(__dirname, '..', l.copertina)), l.copertina).toBe(true);
    if (l.quiz) expect(fs.existsSync(path.join(__dirname, '..', l.id, 'quiz.json')), `${l.id}/quiz.json`).toBe(true);
    if (l.flashcard) expect(fs.existsSync(path.join(__dirname, '..', l.id, 'flashcard.json')), `${l.id}/flashcard.json`).toBe(true);
    if (l.schema) expect(fs.existsSync(path.join(__dirname, '..', l.id, 'schema.pdf')), `${l.id}/schema.pdf`).toBe(true);
  }
});

// I quiz veri (scritti da Matteo): ogni domanda ha un tipo noto e le risposte giuste esistono.
test('ogni quiz.json è scritto bene', async () => {
  for (const l of LEZIONI.lezioni.filter(l => l.quiz)) {
    const q = JSON.parse(fs.readFileSync(path.join(__dirname, '..', l.id, 'quiz.json'), 'utf8'));
    expect(q.domande.length, l.id).toBeGreaterThan(0);
    q.domande.forEach((d, n) => {
      const dove = `${l.id} domanda ${n + 1}`;
      expect(['scelta', 'vf', 'completa', 'ordina', 'abbina', 'aperta', 'numero'], dove).toContain(d.tipo);
      expect(d.testo, dove).toBeTruthy();
      if (d.tipo === 'scelta') {
        expect(d.giuste.length, dove).toBeGreaterThan(0);
        for (const g of d.giuste) expect(d.opzioni[g], dove).toBeTruthy();
      }
    });
  }
});

test('la pagina delle lezioni è divisa per materia, con i tasti in alto', async ({ page }) => {
  const errors = watch(page);
  await page.goto('./');
  await expect(page.locator('h1')).toHaveText('Lezioni');
  for (const m of LEZIONI.materie) {
    const n = LEZIONI.lezioni.filter(l => l.materia === m.id).length;
    const sez = page.locator(`section.materia#${m.id}`);
    await expect(sez.locator('h2')).toContainText(m.nome);
    await expect(sez.locator('a.card')).toHaveCount(n);
    await expect(page.locator(`.materie-nav a[href="#${m.id}"]`)).toContainText(String(n));
  }
  // L'ordine dentro la materia è quello di lezioni.json.
  const scienze = await page.locator('#scienze a.card').evaluateAll(as => as.map(a => a.dataset.id));
  expect(scienze).toEqual(LEZIONI.lezioni.filter(l => l.materia === 'scienze').map(l => l.id));
  // Il tasto porta alla sezione.
  await page.click('.materie-nav a[href="#scienze"]');
  await expect(page).toHaveURL(/#scienze$/);
  expect(errors).toEqual([]);
});

test('le schede mostrano cosa contiene la lezione', async ({ page }) => {
  await conQuiz(page);
  await page.goto('./');
  const atomo = page.locator('a.card[data-id="atomo"] .contenuti');
  await expect(atomo).toContainText('▶ Video');
  await expect(atomo).toContainText('❓ Quiz');
  await expect(atomo).toContainText('🃏 Flashcard');
  await expect(page.locator('a.card[data-id="europa"] .contenuti')).not.toContainText('Quiz');
  // Pagina interattiva con lo schema in PDF: due etichette.
  const verbi = page.locator('a.card[data-id="verbi-spagnolo"] .contenuti');
  await expect(verbi).toContainText('🧪 Interattivo');
  await expect(verbi).toContainText('📄 Schema');
});

test('la pagina della lezione torna alla materia e mostra «Dopo il video»', async ({ page }) => {
  await conQuiz(page);
  await page.goto('europa/');
  await expect(page.locator('a.back')).toHaveText('← Geografia');
  await expect(page.locator('a.back')).toHaveAttribute('href', '../#geografia');
  await expect(page.locator('.dopo')).toHaveCount(0);

  // Quiz vero: legami/quiz.json
  await page.goto('legami/');
  await expect(page.locator('a.back')).toHaveText('← Scienze');
  await expect(page.locator('.dopo a[data-riquadro="quiz"]')).toContainText('26 domande');
  await expect(page.locator('.dopo a[data-riquadro="flashcard"]')).toHaveCount(0);

  // Film e pagina interattiva: stessi riquadri, con un titolo adatto.
  await page.goto('quadrilateri/');
  await expect(page.locator('a.back')).toHaveText('← Geometria');
  await expect(page.locator('.dopo h2')).toHaveText('Dopo il film');
  await page.goto('ottetto/');
  await expect(page.locator('a.back')).toHaveAttribute('href', '../#scienze');
  await expect(page.locator('a.back')).toHaveAttribute('aria-label', 'Scienze');
  await expect(page.locator('a.back')).toHaveText('←');
  await expect(page.locator('#dopo-qui .dopo h2')).toHaveText('Mettiti alla prova');
  await page.goto('verbi-spagnolo/');
  await expect(page.locator('a.back')).toHaveText('← Spagnolo');
  await expect(page.locator('a.back')).toHaveAttribute('href', '../#spagnolo');
  await expect(page.locator('a.pdf[href="schema.pdf"]')).toBeVisible();
  // I tasti dei progressi (Esporta, Importa, Azzera) stanno subito sotto l'esercizio, prima dello schema.
  await expect(page.getByRole('button', { name: '🗑️ Azzera' })).toBeVisible();
  const [yTasti, ySchema] = await Promise.all(['.backup-bar', '.materiali'].map(s => page.locator(s).evaluate(e => e.getBoundingClientRect().top)));
  expect(yTasti).toBeLessThan(ySchema);
  const pdf = await page.request.get(new URL('schema.pdf', page.url()).href);
  expect((await pdf.body()).subarray(0, 4).toString()).toBe('%PDF');

  await page.goto('atomo/');
  await expect(page.locator('.dopo a[data-riquadro="quiz"]')).toContainText('8 domande');
  await expect(page.locator('.dopo a[data-riquadro="flashcard"]')).toContainText('3 carte');
  await page.click('.dopo a[data-riquadro="quiz"]');
  await expect(page).toHaveURL(/quiz\/\?lezione=atomo$/);
});

test('il quiz funziona con tutti i tipi di domanda e salva il miglior punteggio', async ({ page }) => {
  const errors = watch(page);
  await conQuiz(page);
  await page.goto('quiz/?lezione=atomo');
  await expect(page.locator('#titolo')).toHaveText('Quiz di prova');
  const controlla = page.locator('#controlla');

  // 1. Scelta singola: prima senza risposta, poi sbagliata.
  await controlla.click();
  await expect(page.locator('.pannello')).toContainText('Rispondi prima di controllare');
  await page.getByLabel('Elettrone').check();
  await controlla.click();
  await expect(page.locator('.esito.ko')).toContainText('Risposta giusta: Protone');
  await expect(page.locator('.esito')).toContainText('Il protone è positivo.');
  await controlla.click();
  // 2. Scelta multipla.
  await expect(page.locator('.istruzione')).toHaveText('Scegli tutte le risposte giuste.');
  await page.getByLabel('Protoni').check();
  await page.getByLabel('Neutroni').check();
  await controlla.click();
  await expect(page.locator('.esito.ok')).toBeVisible();
  await controlla.click();
  // 3. Vero o falso.
  await page.getByLabel('Vero').check();
  await controlla.click();
  await expect(page.locator('.esito.ok')).toBeVisible();
  await controlla.click();
  // 4. Completa: un campo scritto (con maiuscola e spazi) e una scelta.
  await page.getByLabel('Spazio 1').fill('  Neutroni ');
  await page.getByLabel('Spazio 2').selectOption('orbitali');
  await controlla.click();
  await expect(page.locator('.esito.ok')).toBeVisible();
  await controlla.click();
  // 5. Ordina con le frecce.
  const ordine = ['Quark', 'Protone', 'Nucleo', 'Atomo'];
  for (let i = 0; i < ordine.length; i++) {
    for (;;) {
      const testi = await page.locator('.ordine li .testo').allTextContents();
      const pos = testi.indexOf(ordine[i]);
      if (pos === i) break;
      await page.getByLabel(`Sposta su: ${ordine[i]}`).click();
    }
  }
  await controlla.click();
  await expect(page.locator('.esito.ok')).toBeVisible();
  await controlla.click();
  // 6. Abbina.
  await page.getByLabel('Abbina: Protone').selectOption('positivo');
  await page.getByLabel('Abbina: Elettrone').selectOption('negativo');
  await page.getByLabel('Abbina: Neutrone').selectOption('neutro');
  await controlla.click();
  await expect(page.locator('.esito.ok')).toBeVisible();
  await controlla.click();
  // 7. Risposta breve: senza accenti e maiuscole va bene.
  await page.getByLabel('Risposta').fill('mendeleiev');
  await controlla.click();
  await expect(page.locator('.esito.ok')).toBeVisible();
  await controlla.click();
  // 8. Numero.
  await page.getByLabel('Numero').fill('6');
  await controlla.click();
  await expect(controlla).toHaveText('Vedi il risultato');
  await controlla.click();

  await expect(page.locator('#fine .punteggio')).toHaveText('7 / 8');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lezioni-quiz-atomo')))).toEqual({ giuste: 7, totale: 8 });
  // Il miglior punteggio compare nel riquadro della lezione.
  await page.click('a.btn:has-text("Torna alla lezione")');
  await expect(page.locator('.dopo a[data-riquadro="quiz"]')).toContainText('Miglior punteggio: 7/8');
  expect(errors).toEqual([]);
});

test('le flashcard si girano, «La so» le toglie e «Da ripassare» le rimette in fondo', async ({ page }) => {
  const errors = watch(page);
  await conQuiz(page);
  await page.goto('flashcard/?lezione=atomo');
  await expect(page.locator('#carta .fronte')).toContainText('Protone');
  await expect(page.locator('#laso')).toBeDisabled();
  await page.click('#carta');
  await expect(page.locator('#carta')).toHaveClass(/girata/);
  await page.click('#ripasso');
  await expect(page.locator('#carta .fronte')).toContainText('Isotopo');
  await page.click('#gira');
  await page.click('#laso');
  await expect(page.locator('#conta')).toContainText('Sapute: 1 di 3');
  for (let i = 0; i < 2; i++) { await page.click('#gira'); await page.click('#laso'); }
  await expect(page.locator('.pannello')).toContainText('Hai ripassato tutte le 3 carte');
  expect(errors).toEqual([]);
});

test('un quiz che non esiste mostra un messaggio chiaro', async ({ page }) => {
  await page.goto('quiz/?lezione=non-esiste');
  await expect(page.locator('#quiz')).toContainText('Non riesco a caricare il quiz');
  await page.goto('quiz/?lezione=../../x');
  await expect(page.locator('#quiz')).toContainText('Quiz non trovato');
});

test('la lezione dei quadrilateri ha due film, il ripasso e il formulario in PDF', async ({ page }) => {
  const errors = watch(page);
  await page.goto('quadrilateri/');
  await expect(page.locator('.cap')).toHaveCount(2);
  await expect(page.locator('#tc')).toContainText('/ 0:46');
  await page.click('.cap[data-film="1"]');
  await expect(page.locator('.cap[data-film="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tc')).toContainText('/ 1:24');
  for (const f of ['ripasso.pdf', 'formulario.pdf']) {
    await expect(page.locator(`a.pdf[href="${f}"]`)).toBeVisible();
    const r = await page.request.get(new URL(f, page.url()).href);
    expect(r.ok(), f).toBe(true);
    expect((await r.body()).subarray(0, 4).toString(), f).toBe('%PDF');
  }
  await expect(page.locator('.dopo a[data-riquadro="quiz"]')).toContainText('Allenamento: 10 domande per volta');
  await expect(page.locator('.dopo a[data-riquadro="quiz"]')).toHaveAttribute('href', 'quiz/');
  expect(errors).toEqual([]);
});


// Allenamento dei quadrilateri: argomenti, ripetizione dopo gli errori, passo passo e calcolatrice.
const CHIAVE_ALL = 'lezioni-allenamento-quadrilateri';
const ARG = ['angoli', 'misure', 'figure', 'parallelogramma', 'rettangolo', 'quadrato', 'rombo', 'trapezio', 'deltoide'];
async function livello(page, liv) {
  await page.addInitScript(([k, ids, l]) => {
    if (localStorage.getItem(k)) return;
    const argomenti = {};
    for (const id of ids) argomenti[id] = { p: 2, liv: l, serie: 0, viste: 1, ultima: 1 };
    localStorage.setItem(k, JSON.stringify({ v: 1, argomenti, sessioni: 1 }));
  }, [CHIAVE_ALL, ARG, liv]);
}
async function rispondi(page) {
  const num = page.locator('.corpo .numero input');
  if (await num.count()) { await num.fill('0'); return 'numero'; }
  const opz = page.locator('.corpo .opzione');
  if (await opz.count()) { await opz.first().click(); return 'scelta'; }
  for (const s of await page.locator('.corpo select').all()) await s.selectOption({ index: 1 });
  for (const t of await page.locator('.corpo input[type="text"]').all()) await t.fill('x');
  return 'altro';
}

test('l’allenamento ripete l’argomento sbagliato con numeri nuovi e abbassa la padronanza', async ({ page }) => {
  const errors = watch(page);
  await livello(page, 3);
  // Cerca una domanda con i numeri e sbagliala, senza altri errori prima (altrimenti ricomincia).
  let sbagliato = null;
  for (let prova = 0; prova < 20 && !sbagliato; prova++) {
    await page.goto('quadrilateri/quiz/?domande=12');
    await expect(page.locator('.mappa li')).toHaveCount(9);
    await page.click('#inizia');
    for (let i = 0; i < 6; i++) {
      const arg = await page.locator('.etichetta').getAttribute('data-argomento');
      const prima = await page.evaluate(([k, a]) => JSON.parse(localStorage.getItem(k)).argomenti[a], [CHIAVE_ALL, arg]);
      const tipo = await rispondi(page);
      await page.click('#controlla');
      if (tipo === 'numero') { sbagliato = { arg, prima }; break; }
      if (await page.locator('.esito.ko').count()) break;
      await page.click('#controlla');
    }
  }
  expect(sbagliato, 'una domanda con i numeri').not.toBeNull();
  await expect(page.locator('.esito.ko')).toContainText('torna tra poco');
  const st = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), CHIAVE_ALL);
  expect(st.argomenti[sbagliato.arg].p).toBe(Math.max(0, sbagliato.prima.p - 2));
  expect(st.argomenti[sbagliato.arg].liv).toBe(Math.max(1, sbagliato.prima.liv - 1));
  await page.click('#controlla');
  // Torna dopo 2 o 3 domande.
  const dopo = [];
  for (let i = 0; i < 3; i++) {
    dopo.push(await page.locator('.etichetta').getAttribute('data-argomento'));
    await rispondi(page); await page.click('#controlla'); await page.click('#controlla');
  }
  expect(dopo.slice(1)).toContain(sbagliato.arg);
  expect(errors).toEqual([]);
});

test('l’allenamento ha il passo passo, la calcolatrice e la mappa finale', async ({ page }) => {
  const errors = watch(page);
  await livello(page, 3);
  await page.goto('quadrilateri/quiz/?domande=12');
  await page.click('#apri-calc');
  for (const k of ['(', '2', '+', '3', ')', '×', '4', '=']) await page.click(`.calc [data-tasto="${k}"]`);
  await expect(page.locator('.calc .schermo')).toHaveText('20');
  for (const k of ['C', '7', ':', '2', '=']) await page.click(`.calc [data-tasto="${k}"]`);
  await expect(page.locator('.calc .schermo')).toHaveText('3,5');
  await page.click('#inizia');
  let visto = false;
  for (let i = 0; i < 12; i++) {
    if (!visto && await page.locator('#passo').count()) {
      await page.click('#passo');
      await page.locator('.passi .opzione').first().click();
      await page.click('#scegli-formula');
      await expect(page.locator('.passi .calcolo')).toContainText('= ?');
      await expect(page.locator('.passi .opzione.giusta')).toHaveCount(1);
      visto = true;
    }
    await rispondi(page);
    await page.click('#controlla');
    await expect(page.locator('.esito')).toBeVisible();
    await page.click('#controlla');
  }
  expect(visto, 'una domanda con il passo passo').toBe(true);
  await expect(page.locator('#fine .punteggio')).toContainText('/ 12');
  await expect(page.locator('#fine .mappa li')).toHaveCount(9);
  // Ogni argomento rosso ha il link alla sua pagina del formulario.
  const rossi = await page.locator('#fine .mappa li.rosso').count();
  await expect(page.locator('#fine .mappa li.rosso .ripassa')).toHaveCount(rossi);
  for (const a of await page.locator('#fine .mappa .ripassa').all()) await expect(a).toHaveAttribute('href', /formulario\.pdf#page=[123]$/);
  expect(errors).toEqual([]);
});
