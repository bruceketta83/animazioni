/* Pagina di una lezione: il link in alto torna alla materia, e sotto il video (o il film,
   o il laboratorio) compaiono i riquadri del quiz e delle flashcard, se la lezione li ha (vedi lezioni.json).
   Posizione dei riquadri: #dopo-qui se c'è, altrimenti dopo .meta o dopo il video, altrimenti in fondo a <main>. */
(async () => {
  const id = location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop();
  let dati;
  try { dati = await (await fetch('../lezioni.json')).json(); } catch (e) { return; }
  const l = dati.lezioni.find(x => x.id === id);
  if (!l) return;
  const m = dati.materie.find(x => x.id === l.materia);
  const back = document.querySelector('a.back');
  if (back && m) {
    back.href = `../#${m.id}`;
    // Link con solo la freccia (pagine interattive): cambia l'etichetta, non il testo.
    if (back.hasAttribute('aria-label')) { back.setAttribute('aria-label', m.nome); back.title = m.nome; }
    else back.textContent = `← ${m.nome}`;
  }
  if (!l.quiz && !l.flashcard) return;

  const sez = document.createElement('section');
  sez.className = 'dopo';
  const titolo = { video: 'Dopo il video', film: 'Dopo il film', interattivo: 'Mettiti alla prova', schema: 'Mettiti alla prova' }[l.tipo] || 'Mettiti alla prova';
  sez.setAttribute('aria-label', titolo);
  const h = document.createElement('h2');
  h.textContent = titolo;
  const righe = document.createElement('div');
  righe.className = 'righe';
  sez.append(h, righe);

  async function riquadro(tipo, href, titolo, file, descrivi) {
    const a = document.createElement('a');
    a.href = href;
    a.dataset.riquadro = tipo;
    const t = document.createElement('strong');
    t.textContent = titolo;
    const s = document.createElement('span');
    a.append(t, s);
    righe.append(a);
    try { s.textContent = descrivi(await (await fetch(file)).json()); } catch (e) { s.textContent = ''; }
  }
  const pronti = [];
  if (l.quiz) pronti.push(riquadro('quiz', `../quiz/?lezione=${id}`, '❓ Quiz', 'quiz.json', q => {
    const n = q.domande.length;
    let txt = `${n} ${n === 1 ? 'domanda' : 'domande'}`;
    try {
      const best = JSON.parse(localStorage.getItem(`lezioni-quiz-${id}`) || 'null');
      if (best) txt += ` · Miglior punteggio: ${best.giuste}/${best.totale}`;
    } catch (e) { /* senza salvataggio */ }
    return txt;
  }));
  if (l.flashcard) pronti.push(riquadro('flashcard', `../flashcard/?lezione=${id}`, '🃏 Flashcard', 'flashcard.json', f => {
    const n = f.carte.length;
    return `${n} ${n === 1 ? 'carta' : 'carte'} da ripassare`;
  }));
  const qui = document.getElementById('dopo-qui');
  const dove = document.querySelector('.meta') || document.querySelector('video');
  if (qui) qui.append(sez); else if (dove) dove.after(sez); else document.querySelector('main').append(sez);
  await Promise.all(pronti);
})();
