// Level 10: draws the camera footage and the static that covers it.
(function () {
  // ---- the footage (under the static) --------------------------------------
  const f = document.querySelector('.footage').getContext('2d');
  const W = 960, H = 540;
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;

  f.fillStyle = '#02070a'; f.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) {                       // stars
    f.fillStyle = `rgba(200,240,255,${(0.2 + r() * 0.7).toFixed(2)})`;
    f.fillRect(r() * W, r() * H, r() < 0.9 ? 1.5 : 3, r() < 0.9 ? 1.5 : 3);
  }

  // the wreck's hull, drifting across the frame
  f.save();
  f.translate(480, 300); f.rotate(-0.12);
  const hull = f.createLinearGradient(0, -150, 0, 150);
  hull.addColorStop(0, '#5d7377'); hull.addColorStop(0.5, '#3d4f53'); hull.addColorStop(1, '#1d2a2d');
  f.fillStyle = hull;
  f.beginPath(); f.moveTo(-560, -120); f.lineTo(420, -150); f.lineTo(560, -40); f.lineTo(560, 160); f.lineTo(-560, 170); f.closePath(); f.fill();
  f.strokeStyle = '#00000055'; f.lineWidth = 2;                 // panel seams
  for (let x = -480; x < 560; x += 120) { f.beginPath(); f.moveTo(x, -140); f.lineTo(x + 8, 170); f.stroke(); }
  f.beginPath(); f.moveTo(-560, 40); f.lineTo(560, 30); f.stroke();
  f.fillStyle = '#00000066';                                      // scorch marks
  for (let i = 0; i < 9; i++) { f.beginPath(); f.ellipse(-450 + r() * 900, -100 + r() * 240, 20 + r() * 50, 8 + r() * 20, r(), 0, 6.3); f.fill(); }

  // stenciled lettering on the hull (scrambled here so it isn't readable in the code)
  const d = (a) => a.map((n) => String.fromCharCode(n - 7)).join('');
  f.textAlign = 'center';
  f.fillStyle = '#e2c25a';
  f.font = 'bold 26px "Courier New", monospace';
  f.fillText(d([72, 92, 91, 79, 39, 74, 86, 75, 76]), -20, -50);        // small line
  f.font = 'bold 110px "Courier New", monospace';
  f.fillText(d([87, 92, 83, 90, 72, 89]), -20, 60);                     // the answer
  f.restore();

  // camera look: green-grey tint, scanlines, dark corners
  f.fillStyle = 'rgba(40,90,70,.18)'; f.fillRect(0, 0, W, H);
  f.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 3) f.fillRect(0, y, W, 1);
  const vig = f.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.7)');
  f.fillStyle = vig; f.fillRect(0, 0, W, H);

  // ---- the static (on top) -------------------------------------------------
  const canvas = document.querySelector('.static canvas');
  const n = canvas.getContext('2d');
  const img = n.createImageData(canvas.width, canvas.height);
  function noise() {
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    n.putImageData(img, 0, 0);
  }
  noise();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(noise, 60);
})();
