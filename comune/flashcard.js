/* Motore delle flashcard: flashcard/?lezione=atomo legge atomo/flashcard.json.
   Formato: { "carte": [ { "fronte": "...", "retro": "...", "immagine": "facoltativa.webp" } ] }
   Tocca la carta per girarla. «La so» la toglie dal mazzo, «Da ripassare» la rimette in fondo. */
const $ = (id) => document.getElementById(id);

function crea(tag, attr = {}, testo) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (testo != null) e.textContent = testo;
  return e;
}

function mescola(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

async function avvia() {
  const id = new URLSearchParams(location.search).get('lezione') || '';
  const box = $('carte');
  if (!/^[a-z0-9-]+$/.test(id)) { box.innerHTML = '<p class="errore">Flashcard non trovate.</p>'; return; }
  let dati, lezione;
  try {
    const [f, el] = await Promise.all([fetch(`../${id}/flashcard.json`), fetch('../lezioni.json')]);
    if (!f.ok) throw new Error('flashcard');
    dati = await f.json();
    lezione = (await el.json()).lezioni.find(l => l.id === id);
  } catch (e) { box.innerHTML = '<p class="errore">Non riesco a caricare le flashcard. Ricarica la pagina.</p>'; return; }

  const titolo = dati.titolo || (lezione ? `Flashcard: ${lezione.titolo}` : 'Flashcard');
  document.title = titolo;
  $('titolo').textContent = titolo;
  $('back').href = `../${id}/`;
  $('back').textContent = `← ${lezione ? lezione.titolo : 'Torna alla lezione'}`;

  const tutte = dati.carte;
  let mazzo, sapute;
  const ricomincia = (misto) => { mazzo = misto ? mescola(tutte) : [...tutte]; sapute = 0; mostra(); };

  function faccia(cls, etichetta, testo, img) {
    const f = crea('div', { class: `faccia ${cls}` });
    f.append(crea('small', {}, etichetta));
    if (img) f.append(crea('img', { src: `../${id}/${img}`, alt: '' }));
    f.append(crea('div', { class: 'testo' }, testo));
    return f;
  }

  function mostra() {
    box.textContent = '';
    const pan = crea('div', { class: 'pannello' });
    if (!mazzo.length) {
      pan.append(crea('div', { class: 'punteggio' }, '✓'), crea('p', {}, `Hai ripassato tutte le ${tutte.length} carte.`));
      const az = crea('div', { class: 'azioni' });
      const di = crea('button', { type: 'button', class: 'btn primario', id: 'ricomincia' }, 'Ricomincia');
      di.onclick = () => ricomincia(true);
      az.append(di, crea('a', { class: 'btn', href: `../${id}/` }, 'Torna alla lezione'));
      pan.append(az);
      box.append(pan);
      di.focus();
      return;
    }
    const c = mazzo[0];
    pan.append(crea('div', { class: 'conta', id: 'conta' }, `Da ripassare: ${mazzo.length} · Sapute: ${sapute} di ${tutte.length}`));
    const bar = crea('div', { class: 'avanzamento', 'aria-hidden': 'true' });
    const fill = crea('div');
    fill.style.width = `${(sapute / tutte.length) * 100}%`;
    bar.append(fill);
    pan.append(bar);
    const carta = crea('div', { class: 'carta', id: 'carta', role: 'button', tabindex: '0', 'aria-label': 'Carta: tocca per girarla', 'aria-pressed': 'false' });
    const interno = crea('div', { class: 'interno' });
    const fronte = faccia('fronte', 'Domanda', c.fronte, c.immagine);
    const retro = faccia('retro', 'Risposta', c.retro, c.immagine_retro);
    retro.setAttribute('aria-hidden', 'true');
    interno.append(fronte, retro);
    carta.append(interno);
    // L'altezza della carta segue il testo più lungo dei due lati.
    requestAnimationFrame(() => {
      const h = Math.max(fronte.scrollHeight, retro.scrollHeight, 240);
      interno.style.minHeight = `${h}px`;
    });
    const az = crea('div', { class: 'azioni' });
    const gira = crea('button', { type: 'button', class: 'btn', id: 'gira' }, '↺ Gira la carta');
    const no = crea('button', { type: 'button', class: 'btn', id: 'ripasso', disabled: '' }, '✗ Da ripassare');
    const si = crea('button', { type: 'button', class: 'btn primario', id: 'laso', disabled: '' }, '✓ La so');
    const girala = () => {
      const g = carta.classList.toggle('girata');
      carta.setAttribute('aria-pressed', String(g));
      fronte.setAttribute('aria-hidden', String(g));
      retro.setAttribute('aria-hidden', String(!g));
      no.disabled = si.disabled = false;
    };
    carta.onclick = girala;
    carta.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); girala(); } };
    gira.onclick = girala;
    si.onclick = () => { mazzo.shift(); sapute++; mostra(); };
    no.onclick = () => { mazzo.push(mazzo.shift()); mostra(); };
    az.append(gira, no, si);
    const mix = crea('button', { type: 'button', class: 'btn', id: 'mescola' }, '🔀 Mescola');
    mix.onclick = () => ricomincia(true);
    const az2 = crea('div', { class: 'azioni' });
    az2.append(mix);
    pan.append(carta, az, az2);
    box.append(pan);
  }

  ricomincia(false);
}

avvia();
