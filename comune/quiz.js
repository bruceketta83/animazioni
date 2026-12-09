/* Motore dei quiz: quiz/?lezione=atomo legge atomo/quiz.json.
   Tipi di domanda (formato completo nel README):
   scelta (una o più risposte giuste), vf, completa, ordina, abbina, aperta, numero.
   Il miglior punteggio resta salvato nel browser (localStorage). */
const $ = (id) => document.getElementById(id);

function crea(tag, attr = {}, testo) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === false || v == null) continue;
    e.setAttribute(k, v === true ? '' : v);
  }
  if (testo != null) e.textContent = testo;
  return e;
}

// Confronto delle risposte scritte: senza maiuscole, accenti, spazi doppi e punteggiatura finale.
const norma = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[.,;:!?«»"']/g, ' ').replace(/\s+/g, ' ').trim();

function mescola(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

const ISTRUZIONI = {
  scelta1: 'Scegli una risposta.',
  sceltaN: 'Scegli tutte le risposte giuste.',
  vf: 'Vero o falso?',
  completa: 'Completa la frase.',
  ordina: 'Metti in ordine con le frecce.',
  abbina: 'Abbina ogni elemento a sinistra con quello giusto a destra.',
  aperta: 'Scrivi la risposta.',
  numero: 'Scrivi il numero.',
};

/* Ogni tipo ha: disegna(d, box) → oggetto con verifica() che restituisce
   { ok, risposta } (risposta = testo della soluzione da mostrare se sbagli). */
const TIPI = {
  scelta(d, box, n) {
    const multi = d.giuste.length > 1;
    box.append(crea('p', { class: 'istruzione' }, multi ? ISTRUZIONI.sceltaN : ISTRUZIONI.scelta1));
    const fs = crea('fieldset', { class: 'opzioni' });
    const voci = d.opzioni.map((t, i) => {
      const lab = crea('label', { class: 'opzione' });
      const inp = crea('input', { type: multi ? 'checkbox' : 'radio', name: `d${n}`, value: i });
      lab.append(inp, crea('span', {}, t));
      fs.append(lab);
      return { lab, inp, i };
    });
    box.append(fs);
    return {
      risposto: () => voci.some(v => v.inp.checked),
      verifica() {
        const scelte = voci.filter(v => v.inp.checked).map(v => v.i);
        const ok = scelte.length === d.giuste.length && scelte.every(i => d.giuste.includes(i));
        voci.forEach(v => {
          v.inp.disabled = true;
          if (d.giuste.includes(v.i)) v.lab.classList.add('giusta');
          else if (v.inp.checked) v.lab.classList.add('sbagliata');
        });
        return { ok, risposta: d.giuste.map(i => d.opzioni[i]).join(' · ') };
      },
    };
  },

  vf(d, box, n) {
    return TIPI.scelta({ ...d, opzioni: ['Vero', 'Falso'], giuste: [d.giusta ? 0 : 1] }, box, n);
  },

  completa(d, box) {
    box.append(crea('p', { class: 'istruzione' }, ISTRUZIONI.completa));
    const p = crea('p', { class: 'completa' });
    const pezzi = d.testo.split('___');
    const campi = [];
    pezzi.forEach((t, i) => {
      p.append(document.createTextNode(t));
      if (i < pezzi.length - 1) {
        const scelte = d.opzioni && d.opzioni[i];
        let c;
        if (scelte) {
          c = crea('select', { 'aria-label': `Spazio ${i + 1}` });
          c.append(crea('option', { value: '' }, '…'));
          scelte.forEach(s => c.append(crea('option', { value: s }, s)));
        } else {
          c = crea('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': `Spazio ${i + 1}` });
        }
        campi.push(c);
        p.append(c);
      }
    });
    box.append(p);
    return {
      risposto: () => campi.every(c => c.value.trim()),
      verifica() {
        let ok = true;
        campi.forEach((c, i) => {
          const giusto = d.risposte[i].some(r => norma(r) === norma(c.value));
          c.classList.add(giusto ? 'giusta' : 'sbagliata');
          c.disabled = true;
          ok = ok && giusto;
        });
        return { ok, risposta: d.risposte.map(r => r[0]).join(' · ') };
      },
    };
  },

  ordina(d, box) {
    box.append(crea('p', { class: 'istruzione' }, ISTRUZIONI.ordina));
    let ordine = mescola(d.elementi.map((t, i) => i));
    if (ordine.every((v, i) => v === i) && ordine.length > 1) ordine.push(ordine.shift());
    const ol = crea('ol', { class: 'ordine' });
    box.append(ol);
    let bloccato = false;
    const disegna = () => {
      ol.textContent = '';
      ordine.forEach((idx, pos) => {
        const li = crea('li', { 'data-indice': idx });
        li.append(crea('span', { class: 'testo' }, d.elementi[idx]));
        const su = crea('button', { type: 'button', 'aria-label': `Sposta su: ${d.elementi[idx]}`, disabled: bloccato || pos === 0 }, '↑');
        const giu = crea('button', { type: 'button', 'aria-label': `Sposta giù: ${d.elementi[idx]}`, disabled: bloccato || pos === ordine.length - 1 }, '↓');
        su.onclick = () => { [ordine[pos - 1], ordine[pos]] = [ordine[pos], ordine[pos - 1]]; disegna(); ol.children[pos - 1]?.querySelector('button')?.focus(); };
        giu.onclick = () => { [ordine[pos + 1], ordine[pos]] = [ordine[pos], ordine[pos + 1]]; disegna(); ol.children[pos + 1]?.querySelectorAll('button')[1]?.focus(); };
        li.append(su, giu);
        ol.append(li);
      });
    };
    disegna();
    return {
      risposto: () => true,
      verifica() {
        bloccato = true;
        disegna();
        const ok = ordine.every((v, i) => v === i);
        [...ol.children].forEach((li, i) => li.classList.add(ordine[i] === i ? 'giusta' : 'sbagliata'));
        return { ok, risposta: d.elementi.map((t, i) => `${i + 1}. ${t}`).join('  ') };
      },
    };
  },

  abbina(d, box) {
    box.append(crea('p', { class: 'istruzione' }, ISTRUZIONI.abbina));
    const destre = mescola(d.coppie.map(c => c[1]));
    const wrap = crea('div', { class: 'righe-abbina' });
    const sel = d.coppie.map(([sx], i) => {
      const riga = crea('div', { class: 'riga' });
      const s = crea('select', { 'aria-label': `Abbina: ${sx}` });
      s.append(crea('option', { value: '' }, '…'));
      destre.forEach(t => s.append(crea('option', { value: t }, t)));
      riga.append(crea('span', {}, sx), s);
      wrap.append(riga);
      return s;
    });
    box.append(wrap);
    return {
      risposto: () => sel.every(s => s.value),
      verifica() {
        let ok = true;
        sel.forEach((s, i) => {
          const giusto = s.value === d.coppie[i][1];
          s.classList.add(giusto ? 'giusta' : 'sbagliata');
          s.disabled = true;
          ok = ok && giusto;
        });
        return { ok, risposta: d.coppie.map(c => `${c[0]} → ${c[1]}`).join(' · ') };
      },
    };
  },

  aperta(d, box) {
    box.append(crea('p', { class: 'istruzione' }, ISTRUZIONI.aperta));
    const div = crea('div', { class: 'aperta' });
    const inp = crea('input', { type: 'text', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Risposta' });
    div.append(inp);
    box.append(div);
    return {
      risposto: () => inp.value.trim(),
      verifica() {
        const ok = d.risposte.some(r => norma(r) === norma(inp.value));
        inp.classList.add(ok ? 'giusta' : 'sbagliata');
        inp.disabled = true;
        return { ok, risposta: d.risposte[0] };
      },
    };
  },

  numero(d, box) {
    box.append(crea('p', { class: 'istruzione' }, ISTRUZIONI.numero));
    const div = crea('div', { class: 'numero' });
    const inp = crea('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-label': 'Numero' });
    div.append(inp);
    if (d.unita) div.append(document.createTextNode(` ${d.unita}`));
    box.append(div);
    return {
      risposto: () => inp.value.trim(),
      verifica() {
        const v = parseFloat(inp.value.replace(',', '.'));
        const ok = Number.isFinite(v) && Math.abs(v - d.risposta) <= (d.tolleranza || 0);
        inp.classList.add(ok ? 'giusta' : 'sbagliata');
        inp.disabled = true;
        return { ok, risposta: `${String(d.risposta).replace('.', ',')}${d.unita ? ' ' + d.unita : ''}` };
      },
    };
  },
};

async function avvia() {
  const id = new URLSearchParams(location.search).get('lezione') || '';
  const box = $('quiz');
  if (!/^[a-z0-9-]+$/.test(id)) { box.innerHTML = '<p class="errore">Quiz non trovato.</p>'; return; }
  let quiz, lezione;
  try {
    const [q, el] = await Promise.all([fetch(`../${id}/quiz.json`), fetch('../lezioni.json')]);
    if (!q.ok) throw new Error('quiz');
    quiz = await q.json();
    lezione = (await el.json()).lezioni.find(l => l.id === id);
  } catch (e) { box.innerHTML = '<p class="errore">Non riesco a caricare il quiz. Ricarica la pagina.</p>'; return; }

  const titolo = quiz.titolo || (lezione ? `Quiz: ${lezione.titolo}` : 'Quiz');
  document.title = titolo;
  $('titolo').textContent = titolo;
  $('back').href = `../${id}/`;
  $('back').textContent = `← ${lezione ? lezione.titolo : 'Torna alla lezione'}`;

  const domande = quiz.mescola_domande ? mescola(quiz.domande) : quiz.domande;
  let n = 0, giuste = 0;

  function domanda() {
    box.textContent = '';
    const d = domande[n];
    const pan = crea('div', { class: 'pannello' });
    pan.append(crea('div', { class: 'conta', id: 'conta' }, `Domanda ${n + 1} di ${domande.length}`));
    const bar = crea('div', { class: 'avanzamento', 'aria-hidden': 'true' });
    const fill = crea('div');
    fill.style.width = `${(n / domande.length) * 100}%`;
    bar.append(fill);
    pan.append(bar);
    // In «completa» la frase con gli spazi è il testo stesso; una consegna può stare sopra.
    const intestazione = d.tipo === 'completa' ? d.consegna : d.testo;
    if (intestazione) pan.append(crea('p', { class: 'domanda' }, intestazione));
    if (d.immagine) pan.append(crea('img', { class: 'immagine', src: `../${id}/${d.immagine}`, alt: d.alt || '' }));
    const corpo = crea('div', { class: 'corpo' });
    pan.append(corpo);
    const tipo = TIPI[d.tipo];
    if (!tipo) { corpo.append(crea('p', { class: 'errore' }, `Tipo di domanda sconosciuto: ${d.tipo}`)); }
    const h = tipo ? tipo(d, corpo, n) : { risposto: () => true, verifica: () => ({ ok: false, risposta: '' }) };
    const msg = crea('p', { class: 'conta', 'aria-live': 'polite' });
    const azioni = crea('div', { class: 'azioni' });
    const btn = crea('button', { type: 'button', class: 'btn primario', id: 'controlla' }, 'Controlla');
    azioni.append(btn);
    pan.append(msg, azioni);
    box.append(pan);
    btn.onclick = () => {
      if (btn.dataset.fatto) { n++; n < domande.length ? domanda() : fine(); return; }
      if (!h.risposto()) { msg.textContent = 'Rispondi prima di controllare.'; return; }
      msg.textContent = '';
      const { ok, risposta } = h.verifica();
      if (ok) giuste++;
      const es = crea('div', { class: `esito ${ok ? 'ok' : 'ko'}`, role: 'status' });
      es.append(crea('div', { class: 'titolo' }, ok ? '✓ Giusto!' : '✗ Non è giusto.'));
      if (!ok && risposta) es.append(crea('div', {}, `Risposta giusta: ${risposta}`));
      if (d.spiegazione) es.append(crea('div', {}, d.spiegazione));
      pan.insertBefore(es, msg);
      btn.dataset.fatto = '1';
      btn.textContent = n < domande.length - 1 ? 'Avanti →' : 'Vedi il risultato';
      btn.focus();
    };
  }

  function fine() {
    box.textContent = '';
    const tot = domande.length;
    let best = null;
    try { best = JSON.parse(localStorage.getItem(`lezioni-quiz-${id}`) || 'null'); } catch (e) { /* niente */ }
    const record = !best || giuste > best.giuste || best.totale !== tot;
    if (record) { try { localStorage.setItem(`lezioni-quiz-${id}`, JSON.stringify({ giuste, totale: tot })); } catch (e) { /* niente */ } }
    const pan = crea('div', { class: 'pannello', id: 'fine' });
    pan.append(crea('div', { class: 'conta' }, 'Risultato'));
    pan.append(crea('div', { class: 'punteggio' }, `${giuste} / ${tot}`));
    const frase = giuste === tot ? 'Tutte giuste. Ottimo lavoro!' : giuste >= tot * 0.7 ? 'Molto bene!' : giuste >= tot / 2 ? 'Ci sei quasi: riguarda il video e riprova.' : 'Riguarda il video, poi riprova il quiz.';
    pan.append(crea('p', {}, frase));
    pan.append(crea('p', { class: 'conta' }, record && best ? 'Nuovo miglior punteggio!' : best ? `Miglior punteggio: ${best.giuste} / ${best.totale}` : ''));
    const azioni = crea('div', { class: 'azioni' });
    const rifai = crea('button', { type: 'button', class: 'btn primario', id: 'rifai' }, 'Rifai il quiz');
    rifai.onclick = () => { n = 0; giuste = 0; domanda(); };
    azioni.append(rifai, crea('a', { class: 'btn', href: `../${id}/` }, 'Torna alla lezione'));
    pan.append(azioni);
    box.append(pan);
  }

  domanda();
}

// Una pagina che usa solo i tipi di domanda (per esempio quadrilateri/quiz/) mette window.SOLO_TIPI = true.
if (!window.SOLO_TIPI) avvia();
