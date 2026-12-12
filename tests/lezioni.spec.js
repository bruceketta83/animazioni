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

  // Film senza quiz: nessun riquadro. Pagina interattiva: riquadri con un titolo adatto.
  await page.goto('quadrilateri/');
  await expect(page.locator('a.back')).toHaveText('← Geometria');
  await expect(page.locator('.dopo')).toHaveCount(0);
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

test('la lezione dei quadrilateri ha il film e i due schemi in PDF', async ({ page }) => {
  const errors = watch(page);
  await page.goto('quadrilateri/');
  await expect(page.locator('.cap')).toHaveCount(0);
  await expect(page.locator('#tc')).toContainText('/ 1:35');
  for (const f of ['schema.pdf', 'schema-a-blocchi.pdf']) {
    await expect(page.locator(`a.pdf[href="${f}"]`)).toBeVisible();
    const r = await page.request.get(new URL(f, page.url()).href);
    expect(r.ok(), f).toBe(true);
    expect((await r.body()).subarray(0, 4).toString(), f).toBe('%PDF');
  }
  for (const f of ['ripasso.pdf', 'formulario.pdf', 'quiz.json']) {
    const r = await page.request.get(new URL(f, page.url()).href);
    expect(r.status(), f).toBe(404);
  }
  expect(errors).toEqual([]);
});

test('su iPhone (niente schermo intero del browser) il film riempie la finestra e l’audio parte', async ({ page }) => {
  const errors = watch(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen;
    window.__audio = 0; const p = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { window.__audio++; return p.call(this).catch(() => { }); };
  });
  await page.goto('quadrilateri/');
  await page.click('#fs');
  await expect(page.locator('#lettore')).toHaveClass(/pieno/);
  await expect(page.locator('#fs')).toHaveAttribute('aria-label', 'Esci dallo schermo intero');
  const box = await page.locator('#lettore').boundingBox();
  expect(box.width).toBe(390); expect(box.height).toBe(844);
  await expect(page.locator('#pp')).toBeVisible();
  await page.click('#pp');
  expect(await page.evaluate(() => window.__audio)).toBeGreaterThan(0);
  await page.click('#fs');
  await expect(page.locator('#lettore')).not.toHaveClass(/pieno/);
  expect(errors.filter(e => !e.includes('file esterno: blob:'))).toEqual([]);
});

test('la Riforma protestante mostra tutte le 12 pagine e il quiz parte', async ({ page }) => {
  const errors = watch(page);
  await page.goto('riforma-protestante/');
  await expect(page.locator('.pagine img')).toHaveCount(12);
  await expect(page.locator('a.back')).toHaveText('← Storia');
  for (const img of await page.locator('.pagine img').all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate(i => i.complete && i.naturalWidth >= 1240)).toBe(true);
  }
  await page.goto('quiz/?lezione=riforma-protestante');
  await expect(page.locator('h1')).toContainText('la Riforma protestante');
  await page.click('#tutto');
  await expect(page.locator('#conta')).toHaveText('Domanda 1 di 20');
  expect(errors).toEqual([]);
});

test('il quiz con "ripasso" ricorda gli errori e li ripropone', async ({ page }) => {
  const errors = watch(page);
  const KEY = 'lezioni-ripasso-riforma-protestante';
  const mem = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  await page.goto('quiz/?lezione=riforma-protestante');
  // All'inizio niente da ripassare.
  await expect(page.locator('#stato-ripasso')).toContainText('Nessuna domanda da ripassare');
  await expect(page.locator('#ripassa')).toHaveCount(0);
  // Quiz completo: sbaglio di sicuro «95 tesi in latino» (Vero) e gli anni (5). Le altre risposte possono essere giuste o no.
  await page.click('#tutto');
  const controlla = page.locator('#controlla');
  for (let i = 1; i <= 20; i++) {
    const testo = await page.locator('.pannello').innerText();
    if (testo.includes('95 tesi in latino')) await page.getByLabel('Vero').check();
    else if (testo.includes('Quanti anni passano')) await page.getByLabel('Numero').fill('5');
    else if (await page.getByLabel('Falso').count()) await page.getByLabel('Falso').check();
    else if (await page.locator('.opzioni input').count()) await page.locator('.opzioni input').first().check();
    else if (await page.getByLabel('Spazio 1').count()) await page.getByLabel('Spazio 1').selectOption('sacerdozio');
    else if (await page.locator('.righe-abbina select').count()) for (const sel of await page.locator('.righe-abbina select').all()) await sel.selectOption({ index: 1 });
    await controlla.click();
    await controlla.click();
  }
  await expect(page.locator('#fine')).toBeVisible();
  const m = await mem();
  expect(m['idee-3'].punti).toBe(-2);
  expect(m['tempo-3'].punti).toBe(-2);
  // La domanda sbagliata più volte viene per prima nel ripasso.
  // Da qui una memoria fissa: due domande sbagliate, una più dell'altra.
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ 'tempo-3': { punti: -2, sbagliate: 1 }, 'idee-3': { punti: -4, sbagliate: 2 } })), KEY);
  await page.reload();
  await expect(page.locator('#ripassa')).toContainText('(2)');
  await page.click('#ripassa');
  await expect(page.locator('#conta')).toHaveText('🔁 Ripasso · Domanda 1 di 2');
  await expect(page.locator('.pannello')).toContainText('95 tesi in latino');
  await expect(page.locator('.da-ripassare')).toBeVisible();
  // Sbagliata di nuovo: torna alla fine del giro.
  await page.getByLabel('Vero').check();
  await controlla.click(); await controlla.click();
  await expect(page.locator('#conta')).toHaveText('🔁 Ripasso · Domanda 2 di 3');
  await page.getByLabel('Numero').fill('4');
  await controlla.click(); await controlla.click();
  await expect(page.locator('.pannello')).toContainText('95 tesi in latino');
  await page.getByLabel('Falso').check();
  await controlla.click(); await controlla.click();
  expect((await mem())['idee-3'].punti).toBe(-4);   // −4 −2 (min −5) +1
  expect((await mem())['tempo-3'].punti).toBe(-1);
  await expect(page.locator('#stato-ripasso')).toContainText('Domande ancora da ripassare: 2');
  expect(errors).toEqual([]);
});
