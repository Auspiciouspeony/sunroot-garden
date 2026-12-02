// Sunroot Garden — scenery.
// One clear job: everything that makes the plot of land read as a garden
// rather than a lawn: the grass under the beds, the sky above them, the
// pond, the stone path, the flower border and the scarecrow that guards
// the beds from aphids and slugs.
import { DECOR, W } from './layout.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Grass tufts, clover and tiny daisies scattered over the lawn, seeded so
// the same blades sit in the same place every frame.
export function drawBackdrop(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173) % W;
    const gy = 60 + ((i * 61) % 640);
    ctx.fillRect(gx, gy, 3, 8);
    ctx.fillRect(gx + 4, gy + 2, 3, 7);
  }
  // Clover trios.
  ctx.fillStyle = 'rgba(46,125,50,0.5)';
  for (let i = 0; i < 20; i++) {
    const cx = (i * 211 + 90) % W;
    const cy = 60 + ((i * 47) % 640);
    for (const [dx, dy] of [[0, -3], [-3, 2], [3, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Tiny white daisies.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 14; i++) {
    const dx = (i * 257 + 300) % W;
    const dy = 60 + ((i * 83) % 640);
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Sun with rays, drifting clouds and a pair of birds on a fair day; grey
// cloud cover when it rains or storms (the streaks fall in drawRain,
// after the beds, so the rain reads over the garden).
export function drawSky(ctx, game, t) {
  if (game.weather === 'rain' || game.weather === 'storm') {
    ctx.fillStyle = 'rgba(120,130,150,0.55)';
    for (const [baseX, y, s] of [[420, 58, 0.9], [900, 54, 1.1], [1150, 60, 0.8]]) {
      const cx = baseX + Math.sin(t / 9000 + baseX) * 30;
      ellipse(ctx, cx, y, 52 * s, 13 * s);
      ellipse(ctx, cx + 34 * s, y + 4, 34 * s, 11 * s);
      ellipse(ctx, cx - 34 * s, y + 5, 30 * s, 10 * s);
    }
    return;
  }
  // Drifting clouds over the beds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [baseX, y, s] of [[420, 60, 0.8], [900, 56, 1], [1150, 62, 0.7]]) {
    const cx = baseX + Math.sin(t / 9000 + baseX) * 30;
    ellipse(ctx, cx, y, 46 * s, 12 * s);
    ellipse(ctx, cx + 30 * s, y + 4, 30 * s, 10 * s);
    ellipse(ctx, cx - 30 * s, y + 5, 26 * s, 9 * s);
  }
  // Two birds crossing the sky.
  ctx.strokeStyle = 'rgba(60,60,60,0.65)';
  ctx.lineWidth = 2;
  for (const [bx, by, ph] of [[700, 60, 0], [820, 52, 2]]) {
    const x = ((bx + t / 90 + ph * 120) % 1300) - 20;
    const flap = Math.sin(t / 240 + ph) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 8, by + flap);
    ctx.quadraticCurveTo(x - 2, by - 3, x, by);
    ctx.quadraticCurveTo(x + 2, by - 3, x + 8, by + flap);
    ctx.stroke();
  }
}

// Rain streaks, drawn after the beds so the rain reads over the garden.
export function drawRain(ctx, game, t) {
  if (game.weather !== 'rain' && game.weather !== 'storm') return;
  const n = game.weather === 'storm' ? 42 : 28;
  ctx.fillStyle = game.weather === 'storm' ? 'rgba(90,120,180,0.5)' : 'rgba(120,170,220,0.5)';
  for (let i = 0; i < n; i++) {
    const x = (i * 53 + (t / 14) % 53) % W;
    const y = (i * 97 + t / 7) % 720;
    ctx.fillRect(x, y, 2, game.weather === 'storm' ? 20 : 14);
  }
}

// The slim strip under the beds: a pond on the left, stepping stones in
// the middle, the scarecrow on the right, flowers along the edge.
export function drawDecorStrip(ctx, t) {
  const y = DECOR.y + DECOR.h / 2;
  // The pond: still water, lily pads, a ripple ring and one frog.
  const px = DECOR.x + 90;
  const py = y;
  ctx.fillStyle = '#8ec8f0';
  ellipse(ctx, px, py, 86, 15);
  ctx.fillStyle = '#5aa8dd';
  ellipse(ctx, px, py, 66, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ellipse(ctx, px - 24, py - 4, 26, 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  const ripple = (t / 900) % 1;
  ctx.beginPath();
  ctx.ellipse(px + 30, py + 2, 6 + ripple * 16, 2 + ripple * 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#4c9a45';
  for (const [lx, ly, r] of [[px - 40, py + 4, 8], [px + 46, py - 4, 7]]) {
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(lx, ly);
    ctx.fill();
  }
  // The frog, blinking on its pad.
  const blink = Math.sin(t / 1400) > 0.96 ? 0.5 : 2;
  ctx.fillStyle = '#6abe5a';
  ctx.beginPath();
  ctx.arc(px + 46, py - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(px + 44, py - 6, blink, 0, Math.PI * 2);
  ctx.arc(px + 48, py - 6, blink, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(35,64,31,0.9)';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('the pond', px + 100, py + 4);

  // Stepping stones across the middle.
  ctx.fillStyle = '#cfc4a8';
  for (const sx of [520, 580, 640, 700]) {
    ellipse(ctx, sx, y + (sx % 2 ? -4 : 4), 22, 8);
  }

  // Flowers along the right edge.
  for (let i = 0; i < 6; i++) {
    const fx = 880 + i * 34;
    const fy = y + (i % 2) * 8 - 4;
    const petal = ['#ff8fb3', '#ffd94d', '#c9a7ff', '#ff9d6b'][i % 4];
    ctx.fillStyle = petal;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // The scarecrow: straw hat, plaid shirt, stick arms.
  const x = DECOR.x + DECOR.w - 60;
  const sy = y + 6;
  const sway = Math.sin(t / 700) * 1.2;
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, sy + 12);
  ctx.lineTo(x, sy - 16);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 13, sy - 8 + sway);
  ctx.lineTo(x + 13, sy - 8 - sway);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 9, sy - 13);
  ctx.lineTo(x + 9, sy - 13);
  ctx.lineTo(x + 7, sy + 2);
  ctx.lineTo(x - 7, sy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, sy - 17, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b3a';
  ctx.beginPath();
  ctx.ellipse(x, sy - 22, 10, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(35,64,31,0.9)';
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('the scarecrow', x - 18, sy + 4);
}

// Butterflies drifting over the beds.
export function drawButterflies(ctx, t) {
  const wings = ['#ff9d6b', '#c9a7ff'];
  for (let i = 0; i < 2; i++) {
    const bx = 500 + i * 420 + Math.sin(t / 1600 + i * 3) * 40;
    const by = 120 + i * 180 + Math.cos(t / 1100 + i * 2) * 14;
    const flap = Math.sin(t / 90 + i) * 0.7;
    ctx.fillStyle = wings[i];
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flap * 0.3);
    ctx.beginPath();
    ctx.ellipse(-4, 0, 5, 3.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(4, 0, 5, 3.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// A big garden vista for the title screen: sky, sun, beds in the distance.
export function drawTitleVista(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#8fd0f0');
  grad.addColorStop(0.55, '#cfeec0');
  grad.addColorStop(1, '#7ec850');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 720);
  // Sun with rays.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(1120, 110, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 5;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t / 20000;
    ctx.beginPath();
    ctx.moveTo(1120 + Math.cos(a) * 52, 110 + Math.sin(a) * 52);
    ctx.lineTo(1120 + Math.cos(a) * 68, 110 + Math.sin(a) * 68);
    ctx.stroke();
  }
  // Clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [baseX, y, s] of [[300, 110, 1.2], [700, 80, 0.9], [1000, 150, 0.8]]) {
    const cx = baseX + Math.sin(t / 9000 + baseX) * 28;
    ellipse(ctx, cx, y, 56 * s, 15 * s);
    ellipse(ctx, cx + 36 * s, y + 5, 36 * s, 12 * s);
    ellipse(ctx, cx - 36 * s, y + 6, 30 * s, 10 * s);
  }
  // Rolling hills and a row of distant beds.
  ctx.fillStyle = '#6db34e';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(320, 460, 640, 510);
  ctx.quadraticCurveTo(960, 560, 1280, 500);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a8f3e';
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(180 + i * 190, 560, 150, 90);
  }
  // Flower meadow at the bottom.
  for (let i = 0; i < 24; i++) {
    const fx = (i * 53 + 20) % 1280;
    const fy = 660 + (i % 3) * 18;
    const petal = ['#ff8fb3', '#ffd94d', '#c9a7ff', '#ffffff'][i % 4];
    ctx.fillStyle = petal;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
