// Sunroot Garden — plant drawing.
// One clear job: draw one crop in one plot, recognisable at every stage.
// Each crop has its own silhouette so the beds read at a glance: radish
// shows a red bulb, lettuce a leafy head, carrot a feathery top with an
// orange shoulder, tomato a vine hung with fruit, pumpkin a big ridged
// fruit under broad leaves. Ripe crops glow gold; golden crops — the rare
// triple-value sprouts — shimmer gold from the day they are planted, with
// a star over the plot; wilted ones droop brown.
import { CROPS } from './config.js';
import { growthStage } from './state.js';

// A simple leaf: an ellipse rotated around its base point.
export function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A five-petal flower: the little bloom a crop shows just before it ripens.
function drawFlower(ctx, x, y, r, petal, center) {
  ctx.fillStyle = petal;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

// A curving stem from the soil up to the leaves.
function drawStem(ctx, cx, baseY, topY, sway, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, (baseY + topY) / 2, cx + sway * 1.4, topY);
  ctx.stroke();
}

function drawRadish(ctx, cx, baseY, topY, stage, sway, crop) {
  if (stage === 0) {
    drawLeaf(ctx, cx - 4, baseY, 13, -0.5, crop.leaf);
    drawLeaf(ctx, cx + 4, baseY, 13, 0.5, crop.leaf);
    return;
  }
  drawStem(ctx, cx, baseY, topY + 16, sway, crop.leaf, 3);
  drawLeaf(ctx, cx + sway, topY + 18, 17, -0.9, crop.leaf);
  drawLeaf(ctx, cx + sway, topY + 18, 17, 0.2, crop.leaf);
  drawLeaf(ctx, cx + sway, topY + 18, 15, 1.0, '#57b368');
  if (stage === 2) drawFlower(ctx, cx + sway + 8, topY + 8, 4, '#ffffff', '#ffd94d');
  if (stage === 3) {
    // A fat red bulb, half out of the soil, leaves on top.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 8, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b03a3a';
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 2, 6, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(cx + sway - 4, baseY - 12, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLettuce(ctx, cx, baseY, topY, stage, sway, crop) {
  // A rosette of overlapping leaves that grows into a full head.
  const size = stage === 1 ? 11 : stage === 2 ? 15 : 19;
  const greens = ['#7bc96f', '#5da854', '#93d67f'];
  for (let i = 0; i < 5; i++) {
    const ang = -1.2 + (i * 2.4) / 4;
    drawLeaf(ctx, cx + sway, baseY - 2, size + (i % 2) * 4, ang, greens[i % 3]);
  }
  if (stage === 2) drawFlower(ctx, cx + sway, topY + 2, 4, '#fff8d0', '#e8b93c');
  if (stage === 3) {
    // A pale heart of leaves in the middle of the rosette.
    ctx.fillStyle = '#a5dd8f';
    ctx.beginPath();
    ctx.arc(cx + sway - 6, baseY - 10, 8, 0, Math.PI * 2);
    ctx.arc(cx + sway + 6, baseY - 10, 8, 0, Math.PI * 2);
    ctx.arc(cx + sway, baseY - 16, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5da854';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 12, 11, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function drawCarrot(ctx, cx, baseY, topY, stage, sway, crop) {
  // Feathery tops: thin strokes fanning out, taller as it grows.
  const fronds = stage === 1 ? 3 : 5;
  for (let i = 0; i < fronds; i++) {
    const ang = -0.9 + (i * 1.8) / Math.max(1, fronds - 1);
    const len = 16 + stage * 5;
    const ex = cx + sway + Math.sin(ang) * len;
    const ey = topY + 14 - Math.cos(ang) * len * 0.8;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 2);
    ctx.quadraticCurveTo(cx + sway + Math.sin(ang) * len * 0.5, topY + 10, ex, ey);
    ctx.stroke();
    // Side barbs on each frond.
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ex - 4, ey + 5);
    ctx.lineTo(ex + 2, ey - 1);
    ctx.moveTo(ex + 4, ey + 6);
    ctx.lineTo(ex - 1, ey);
    ctx.stroke();
  }
  if (stage === 2) drawFlower(ctx, cx + sway + 10, topY + 16, 4, '#ffffff', '#ffd94d');
  if (stage === 3) {
    // The orange shoulder of the root pushes out of the soil.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(cx + sway - 9, baseY - 2);
    ctx.quadraticCurveTo(cx + sway - 10, baseY - 16, cx + sway, baseY - 17);
    ctx.quadraticCurveTo(cx + sway + 10, baseY - 16, cx + sway + 9, baseY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + sway - 5, baseY - 8);
    ctx.lineTo(cx + sway + 5, baseY - 8);
    ctx.moveTo(cx + sway - 4, baseY - 13);
    ctx.lineTo(cx + sway + 4, baseY - 13);
    ctx.stroke();
  }
}

function drawTomato(ctx, cx, baseY, topY, stage, sway, crop) {
  drawStem(ctx, cx, baseY, topY, sway, crop.leaf, 3);
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 5;
  for (let i = 0; i < leaves; i++) {
    const ang = -1.1 + (i * 2.2) / Math.max(1, leaves - 1);
    drawLeaf(ctx, cx + sway, topY + 8, 15 + stage * 3, ang, i % 2 ? crop.leaf : '#57a047');
  }
  if (stage === 2) {
    drawFlower(ctx, cx + sway - 8, topY + 2, 4, '#ffd94d', '#e8a93c');
    drawFlower(ctx, cx + sway + 9, topY + 6, 4, '#ffd94d', '#e8a93c');
  }
  if (stage === 3) {
    // A vine hung with three red tomatoes.
    for (let i = 0; i < 3; i++) {
      const fx = cx - 13 + i * 13 + sway;
      const fy = topY + 4 + (i % 2) * 9;
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(fx, fy, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f9e4d';
      ctx.beginPath();
      ctx.arc(fx, fy - 7, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(fx - 2.5, fy - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPumpkin(ctx, cx, baseY, topY, stage, sway, crop) {
  // Broad round leaves that sprawl as it grows, then one big fruit.
  const leafR = stage === 1 ? 10 : stage === 2 ? 13 : 16;
  for (const [dx, dy] of [[-11, -4], [11, -4], [0, -12]]) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(cx + sway + dx, baseY + dy, leafR * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3e7a35';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 2);
    ctx.lineTo(cx + sway + dx, baseY + dy);
    ctx.stroke();
  }
  if (stage === 2) drawFlower(ctx, cx + sway + 14, topY + 12, 5, '#ffd94d', '#e8a93c');
  if (stage === 3) {
    // A fat ridged pumpkin sitting on the soil.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx + sway, baseY - 9, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 1.5;
    for (const off of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.ellipse(cx + sway + off, baseY - 9, 4, 11, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a7d3a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 20);
    ctx.quadraticCurveTo(cx + sway + 3, baseY - 26, cx + sway + 7, baseY - 25);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(cx + sway - 5, baseY - 14, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

const DRAWERS = {
  radish: drawRadish,
  lettuce: drawLettuce,
  carrot: drawCarrot,
  tomato: drawTomato,
  pumpkin: drawPumpkin,
};

// A golden halo behind a golden crop, pulsing gently so it catches the eye.
function drawGoldenHalo(ctx, cx, baseY, t) {
  const pulse = 0.25 + 0.12 * Math.sin(t / 300 + cx);
  ctx.fillStyle = `rgba(255,215,80,${pulse})`;
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 18, 26, 22, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Draw one crop in its plot: sprout, growing, flowering or ripe.
// `t` is the animation clock, for the gentle sway and the ripe sparkle.
export function drawPlant(ctx, rect, cell, t) {
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 12;
  const crop = CROPS[cell.crop];
  const stage = growthStage(cell);
  if (stage === 99) {
    // Wilted: drooping brown stems.
    ctx.strokeStyle = '#8a6b3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 14, baseY - 14, cx - 20, baseY - 6);
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 12, baseY - 16, cx + 18, baseY - 8);
    ctx.stroke();
    ctx.fillStyle = '#a8874f';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wilted', cx, rect.y + 16);
    return;
  }
  if (cell.golden) drawGoldenHalo(ctx, cx, baseY, t);
  const sway = Math.sin(t / 600 + cx) * (stage === 3 ? 2 : 1);
  const topY = baseY - 34 - stage * 6;
  if (stage === 0) {
    drawLeaf(ctx, cx - 4, baseY, 12, -0.5, crop.leaf);
    drawLeaf(ctx, cx + 4, baseY, 12, 0.5, crop.leaf);
  } else {
    DRAWERS[cell.crop](ctx, cx, baseY, topY, stage, sway, crop);
  }
  if (stage === 3) {
    // A ripe crop sparkles so the player spots it at a glance.
    const tw = 0.6 + 0.4 * Math.sin(t / 300 + cx);
    ctx.fillStyle = `rgba(255,240,150,${tw})`;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 22, topY - 4);
    ctx.fillText('✦', cx - 24, topY + 8);
  }
  if (cell.golden) {
    // A gold star over a golden crop, so its triple value is unmistakable.
    const tw = 0.7 + 0.3 * Math.sin(t / 260 + cx);
    ctx.fillStyle = `rgba(255,200,40,${tw})`;
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', cx, rect.y + 14);
  }
  if (cell.pests) {
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx - 12 + i * 8, topY + 14 + (i % 2) * 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx + 26, rect.y + 16);
  }
  // Growth pips along the bottom of the plot.
  for (let i = 0; i < crop.growDays; i++) {
    ctx.fillStyle = i < cell.growth ? '#ffd94d' : 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(rect.x + 12 + i * 10, rect.y + rect.h - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}
