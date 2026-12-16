// Makes the Wordle level's word list from a big downloaded list.
//
// Usage (from the riddle-game folder):
//   node tools/make-wordlist.js path\to\downloaded-list.txt
//   node tools/make-wordlist.js path\to\downloaded-list.txt 6     (for 6-letter words)
//
// Keeps only words of that length made of plain letters, lowercases them,
// removes duplicates, and leaves out anything in tools/blocked-words.txt
// (optional: one word per line, for words you don't want to count as guesses).
//
// Writes src/assets/levels/words5.txt (or words6.txt, etc.)

const fs = require('fs');
const path = require('path');

const [input, lengthArg] = process.argv.slice(2);
if (!input) {
  console.error('Usage: node tools/make-wordlist.js <downloaded-list.txt> [length]');
  process.exit(1);
}
const len = Number(lengthArg || 5);

function readWords(file) {
  return fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .map((w) => w.trim().toLowerCase());
}

const blockedFile = path.join(__dirname, 'blocked-words.txt');
const blocked = new Set(fs.existsSync(blockedFile) ? readWords(blockedFile).filter(Boolean) : []);

const words = [...new Set(readWords(input))]
  .filter((w) => w.length === len && /^[a-z]+$/.test(w) && !blocked.has(w))
  .sort();

const out = path.join('src', 'assets', 'levels', `words${len}.txt`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, words.join('\n') + '\n');

const kb = (fs.statSync(out).size / 1024).toFixed(1);
console.log(`Wrote ${words.length} words (${kb} KB) to ${out}` +
  (blocked.size ? `, skipping ${blocked.size} blocked word(s)` : ''));
