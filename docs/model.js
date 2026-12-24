/* Runs the trained model in the browser. Same steps as train/features.py; tests/test_parity.py compares the two. */
(function (root) {
  const TOKEN = /[\u0980-\u09FF\u200c\u200d]+|[a-z]+|[!?]+|[\u2600-\u27BF\u{1F300}-\u{1FAFF}]/gu;

  function tokenize(text) {
    const out = [];
    text = String(text).normalize('NFC').toLowerCase();
    for (const m of text.matchAll(TOKEN)) {
      const t = m[0].replace(/[\u200c\u200d]/g, '');
      if (t && t !== '\u0964') out.push({ t: '!?'.includes(t[0]) ? t[0] : t, start: m.index, end: m.index + m[0].length });
    }
    return { text, tokens: out };
  }

  function features(tokens) {
    const out = [];
    tokens.forEach(({ t }, i) => {
      out.push(['w:' + t, [i]]);
      if (i + 1 < tokens.length) out.push(['w:' + t + ' ' + tokens[i + 1].t, [i, i + 1]]);
      const chars = [...t];
      if (chars.length > 1) {
        const p = ['_', ...chars, '_'];
        for (const n of [3, 4, 5]) for (let j = 0; j + n <= p.length; j++) out.push(['c:' + p.slice(j, j + n).join(''), [i]]);
      }
    });
    return out;
  }

  function load(model) {
    const index = new Map(model.names.split('\n').map((n, i) => [n, i]));
    const K = model.labels.length;

    return function read(raw) {
      const { text, tokens } = tokenize(raw), seen = new Map();
      for (const [name, words] of features(tokens)) {
        const i = index.get(name);
        if (i === undefined) continue;
        const f = seen.get(i) || { count: 0, words: [] };
        f.count++; f.words.push(...words); seen.set(i, f);
      }
      let norm = 0;
      for (const [i, f] of seen) { f.value = (1 + Math.log(f.count)) * model.idf[i]; norm += f.value ** 2; }
      norm = Math.sqrt(norm) || 1;

      const score = model.bias.slice(), byWord = tokens.map(() => new Array(K).fill(0));
      for (const [i, f] of seen) for (let k = 0; k < K; k++) {
        const push = f.value / norm * model.weights[k][i] / 100;
        score[k] += push;
        for (const w of f.words) byWord[w][k] += push / f.words.length;   // share the push between the words it covers
      }
      const emotions = model.labels.map((name, k) => {
        const p = 1 / (1 + Math.exp(-score[k])), c = model.cutoffs[k];
        // 50% on screen means "exactly at the cut-off", so all six bars can be compared
        return { name, p, found: p >= c, strength: p < c ? p / c * 0.5 : 0.5 + (p - c) / (1 - c) * 0.5 };
      });
      return { text, tokens, byWord, emotions, known: seen.size };
    };
  }

  const api = { tokenize, load };
  if (typeof module !== 'undefined') module.exports = api; else root.Monpura = api;
})(this);
