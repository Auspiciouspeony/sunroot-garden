// Sunroot Garden — scenery.
// One clear job: everything that makes the plot of land read as a garden
// rather than a lawn: the sky, the grass, the pond, the stone path, the
// flower border, the bee that works the flowers, and the scarecrow that
// guards the beds from aphids.
import { W, H } from './dimensions.js';

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Sun with rays, drifting clouds and a pair of birds on a sunny day;
// slanted rain streaks when it rains.
export function drawSky(ctx, game, t) {
  if (game.weather === 'rain') {
    ctx.fillStyle = 'rgba(120,170,220,0.55)';
    for (let i = 0; i < 24; i++) {
      const x = (i * 53 + (t / 18) % 53) % W;
      const y = (i * 97 + t / 9) % H;
      ctx.fillRect(x, y, 2, 14);
    }
    return;
  }
  // Sun with rays, tucked into the sky at the top right, clear of the beds.
  const sx = 1232;
  const sy = 94;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx, sy, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t / 20000;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 25, sy + Math.sin(a) * 25);
    ctx.lineTo(sx + Math.cos(a) * 33, sy + Math.sin(a) * 33);
    ctx.stroke();
  }
  // Drifting clouds, kept above the bed labels.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [baseX, y, s] of [[700, 84, 1], [500, 74, 0.7]]) {
    const cx = baseX + Math.sin(t / 9000 + baseX) * 28;
    ellipse(ctx, cx, y, 46 * s, 13 * s);
    ellipse(ctx, cx + 30 * s, y + 4, 30 * s, 10 * s);
    ellipse(ctx, cx - 30 * s, y + 5, 26 * s, 9 * s);
  }
  // Two birds crossing the sky.
  ctx.strokeStyle = 'rgba(60,60,60,0.7)';
  ctx.lineWidth = 2;
  for (const [bx, by, ph] of [[760, 84, 0], [820, 70, 2]]) {
    const x = ((bx + t / 90 + ph * 120) % 1300) - 20;
    const flap = Math.sin(t / 240 + ph) * 3;
    ctx.beginPath();
    ctx.moveTo(x - 8, by + flap);
    ctx.quadraticCurveTo(x - 2, by - 3, x, by);
    ctx.quadraticCurveTo(x + 2, by - 3, x + 8, by + flap);
    ctx.stroke();
  }
}

