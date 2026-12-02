// Sunroot Garden — all canvas drawing.
// One clear job: turn the game state into the picture. The beds are the
// hero: four big wooden raised beds, 24 plots, filling the middle of the
// frame so every crop reads at every stage. Around them sit the HUD
// (coins and the 900-coin goal), the seed shop, the market orders, the
// season calendar and the harvest basket. Plants live in plants.js,
// scenery in scenery.js, particles in particles.js; this file frames them.
import {
  CROPS, CROP_ORDER, GOAL_COINS, GOLDEN_CAN_COST,
  SEASONS, TOTAL_DAYS,
} from './config.js';
import {
  BED_NAMES, BOTTOM_H, BOTTOM_Y, CALENDAR_ZONE, DECOR, ENDDAY, GARDEN,
  HARVEST_ZONE, H, MUTE, ORDERS_ZONE, SHOP, W, bedRect, goldenCanRect,
  orderRect, plotRect, shopCardRect, toolRect,
} from './layout.js';
import { growthStage, score, seasonOf, sellPrice } from './state.js';
import { isMuted } from './audio.js';
import { drawPlant } from './plants.js';
import { drawBackdrop, drawButterflies, drawDecorStrip, drawRain, drawSky, drawTitleVista } from './scenery.js';
import { drawBees, drawParticles } from './particles.js';

const FONT = (px, bold = false) => `${bold ? 'bold ' : ''}${px}px "Trebuchet MS", "Segoe UI", sans-serif`;

