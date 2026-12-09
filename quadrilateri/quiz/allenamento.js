/* Allenamento sui quadrilateri: un quiz che ripete gli argomenti sbagliati.
   - Ogni domanda ha un argomento e un livello (1 riconoscere, 2 usare la formula, 3 formula inversa).
   - Le domande arrivano da ../quiz.json (domande fisse con "argomento" e "livello")
     e dai generatori qui sotto (numeri nuovi ogni volta, con la figura).
   - Padronanza per argomento da 0 a 5, salvata nel browser (localStorage).
     Giusta: +1 (+0,5 con il passo passo). Due giuste di fila senza aiuto: il livello sale.
     Sbagliata: −2, il livello scende di 1 e l'argomento torna dopo 2 o 3 domande.
   - Gli argomenti con la padronanza più bassa e quelli non visti da più tempo escono più spesso.
   Usa i tipi di domanda di ../../comune/quiz.js (TIPI, crea). Parametro per i test: ?domande=N. */
'use strict';

const CHIAVE = 'lezioni-allenamento-quadrilateri';
const ARGOMENTI = [
  { id: 'angoli', nome: 'Somma degli angoli', pagina: 1 },
  { id: 'misure', nome: 'Perimetro o area', pagina: 1 },
  { id: 'figure', nome: 'Riconoscere le figure', pagina: 1 },
  { id: 'parallelogramma', nome: 'Parallelogramma', pagina: 2 },
  { id: 'rettangolo', nome: 'Rettangolo', pagina: 2 },
  { id: 'quadrato', nome: 'Quadrato', pagina: 2 },
  { id: 'rombo', nome: 'Rombo', pagina: 3 },
  { id: 'trapezio', nome: 'Trapezio', pagina: 3 },
  { id: 'deltoide', nome: 'Deltoide', pagina: 3 },
];
const NOME = Object.fromEntries(ARGOMENTI.map(a => [a.id, a.nome]));
const LIVELLI = { 1: 'riconoscere', 2: 'usare la formula', 3: 'formula inversa' };

// ---------- numeri e testo ----------
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const uno = (a) => a[Math.floor(Math.random() * a.length)];
const num = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
function opzioni(giusta, sbagliate) {
  const o = mescola([giusta, ...sbagliate.filter((s, i, a) => s !== giusta && a.indexOf(s) === i).slice(0, 3)]);
  return { opzioni: o, giuste: [o.indexOf(giusta)] };
}
const formule = (giusta, ...altre) => opzioni(giusta, altre);

