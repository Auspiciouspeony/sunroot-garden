// Sunroot Garden — all canvas drawing.
// One clear job: turn the game state into the picture, including the HUD
// (seed and harvest inventories, the season calendar), the beds, the
// watering can in hand, and the title and game-over screens.
import {
  BEDS, CROPS, CROP_ORDER, GOAL_COINS, PLOTS_PER_BED, SEASONS, TOTAL_DAYS,
} from './config.js';
import { growthStage, score, seasonOf, sellPrice } from './state.js';
import { isMuted } from './audio.js';

export const W = 1280;
export const H = 720;

const FONT = (px, bold = false) => `${bold ? 'bold ' : ''}${px}px "Trebuchet MS", "Segoe UI", sans-serif`;

export function computeLayout() {
  const layout = { beds: [], seedCards: [], tools: [], buttons: {}, harvest: [] };
  // Garden beds: 3 beds in a row, each 3 columns x 2 rows of plots.
  const bedW = 268;
  const bedH = 190;
  const plotW = 78;
  const plotH = 80;
  const gapX = 12;
  const gapY = 10;
  const bedsX = 252;
  const bedsY = 128;
  for (let b = 0; b < BEDS; b++) {
    const bx = bedsX + b * (bedW + 34);
    const row = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const col = p % 3;
      const r = Math.floor(p / 3);
      row.push({
        x: bx + 8 + col * (plotW + gapX),
        y: bedsY + 8 + r * (plotH + gapY),
        w: plotW,
        h: plotH,
      });
    }
    layout.beds.push(row);
    layout[`bedLabel${b}`] = { x: bx, y: bedsY + bedH + 4, w: bedW, h: 20 };
  }
  // Seed cards: left panel, one per crop.
  const cardX = 16;
  const cardW = 212;
  const cardH = 80;
  CROP_ORDER.forEach((id, i) => {
    layout.seedCards.push({ id, x: cardX, y: 118 + i * (cardH + 6), w: cardW, h: cardH });
  });
  // Tools under the seed cards.
  const toolY = 118 + CROP_ORDER.length * (cardH + 6) + 6;
  layout.tools = [
    { id: 'seed', label: 'Seeds', x: cardX, y: toolY, w: 66, h: 52 },
    { id: 'can', label: 'Can', x: cardX + 73, y: toolY, w: 66, h: 52 },
    { id: 'shovel', label: 'Shovel', x: cardX + 146, y: toolY, w: 66, h: 52 },
  ];
  // Buttons: bottom bar.
  layout.buttons.endDay = { x: 1090, y: 648, w: 174, h: 52 };
  layout.buttons.mute = { x: 1020, y: 648, w: 58, h: 52 };
  // Harvest mini-cards along the bottom bar.
  CROP_ORDER.forEach((id, i) => {
    layout.harvest.push({ id, x: 252 + i * 108, y: 648, w: 100, h: 52 });
  });
  return layout;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSoil(ctx, rect, moisture) {
  const wet = moisture / 100;
  const base = [122 + Math.round(-30 * wet), 84 + Math.round(-12 * wet), 52 + Math.round(-8 * wet)];
  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,15,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Speckles and cracks: dry soil cracks, wet soil glistens.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let i = 0; i < 5; i++) {
    const sx = rect.x + 10 + ((i * 37) % (rect.w - 20));
    const sy = rect.y + 12 + ((i * 23) % (rect.h - 24));
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (moisture < 25) {
    ctx.strokeStyle = 'rgba(50,28,10,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, rect.y + rect.h - 14);
    ctx.lineTo(rect.x + 30, rect.y + rect.h - 26);
    ctx.lineTo(rect.x + 46, rect.y + rect.h - 16);
    ctx.stroke();
  }
  if (moisture >= 70) {
    ctx.fillStyle = 'rgba(140,200,255,0.5)';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 14, rect.y + 14, 4, 0, Math.PI * 2);
    ctx.arc(rect.x + rect.w - 26, rect.y + 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrop(ctx, rect, cell, t) {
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
    ctx.font = FONT(11, true);
    ctx.textAlign = 'center';
    ctx.fillText('wilted', cx, rect.y + 16);
    return;
  }
  const sway = Math.sin(t / 600 + cx) * (stage === 3 ? 2 : 1);
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage === 0 ? 2 : 3;
  if (stage === 0) {
    drawLeaf(ctx, cx - 4, baseY, 12, -0.5, crop.leaf);
    drawLeaf(ctx, cx + 4, baseY, 12, 0.5, crop.leaf);
    return;
  }
  // Stem.
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - 26, cx + sway * 1.5, baseY - 34 - stage * 6);
  ctx.stroke();
  const topY = baseY - 34 - stage * 6;
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 5;
  for (let i = 0; i < leaves; i++) {
    const ang = -1.1 + (i * 2.2) / Math.max(1, leaves - 1);
    drawLeaf(ctx, cx + sway, topY + 6, 16 + stage * 3, ang, crop.leaf);
  }
  if (stage === 2) {
    ctx.fillStyle = '#fff8d0';
    ctx.beginPath();
    ctx.arc(cx + sway, topY - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 3) {
    // Ripe fruit + sparkle.
    const fruits = cell.crop === 'pumpkin' ? 1 : cell.crop === 'tomato' ? 3 : 2;
    for (let i = 0; i < fruits; i++) {
      const fx = cx - 12 + i * 12 + sway;
      const fy = topY + 2 + (i % 2) * 8;
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(fx, fy, cell.crop === 'pumpkin' ? 13 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(fx - 2.5, fy - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const tw = 0.6 + 0.4 * Math.sin(t / 300);
    ctx.fillStyle = `rgba(255,240,150,${tw})`;
    ctx.font = FONT(14);
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 20, topY - 6);
  }
  if (cell.pests) {
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx - 12 + i * 8, topY + 12 + (i % 2) * 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c0392b';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'center';
    ctx.fillText('!', cx + 24, rect.y + 16);
  }
  // Growth pips under the plot.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < crop.growDays; i++) {
    ctx.beginPath();
    ctx.arc(rect.x + 12 + i * 10, rect.y + rect.h - 6, 3, 0, Math.PI * 2);
    ctx.fillStyle = i < cell.growth ? '#ffd94d' : 'rgba(255,255,255,0.4)';
    ctx.fill();
  }
}

function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90d9';
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-14, -16, 28, 8);
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.quadraticCurveTo(28, -10, 30, 2);
  ctx.stroke();
  ctx.fillStyle = '#8ec6f0';
  ctx.beginPath();
  ctx.arc(30, 4, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec8f7';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(34 + i * 5, 12 + i * 4, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCanCursor(ctx, input, game) {
  if (game.tool !== 'can' || !input.mouse.inside) return;
  drawWateringCan(ctx, input.mouse.x, input.mouse.y - 6, 1.1);
}

function drawHud(ctx, game, layout, t) {
  const season = seasonOf(game.day);
  // Top bar.
  ctx.fillStyle = '#2f6b33';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#ffd94d';
  ctx.font = FONT(24, true);
  ctx.textAlign = 'left';
  ctx.fillText('🌻 SUNROOT GARDEN', 16, 40);
  // Coins + goal.
  ctx.fillStyle = '#fff';
  ctx.font = FONT(20, true);
  ctx.fillText(`🪙 ${game.coins}`, 300, 40);
  ctx.font = FONT(14);
  ctx.fillStyle = '#d9f2c2';
  ctx.fillText(`goal ${game.earned}/${GOAL_COINS} earned`, 400, 39);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, 560, 24, 130, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 560, 24, Math.min(130, (130 * game.earned) / GOAL_COINS), 16, 8);
  ctx.fill();
  // Day + season.
  ctx.fillStyle = '#fff';
  ctx.font = FONT(18, true);
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${Math.min(game.day, TOTAL_DAYS)} / ${TOTAL_DAYS} · ${season.id}`, 1264, 28);
  ctx.font = FONT(13);
  ctx.fillStyle = '#d9f2c2';
  const bonus = season.id === 'Spring' ? 'Radish & Lettuce ×2' : season.id === 'Summer' ? 'Carrot & Tomato ×2' : 'Pumpkin ×2';
  ctx.fillText(`${game.weather === 'rain' ? '🌧 Rainy' : '☀️ Sunny'} · season bonus: ${bonus}`, 1264, 50);
}

// The season calendar lives in the garden band, big enough to read at a
// glance: three season bars over a 21-day tick strip, today ringed in gold.
function drawCalendar(ctx, game) {
  const cellW = 24;
  const cellH = 20;
  const calX = 252;
  const calY = 392;
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'left';
  ctx.fillText('SEASON CALENDAR', calX, calY - 6);
  ctx.textAlign = 'center';
  SEASONS.forEach((s) => {
    const start = s.days[0];
    const x = calX + (start - 1) * (cellW + 2);
    const w = s.days.length * (cellW + 2) - 2;
    ctx.fillStyle = s.color;
    roundRect(ctx, x, calY, w, cellH, 5);
    ctx.fill();
    ctx.fillStyle = '#1e3d1a';
    ctx.font = FONT(11, true);
    ctx.fillText(`${s.id} · ${s.days[0]}–${s.days[s.days.length - 1]}`, x + w / 2, calY + 14);
  });
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = calX + (d - 1) * (cellW + 2);
    const passed = d < game.day;
    const current = d === game.day;
    ctx.fillStyle = passed ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)';
    ctx.fillRect(x, calY + cellH + 4, cellW, 6);
    if (current) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x - 1, calY + cellH + 3, cellW + 2, 8);
    }
  }
}

// The toast message as a pill in the garden band, where it never collides
// with a button.
function drawToast(ctx, game) {
  const msg = game.message.length > 80 ? game.message.slice(0, 80) + '…' : game.message;
  ctx.font = FONT(14);
  const w = Math.min(900, ctx.measureText(msg).width + 36);
  const x = 252 + (1012 - w) / 2;
  const y = 336;
  ctx.fillStyle = 'rgba(20,45,20,0.78)';
  roundRect(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(msg, x + w / 2, y + 21);
}

function drawSeedCards(ctx, game, layout) {
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(14, true);
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS — click to select, empty card buys one', 16, 108);
  for (const card of layout.seedCards) {
    const crop = CROPS[card.id];
    const selected = game.selectedSeed === card.id && game.tool === 'seed';
    const owned = game.seeds[card.id];
    ctx.fillStyle = selected ? '#fff8d0' : '#ffffff';
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd94d' : '#c9d6b8';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    // Colour swatch with the crop's fruit.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(card.x + 26, card.y + 26, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    ctx.fillText(crop.emoji, card.x + 26, card.y + 31);
    ctx.fillStyle = '#23401f';
    ctx.font = FONT(15, true);
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, card.x + 48, card.y + 24);
    ctx.font = FONT(12);
    ctx.fillStyle = '#5b7a4a';
    const bonus = crop.season === seasonOf(game.day).id ? ' ★ ×2 today!' : '';
    ctx.fillText(`${crop.growDays}d · sells ${sellPrice(card.id, game.day)}c${bonus}`, card.x + 48, card.y + 42);
    ctx.fillText(`seed ${crop.seedCost}c · ${crop.season}`, card.x + 48, card.y + 60);
    ctx.fillStyle = owned > 0 ? '#2f6b33' : '#c0392b';
    ctx.font = FONT(16, true);
    ctx.textAlign = 'right';
    ctx.fillText(owned > 0 ? `×${owned}` : `buy ${crop.seedCost}c`, card.x + card.w - 12, card.y + 76);
  }
  // Tool buttons.
  for (const tool of layout.tools) {
    const active = game.tool === tool.id;
    ctx.fillStyle = active ? '#ffd94d' : '#eef4e4';
    roundRect(ctx, tool.x, tool.y, tool.w, tool.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#d9a400' : '#c9d6b8';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#23401f';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'center';
    if (tool.id === 'can') drawWateringCan(ctx, tool.x + tool.w / 2, tool.y + 20, 0.8);
    else if (tool.id === 'shovel') ctx.fillText('⛏️', tool.x + tool.w / 2, tool.y + 26);
    else ctx.fillText('🌱', tool.x + tool.w / 2, tool.y + 26);
    ctx.fillText(tool.label, tool.x + tool.w / 2, tool.y + 46);
  }
  ctx.fillStyle = '#5b7a4a';
  ctx.font = FONT(11);
  ctx.textAlign = 'left';
  ctx.fillText('Keys: 1–5 seeds · Q can · E shovel · N end day · M mute', 16, layout.tools[0].y + 70);
}

function drawBeds(ctx, game, layout, input, t) {
  const labels = ['Bed A', 'Bed B', 'Bed C'];
  for (let b = 0; b < BEDS; b++) {
    const first = layout.beds[b][0];
    const last = layout.beds[b][PLOTS_PER_BED - 1];
    ctx.fillStyle = '#7a9a5a';
    roundRect(ctx, first.x - 10, first.y - 10, last.x + last.w - first.x + 20, last.y + last.h - first.y + 20, 14);
    ctx.fill();
    ctx.fillStyle = '#5b7a3a';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'left';
    ctx.fillText(labels[b], first.x - 4, first.y - 14);
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const rect = layout.beds[b][p];
      const cell = game.beds[b][p];
      drawSoil(ctx, rect, cell.moisture);
      if (cell.crop) drawCrop(ctx, rect, cell, t);
      const hovered = input.hover && input.hover.bed === b && input.hover.plot === p;
      if (hovered) {
        ctx.strokeStyle = game.tool === 'can' ? '#7ec8f7' : '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
        ctx.stroke();
      }
      if (cell.crop && !cell.wilted && cell.growth >= CROPS[cell.crop].growDays) {
        const pulse = 0.35 + 0.2 * Math.sin(t / 250);
        ctx.strokeStyle = `rgba(255,217,77,${pulse})`;
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
        ctx.stroke();
      }
    }
  }
  // Pond + flowers under the beds.
  ctx.fillStyle = '#7ec8f7';
  ctx.beginPath();
  ctx.ellipse(430, 560, 110, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5aa8dd';
  ctx.beginPath();
  ctx.ellipse(430, 560, 82, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(12, true);
  ctx.textAlign = 'center';
  ctx.fillText('the pond — free water, endless can', 430, 606);
  for (let i = 0; i < 8; i++) {
    const fx = 700 + i * 68;
    const fy = 545 + (i % 2) * 26;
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
  }
}

function drawBottomBar(ctx, game, layout) {
  ctx.fillStyle = '#2f6b33';
  ctx.fillRect(0, 632, W, 88);
  ctx.fillStyle = '#fff';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST', 16, 656);
  ctx.font = FONT(12);
  ctx.fillStyle = '#d9f2c2';
  ctx.fillText(`score ${score(game)}`, 16, 676);
  ctx.fillText(`best ${game.best}`, 16, 694);
  for (const card of layout.harvest) {
    const crop = CROPS[card.id];
    const n = game.harvest[card.id];
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, card.x, card.y, card.w, card.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = FONT(14);
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.emoji} ${crop.name}`, card.x + 8, card.y + 20);
    ctx.font = FONT(13, true);
    ctx.fillText(`×${n}  ·  ${sellPrice(card.id, game.day)}c`, card.x + 8, card.y + 40);
  }
  // Buttons.
  const end = layout.buttons.endDay;
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(16, true);
  ctx.textAlign = 'center';
  ctx.fillText('☀ End Day (N)', end.x + end.w / 2, end.y + 33);
  const mute = layout.buttons.mute;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(18);
  ctx.fillText(isMuted() ? '🔇' : '🔊', mute.x + mute.w / 2, mute.y + 34);
}