export { W, H };

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Soil with furrows and pebbles: dry soil cracks and pales, wet soil
// darkens and glistens, thirsty soil shows a droplet.
function drawSoil(ctx, rect, cell) {
  const wet = cell.moisture / 100;
  const base = [126 + Math.round(-32 * wet), 88 + Math.round(-14 * wet), 54 + Math.round(-8 * wet)];
  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,35,15,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(60,35,15,0.28)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    const fy = rect.y + (rect.h * i) / 3;
    ctx.beginPath();
    ctx.moveTo(rect.x + 6, fy);
    ctx.lineTo(rect.x + rect.w - 6, fy);
    ctx.stroke();
  }
  // Pebbles and speckles.
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let i = 0; i < 5; i++) {
    const sx = rect.x + 10 + ((i * 37) % (rect.w - 20));
    const sy = rect.y + 12 + ((i * 23) % (rect.h - 24));
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (cell.moisture < 25) {
    // Dry cracks.
    ctx.strokeStyle = 'rgba(50,28,10,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, rect.y + rect.h - 14);
    ctx.lineTo(rect.x + 30, rect.y + rect.h - 26);
    ctx.lineTo(rect.x + 46, rect.y + rect.h - 16);
    ctx.stroke();
    if (cell.crop && !cell.wilted) {
      // A thirsty crop waves a droplet.
      ctx.fillStyle = '#7ec8f7';
      ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧', rect.x + rect.w - 6, rect.y + 20);
    }
  }
  if (cell.moisture >= 70) {
    ctx.fillStyle = 'rgba(140,200,255,0.55)';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 14, rect.y + 14, 4, 0, Math.PI * 2);
    ctx.arc(rect.x + rect.w - 26, rect.y + 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The watering can, drawn big enough to read as a can at a glance.
export function drawWateringCan(ctx, x, y, scale = 1, gold = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = gold ? '#e8b93c' : '#4a90d9';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gold ? '#c9931e' : '#3570ad';
  ctx.fillRect(-15, -17, 30, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-5, -5, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = gold ? '#c9931e' : '#3570ad';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(-26, -12, -24, 2);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(15, -4);
  ctx.quadraticCurveTo(30, -12, 32, 0);
  ctx.stroke();
  ctx.fillStyle = '#8ec6f0';
  ctx.beginPath();
  ctx.arc(33, 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The can follows the mouse while it is the held tool, held up and to
// the left of the cursor so the plot stays visible, with a stream of
// droplets falling from its spout onto the hovered plot.
function drawCanCursor(ctx, input, game, t) {
  if (game.tool !== 'can' || !input.mouse.inside) return;
  const x = input.mouse.x - 30;
  const y = input.mouse.y - 34;
  drawWateringCan(ctx, x, y, 1.2, game.goldenCan);
  if (input.hover) {
    ctx.fillStyle = '#7ec8f7';
    for (let i = 0; i < 5; i++) {
      const fall = (t / 14 + i * 11) % 34;
      ctx.beginPath();
      ctx.arc(x + 40 + (i % 2) * 5, y + 10 + fall, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

const WEATHER_LABEL = {
  sunny: '☀️ Sunny',
  cloudy: '☁️ Cloudy',
  rain: '🌧 Rainy',
  storm: '⛈️ Storm',
};

function drawHud(ctx, game) {
  const season = seasonOf(game.day);
  ctx.fillStyle = '#2f6b33';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#ffd94d';
  ctx.font = FONT(23, true);
  ctx.textAlign = 'left';
  ctx.fillText('🌻 SUNROOT GARDEN', 16, 36);
  // Coins + goal.
  ctx.fillStyle = '#fff';
  ctx.font = FONT(20, true);
  ctx.fillText(`🪙 ${game.coins}`, 292, 36);
  ctx.font = FONT(13);
  ctx.fillStyle = '#d9f2c2';
  ctx.fillText(`goal ${game.earned}/${GOAL_COINS} earned`, 386, 35);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 540, 22, 170, 15, 7);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 540, 22, Math.min(170, (170 * game.earned) / GOAL_COINS), 15, 7);
  ctx.fill();
  // Day + season + weather.
  ctx.fillStyle = '#fff';
  ctx.font = FONT(18, true);
  ctx.textAlign = 'right';
  ctx.fillText(`Day ${Math.min(game.day, TOTAL_DAYS)} / ${TOTAL_DAYS} · ${season.id}`, 1212, 24);
  ctx.font = FONT(13);
  ctx.fillStyle = '#d9f2c2';
  const bonusCrops = CROP_ORDER.filter((id) => CROPS[id].season === season.id)
    .map((id) => CROPS[id].name).join(' & ');
  ctx.fillText(`${WEATHER_LABEL[game.weather]} · season bonus: ${bonusCrops} ×2`, 1212, 46);
  // Mute button.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, MUTE.x, MUTE.y, MUTE.w, MUTE.h, 9);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(18);
  ctx.textAlign = 'center';
  ctx.fillText(isMuted() ? '🔇' : '🔊', MUTE.x + MUTE.w / 2, MUTE.y + 28);
}

// The seed shop: one card per crop, click to select (or buy when empty).
function drawSeedShop(ctx, game) {
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS — click a card', SHOP.x, 82);
  CROP_ORDER.forEach((id, i) => {
    const card = shopCardRect(i);
    const crop = CROPS[id];
    const selected = game.selectedSeed === id && game.tool === 'seed';
    const owned = game.seeds[id];
    ctx.fillStyle = selected ? '#fff8d0' : '#ffffff';
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd94d' : '#c9d6b8';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    // Season stripe on the card's left edge.
    const seasonColor = SEASONS.find((s) => s.id === crop.season).color;
    ctx.fillStyle = seasonColor;
    ctx.fillRect(card.x + 1, card.y + 10, 5, card.h - 20);
    // Colour swatch with the crop's fruit.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(card.x + 26, card.y + 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = FONT(14);
    ctx.textAlign = 'center';
    ctx.fillText(crop.icon, card.x + 26, card.y + 29);
    ctx.fillStyle = '#23401f';
    ctx.font = FONT(14, true);
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, card.x + 46, card.y + 22);
    // Seeds held (or the buy price when empty) rides on the name line,
    // clear of the price lines below it.
    ctx.fillStyle = owned > 0 ? '#2f6b33' : '#c0392b';
    ctx.font = FONT(14, true);
    ctx.textAlign = 'right';
    ctx.fillText(owned > 0 ? `×${owned}` : `buy ${crop.seedCost}c`, card.x + card.w - 10, card.y + 22);
    ctx.font = FONT(11);
    ctx.fillStyle = '#5b7a4a';
    const bonus = crop.season === seasonOf(game.day).id ? ' ★ ×2 today!' : '';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.growDays}d · sells ${sellPrice(id, game.day)}c${bonus}`, card.x + 46, card.y + 38);
    ctx.fillText(`seed ${crop.seedCost}c · ${crop.season}`, card.x + 46, card.y + 52);
  });
  // Tool buttons: seeds, can, shovel, compost.
  const tools = [
    { id: 'seed', label: 'Seeds', icon: '🌱' },
    { id: 'can', label: 'Can', icon: null },
    { id: 'shovel', label: 'Shovel', icon: '⛏️' },
    { id: 'compost', label: `Compost ×${game.compost}`, icon: '✚' },
  ];
  for (const tool of tools) {
    const r = toolRect(tool.id);
    const active = game.tool === tool.id;
    ctx.fillStyle = active ? '#ffd94d' : '#eef4e4';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#d9a400' : '#c9d6b8';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#23401f';
    ctx.textAlign = 'center';
    if (tool.id === 'can') {
      drawWateringCan(ctx, r.x + r.w / 2, r.y + 16, 0.75, game.goldenCan);
    } else {
      ctx.font = FONT(15);
      ctx.fillText(tool.icon, r.x + r.w / 2, r.y + 18);
    }
    ctx.font = FONT(11, true);
    ctx.fillText(tool.label, r.x + r.w / 2, r.y + 34);
  }
  // Golden-can upgrade.
  const gc = goldenCanRect();
  ctx.fillStyle = game.goldenCan ? '#e8f5d8' : '#fff3c4';
  roundRect(ctx, gc.x, gc.y, gc.w, gc.h, 9);
  ctx.fill();
  ctx.strokeStyle = game.goldenCan ? '#8fbf6f' : '#d9a400';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(12, true);
  ctx.textAlign = 'center';
  ctx.fillText(game.goldenCan ? '✦ Golden can owned' : `✦ Golden can — ${GOLDEN_CAN_COST}c (waters 3)`, gc.x + gc.w / 2, gc.y + 22);
  // Keys hint.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = FONT(10);
  ctx.textAlign = 'left';
  ctx.fillText('Keys: 1–7 seeds · Q can', SHOP.x, gc.y + 50);
  ctx.fillText('E shovel · C compost · N day · M mute', SHOP.x, gc.y + 64);
}

// The four beds: wooden raised-bed frames, big plots, the hero of the game.
function drawBeds(ctx, game, input, t) {
  for (let b = 0; b < 4; b++) {
    const br = bedRect(b);
    ctx.fillStyle = '#6b4f2a';
    roundRect(ctx, br.x, br.y, br.w, br.h, 14);
    ctx.fill();
    ctx.fillStyle = '#8a6b3a';
    roundRect(ctx, br.x + 4, br.y + 4, br.w - 8, br.h - 8, 11);
    ctx.fill();
    ctx.fillStyle = '#4e3a1e';
    for (const [bx, by] of [
      [br.x + 10, br.y + 10], [br.x + br.w - 10, br.y + 10],
      [br.x + 10, br.y + br.h - 10], [br.x + br.w - 10, br.y + br.h - 10],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f5e8c8';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'left';
    ctx.fillText(BED_NAMES[b], br.x + 12, br.y + 19);
    for (let p = 0; p < 6; p++) {
      const rect = plotRect(b, p);
      const cell = game.beds[b][p];
      drawSoil(ctx, rect, cell);
      if (cell.crop) drawPlant(ctx, rect, cell, t);
      const hovered = input.hover && input.hover.bed === b && input.hover.plot === p;
      if (hovered) {
        ctx.strokeStyle = game.tool === 'can' ? '#7ec8f7' : '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
        ctx.stroke();
      }
      if (cell.crop && !cell.wilted && growthStage(cell) === 3) {
        const pulse = 0.35 + 0.2 * Math.sin(t / 250);
        ctx.strokeStyle = `rgba(255,217,77,${pulse})`;
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
        ctx.stroke();
      }
    }
  }
}

// The toast message as a pill over the decor strip, where it never
// collides with a button.
function drawToast(ctx, game) {
  const msg = game.message.length > 92 ? game.message.slice(0, 92) + '…' : game.message;
  ctx.font = FONT(14);
  const w = Math.min(860, ctx.measureText(msg).width + 36);
  const x = GARDEN.x + (GARDEN.w - w) / 2;
  const y = DECOR.y + 3;
  ctx.fillStyle = 'rgba(20,45,20,0.82)';
  roundRect(ctx, x, y, w, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(msg, x + w / 2, y + 20);
}

// The harvest basket along the bottom strip.
function drawHarvest(ctx, game) {
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST', HARVEST_ZONE.x, HARVEST_ZONE.y + 18);
  ctx.font = FONT(11);
  ctx.fillStyle = '#d9f2c2';
  ctx.fillText(`score ${score(game)} · best ${game.best}`, HARVEST_ZONE.x, HARVEST_ZONE.y + 34);
  const cw = 66;
  const ch = 42;
  CROP_ORDER.forEach((id, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = HARVEST_ZONE.x + col * (cw + 6);
    const y = HARVEST_ZONE.y + 42 + row * (ch + 6);
    const crop = CROPS[id];
    const n = game.harvest[id];
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    roundRect(ctx, x, y, cw, ch, 8);
    ctx.fill();
    // Icon + count on one line, price below: readable at a glance.
    ctx.fillStyle = '#fff';
    ctx.font = FONT(14, true);
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.icon} ×${n}`, x + cw / 2, y + 18);
    ctx.font = FONT(11);
    ctx.fillText(`${sellPrice(id, game.day)}c`, x + cw / 2, y + 35);
  });
}

// The market orders: click a row to fill it from the harvest basket.
function drawOrders(ctx, game) {
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'left';
  ctx.fillText('MARKET ORDERS — click to fill', ORDERS_ZONE.x, ORDERS_ZONE.y + 18);
  game.orders.forEach((order, i) => {
    const r = orderRect(i);
    const crop = CROPS[order.crop];
    const have = game.harvest[order.crop] ?? 0;
    const canFill = !order.filled && have >= order.qty;
    ctx.fillStyle = order.filled ? '#d8ecd0' : canFill ? '#fff8d0' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = order.filled ? '#8fbf6f' : canFill ? '#d9a400' : '#c9d6b8';
    ctx.lineWidth = canFill ? 2.5 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#23401f';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'left';
    ctx.fillText(`${order.qty}× ${crop.icon} ${crop.name}  →  ${order.reward}c`, r.x + 10, r.y + 22);
    ctx.font = FONT(12);
    ctx.textAlign = 'right';
    ctx.fillStyle = order.filled ? '#5da854' : canFill ? '#8a6d00' : '#5b7a4a';
    ctx.fillText(order.filled ? 'FILLED ✓' : canFill ? 'FILL!' : `have ${have}/${order.qty}`, r.x + r.w - 10, r.y + 22);
  });
}

// The season calendar: three season bars over a 21-day tick strip,
// today ringed in gold, each bar carrying the crops it pays double for.
function drawCalendar(ctx, game) {
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'left';
  ctx.fillText('SEASON CALENDAR', CALENDAR_ZONE.x, CALENDAR_ZONE.y + 18);
  const calX = CALENDAR_ZONE.x;
  const calY = CALENDAR_ZONE.y + 28;
  const cellW = 13;
  const cellH = 24;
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
    ctx.fillText(`${s.id} ${s.days[0]}–${s.days[s.days.length - 1]}`, x + w / 2, calY + 16);
  });
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = calX + (d - 1) * (cellW + 2);
    const passed = d < game.day;
    const current = d === game.day;
    ctx.fillStyle = passed ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.55)';
    ctx.fillRect(x, calY + cellH + 5, cellW, 6);
    if (current) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x - 1, calY + cellH + 4, cellW + 2, 8);
    }
  }
  ctx.fillStyle = '#d9f2c2';
  ctx.font = FONT(10);
  ctx.textAlign = 'left';
  ctx.fillText('Spring ×2: Radish · Lettuce · Strawberry', calX, calY + cellH + 24);
  ctx.fillText('Summer ×2: Carrot · Tomato · Corn · Autumn ×2: Pumpkin', calX, calY + cellH + 38);
  ctx.fillText(`Orders filled: ${game.ordersFilled} · crops harvested: ${game.harvestedCount} · planted: ${game.plantedCount}`, calX, calY + cellH + 52);
}

