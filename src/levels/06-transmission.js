(function () {
  const c = document.getElementById('signal').getContext('2d');
  const d = (a) => a.map((n) => String.fromCharCode(n - 7)).join('');
  c.fillStyle = getComputedStyle(document.querySelector('.transmission')).backgroundColor;
  c.textAlign = 'center';
  c.font = 'bold 64px "Courier New", monospace';
  c.fillText(d([91, 79, 76, 39, 72, 85, 90, 94, 76, 89, 39, 80, 90]), 600, 270);
  c.font = 'bold 120px "Courier New", monospace';
  c.fillText(d([72, 92, 89, 86, 89, 72]), 600, 400);
})();