// ---------- figure (SVG) ----------
const COL = { base: '#d9731a', h: '#2c6fb7', diag: '#2e9d6a', ink: '#1f2a38', fill: '#dce8f5', fill2: '#f9d9b5', tile: '#fbe9c8', grid: '#c9b48e' };
const pt = (p) => p.map(([x, y]) => `${x},${y}`).join(' ');
const poli = (p, f = COL.fill) => `<polygon points="${pt(p)}" fill="${f}" stroke="${COL.ink}" stroke-width="3" stroke-linejoin="round"/>`;
const seg = (a, b, c, w, d = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`;
const base = (a, b) => seg(a, b, COL.base, 7);
const alt = (a, b) => seg(a, b, COL.h, 4, '9 7');
const dia = (a, b) => seg(a, b, COL.diag, 4, '1 9');
const scr = (x, y, s, anc = 'middle') => s ? `<text x="${x}" y="${y}" text-anchor="${anc}">${s}</text>` : '';
const ret90 = (x, y, dx, dy) => `<path d="M${x + dx} ${y} L${x + dx} ${y + dy} L${x} ${y + dy}" fill="none" stroke="${COL.ink}" stroke-width="2"/>`;
function tacca(p, q, n = 1) {
  const ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey), ux = ex / L, uy = ey / L, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
  let s = '';
  for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 9; s += seg([mx + ux * o + uy * 10, my + uy * o - ux * 10], [mx + ux * o - uy * 10, my + uy * o + ux * 10], COL.ink, 3); }
  return s;
}
const svg = (corpo, h = 200, w = 320) => `<svg class="figura" viewBox="0 0 ${w} ${h}" role="img" aria-label="Figura della domanda">${corpo}</svg>`;
const FIG = {
  par: (L = {}) => { const A = [30, 160], B = [210, 160], C = [290, 50], D = [110, 50]; return svg(poli([A, B, C, D]) + base(A, B) + (L.h ? alt(D, [110, 160]) + ret90(110, 160, 14, -14) : '') + scr(120, 188, L.b) + scr(118, 112, L.h, 'start') + scr(56, 96, L.l, 'end')); },
  ret: (L = {}) => { const A = [60, 160], B = [260, 160], C = [260, 40], D = [60, 40]; return svg(poli([A, B, C, D]) + base(A, B) + alt(D, A) + scr(160, 188, L.b) + scr(50, 106, L.h, 'end') + scr(160, 106, L.c)); },
  qua: (L = {}) => { const A = [100, 175], B = [240, 175], C = [240, 35], D = [100, 35]; return svg(poli([A, B, C, D]) + base(A, B) + tacca(B, C) + tacca(C, D) + tacca(D, A) + scr(170, 200, L.l) + scr(170, 112, L.c)); },
  rom: (L = {}) => { const T = [160, 12], Rr = [290, 100], Bb = [160, 188], Ll = [30, 100]; return svg(poli([T, Rr, Bb, Ll]) + dia(Ll, Rr) + dia(T, Bb) + tacca(T, Rr) + tacca(Rr, Bb) + tacca(Bb, Ll) + tacca(Ll, T) + scr(222, 92, L.D) + scr(168, 152, L.d, 'start') + scr(80, 46, L.l, 'end'), 200); },
  tra: (L = {}) => { const A = [20, 160], B = [300, 160], C = [215, 50], D = [95, 50]; return svg(poli([A, B, C, D]) + base(A, B) + base(D, C) + (L.h ? alt(D, [95, 160]) + ret90(95, 160, 14, -14) : '') + scr(160, 188, L.B) + scr(155, 38, L.b) + scr(103, 112, L.h, 'start') + scr(48, 100, L.l1, 'end') + scr(266, 100, L.l2, 'start')); },
  del: (L = {}) => { const T = [160, 12], Rr = [235, 72], Bb = [160, 190], Ll = [85, 72]; return svg(poli([T, Rr, Bb, Ll]) + dia(Ll, Rr) + dia(T, Bb) + tacca(T, Rr) + tacca(Ll, T) + tacca(Rr, Bb, 2) + tacca(Bb, Ll, 2) + scr(170, 140, L.D, 'start') + scr(245, 78, L.d, 'start') + scr(112, 36, L.a, 'end') + scr(110, 140, L.c, 'end'), 200); },
  quad: (a, b, c) => { const A = [40, 165], B = [270, 180], C = [295, 45], D = [90, 25]; return svg(poli([A, B, C, D], COL.fill) + scr(72, 154, a, 'start') + scr(250, 166, b, 'end') + scr(270, 66, c, 'end') + scr(104, 50, '?', 'start'), 205); },
  griglia: (b, h) => { const c = 30, x0 = 160 - b * c / 2, y0 = 100 - h * c / 2; let s = `<rect x="${x0}" y="${y0}" width="${b * c}" height="${h * c}" fill="${COL.tile}"/>`; for (let i = 1; i < b; i++) s += seg([x0 + i * c, y0], [x0 + i * c, y0 + h * c], COL.grid, 1.5); for (let j = 1; j < h; j++) s += seg([x0, y0 + j * c], [x0 + b * c, y0 + j * c], COL.grid, 1.5); return svg(s + `<rect x="${x0}" y="${y0}" width="${b * c}" height="${h * c}" fill="none" stroke="${COL.ink}" stroke-width="3"/>` + scr(160, y0 - 8, '1 quadretto = 1 cm', 'middle')); },
  icona: (n) => ({
    quadrato: svg(poli([[100, 175], [240, 175], [240, 35], [100, 35]])), rettangolo: svg(poli([[40, 160], [280, 160], [280, 50], [40, 50]])),
    rombo: svg(poli([[160, 12], [270, 100], [160, 188], [50, 100]])), parallelogramma: svg(poli([[25, 160], [210, 160], [295, 45], [110, 45]])),
    trapezio: svg(poli([[20, 160], [300, 160], [215, 50], [95, 50]])), deltoide: svg(poli([[160, 12], [235, 72], [160, 190], [85, 72]])),
  })[n],
};

// ---------- generatori: GEN[argomento][livello] = [funzioni che creano una domanda] ----------
const vf = (testo, giusta, spiegazione) => ({ tipo: 'vf', testo, giusta, spiegazione });
function problema({ testo, svg, risposta, unita, formula, sbagliate, calcolo, spiegazione }) {
  return { tipo: 'numero', testo, svg, risposta, tolleranza: 0, unita, spiegazione, passi: { ...formule(formula, ...sbagliate), calcolo } };
}
const GEN = {
  angoli: {
    1: [() => uno([
      vf('La somma dei 4 angoli di un quadrilatero è 360°.', true, 'Una diagonale fa due triangoli: 180° + 180° = 360°.'),
      vf('La somma dei 4 angoli di un quadrilatero è 180°.', false, '180° è la somma degli angoli di un triangolo. Il quadrilatero ha due triangoli: 360°.'),
      vf('Una diagonale divide il quadrilatero in due triangoli.', true, 'Sì: per questo gli angoli sommano 180° + 180° = 360°.'),
      vf('Un quadrilatero ha 3 diagonali.', false, 'Un quadrilatero ha 2 diagonali.'),
    ])],
    2: [() => {
      let a, b, c, x;
      do { a = R(13, 24) * 5; b = R(13, 26) * 5; c = R(12, 24) * 5; x = 360 - a - b - c; } while (x < 45 || x > 165);
      const s = a + b + c;
      return problema({ testo: `Tre angoli di un quadrilatero misurano ${a}°, ${b}° e ${c}°. Quanto misura il quarto angolo?`, svg: FIG.quad(`${a}°`, `${b}°`, `${c}°`), risposta: x, unita: '°',
        formula: '? = 360° − (somma degli altri tre)', sbagliate: ['? = 180° − (somma degli altri tre)', '? = somma degli altri tre', '? = 360° : 4'],
        calcolo: `? = 360° − (${a}° + ${b}° + ${c}°)`, spiegazione: `${a}° + ${b}° + ${c}° = ${s}°. Poi 360° − ${s}° = ${x}°.` });
    }],
    3: [() => {
      const x = R(9, 16) * 5;
      return problema({ testo: `In un parallelogramma un angolo misura ${x}°. Quanto misura l’angolo vicino, sullo stesso lato?`, svg: FIG.icona('parallelogramma'), risposta: 180 - x, unita: '°',
        formula: '? = 180° − angolo', sbagliate: ['? = 360° − angolo', '? = angolo', '? = 90° − angolo'], calcolo: `? = 180° − ${x}°`, spiegazione: `Due angoli vicini fanno 180°: 180° − ${x}° = ${180 - x}°.` });
    }, () => {
      const x = R(9, 16) * 5;
      return problema({ testo: `Un trapezio rettangolo ha due angoli retti e un angolo di ${x}°. Quanto misura il quarto angolo?`, svg: FIG.icona('trapezio'), risposta: 180 - x, unita: '°',
        formula: '? = 360° − (90° + 90° + angolo)', sbagliate: ['? = 180° − (90° + angolo)', '? = 360° − angolo', '? = 90° + angolo'], calcolo: `? = 360° − (90° + 90° + ${x}°)`,
        spiegazione: `90° + 90° + ${x}° = ${180 + x}°. Poi 360° − ${180 + x}° = ${180 - x}°.` });
    }],
  },
  misure: {
    1: [() => {
      const [s, g] = uno([['Vuoi recintare un orto. Che cosa calcoli?', 'Perimetro'], ['Vuoi sapere quante piastrelle servono per un pavimento. Che cosa calcoli?', 'Area'],
        ['Vuoi mettere una cornice intorno a un quadro. Che cosa calcoli?', 'Perimetro'], ['Vuoi sapere quanto prato serve per un giardino. Che cosa calcoli?', 'Area'],
        ['Vuoi mettere il battiscopa lungo i muri di una stanza. Che cosa calcoli?', 'Perimetro'], ['Vuoi sapere quanto è grande un tappeto. Che cosa calcoli?', 'Area']]);
      return { tipo: 'scelta', testo: s, opzioni: ['Perimetro', 'Area'], giuste: [g === 'Perimetro' ? 0 : 1],
        spiegazione: g === 'Perimetro' ? 'Il bordo, il recinto: è il perimetro, in cm o m.' : 'Lo spazio dentro: è l’area, in cm² o m².' };
    }],
    2: [() => {
      const b = R(3, 6), h = R(2, 4);
      return problema({ testo: `Quante piastrelle da 1 cm² ci sono? Scrivi l’area.`, svg: FIG.griglia(b, h), risposta: b * h, unita: 'cm²',
        formula: 'A = b × h', sbagliate: ['A = b + h', 'A = 2 × (b + h)', 'A = b × b'], calcolo: `A = ${b} × ${h}`, spiegazione: `${h} righe da ${b} piastrelle: ${b} × ${h} = ${b * h} cm².` });
    }, () => {
      const b = R(3, 6), h = R(2, 4);
      return problema({ testo: `Quanto è lungo il recinto intorno al rettangolo? Scrivi il perimetro.`, svg: FIG.griglia(b, h), risposta: 2 * (b + h), unita: 'cm',
        formula: 'P = 2 × (b + h)', sbagliate: ['P = b × h', 'P = b + h', 'P = 4 × b'], calcolo: `P = 2 × (${b} + ${h})`, spiegazione: `${b} + ${h} + ${b} + ${h} = 2 × ${b + h} = ${2 * (b + h)} cm.` });
    }],
    3: [() => {
      const b = R(4, 9), h = R(2, b - 1), A = b * h, P = 2 * (b + h);
      const o = opzioni(`${A} cm²`, [`${P} cm²`, `${A} cm`, `${b + h} cm²`]);
      return { tipo: 'scelta', testo: `Un rettangolo ha b = ${b} cm e h = ${h} cm. Qual è la sua area?`, svg: FIG.ret({ b: `b = ${b} cm`, h: `h = ${h} cm` }), ...o,
        spiegazione: `A = b × h = ${b} × ${h} = ${A} cm². ${P} cm è il perimetro. L’area si scrive in cm².` };
    }],
  },
  figure: {
    1: [() => {
      const n = uno(['quadrato', 'rettangolo', 'rombo', 'parallelogramma', 'trapezio', 'deltoide']);
      const N = (s) => s[0].toUpperCase() + s.slice(1);
      const o = opzioni(N(n), mescola(['Quadrato', 'Rettangolo', 'Rombo', 'Parallelogramma', 'Trapezio', 'Deltoide']));
      return { tipo: 'scelta', testo: 'Che figura è?', svg: FIG.icona(n), ...o, spiegazione: `È un ${n}.` };
    }],
    2: [() => {
      const [p, n] = uno([['4 lati uguali e 4 angoli retti.', 'Quadrato'], ['4 angoli retti e i lati vicini diversi.', 'Rettangolo'], ['4 lati uguali e gli angoli non retti.', 'Rombo'],
        ['Solo due lati paralleli.', 'Trapezio'], ['Due coppie di lati vicini uguali e nessun lato parallelo.', 'Deltoide'], ['Lati opposti paralleli, angoli non retti, lati vicini diversi.', 'Parallelogramma']]);
      const o = opzioni(n, mescola(['Quadrato', 'Rettangolo', 'Rombo', 'Trapezio', 'Deltoide', 'Parallelogramma']));
      return { tipo: 'scelta', testo: `Quale figura ha ${p[0].toLowerCase()}${p.slice(1)}`, ...o, spiegazione: `È il ${n.toLowerCase()}.` };
    }],
    3: [() => uno([
      vf('Ogni quadrato è anche un rombo.', true, 'Il quadrato ha 4 lati uguali: è un rombo con 4 angoli retti.'),
      vf('Ogni rombo è anche un quadrato.', false, 'Il rombo ha 4 lati uguali, ma di solito gli angoli non sono retti.'),
      vf('Ogni rettangolo è un parallelogramma.', true, 'Il rettangolo ha i lati opposti paralleli: è un parallelogramma con 4 angoli retti.'),
      vf('Il trapezio è un parallelogramma.', false, 'Il trapezio ha solo due lati paralleli.'),
      vf('Ogni quadrato è anche un rettangolo.', true, 'Il quadrato ha 4 angoli retti: è un rettangolo con i lati uguali.'),
      vf('Il deltoide ha i lati opposti paralleli.', false, 'Nel deltoide sono uguali i lati vicini, e non ci sono lati paralleli.'),
    ])],
  },
  parallelogramma: {
    1: [() => ({ tipo: 'scelta', testo: 'Qual è la formula dell’area del parallelogramma?', svg: FIG.par({ b: 'b', h: 'h', l: 'l' }), ...formule('A = b × h', 'A = b × l', 'A = 2 × (b + l)', 'A = b × h : 2'), spiegazione: 'A = b × h: si usa l’altezza, non il lato obliquo.' })],
    2: [() => {
      const b = R(4, 12), h = R(2, Math.min(9, b - 1)), l = h + R(1, 3);
      return problema({ testo: `Un parallelogramma ha b = ${b} cm, h = ${h} cm e il lato obliquo l = ${l} cm. Quanto misura l’area?`, svg: FIG.par({ b: `b = ${b}`, h: `h = ${h}`, l: `l = ${l}` }), risposta: b * h, unita: 'cm²',
        formula: 'A = b × h', sbagliate: ['A = b × l', 'A = 2 × (b + l)', 'A = b × h : 2'], calcolo: `A = ${b} × ${h}`, spiegazione: `A = b × h = ${b} × ${h} = ${b * h} cm². Il lato obliquo (${l} cm) non serve per l’area.` });
    }, () => {
      const b = R(4, 12), l = R(3, 9);
      return problema({ testo: `Un parallelogramma ha b = ${b} cm e il lato obliquo l = ${l} cm. Quanto misura il perimetro?`, svg: FIG.par({ b: `b = ${b}`, l: `l = ${l}` }), risposta: 2 * (b + l), unita: 'cm',
        formula: 'P = 2 × (b + l)', sbagliate: ['P = b × l', 'P = b + l', 'P = 4 × b'], calcolo: `P = 2 × (${b} + ${l})`, spiegazione: `P = 2 × (${b} + ${l}) = 2 × ${b + l} = ${2 * (b + l)} cm.` });
    }],
    3: [() => {
      const b = R(3, 10), h = R(2, 9), A = b * h;
      return problema({ testo: `Un parallelogramma ha l’area di ${A} cm² e la base di ${b} cm. Quanto misura l’altezza?`, svg: FIG.par({ b: `b = ${b}`, h: 'h = ?' }), risposta: h, unita: 'cm',
        formula: 'h = A : b', sbagliate: ['h = A × b', 'h = A − b', 'h = b : A'], calcolo: `h = ${A} : ${b}`, spiegazione: `h = A : b = ${A} : ${b} = ${h} cm. Controllo: ${b} × ${h} = ${A} ✔` });
    }, () => {
      const b = R(4, 12), l = R(3, 9), P = 2 * (b + l);
      return problema({ testo: `Un parallelogramma ha il perimetro di ${P} cm e la base di ${b} cm. Quanto misura il lato obliquo?`, svg: FIG.par({ b: `b = ${b}`, l: 'l = ?' }), risposta: l, unita: 'cm',
        formula: 'l = P : 2 − b', sbagliate: ['l = P − b', 'l = P : 4', 'l = P × 2 − b'], calcolo: `l = ${P} : 2 − ${b}`, spiegazione: `${P} : 2 = ${P / 2}. Poi ${P / 2} − ${b} = ${l} cm.` });
    }],
  },
  rettangolo: {
    1: [() => ({ tipo: 'scelta', testo: 'Qual è la formula del perimetro del rettangolo?', svg: FIG.ret({ b: 'b', h: 'h' }), ...formule('P = 2 × (b + h)', 'P = b × h', 'P = b + h', 'P = 4 × b'), spiegazione: 'Due basi e due altezze: P = 2 × (b + h).' })],
    2: [() => {
      const b = R(3, 12), h = R(2, 9);
      return problema({ testo: `Un rettangolo ha b = ${b} cm e h = ${h} cm. Quanto misura l’area?`, svg: FIG.ret({ b: `b = ${b} cm`, h: `h = ${h} cm` }), risposta: b * h, unita: 'cm²',
        formula: 'A = b × h', sbagliate: ['A = 2 × (b + h)', 'A = b + h', 'A = b × h : 2'], calcolo: `A = ${b} × ${h}`, spiegazione: `A = ${b} × ${h} = ${b * h} cm².` });
    }, () => {
      const b = R(3, 12), h = R(2, 9);
      return problema({ testo: `Un rettangolo ha b = ${b} cm e h = ${h} cm. Quanto misura il perimetro?`, svg: FIG.ret({ b: `b = ${b} cm`, h: `h = ${h} cm` }), risposta: 2 * (b + h), unita: 'cm',
        formula: 'P = 2 × (b + h)', sbagliate: ['P = b × h', 'P = b + h', 'P = 4 × b'], calcolo: `P = 2 × (${b} + ${h})`, spiegazione: `P = 2 × (${b} + ${h}) = 2 × ${b + h} = ${2 * (b + h)} cm.` });
    }],
    3: [() => {
      const b = R(3, 10), h = R(2, 9), A = b * h;
      return problema({ testo: `Un rettangolo ha l’area di ${A} cm² e la base di ${b} cm. Quanto misura l’altezza?`, svg: FIG.ret({ b: `b = ${b} cm`, h: 'h = ?', c: `A = ${A} cm²` }), risposta: h, unita: 'cm',
        formula: 'h = A : b', sbagliate: ['h = A × b', 'h = A − b', 'h = A : 2'], calcolo: `h = ${A} : ${b}`, spiegazione: `h = ${A} : ${b} = ${h} cm. Controllo: ${b} × ${h} = ${A} ✔` });
    }, () => {
      const b = R(4, 12), h = R(2, 9), P = 2 * (b + h);
      return problema({ testo: `Un rettangolo ha il perimetro di ${P} cm e la base di ${b} cm. Quanto misura l’altezza?`, svg: FIG.ret({ b: `b = ${b} cm`, h: 'h = ?', c: `P = ${P} cm` }), risposta: h, unita: 'cm',
        formula: 'h = P : 2 − b', sbagliate: ['h = P − b', 'h = P : 4', 'h = P : b'], calcolo: `h = ${P} : 2 − ${b}`, spiegazione: `${P} : 2 = ${P / 2}. Poi ${P / 2} − ${b} = ${h} cm.` });
    }],
  },
  quadrato: {
    1: [() => ({ tipo: 'scelta', testo: 'Qual è la formula dell’area del quadrato?', svg: FIG.qua({ l: 'l' }), ...formule('A = l × l', 'A = 4 × l', 'A = l + l', 'A = l × 2'), spiegazione: 'A = l × l = l². Il perimetro invece è 4 × l.' })],
    2: [() => {
      const l = R(2, 12);
      return problema({ testo: `Un quadrato ha il lato di ${l} cm. Quanto misura il perimetro?`, svg: FIG.qua({ l: `l = ${l} cm` }), risposta: 4 * l, unita: 'cm',
        formula: 'P = 4 × l', sbagliate: ['P = l × l', 'P = 2 × l', 'P = l + 4'], calcolo: `P = 4 × ${l}`, spiegazione: `P = 4 × ${l} = ${4 * l} cm.` });
    }, () => {
      const l = R(2, 12);
      return problema({ testo: `Un quadrato ha il lato di ${l} cm. Quanto misura l’area?`, svg: FIG.qua({ l: `l = ${l} cm` }), risposta: l * l, unita: 'cm²',
        formula: 'A = l × l', sbagliate: ['A = 4 × l', 'A = l + l', 'A = l × 2'], calcolo: `A = ${l} × ${l}`, spiegazione: `A = ${l} × ${l} = ${l * l} cm².` });
    }],
    3: [() => {
      const l = R(2, 15), P = 4 * l;
      return problema({ testo: `Un quadrato ha il perimetro di ${P} cm. Quanto misura il lato?`, svg: FIG.qua({ l: 'l = ?', c: `P = ${P} cm` }), risposta: l, unita: 'cm',
        formula: 'l = P : 4', sbagliate: ['l = P : 2', 'l = P × 4', 'l = P − 4'], calcolo: `l = ${P} : 4`, spiegazione: `l = ${P} : 4 = ${l} cm. Controllo: 4 × ${l} = ${P} ✔` });
    }, () => {
      const l = R(2, 10), A = l * l;
      return problema({ testo: `Un quadrato ha l’area di ${A} cm². Quanto misura il lato?`, svg: FIG.qua({ l: 'l = ?', c: `A = ${A} cm²` }), risposta: l, unita: 'cm',
        formula: 'l = √A (il numero che per sé stesso fa A)', sbagliate: ['l = A : 4', 'l = A : 2', 'l = A × 2'], calcolo: `? × ? = ${A}`, spiegazione: `${l} × ${l} = ${A}, quindi l = ${l} cm.` });
    }],
  },
  rombo: {
    1: [() => ({ tipo: 'scelta', testo: 'Qual è la formula dell’area del rombo?', svg: FIG.rom({ D: 'D', d: 'd' }), ...formule('A = D × d : 2', 'A = D × d', 'A = 4 × l', 'A = (D + d) × 2'), spiegazione: 'Il rombo è metà del rettangolo D × d: A = D × d : 2.' })],
    2: [() => {
      let D, d; do { D = R(4, 14); d = R(2, D - 1); } while ((D * d) % 2);
      return problema({ testo: `Un rombo ha le diagonali D = ${D} cm e d = ${d} cm. Quanto misura l’area?`, svg: FIG.rom({ D: `D = ${D}`, d: `d = ${d}` }), risposta: D * d / 2, unita: 'cm²',
        formula: 'A = D × d : 2', sbagliate: ['A = D × d', 'A = D + d', 'A = (D + d) × 2'], calcolo: `A = ${D} × ${d} : 2`, spiegazione: `${D} × ${d} = ${D * d}. Poi ${D * d} : 2 = ${D * d / 2} cm².` });
    }, () => {
      const l = R(3, 12);
      return problema({ testo: `Un rombo ha il lato di ${l} cm. Quanto misura il perimetro?`, svg: FIG.rom({ l: `l = ${l}` }), risposta: 4 * l, unita: 'cm',
        formula: 'P = 4 × l', sbagliate: ['P = l × l', 'P = 2 × l', 'P = D × d : 2'], calcolo: `P = 4 × ${l}`, spiegazione: `I 4 lati sono uguali: 4 × ${l} = ${4 * l} cm.` });
    }],
    3: [() => {
      let D, d; do { D = R(4, 14); d = R(2, D - 1); } while ((D * d) % 2);
      const A = D * d / 2;
      return problema({ testo: `Un rombo ha l’area di ${A} cm² e la diagonale maggiore D = ${D} cm. Quanto misura la diagonale minore?`, svg: FIG.rom({ D: `D = ${D}`, d: 'd = ?' }), risposta: d, unita: 'cm',
        formula: 'd = 2 × A : D', sbagliate: ['d = A : D', 'd = A × D', 'd = A − D'], calcolo: `d = 2 × ${A} : ${D}`, spiegazione: `2 × ${A} = ${2 * A}. Poi ${2 * A} : ${D} = ${d} cm.` });
    }],
  },
  trapezio: {
    1: [() => ({ tipo: 'scelta', testo: 'Quali lati sono paralleli nel trapezio?', svg: FIG.tra({ B: 'B', b: 'b' }), ...opzioni('Solo le due basi', ['Tutti i lati', 'I due lati obliqui', 'Nessun lato']), spiegazione: 'Il trapezio ha solo due lati paralleli: la base maggiore B e la base minore b.' }),
      () => ({ tipo: 'scelta', testo: 'Qual è la formula dell’area del trapezio?', svg: FIG.tra({ B: 'B', b: 'b', h: 'h' }), ...formule('A = (B + b) × h : 2', 'A = B × b', 'A = (B + b) × 2', 'A = B × h'), spiegazione: 'Due trapezi uguali fanno un parallelogramma di base B + b: il trapezio è la metà.' })],
    2: [() => {
      let B, b, h; do { B = R(6, 14); b = R(2, B - 2); h = R(2, 8); } while (((B + b) * h) % 2);
      return problema({ testo: `Un trapezio ha B = ${B} cm, b = ${b} cm e h = ${h} cm. Quanto misura l’area?`, svg: FIG.tra({ B: `B = ${B}`, b: `b = ${b}`, h: `h = ${h}` }), risposta: (B + b) * h / 2, unita: 'cm²',
        formula: 'A = (B + b) × h : 2', sbagliate: ['A = B × b × h', 'A = (B + b) × h', 'A = (B + b) : 2'], calcolo: `A = (${B} + ${b}) × ${h} : 2`, spiegazione: `${B} + ${b} = ${B + b}. ${B + b} × ${h} = ${(B + b) * h}. ${(B + b) * h} : 2 = ${(B + b) * h / 2} cm².` });
    }, () => {
      const B = R(8, 14), b = R(3, B - 3), l1 = R(3, 7), l2 = R(3, 7), P = B + b + l1 + l2;
      return problema({ testo: `Un trapezio ha B = ${B} cm, b = ${b} cm e i lati obliqui di ${l1} cm e ${l2} cm. Quanto misura il perimetro?`, svg: FIG.tra({ B: `B = ${B}`, b: `b = ${b}`, l1: `${l1}`, l2: `${l2}` }), risposta: P, unita: 'cm',
        formula: 'P = B + b + l₁ + l₂', sbagliate: ['P = (B + b) × 2', 'P = B × b', 'P = (B + b) × h : 2'], calcolo: `P = ${B} + ${b} + ${l1} + ${l2}`, spiegazione: `${B} + ${b} + ${l1} + ${l2} = ${P} cm.` });
    }],
    3: [() => {
      let B, b, h; do { B = R(6, 14); b = R(2, B - 2); h = R(2, 8); } while (((B + b) * h) % 2);
      const A = (B + b) * h / 2;
      return problema({ testo: `Un trapezio ha l’area di ${A} cm², B = ${B} cm e b = ${b} cm. Quanto misura l’altezza?`, svg: FIG.tra({ B: `B = ${B}`, b: `b = ${b}`, h: 'h = ?' }), risposta: h, unita: 'cm',
        formula: 'h = 2 × A : (B + b)', sbagliate: ['h = A : (B + b)', 'h = A × (B + b)', 'h = 2 × A − (B + b)'], calcolo: `h = 2 × ${A} : (${B} + ${b})`, spiegazione: `2 × ${A} = ${2 * A}. ${B} + ${b} = ${B + b}. ${2 * A} : ${B + b} = ${h} cm.` });
    }],
  },
  deltoide: {
    1: [() => uno([
      { tipo: 'scelta', testo: 'Qual è la formula dell’area del deltoide?', svg: FIG.del({ D: 'D', d: 'd' }), ...formule('A = D × d : 2', 'A = D × d', 'A = 2 × (a + c)', 'A = D + d'), spiegazione: 'Come il rombo: il deltoide è metà del rettangolo D × d.' },
      vf('Nel deltoide le diagonali sono perpendicolari.', true, 'Sì: le diagonali si incontrano ad angolo retto.'),
      vf('Nel deltoide i lati opposti sono uguali.', false, 'Sono uguali i lati vicini: due corti (a) e due lunghi (c).'),
    ])],
    2: [() => {
      let D, d; do { D = R(4, 14); d = R(2, D - 1); } while ((D * d) % 2);
      return problema({ testo: `Un deltoide ha le diagonali D = ${D} cm e d = ${d} cm. Quanto misura l’area?`, svg: FIG.del({ D: `D = ${D}`, d: `d = ${d}` }), risposta: D * d / 2, unita: 'cm²',
        formula: 'A = D × d : 2', sbagliate: ['A = D × d', 'A = D + d', 'A = 2 × (D + d)'], calcolo: `A = ${D} × ${d} : 2`, spiegazione: `${D} × ${d} = ${D * d}. Poi ${D * d} : 2 = ${D * d / 2} cm².` });
    }, () => {
      const a = R(2, 6), c = a + R(1, 5);
      return problema({ testo: `Un deltoide ha i lati corti di ${a} cm e i lati lunghi di ${c} cm. Quanto misura il perimetro?`, svg: FIG.del({ a: `a = ${a}`, c: `c = ${c}` }), risposta: 2 * (a + c), unita: 'cm',
        formula: 'P = 2 × (a + c)', sbagliate: ['P = a × c', 'P = a + c', 'P = 4 × a'], calcolo: `P = 2 × (${a} + ${c})`, spiegazione: `2 × (${a} + ${c}) = 2 × ${a + c} = ${2 * (a + c)} cm.` });
    }],
    3: [() => {
      let D, d; do { D = R(4, 14); d = R(2, D - 1); } while ((D * d) % 2);
      const A = D * d / 2;
      return problema({ testo: `Un deltoide ha l’area di ${A} cm² e la diagonale D = ${D} cm. Quanto misura l’altra diagonale?`, svg: FIG.del({ D: `D = ${D}`, d: 'd = ?' }), risposta: d, unita: 'cm',
        formula: 'd = 2 × A : D', sbagliate: ['d = A : D', 'd = A × D', 'd = A − D'], calcolo: `d = 2 × ${A} : ${D}`, spiegazione: `2 × ${A} = ${2 * A}. Poi ${2 * A} : ${D} = ${d} cm.` });
    }],
  },
};

// ---------- progressi ----------
function carica() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(CHIAVE) || 'null'); } catch (e) { /* niente */ }
  if (!s || s.v !== 1) s = { v: 1, argomenti: {}, sessioni: 0 };
  for (const a of ARGOMENTI) s.argomenti[a.id] = Object.assign({ p: 0, liv: 1, serie: 0, viste: 0, ultima: 0 }, s.argomenti[a.id]);
  return s;
}
function salva(s) { try { localStorage.setItem(CHIAVE, JSON.stringify(s)); } catch (e) { /* senza salvataggio */ } }
// Rosso dopo un errore (padronanza sotto 1), giallo mentre impara, verde da 4 in su.
const stato = (a) => (!a.viste ? 'nuovo' : a.p >= 4 ? 'verde' : a.p >= 1 ? 'giallo' : 'rosso');

function aggiorna(s, id, ok, aiuto) {
  const a = s.argomenti[id];
  a.viste++; a.ultima = Date.now();
  if (ok) {
    a.p = Math.min(5, a.p + (aiuto ? 0.5 : 1));
    if (!aiuto && ++a.serie >= 2 && a.liv < 3) { a.liv++; a.serie = 0; }
  } else {
    a.p = Math.max(0, a.p - 2); a.serie = 0; a.liv = Math.max(1, a.liv - 1);
  }
  salva(s);
}

// Scelta dell'argomento: prima quelli da ripetere dopo un errore, poi a caso con peso
// (più peso a padronanza bassa, argomenti nuovi e argomenti non visti da tanto).
function scegliArgomento(s, slot, ripeti, prima) {
  const ora = ripeti.findIndex(r => r.slot <= slot && r.id !== prima);
  if (ora >= 0) return ripeti.splice(ora, 1)[0].id;
  const pesi = ARGOMENTI.filter(a => a.id !== prima).map(({ id }) => {
    const a = s.argomenti[id];
    const giorni = a.ultima ? (Date.now() - a.ultima) / 864e5 : 0;
    const w = (a.viste ? (5.3 - a.p) ** 2 + 0.3 : 8) * (1 + Math.min(2, giorni / 2));
    return { id, w };
  });
  let x = Math.random() * pesi.reduce((t, p) => t + p.w, 0);
  for (const p of pesi) { x -= p.w; if (x <= 0) return p.id; }
  return pesi[pesi.length - 1].id;
}

function scegliDomanda(id, liv, fisse, usate) {
  for (const l of [liv, liv - 1, liv + 1, liv - 2, liv + 2].filter(l => l >= 1 && l <= 3)) {
    const f = fisse.filter(d => d.argomento === id && d.livello === l && !usate.has(d));
    const g = (GEN[id] && GEN[id][l]) || [];
    if (!f.length && !g.length) continue;
    if (f.length && (!g.length || Math.random() < 0.35)) { const d = uno(f); usate.add(d); return { ...d, livello: l }; }
    return { ...uno(g)(), argomento: id, livello: l };
  }
  return null;
}

// ---------- calcolatrice: + − × : ( ) e la virgola, senza eval ----------
function calcola(testo) {
  const t = testo.replace(/\s/g, '').replace(/,/g, '.').replace(/x|\*/g, '×').replace(/\/|÷/g, ':').replace(/-/g, '−');
  let i = 0;
  const numero = () => {
    if (t[i] === '(') { i++; const v = somma(); if (t[i] !== ')') throw new Error('par'); i++; return v; }
    if (t[i] === '−') { i++; return -numero(); }
    const m = /^\d+(\.\d+)?/.exec(t.slice(i)); if (!m) throw new Error('num');
    i += m[0].length; return parseFloat(m[0]);
  };
  const prodotto = () => { let v = numero(); while (t[i] === '×' || t[i] === ':') { const o = t[i++]; const w = numero(); if (o === ':' && w === 0) throw new Error('zero'); v = o === '×' ? v * w : v / w; } return v; };
  const somma = () => { let v = prodotto(); while (t[i] === '+' || t[i] === '−') { const o = t[i++]; const w = prodotto(); v = o === '+' ? v + w : v - w; } return v; };
  const v = somma();
  if (i !== t.length) throw new Error('fine');
  return Math.round(v * 1e6) / 1e6;
}

function calcolatrice() {
  const box = crea('div', { class: 'calc', id: 'calc', hidden: true, role: 'group', 'aria-label': 'Calcolatrice' });
  const schermo = crea('output', { class: 'schermo', 'aria-live': 'polite' });
  schermo.textContent = '0';
  let testo = '';
  const mostra = (s) => { schermo.textContent = s || '0'; };
  const tasti = crea('div', { class: 'tasti' });
  ['7', '8', '9', ':', '4', '5', '6', '×', '1', '2', '3', '−', '0', ',', '=', '+', 'C', '⌫', '(', ')'].forEach(k => {
    const b = crea('button', { type: 'button', class: `tasto${/[0-9,]/.test(k) ? '' : ' op'}${k === '=' ? ' uguale' : ''}`, 'data-tasto': k, 'aria-label': { ':': 'diviso', '×': 'per', '−': 'meno', '+': 'più', '⌫': 'cancella', 'C': 'azzera', '=': 'uguale' }[k] || k }, k);
    b.onclick = () => {
      if (k === 'C') testo = '';
      else if (k === '⌫') testo = testo.slice(0, -1);
      else if (k === '=') { try { testo = num(calcola(testo)); } catch (e) { mostra('Errore'); testo = ''; return; } }
      else testo += k;
      mostra(testo);
    };
    tasti.append(b);
  });
  box.append(schermo, tasti);
  return box;
}

// ---------- pagina ----------
async function avviaAllenamento() {
  const box = $('quiz');
  let fisse = [];
  try { fisse = (await (await fetch('../quiz.json')).json()).domande.filter(d => d.argomento); } catch (e) { /* solo domande generate */ }
  const parametro = parseInt(new URLSearchParams(location.search).get('domande'), 10);
  const QUANTE = parametro >= 1 && parametro <= 20 ? parametro : 10;
  const s = carica();

  const tc = $('apri-calc'), calc = calcolatrice();
  tc.after(calc);
  tc.onclick = () => { calc.hidden = !calc.hidden; tc.setAttribute('aria-expanded', String(!calc.hidden)); };

  function mappa(dove, conLink) {
    const ul = crea('ul', { class: 'mappa' });
    ARGOMENTI.forEach(({ id, nome, pagina }) => {
      const a = s.argomenti[id], st = stato(a);
      const li = crea('li', { class: st, 'data-argomento': id });
      const testo = { nuovo: 'da scoprire', verde: 'lo sai', giallo: 'quasi', rosso: 'da ripassare' }[st];
      li.append(crea('span', { class: 'pallino', 'aria-hidden': 'true' }), crea('span', { class: 'nome' }, nome), crea('span', { class: 'stato' }, testo));
      const barra = crea('span', { class: 'barra', 'aria-hidden': 'true' }); const f = crea('span'); f.style.width = `${a.p * 20}%`; barra.append(f); li.append(barra);
      if (conLink && st === 'rosso') li.append(crea('a', { href: `../formulario.pdf#page=${pagina}`, class: 'ripassa' }, `Ripassa: formulario, pagina ${pagina}`));
      ul.append(li);
    });
    dove.append(ul);
  }

  function inizio() {
    box.textContent = '';
    const pan = crea('div', { class: 'pannello', id: 'inizio' });
    pan.append(crea('p', { class: 'domanda' }, `${QUANTE} domande per volta. Il quiz ripete gli argomenti che sbagli di più, con numeri sempre nuovi.`));
    pan.append(crea('p', { class: 'conta' }, 'Aiuti: «Passo passo» ti fa scegliere prima la formula. La calcolatrice è in alto. Non c’è un tempo massimo.'));
    mappa(pan, true);
    const az = crea('div', { class: 'azioni' });
    const via = crea('button', { type: 'button', class: 'btn primario', id: 'inizia' }, s.sessioni ? 'Nuovo allenamento' : 'Inizia');
    via.onclick = sessione;
    const az2 = crea('button', { type: 'button', class: 'btn piccolo', id: 'azzera' }, 'Azzera i progressi');
    az2.onclick = () => { if (confirm('Vuoi cancellare tutti i progressi dell’allenamento?')) { try { localStorage.removeItem(CHIAVE); } catch (e) { /* niente */ } Object.assign(s, carica()); inizio(); } };
    az.append(via, az2);
    pan.append(az);
    box.append(pan);
  }

  function sessione() {
    let n = 0, giuste = 0, prima = null;
    const ripeti = [], usate = new Set(), errori = new Map();
    function domanda() {
      box.textContent = '';
      const id = scegliArgomento(s, n, ripeti, prima);
      const liv = s.argomenti[id].liv;
      const d = scegliDomanda(id, liv, fisse, usate);
      prima = id;
      const pan = crea('div', { class: 'pannello' });
      pan.append(crea('div', { class: 'conta', id: 'conta' }, `Domanda ${n + 1} di ${QUANTE}`));
      const bar = crea('div', { class: 'avanzamento', 'aria-hidden': 'true' }); const fill = crea('div'); fill.style.width = `${(n / QUANTE) * 100}%`; bar.append(fill); pan.append(bar);
      pan.append(crea('div', { class: 'etichetta', 'data-argomento': id }, `${NOME[id]} · livello ${d.livello}: ${LIVELLI[d.livello]}`));
      if (d.svg) { const f = crea('div', { class: 'fig' }); f.innerHTML = d.svg; pan.append(f); }
      const intestazione = d.tipo === 'completa' ? d.consegna : d.testo;
      if (intestazione) pan.append(crea('p', { class: 'domanda' }, intestazione));
      const corpo = crea('div', { class: 'corpo' });
      pan.append(corpo);
      const h = TIPI[d.tipo](d, corpo, n);
      let aiuto = false;
      const msg = crea('p', { class: 'conta', 'aria-live': 'polite' });
      const azioni = crea('div', { class: 'azioni' });
      const btn = crea('button', { type: 'button', class: 'btn primario', id: 'controlla' }, 'Controlla');
      azioni.append(btn);
      if (d.passi) {
        const pp = crea('button', { type: 'button', class: 'btn', id: 'passo' }, '🪜 Passo passo');
        pp.onclick = () => { pp.disabled = true; aiuto = true; passoPasso(d, corpo); };
        azioni.append(pp);
      }
      pan.append(msg, azioni);
      box.append(pan);
      btn.onclick = () => {
        if (btn.dataset.fatto) { n++; n < QUANTE ? domanda() : fine(giuste, errori); return; }
        if (!h.risposto()) { msg.textContent = 'Rispondi prima di controllare.'; return; }
        msg.textContent = '';
        const { ok, risposta } = h.verifica();
        if (ok) giuste++;
        else { errori.set(id, (errori.get(id) || 0) + 1); ripeti.push({ id, slot: n + R(2, 3) }); }
        aggiorna(s, id, ok, aiuto);
        pan.querySelectorAll('#passo, .passi button').forEach(b => { b.disabled = true; });
        const es = crea('div', { class: `esito ${ok ? 'ok' : 'ko'}`, role: 'status' });
        es.append(crea('div', { class: 'titolo' }, ok ? (aiuto ? '✓ Giusto, con l’aiuto!' : '✓ Giusto!') : '✗ Non è giusto.'));
        if (!ok && risposta) es.append(crea('div', {}, `Risposta giusta: ${risposta}`));
        if (d.passi && !ok) es.append(crea('div', { class: 'formula' }, `Formula: ${d.passi.opzioni[d.passi.giuste[0]]}`));
        if (d.spiegazione) es.append(crea('div', {}, d.spiegazione));
        if (!ok) es.append(crea('div', { class: 'conta' }, `Questo argomento torna tra poco con numeri nuovi.`));
        pan.insertBefore(es, msg);
        btn.dataset.fatto = '1';
        btn.textContent = n < QUANTE - 1 ? 'Avanti →' : 'Vedi il risultato';
        btn.focus();
      };
    }
    domanda();
  }

  // Passo passo: 1) scegli la formula, 2) vedi i numeri al loro posto, 3) scrivi il risultato.
  function passoPasso(d, corpo) {
    const p = d.passi;
    const box1 = crea('div', { class: 'passi' });
    box1.append(crea('p', { class: 'istruzione' }, '1. Quale formula usi?'));
    const fs = crea('fieldset', { class: 'opzioni' });
    const voci = p.opzioni.map((t, i) => { const lab = crea('label', { class: 'opzione' }); const inp = crea('input', { type: 'radio', name: 'formula', value: i }); lab.append(inp, crea('span', {}, t)); fs.append(lab); return { lab, inp, i }; });
    const ok = crea('button', { type: 'button', class: 'btn', id: 'scegli-formula' }, 'Scegli la formula');
    const nota = crea('p', { class: 'conta', 'aria-live': 'polite' });
    box1.append(fs, ok, nota);
    corpo.before(box1);
    ok.onclick = () => {
      const v = voci.find(x => x.inp.checked);
      if (!v) { nota.textContent = 'Scegli una formula.'; return; }
      ok.disabled = true;
      voci.forEach(x => { x.inp.disabled = true; if (p.giuste.includes(x.i)) x.lab.classList.add('giusta'); else if (x.inp.checked) x.lab.classList.add('sbagliata'); });
      nota.textContent = p.giuste.includes(v.i) ? 'Giusto, è questa.' : `La formula giusta è: ${p.opzioni[p.giuste[0]]}.`;
      const due = crea('div', { class: 'passo2' });
      due.append(crea('p', { class: 'istruzione' }, '2. Metti i numeri al loro posto:'), crea('p', { class: 'calcolo' }, `${p.calcolo} = ?`),
        crea('p', { class: 'istruzione' }, '3. Fai il conto (puoi usare la calcolatrice) e scrivi il risultato qui sotto.'));
      box1.append(due);
      corpo.querySelector('input')?.focus();
    };
  }

  function fine(giuste, errori) {
    s.sessioni++; salva(s);
    box.textContent = '';
    const pan = crea('div', { class: 'pannello', id: 'fine' });
    pan.append(crea('div', { class: 'conta' }, 'Risultato'), crea('div', { class: 'punteggio' }, `${giuste} / ${QUANTE}`));
    const peggiori = [...errori.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => NOME[id]);
    pan.append(crea('p', {}, giuste === QUANTE ? 'Tutte giuste. Ottimo lavoro!' : peggiori.length ? `Da ripassare oggi: ${peggiori.join(', ')}.` : 'Molto bene!'));
    pan.append(crea('p', { class: 'conta' }, 'La mappa dei tuoi argomenti:'));
    mappa(pan, true);
    const az = crea('div', { class: 'azioni' });
    const ancora = crea('button', { type: 'button', class: 'btn primario', id: 'rifai' }, 'Nuovo allenamento');
    ancora.onclick = sessione;
    az.append(ancora, crea('a', { class: 'btn', href: '../' }, 'Torna alla lezione'));
    pan.append(az);
    box.append(pan);
  }

  inizio();
}

avviaAllenamento();