function drawEndDay(ctx, game) {
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, ENDDAY.x, ENDDAY.y, ENDDAY.w, ENDDAY.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  ctx.fillText('☀ End Day', ENDDAY.x + ENDDAY.w / 2, ENDDAY.y + 44);
  ctx.font = FONT(15, true);
  ctx.fillText('(N)', ENDDAY.x + ENDDAY.w / 2, ENDDAY.y + 68);
  ctx.font = FONT(11);
  ctx.fillStyle = '#5b7a4a';
  ctx.fillText('grow · dry · weather · pests', ENDDAY.x + ENDDAY.w / 2, ENDDAY.y + 90);
}

function drawTitle(ctx, game, t) {
  drawTitleVista(ctx, t);
  ctx.fillStyle = 'rgba(255,248,208,0.96)';
  roundRect(ctx, 280, 84, 720, 520, 18);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(44, true);
  ctx.textAlign = 'center';
  ctx.fillText('🌻 SUNROOT GARDEN', W / 2, 160);
  ctx.font = FONT(18);
  ctx.fillStyle = '#23401f';
  ctx.fillText('Grow a garden through Spring, Summer and Autumn —', W / 2, 202);
  ctx.fillText('21 days to earn 2200 coins from harvests and market orders.', W / 2, 228);
  const lines = [
    '🌱 Pick a seed (1–7), click a bed to plant it. 7 crops, 4 seasons of plans.',
    '💧 Water with the can (Q) — dry soil stops growth. Rain waters free.',
    '✚ Compost (C) feeds a crop — it grows twice as fast until harvest.',
    '🍅 Ripe crops glow gold: click them to harvest and sell.',
    '🛒 Market orders pay 1.5× — fill them from your harvest basket.',
    '🐛 Aphids stop growth, slugs eat ripe crops — click them away!',
    '⛈️ Storms soak every bed but may flatten a crop. The scarecrow helps.',
    '⭐ A crop pays DOUBLE in its own season — plant for the season!',
  ];
  ctx.font = FONT(15);
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, 320, 268 + i * 28));
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(t / 400);
  ctx.globalAlpha = blink;
  ctx.fillText('Click or press Space to start digging', W / 2, 528);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5b7a4a';
  ctx.font = FONT(13);
  ctx.fillText(`Best score so far: ${game.best}`, W / 2, 556);
  ctx.fillText('7 crops · 4 beds · market orders · weather · pests · compost · golden can', W / 2, 580);
}

