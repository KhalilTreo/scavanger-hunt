// Fuel synthesis level.
// A tank is "ready" when its background color exactly matches the numbers
// in its recipe. The letter it shows comes from its red value
// (65 = A, 66 = B ... 90 = Z), so the answer isn't written anywhere on the page.
//
// To change the word: edit the recipe text in the level file. Only the red
// numbers decide the letters. Green and blue can be anything from 0 to 255.
(function () {
  const cells = Array.from(document.querySelectorAll('.synth .cell'));
  const status = document.querySelector('.synth-status');

  // Pulls the three numbers out of text like "red 77 · green 200 · blue 255"
  function numbersIn(text) {
    return (text.match(/\d+(\.\d+)?/g) || []).map(Number).slice(0, 3);
  }

  cells.forEach(function (cell) {
    const letter = document.createElement('span');
    letter.className = 'letter';
    cell.querySelector('.fuel').appendChild(letter);
  });

  // DevTools edits don't fire any event the page can listen for,
  // so check the colors a few times a second instead.
  function check() {
    let readyCount = 0;

    cells.forEach(function (cell) {
      const target = numbersIn(cell.querySelector('.recipe').textContent);
      const fuel = cell.querySelector('.fuel');
      const current = numbersIn(getComputedStyle(fuel).backgroundColor);
      const ready = target.length === 3 && target.every(function (n, i) { return n === current[i]; });

      cell.classList.toggle('ready', ready);
      fuel.querySelector('.letter').textContent = ready ? String.fromCharCode(current[0]) : '';
      if (ready) readyCount++;
    });

    status.textContent = readyCount === cells.length
      ? 'Fuel synthesized. Engines ready.'
      : readyCount + ' of ' + cells.length + ' tanks ready';
  }

  check();
  setInterval(check, 250);
})();
