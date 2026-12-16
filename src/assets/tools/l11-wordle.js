// Wordle-style level.
//
// TO CHANGE THE WORD:
//   1. Open DevTools on any page, go to the Console, and run:  btoa('yourword')
//   2. Paste the result as SECRET below (keep the quotes).
//   3. Put the same word in the level's `answer:` line.
// The word can be any length (the grid sizes itself), letters only.
//
// The word is stored encoded so it isn't readable at a glance in DevTools.
// It isn't real protection: a player who knows atob() can decode it.

const SECRET = 'Y29tZXQ=';
const MAX_GUESSES = 6;

// Guesses must be in this list (one word per line). Make it with
// tools/make-wordlist.js. If the file is missing, any letters are allowed.
const WORD_LIST = '../assets/levels/wordlist.txt';

(function () {
  const word = atob(SECRET).toLowerCase();
  const len = word.length;

  // Load the word list once. Words of the wrong length are skipped.
  let validWords = null; // stays null if the list can't be loaded
  const wordsReady = fetch(WORD_LIST)
    .then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    })
    .then(function (text) {
      validWords = new Set(
        text.split(/\r?\n/)
          .map(function (w) { return w.trim().toLowerCase(); })
          .filter(function (w) { return w.length === len && /^[a-z]+$/.test(w); })
      );
    })
    .catch(function (err) {
      console.warn('Word list not loaded (' + err.message + '), so any guess is allowed.');
    });
  const gridEl = document.getElementById('wordle-grid');
  const msgEl = document.getElementById('wordle-msg');
  const keysEl = document.getElementById('wordle-keys');

  let rows, row, col, done;
  const keyEls = {};

  // ---- build the grid and keyboard ----
  function buildGrid() {
    gridEl.innerHTML = '';
    rows = [];
    for (let r = 0; r < MAX_GUESSES; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wordle-row';
      const tiles = [];
      for (let c = 0; c < len; c++) {
        const t = document.createElement('div');
        t.className = 'wordle-tile';
        rowEl.appendChild(t);
        tiles.push(t);
      }
      gridEl.appendChild(rowEl);
      rows.push({ el: rowEl, tiles: tiles });
    }
    row = 0; col = 0; done = false;
    msgEl.textContent = '';
  }

  function buildKeys() {
    ['qwertyuiop', 'asdfghjkl', '+zxcvbnm-'].forEach(function (line) {
      const rowEl = document.createElement('div');
      rowEl.className = 'wordle-keyrow';
      for (const ch of line) {
        const k = document.createElement('button');
        k.type = 'button';
        k.className = 'wordle-key';
        if (ch === '+') { k.textContent = 'Enter'; k.classList.add('wide'); k.dataset.key = 'Enter'; }
        else if (ch === '-') { k.textContent = '⌫'; k.classList.add('wide'); k.dataset.key = 'Backspace'; }
        else { k.textContent = ch; k.dataset.key = ch; keyEls[ch] = k; }
        // Don't let the button take keyboard focus, or a real Enter press would "click" it too.
        k.addEventListener('mousedown', function (e) { e.preventDefault(); });
        k.addEventListener('click', function () { press(k.dataset.key); });
        rowEl.appendChild(k);
      }
      keysEl.appendChild(rowEl);
    });
  }

  function resetKeys() {
    Object.values(keyEls).forEach(function (k) { k.classList.remove('correct', 'present', 'absent'); });
  }

  // ---- input ----
  function press(key) {
    if (done) return;
    if (key === 'Enter') return submit();
    if (key === 'Backspace') {
      if (col > 0) {
        col--;
        const t = rows[row].tiles[col];
        t.textContent = '';
        t.classList.remove('filled');
      }
      return;
    }
    if (/^[a-z]$/.test(key) && col < len) {
      const t = rows[row].tiles[col];
      t.textContent = key;
      t.classList.add('filled');
      col++;
    }
  }

  document.addEventListener('keydown', function (e) {
    // Leave keys alone while the player is using hints, buttons, or a text box.
    if (e.target.closest('details, input, textarea, button')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === 'Enter' || key === 'Backspace' || /^[a-z]$/.test(key)) {
      e.preventDefault();
      press(key);
    }
  });

  // ---- checking a guess ----
  // Standard Wordle rules: greens first, then yellows only for letters not already used up.
  function score(guess) {
    const result = Array(len).fill('absent');
    const left = {};
    for (let i = 0; i < len; i++) {
      if (guess[i] === word[i]) result[i] = 'correct';
      else left[word[i]] = (left[word[i]] || 0) + 1;
    }
    for (let i = 0; i < len; i++) {
      if (result[i] !== 'correct' && left[guess[i]] > 0) {
        result[i] = 'present';
        left[guess[i]]--;
      }
    }
    return result;
  }

  const RANK = { absent: 1, present: 2, correct: 3 };

  function shake(r, message) {
    msgEl.textContent = message;
    r.el.classList.remove('shake'); void r.el.offsetWidth; r.el.classList.add('shake');
  }

  function submit() {
    const r = rows[row];
    if (col < len) return shake(r, 'Not enough letters.');
    const guess = r.tiles.map(function (t) { return t.textContent; }).join('');

    // Wait for the word list if it's still loading (only matters on a very fast first guess).
    done = true;
    wordsReady.then(function () {
      done = false;
      // The secret word always counts, even if it isn't in the list.
      if (validWords && guess !== word && !validWords.has(guess)) {
        return shake(r, 'Not in word list.');
      }
      reveal(r, guess);
    });
  }

  function reveal(r, guess) {
    const result = score(guess);
    msgEl.textContent = '';
    done = true; // block typing until the reveal finishes

    r.tiles.forEach(function (t, i) {
      setTimeout(function () {
        t.classList.add('flip');
        setTimeout(function () { t.classList.add(result[i]); }, 220);
        // Keyboard keys keep their best color (green beats yellow beats gray).
        const k = keyEls[guess[i]];
        const now = ['correct', 'present', 'absent'].find(function (c) { return k.classList.contains(c); });
        if (!now || RANK[result[i]] > RANK[now]) {
          k.classList.remove('correct', 'present', 'absent');
          setTimeout(function () { k.classList.add(result[i]); }, 220);
        }
      }, i * 250);
    });

    setTimeout(function () {
      if (guess === word) return win(guess);
      row++; col = 0;
      if (row === MAX_GUESSES) return lose();
      done = false;
    }, len * 250 + 300);
  }

  // ---- endings ----
  function win(guess) {
    done = true;
    msgEl.textContent = 'Transmission decoded.';
    // game.js treats any element with data-answer as a clickable answer.
    // The answer is the player's own correct guess, so it isn't stored here in plain text.
    const btn = document.createElement('button');
    btn.className = 'wordle-btn';
    btn.textContent = 'Continue ▶';
    btn.dataset.answer = guess;
    keysEl.replaceWith(btn);
  }

  function lose() {
    done = true;
    msgEl.textContent = 'Signal lost. Recalibrate and try again.';
    const btn = document.createElement('button');
    btn.className = 'wordle-btn';
    btn.textContent = 'Try again';
    btn.addEventListener('click', function () {
      btn.remove();
      resetKeys();
      buildGrid();
    });
    msgEl.after(btn);
  }

  buildGrid();
  buildKeys();
})();
