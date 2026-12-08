/* Pagina delle lezioni: crea le sezioni per materia e le schede da lezioni.json.
   Ordine: le materie come in lezioni.json; dentro ogni materia, le lezioni come in lezioni.json
   (cioè nell'ordine delle lezioni, non per data). */
const TIPI = { video: '▶ Video', film: '🎞 Film', interattivo: '🧪 Interattivo', schema: '📄 Schema' };

function crea(tag, attr = {}, testo) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (testo != null) e.textContent = testo;
  return e;
}

const conta = (n) => `${n} ${n === 1 ? 'lezione' : 'lezioni'}`;

function scheda(l) {
  const a = crea('a', { class: 'card', href: `${l.id}/`, 'data-tipo': l.tipo, 'data-id': l.id });
  a.append(crea('img', { src: l.copertina, alt: l.alt || '', width: 720, height: 446, loading: 'lazy' }));
  const body = crea('div', { class: 'body' });
  body.append(crea('h3', {}, l.titolo), crea('p', {}, l.descrizione));
  const meta = crea('div', { class: 'meta' });
  for (const t of [l.lingua, l.durata].filter(Boolean)) meta.append(crea('span', {}, t));
  if (meta.children.length) body.append(meta);
  // Che cosa contiene la lezione: sempre un simbolo e una parola, mai solo un colore.
  const c = crea('div', { class: 'contenuti', 'aria-label': 'Contenuti della lezione' });
  c.append(crea('span', {}, TIPI[l.tipo] || l.tipo));
  // Lezione con anche lo schema in PDF (campo "schema": true), per esempio una pagina interattiva.
  if (l.schema && l.tipo !== 'schema') c.append(crea('span', {}, TIPI.schema));
  if (l.quiz) c.append(crea('span', {}, '❓ Quiz'));
  if (l.flashcard) c.append(crea('span', {}, '🃏 Flashcard'));
  body.append(c);
  a.append(body);
  return a;
}

async function elenco() {
  const box = document.getElementById('elenco');
  const nav = document.getElementById('materie-nav');
  try {
    const dati = await (await fetch('lezioni.json')).json();
    box.textContent = '';
    for (const m of dati.materie) {
      const lezioni = dati.lezioni.filter(l => l.materia === m.id);
      if (!lezioni.length) continue;
      const tasto = crea('a', { href: `#${m.id}`, style: `--colore:${m.colore}` });
      tasto.append(crea('span', { 'aria-hidden': 'true' }, m.icona), document.createTextNode(m.nome), crea('span', { class: 'n' }, String(lezioni.length)));
      tasto.setAttribute('aria-label', `${m.nome}: ${conta(lezioni.length)}`);
      nav.append(tasto);
      const sez = crea('section', { class: 'materia', id: m.id, style: `--colore:${m.colore}`, 'aria-labelledby': `t-${m.id}` });
      const h = crea('h2', { id: `t-${m.id}` });
      h.append(crea('span', { 'aria-hidden': 'true' }, m.icona), document.createTextNode(m.nome), crea('span', { class: 'n' }, conta(lezioni.length)));
      const grid = crea('div', { class: 'grid' });
      lezioni.forEach(l => grid.append(scheda(l)));
      sez.append(h, grid);
      box.append(sez);
    }
    // Se l'indirizzo ha #materia (per esempio dalla pagina iniziale), scende alla sezione.
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (e) {
    box.innerHTML = '<p class="errore">Non riesco a caricare l\'elenco delle lezioni. Ricarica la pagina.</p>';
  }
}

elenco();