function drawWeather(ctx, game, t) {
  if (game.weather !== 'rain') {
    // Sun + drifting clouds.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(1180, 100, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const cx = 900 + Math.sin(t / 9000) * 30;
    ctx.beginPath();
    ctx.ellipse(cx, 96, 46, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, 100, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.fillStyle = 'rgba(120,170,220,0.55)';
  for (let i = 0; i < 24; i++) {
    const x = (i * 53 + (t / 18) % 53) % W;
    const y = (i * 97 + t / 9) % H;
    ctx.fillRect(x, y, 2, 14);
  }
}

function drawTitle(ctx, game, layout, t) {
  ctx.fillStyle = 'rgba(20,45,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8d0';
  roundRect(ctx, 290, 110, 700, 480, 18);
  ctx.fill();
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(44, true);
  ctx.textAlign = 'center';
  ctx.fillText('🌻 SUNROOT GARDEN', W / 2, 190);
  ctx.font = FONT(18);
  ctx.fillStyle = '#23401f';
  ctx.fillText('Grow a garden through Spring, Summer and Autumn —', W / 2, 232);
  ctx.fillText('21 days to earn 600 coins from your harvests.', W / 2, 258);
  const lines = [
    '🌱 Pick a seed (1–5), click a bed to plant it.',
    '💧 Water with the can (Q) — dry soil stops growth.',
    '🍅 Ripe crops glow gold: click them to harvest and sell.',
    '☀️ End the day (N) to grow, dry the soil and roll the weather.',
    '🐛 Aphids sometimes strike — click the crop to brush them off.',
    '⭐ A crop pays DOUBLE in its own season — plan around it!',
  ];
  ctx.font = FONT(16);
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, 350, 306 + i * 32));
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(t / 400);
  ctx.globalAlpha = blink;
  ctx.fillText('Click or press Space to start digging', W / 2, 540);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5b7a4a';
  ctx.font = FONT(13);
  ctx.fillText('Best score so far: ' + game.best, W / 2, 568);
}

