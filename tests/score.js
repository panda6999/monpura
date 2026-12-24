// Reads a JSON list of texts from stdin and prints the browser model's probabilities.
const fs = require('fs'), path = require('path'), docs = path.join(__dirname, '..', 'docs');
const read = require(path.join(docs, 'model.js')).load(JSON.parse(fs.readFileSync(path.join(docs, 'model.json'), 'utf8')));
const texts = JSON.parse(fs.readFileSync(0, 'utf8'));
console.log(JSON.stringify(texts.map(t => read(t).emotions.map(e => e.p))));
