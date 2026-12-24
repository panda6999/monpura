{
const $ = id => document.getElementById(id);
const BN = { Love: 'ভালোবাসা', Joy: 'আনন্দ', Surprise: 'বিস্ময়', Anger: 'রাগ', Sadness: 'দুঃখ', Fear: 'ভয়' };
const colour = e => `var(--${e.toLowerCase()})`;
const make = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
let read = null, last = null;

/* Mon, the character: one body and a different face for each emotion */
const BODY = {
  calm: 'M60 380C40 230 90 110 200 110S360 230 340 380Z',
  Love: 'M56 380C30 220 88 104 150 96C178 92 192 108 200 124C208 108 222 92 250 96C312 104 370 220 344 380Z',
  Joy: 'M52 380C36 220 84 96 118 70C140 92 166 102 200 102S260 92 282 70C316 96 364 220 348 380Z',
  Surprise: 'M78 380C66 200 108 52 200 52S334 200 322 380Z',
  Anger: 'M34 380C26 250 70 150 96 84C122 122 150 136 200 136S278 122 304 84C330 150 374 250 366 380Z',
  Sadness: 'M30 380C46 270 96 178 200 178S354 270 370 380Z',
  Fear: 'M84 380C70 250 96 128 128 134C140 104 160 142 176 112C190 88 206 142 224 112C240 96 254 142 272 134C304 128 330 250 316 380Z'
};
const eye = (x, y, r = 25, dx = 0, dy = 0, p = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + dx}" cy="${y + dy}" r="${p}" fill="#1c1426"/><circle cx="${x + dx + 4}" cy="${y + dy - 4}" r="3.5" fill="#fff"/>`;
const line = (d, c = '#fff', w = 9) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const FACE = {
  calm: () => eye(155, 230) + eye(245, 230) + line('M178 288Q200 298 222 288'),
  Love: () => [150, 250].map(x => `<path d="M${x} 250C${x - 44} 220 ${x - 26} 186 ${x} 206C${x + 26} 186 ${x + 44} 220 ${x} 250Z" fill="var(--love)"/>`).join('') + line('M166 282Q200 318 234 282'),
  Joy: () => line('M128 226Q152 192 176 226') + line('M224 226Q248 192 272 226') + '<path d="M146 262H254Q248 330 200 330T146 262Z" fill="#fff"/><path d="M168 312Q200 290 232 312Q220 330 200 330T168 312Z" fill="var(--anger)"/>',
  Surprise: () => eye(155, 188, 34, 0, 0, 10) + eye(245, 188, 34, 0, 0, 10) + '<ellipse cx="200" cy="284" rx="24" ry="34" fill="#fff"/>' + line('M118 128Q148 108 174 122') + line('M226 122Q252 108 282 128'),
  Anger: () => eye(148, 246, 25, 7, 3) + eye(252, 246, 25, -7, 3) + line('M108 200 182 232', 'var(--anger)', 15) + line('M292 200 218 232', 'var(--anger)', 15) + line('M156 320Q200 286 244 320'),
  Sadness: () => eye(152, 270, 24, 0, 8) + eye(248, 270, 24, 0, 8) + line('M116 244 164 226') + line('M284 244 236 226') + line('M170 336Q200 312 230 336') + '<path d="M136 304C118 330 122 350 136 350S154 330 136 304Z" fill="var(--sadness)"/>',
  Fear: () => eye(156, 218, 31, -6, 0, 7) + eye(244, 218, 31, -6, 0, 7) + line('M146 290 164 278 182 292 200 278 218 292 236 278 254 290')
};
const drawMon = e => { $('mon').innerHTML = `<g class="bob"><path class="body" d="${BODY[e]}"/>${FACE[e]()}</g>`; };

const bar = (host, label, width, value, c, yes) => {
  const row = make('div', null, 'bar' + (yes ? ' yes' : '')), track = make('span'), fill = make('i');
  fill.style.width = width + '%'; fill.style.setProperty('--c', c); track.append(fill);
  row.append(make('span', label), track, make('b', value)); host.append(row);
};

function show() {
  if (!read) return;
  const r = read($('text').value), order = r.emotions.map((e, k) => ({ ...e, k })).sort((a, b) => b.strength - a.strength);
  const top = r.known && order[0].found ? order[0] : null, second = top && order[1].found ? order[1] : null;
  last = top ? { text: $('text').value.trim(), emotion: top.name } : null;
  drawMon(top ? top.name : 'calm');
  document.documentElement.style.setProperty('--mood', top ? colour(top.name) : '#d9d6e3');
  $('mood').textContent = top ? `${BN[top.name]}: ${top.name.toLowerCase()}${second ? `, with some ${second.name.toLowerCase()}` : ''}` : r.tokens.length ? 'I can’t tell yet' : 'I’m listening';

  // paint each word with the emotion it pushes towards most
  const host = $('words'); host.textContent = '';
  const best = r.byWord.map(w => { const k = w.indexOf(Math.max(...w)); return { k, v: Math.max(0, w[k]) }; }), max = Math.max(0.4, ...best.map(b => b.v));
  let at = 0;
  r.tokens.forEach((t, i) => {
    host.append(r.text.slice(at, t.start));
    const m = make('mark', r.text.slice(t.start, t.end)), b = best[i], name = r.emotions[b.k].name;
    m.style.setProperty('--c', colour(name)); m.style.setProperty('--a', Math.round(b.v / max * 100) + '%');
    m.title = b.v > 0.05 ? `pushes towards ${name.toLowerCase()}` : 'little effect'; host.append(m); at = t.end;
  });
  host.append(r.text.slice(at));
  $('hint').textContent = !r.tokens.length ? 'Type something above to see its words here.' : !r.known ? 'I only know Bangla words, so I can’t read this one.' : 'Each word has the colour of the emotion it pushes towards. Stronger colour, stronger push.';

  $('bars').textContent = '';
  r.emotions.forEach(e => bar($('bars'), e.name, r.known ? Math.round(e.strength * 100) : 0, r.known && e.found ? 'found' : '', colour(e.name), r.known && e.found));
  $('save').disabled = !last; $('said').textContent = '';
}

/* Diary, kept in this browser only */
const KEY = 'monpora-diary';
let diary = [];
try { diary = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
const day = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function drawDiary() {
  let kept = true;
  try { localStorage.setItem(KEY, JSON.stringify(diary)); } catch { kept = false; }
  const days = $('days'), list = $('notes'); days.textContent = ''; list.textContent = '';
  for (let n = 13; n >= 0; n--) {
    const d = new Date(); d.setDate(d.getDate() - n);
    const e = diary.find(x => day(new Date(x.at)) === day(d)), box = make('div'), tile = make('i');
    if (e) tile.style.background = colour(e.emotion);
    box.title = e ? e.emotion : 'no note'; box.append(tile, d.toLocaleDateString('en', { weekday: 'short' })); days.append(box);
  }
  if (!diary.length) list.append(make('li', 'No notes yet. Save one above and its colour will appear here.'));
  diary.slice(0, 30).forEach(x => {
    const li = make('li'), p = make('p', x.text), s = make('small'), b = make('b', x.emotion), del = make('button', 'Delete');
    p.lang = 'bn'; b.style.setProperty('--c', colour(x.emotion)); s.append(b, ' · ' + new Date(x.at).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }));
    del.type = 'button'; del.onclick = () => { diary = diary.filter(y => y !== x); drawDiary(); };
    li.append(p, s, del); list.append(li);
  });
  return kept;
}
$('save').onclick = () => { if (!last) return; diary.unshift({ ...last, at: Date.now() }); const kept = drawDiary(); $('said').textContent = kept ? 'Saved to your diary below.' : 'Added below, but this browser won’t keep it after you close the page.'; };

$('text').addEventListener('input', show);
['আজ আমি খুব খুশি', 'তোমাকে অনেক ভালোবাসি', 'রাতে একা থাকতে ভয় লাগে', 'এই দেশের দুর্নীতিবাজদের শাস্তি চাই', 'অবাক হয়ে গেলাম, এটা কিভাবে সম্ভব?'].forEach(t => {
  const b = make('button', t); b.type = 'button'; b.lang = 'bn'; b.onclick = () => { $('text').value = t; show(); }; $('tries').append(b);
});
drawMon('calm'); drawDiary(); $('mood').textContent = 'Waking up…';

const get = f => fetch(f).then(r => { if (!r.ok) throw r.status; return r.json(); });
get('model.json').then(m => { read = Monpura.load(m); show(); }).catch(() => { $('mood').textContent = 'The model did not load. Please refresh the page.'; });
get('metrics.json').then(m => {
  for (const [name, s] of Object.entries(m.per_emotion).sort((a, b) => b[1].f1 - a[1].f1)) bar($('scores'), name, s.f1 * 100, s.f1.toFixed(2), colour(name));
  $('avg').textContent = m.macro_f1.model.toFixed(2); $('rand').textContent = m.macro_f1.random.toFixed(2);
}).catch(() => {});
}