function drawGameOver(ctx, game, t) {
  ctx.fillStyle = 'rgba(20,45,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8d0';
  roundRect(ctx, 340, 150, 600, 400, 18);
  ctx.fill();
  ctx.fillStyle = game.won ? '#2f6b33' : '#8a5a2b';
  ctx.font = FONT(40, true);
  ctx.textAlign = 'center';
  ctx.fillText(game.won ? '🏆 Harvest Hero!' : '🥀 Season Over', W / 2, 230);
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(18);
  ctx.fillText(game.message, W / 2, 276);
  ctx.font = FONT(16);
  ctx.textAlign = 'left';
  const stats = [
    `Coins earned: ${game.earned} / ${GOAL_COINS}`,
    `Crops harvested: ${game.harvestedCount}`,
    `Crops planted: ${game.plantedCount} · beds watered: ${game.wateredCount}`,
    `Final score: ${score(game)}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, 400, 330 + i * 32));
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(t / 400);
  ctx.globalAlpha = blink;
  ctx.fillText('Press Space to plant again', W / 2, 500);
  ctx.globalAlpha = 1;
}

export function render(ctx, game, layout, input, screen, t) {
  const season = seasonOf(game.day);
  // Grass background.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#79b657';
  ctx.fillRect(0, 64, W, H - 64);
  // Grass tufts.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % W;
    const gy = 90 + ((i * 61) % 520);
    ctx.fillRect(gx, gy, 3, 8);
    ctx.fillRect(gx + 4, gy + 2, 3, 7);
  }
  drawWeather(ctx, game, t);
  drawHud(ctx, game, layout, t);
  drawSeedCards(ctx, game, layout);
  drawBeds(ctx, game, layout, input, t);
  drawToast(ctx, game);
  drawCalendar(ctx, game);
  drawBottomBar(ctx, game, layout);
  drawCanCursor(ctx, input, game);
  if (screen === 'title') drawTitle(ctx, game, layout, t);
  if (screen === 'over') drawGameOver(ctx, game, t);
}
