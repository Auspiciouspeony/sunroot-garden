// Sunroot Garden — plant drawing.
// One clear job: draw one crop in one plot, recognisable at every stage.
// Each crop has its own silhouette so the beds read at a glance: radish
// shows a red bulb, lettuce a leafy head, strawberry red berries on a
// bush, carrot a feathery top with an orange shoulder, tomato a vine hung
// with fruit, corn a tall stalk with a golden cob, pumpkin a big ridged
// fruit under broad leaves. Ripe crops glow gold; wilted ones droop brown.
import { CROPS } from './config.js';
import { growthStage } from './state.js';

// One leaf, rotated around its base.
export function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.30, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A five-petal flower with a golden centre.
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

// A curved stem from the soil up to the plant's top.
function drawStem(ctx, cx, baseY, topY, sway, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, (baseY + topY) / 2, cx + sway * 1.4, topY);
  ctx.stroke();
}

function drawRadish(ctx, cx, baseY, topY, stage, sway, crop) {
  if (stage === 0) return;
  drawStem(ctx, cx, baseY, topY + 18, sway, crop.leaf, 3);
  drawLeaf(ctx, cx + sway, topY + 20, 18, -0.9, crop.leaf);
  drawLeaf(ctx, cx + sway, topY + 20, 18, 0.2, crop.leaf);
  drawLeaf(ctx, cx + sway, topY + 20, 16, 1.0, '#57b368');
  if (stage === 2) drawFlower(ctx, cx + sway + 9, topY + 10, 4, '#ffffff', '#ffd94d');
  if (stage === 3) {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 9, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b03a3a';
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 2, 6, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(cx + sway - 5, baseY - 13, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLettuce(ctx, cx, baseY, topY, stage, sway, crop) {
  // A rosette of overlapping leaves that grows into a full head.
  const size = stage === 1 ? 12 : stage === 2 ? 16 : 20;
  const greens = ['#7bc96f', '#5da854', '#93d67f'];
  for (let i = 0; i < 5; i++) {
    const ang = -1.2 + (i * 2.4) / 4;
    drawLeaf(ctx, cx + sway, baseY - 2, size + (i % 2) * 4, ang, greens[i % 3]);
  }
  if (stage === 2) drawFlower(ctx, cx + sway, topY + 2, 4, '#fff8d0', '#e8b93c');
  if (stage === 3) {
    ctx.fillStyle = '#a5dd8f';
    ctx.beginPath();
    ctx.arc(cx + sway - 7, baseY - 11, 9, 0, Math.PI * 2);
    ctx.arc(cx + sway + 7, baseY - 11, 9, 0, Math.PI * 2);
    ctx.arc(cx + sway, baseY - 18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5da854';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx + sway, baseY - 13, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

function drawStrawberry(ctx, cx, baseY, topY, stage, sway, crop) {
  // A low bush of serrated leaves, then white flowers, then red berries.
  drawStem(ctx, cx, baseY, topY + 16, sway, crop.leaf, 3);
  const leafN = stage === 1 ? 3 : 5;
  for (let i = 0; i < leafN; i++) {
    const ang = -1.1 + (i * 2.2) / Math.max(1, leafN - 1);
    drawLeaf(ctx, cx + sway, topY + 14, 15 + stage * 2, ang, i % 2 ? crop.leaf : '#57b368');
  }
  if (stage === 2) {
    drawFlower(ctx, cx + sway - 9, topY + 4, 4, '#ffffff', '#ffd94d');
    drawFlower(ctx, cx + sway + 10, topY + 8, 4, '#ffffff', '#ffd94d');
  }
  if (stage === 3) {
    for (const [dx, dy] of [[-12, 2], [0, 8], [12, 2]]) {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(cx + sway + dx, baseY - 12 + dy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      for (const [sx, sy] of [[-2, -2], [2, -2], [0, 2]]) {
        ctx.fillRect(cx + sway + dx + sx - 0.7, baseY - 12 + dy + sy - 0.7, 1.4, 1.4);
      }
    }
  }
}

function drawCarrot(ctx, cx, baseY, topY, stage, sway, crop) {
  // Feathery tops: thin strokes fanning out, taller as it grows.
  const fronds = stage === 1 ? 3 : 5;
  for (let i = 0; i < fronds; i++) {
    const ang = -0.9 + (i * 1.8) / Math.max(1, fronds - 1);
    const len = 18 + stage * 5;
    const ex = cx + sway + Math.sin(ang) * len;
    const ey = topY + 16 - Math.cos(ang) * len * 0.8;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 2);
    ctx.quadraticCurveTo(cx + sway + Math.sin(ang) * len * 0.5, topY + 12, ex, ey);
    ctx.stroke();
  }
  if (stage === 2) drawFlower(ctx, cx + sway + 11, topY + 18, 4, '#ffffff', '#ffd94d');
  if (stage === 3) {
    // The orange shoulder of the root pushes out of the soil.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.moveTo(cx + sway - 10, baseY - 2);
    ctx.quadraticCurveTo(cx + sway - 11, baseY - 18, cx + sway, baseY - 19);
    ctx.quadraticCurveTo(cx + sway + 11, baseY - 18, cx + sway + 10, baseY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + sway - 6, baseY - 9);
    ctx.lineTo(cx + sway + 6, baseY - 9);
    ctx.moveTo(cx + sway - 5, baseY - 14);
    ctx.lineTo(cx + sway + 5, baseY - 14);
    ctx.stroke();
  }
}

function drawTomato(ctx, cx, baseY, topY, stage, sway, crop) {
  drawStem(ctx, cx, baseY, topY, sway, crop.leaf, 3);
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 5;
  for (let i = 0; i < leaves; i++) {
    const ang = -1.1 + (i * 2.2) / Math.max(1, leaves - 1);
    drawLeaf(ctx, cx + sway, topY + 8, 16 + stage * 3, ang, i % 2 ? crop.leaf : '#57a047');
  }
  if (stage === 2) {
    drawFlower(ctx, cx + sway - 9, topY + 2, 4, '#ffd94d', '#e8a93c');
    drawFlower(ctx, cx + sway + 10, topY + 6, 4, '#ffd94d', '#e8a93c');
  }
  if (stage === 3) {
    // A vine hung with three red tomatoes.
    for (let i = 0; i < 3; i++) {
      const fx = cx - 14 + i * 14 + sway;
      const fy = topY + 4 + (i % 2) * 10;
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f9e4d';
      ctx.beginPath();
      ctx.arc(fx, fy - 8, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(fx - 3, fy - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCorn(ctx, cx, baseY, topY, stage, sway, crop) {
  // A tall stalk with long leaves, a tassel on top, then a golden cob.
  drawStem(ctx, cx, baseY, topY - 6, sway, '#5da854', 4);
  const leaves = stage === 1 ? 2 : 4;
  for (let i = 0; i < leaves; i++) {
    const side = i % 2 ? 1 : -1;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 8 - i * 10);
    ctx.quadraticCurveTo(cx + sway + side * 14, baseY - 14 - i * 10, cx + sway + side * 22, baseY - 4 - i * 10);
    ctx.stroke();
  }
  if (stage === 2) {
    // The tassel.
    ctx.strokeStyle = '#e8c93c';
    ctx.lineWidth = 2;
    for (const a of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(cx + sway, topY - 6);
      ctx.lineTo(cx + sway + Math.sin(a) * 10, topY - 18);
      ctx.stroke();
    }
  }
  if (stage === 3) {
    // The cob, wrapped in green husk, gold showing through.
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath();
    ctx.ellipse(cx + sway + 6, baseY - 22, 9, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx + sway + 6, baseY - 22, 6, 13, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(cx + sway + 1, baseY - 32 + i * 8, 10, 1.5);
    }
  }
}

function drawPumpkin(ctx, cx, baseY, topY, stage, sway, crop) {
  // Broad round leaves that sprawl as it grows, then one big fruit.
  const leafR = stage === 1 ? 11 : stage === 2 ? 14 : 17;
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy] of [[-12, -4], [12, -4], [0, -13]]) {
    ctx.beginPath();
    ctx.arc(cx + sway + dx, baseY + dy, leafR * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#3e7a35';
  ctx.lineWidth = 1.5;
  for (const [dx, dy] of [[-12, -4], [12, -4], [0, -13]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 2);
    ctx.lineTo(cx + sway + dx, baseY + dy);
    ctx.stroke();
  }
  if (stage === 2) drawFlower(ctx, cx + sway + 15, topY + 14, 5, '#ffd94d', '#e8a93c');
  if (stage === 3) {
    // A fat ridged pumpkin sitting on the soil.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.ellipse(cx + sway, baseY - 10, 16, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a1e';
    ctx.lineWidth = 1.5;
    for (const off of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.ellipse(cx + sway + off, baseY - 10, 4, 12, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4a7d3a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + sway, baseY - 22);
    ctx.quadraticCurveTo(cx + sway + 3, baseY - 28, cx + sway + 8, baseY - 27);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(cx + sway - 6, baseY - 15, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

const DRAWERS = {
  radish: drawRadish,
  lettuce: drawLettuce,
  strawberry: drawStrawberry,
  carrot: drawCarrot,
  tomato: drawTomato,
  corn: drawCorn,
  pumpkin: drawPumpkin,
};

// Draw one crop in its plot: sprout, growing, flowering or ripe.
// `t` is the animation clock, for the gentle sway and the ripe sparkle.
export function drawPlant(ctx, rect, cell, t) {
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 14;
  const crop = CROPS[cell.crop];
  const stage = growthStage(cell);
  if (stage === 99) {
    // Wilted: drooping brown stems.
    ctx.strokeStyle = '#8a6b3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 15, baseY - 15, cx - 21, baseY - 6);
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 13, baseY - 17, cx + 19, baseY - 8);
    ctx.stroke();
    ctx.fillStyle = '#a8874f';
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wilted', cx, rect.y + 16);
    return;
  }
  const sway = Math.sin(t / 600 + cx) * (stage === 3 ? 2 : 1);
  const topY = baseY - 36 - stage * 6;
  if (stage === 0) {
    // A fresh sprout: two small leaves.
    drawLeaf(ctx, cx - 4, baseY, 12, -0.5, crop.leaf);
    drawLeaf(ctx, cx + 4, baseY, 12, 0.5, crop.leaf);
  } else {
    DRAWERS[cell.crop](ctx, cx, baseY, topY, stage, sway, crop);
  }
  if (stage === 3) {
    // A ripe crop sparkles so the player spots it at a glance.
    const tw = 0.6 + 0.4 * Math.sin(t / 300 + cx);
    ctx.fillStyle = `rgba(255,240,150,${tw})`;
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 24, topY - 4);
    ctx.fillText('✦', cx - 26, topY + 8);
  }
  if (cell.pests) {
    if (cell.pests === 'aphids') {
      ctx.fillStyle = '#2b2b2b';
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(cx - 12 + i * 8, topY + 16 + (i % 2) * 5, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // A slug: a grey-green blob sliding along the soil.
      ctx.fillStyle = '#8a9a7b';
      ctx.beginPath();
      ctx.ellipse(cx + 18, baseY - 4, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a6a4b';
      ctx.beginPath();
      ctx.arc(cx + 26, baseY - 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx + 28, rect.y + 16);
  }
  // Growth pips along the bottom of the plot.
  for (let i = 0; i < crop.growDays; i++) {
    ctx.fillStyle = i < cell.growth ? '#ffd94d' : 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(rect.x + 12 + i * 10, rect.y + rect.h - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Compost sparkle: a fed plot shimmers green.
  if (cell.fertilized) {
    const tw = 0.5 + 0.5 * Math.sin(t / 400 + cx * 2);
    ctx.fillStyle = `rgba(120,220,90,${tw * 0.8})`;
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✚', rect.x + rect.w - 12, rect.y + 16);
  }
}