// Grass tufts, clover and tiny daisies scattered over the lawn, seeded so
// the same blades sit in the same place every frame.
export function drawGrass(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % W;
    const gy = 90 + ((i * 61) % 520);
    ctx.fillRect(gx, gy, 3, 8);
    ctx.fillRect(gx + 4, gy + 2, 3, 7);
  }
  // Clover trios.
  ctx.fillStyle = 'rgba(46,125,50,0.55)';
  for (let i = 0; i < 14; i++) {
    const cx = (i * 211 + 90) % W;
    const cy = 430 + ((i * 47) % 180);
    for (const [dx, dy] of [[0, -3], [-3, 2], [3, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Tiny white daisies.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 10; i++) {
    const dx = (i * 257 + 300) % W;
    const dy = 440 + ((i * 83) % 170);
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Stepping stones leading from the bottom of the garden up to the beds.
export function drawStonePath(ctx) {
  ctx.fillStyle = '#cfc4a8';
  const stones = [[640, 612], [668, 580], [636, 548], [664, 516], [640, 484], [664, 452], [644, 426]];
  for (const [x, y] of stones) {
    ellipse(ctx, x, y, 26, 12);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (const [x, y] of stones) {
    ellipse(ctx, x - 4, y + 3, 18, 6);
  }
}

// The pond: still water, lily pads, a ripple ring and one frog on a pad.
export function drawPond(ctx, t) {
  const px = 400;
  const py = 540;
  ctx.fillStyle = '#8ec8f0';
  ellipse(ctx, px, py, 118, 36);
  ctx.fillStyle = '#5aa8dd';
  ellipse(ctx, px, py, 92, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ellipse(ctx, px - 30, py - 8, 34, 8);
  // Ripples.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  const ripple = (t / 900) % 1;
  ctx.beginPath();
  ctx.ellipse(px + 40, py + 4, 8 + ripple * 22, 3 + ripple * 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Lily pads.
  ctx.fillStyle = '#4c9a45';
  for (const [lx, ly, r] of [[px - 52, py + 8, 12], [px + 62, py - 10, 10], [px + 18, py + 12, 9]]) {
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0.3, Math.PI * 2 - 0.3);
    ctx.lineTo(lx, ly);
    ctx.fill();
    ctx.fillStyle = '#ff8fb3';
    ctx.beginPath();
    ctx.arc(lx, ly - 2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4c9a45';
  }
  // The frog, blinking on its pad.
  const blink = Math.sin(t / 1400) > 0.96 ? 0.5 : 2.5;
  ctx.fillStyle = '#6abe5a';
  ctx.beginPath();
  ctx.arc(px + 62, py - 10, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(px + 59, py - 13, blink, 0, Math.PI * 2);
  ctx.arc(px + 65, py - 13, blink, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#23401f';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('the pond — free water, endless can', px, py + 52);
}

// A mixed flower border along the bottom of the garden band.
export function drawFlowerBorder(ctx, t) {
  for (let i = 0; i < 9; i++) {
    const fx = 760 + i * 56;
    const fy = 552 + (i % 2) * 26 + Math.sin(t / 800 + i) * 1.5;
    const petal = ['#ff8fb3', '#ffd94d', '#c9a7ff', '#ff9d6b'][i % 4];
    ctx.fillStyle = petal;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f9e4d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 6);
    ctx.lineTo(fx, fy + 16);
    ctx.stroke();
  }
}

// The scarecrow: straw hat, plaid shirt, stick arms — and the reason
// aphids strike only half as often while it stands in the garden.
export function drawScarecrow(ctx, t) {
  const x = 1180;
  const y = 500;
  const sway = Math.sin(t / 700) * 1.5;
  // Post.
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y + 60);
  ctx.lineTo(x, y - 34);
  ctx.stroke();
  // Crossbar arms.
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 18 + sway);
  ctx.lineTo(x + 26, y - 18 - sway);
  ctx.stroke();
  // Plaid shirt.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 26);
  ctx.lineTo(x + 18, y - 26);
  ctx.lineTo(x + 13, y + 8);
  ctx.lineTo(x - 13, y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f5d76e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 18, y - 12);
  ctx.lineTo(x + 18, y - 12);
  ctx.moveTo(x - 15, y + 2);
  ctx.lineTo(x + 15, y + 2);
  ctx.stroke();
  // Straw head + hat.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y - 36, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b3a';
  ctx.beginPath();
  ctx.ellipse(x, y - 46, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 9, y - 58, 18, 12);
  // Straw poking out of the sleeves.
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2;
  for (const [hx, hy] of [[x - 26, y - 18 + sway], [x + 26, y - 18 - sway]]) {
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx - 4, hy + 7);
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 4, hy + 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#23401f';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('the scarecrow — aphids strike half as often', 1264, y + 78);
}

// Butterflies drifting over the flowers, plus a bee working its way
// from bloom to bloom along the flower border.
export function drawButterflies(ctx, t) {
  const wings = ['#ff9d6b', '#c9a7ff', '#ffd94d'];
  for (let i = 0; i < 3; i++) {
    const bx = 800 + i * 200 + Math.sin(t / 1600 + i * 3) * 40;
    const by = 500 + Math.cos(t / 1100 + i * 2) * 14;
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
  // The bee: a striped body bobbing between the flowers, wings a blur.
  const bx = 830 + ((t / 22) % 380);
  const by = 556 + Math.sin(t / 500) * 10;
  const bob = Math.sin(t / 130) * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(bx - 2, by - 7 + bob, 6, 3, -0.5, 0, Math.PI * 2);
  ctx.ellipse(bx + 3, by - 7 + bob, 6, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.ellipse(bx, by + bob, 7, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(bx - 3, by - 5 + bob, 2.5, 10);
  ctx.fillRect(bx + 1, by - 5 + bob, 2.5, 10);
}