function drawGameOver(ctx, game, t) {
  ctx.fillStyle = 'rgba(20,45,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8d0';
  roundRect(ctx, 330, 140, 620, 420, 18);
  ctx.fill();
  ctx.fillStyle = game.won ? '#2f6b33' : '#8a5a2b';
  ctx.font = FONT(40, true);
  ctx.textAlign = 'center';
  ctx.fillText(game.won ? '🏆 Harvest Hero!' : '🥀 Season Over', W / 2, 220);
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(18);
  ctx.fillText(game.message, W / 2, 266);
  ctx.font = FONT(16);
  ctx.textAlign = 'left';
  const stats = [
    `Coins earned: ${game.earned} / ${GOAL_COINS}`,
    `Crops harvested: ${game.harvestedCount} · orders filled: ${game.ordersFilled}`,
    `Crops planted: ${game.plantedCount} · beds watered: ${game.wateredCount}`,
    `Final score: ${score(game)} · best: ${game.best}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, 390, 320 + i * 32));
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(t / 400);
  ctx.globalAlpha = blink;
  ctx.fillText('Press Space to plant again', W / 2, 500);
  ctx.globalAlpha = 1;
}

export function render(ctx, game, input, screen, particles, t) {
  const season = seasonOf(game.day);
  // Grass background, tinted by the season.
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, season.skyTop);
  grad.addColorStop(0.12, season.skyBot);
  grad.addColorStop(0.13, '#79b657');
  grad.addColorStop(1, '#6db34e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  drawBackdrop(ctx);
  drawSky(ctx, game, t);
  drawHud(ctx, game);
  drawSeedShop(ctx, game);
  drawBeds(ctx, game, input, t);
  drawDecorStrip(ctx, t);
  drawToast(ctx, game);
  // Bottom strip panels (from the garden's left edge; the seed-shop rail
  // keeps its full height above the strip).
  ctx.fillStyle = '#2f6b33';
  ctx.fillRect(GARDEN.x, BOTTOM_Y, W - GARDEN.x, BOTTOM_H);
  drawHarvest(ctx, game);
  drawOrders(ctx, game);
  drawCalendar(ctx, game);
  drawEndDay(ctx, game);
  drawBees(ctx, t);
  drawButterflies(ctx, t);
  drawParticles(ctx, particles);
  drawRain(ctx, game, t);
  drawCanCursor(ctx, input, game, t);
  if (screen === 'title') drawTitle(ctx, game, t);
  if (screen === 'over') drawGameOver(ctx, game, t);
}
