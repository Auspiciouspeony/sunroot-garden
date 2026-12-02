// Sunroot Garden — all canvas drawing.
// One clear job: turn the game state into the picture. The beds are the
// hero: three wooden raised beds, big enough to read every crop at every
// stage. Around them sit the HUD (coins and the 700-coin goal), the seed
// and harvest inventories, the season calendar, the daily-quest board,
// and the garden itself — pond, stone path, flower border and the
// scarecrow. Plants live in plants.js, scenery in scenery.js; this file
// frames them. Floating "+N" popups rise over the plot that earned them.
import {
  BEDS, CROPS, CROP_ORDER, GOAL_COINS, PLOTS_PER_BED, SEASONS, TOTAL_DAYS,
} from './config.js';
import { W, H } from './dimensions.js';
import { growthStage, questProgress, questText, score, seasonOf, sellPrice } from './state.js';
import { isMuted } from './audio.js';
import { drawPlant } from './plants.js';
import {
  drawButterflies, drawFlowerBorder, drawGrass, drawPond, drawScarecrow,
  drawSky, drawStonePath,
} from './scenery.js';

export { W, H };

const FONT = (px, bold = false) => `${bold ? 'bold ' : ''}${px}px "Trebuchet MS", "Segoe UI", sans-serif`;

// Layout: 3 raised beds in a row (3x2 plots each), seed cards down the
// left, the calendar under the beds, the garden band below that, and the
// harvest bar along the bottom. input.js reads this same layout, so the
// clickable areas always match what is drawn.
export function computeLayout() {
  const layout = { beds: [], seedCards: [], tools: [], buttons: {}, harvest: [] };
  const bedW = 300;
  const bedH = 198;
  const plotW = 88;
  const plotH = 86;
  const gapX = 10;
  const gapY = 10;
  const bedsX = 248;
  const bedsY = 112;
  for (let b = 0; b < BEDS; b++) {
    const bx = bedsX + b * (bedW + 26);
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
  }
  // Seed cards: left panel, one per crop.
  const cardX = 16;
  const cardW = 212;
  const cardH = 78;
  CROP_ORDER.forEach((id, i) => {
    layout.seedCards.push({ id, x: cardX, y: 112 + i * (cardH + 6), w: cardW, h: cardH });
  });
  // Tools under the seed cards.
  const toolY = 112 + CROP_ORDER.length * (cardH + 6) + 6;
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

// Soil with furrows and pebbles: dry soil cracks and pales, wet soil
// darkens and glistens.
function drawSoil(ctx, rect, moisture) {
  const wet = moisture / 100;
  const base = [122 + Math.round(-30 * wet), 84 + Math.round(-12 * wet), 52 + Math.round(-8 * wet)];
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
  ctx.fillStyle = 'rgba(210,190,160,0.5)';
  ctx.beginPath();
  ctx.arc(rect.x + 16, rect.y + rect.h - 18, 2, 0, Math.PI * 2);
  ctx.arc(rect.x + rect.w - 18, rect.y + 16, 2.5, 0, Math.PI * 2);
  ctx.fill();
  if (moisture < 25) {
    // Dry cracks.
    ctx.strokeStyle = 'rgba(50,28,10,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, rect.y + rect.h - 14);
    ctx.lineTo(rect.x + 30, rect.y + rect.h - 26);
    ctx.lineTo(rect.x + 46, rect.y + rect.h - 16);
    ctx.stroke();
  }
  if (moisture >= 70) {
    // Wet glisten.
    ctx.fillStyle = 'rgba(140,200,255,0.5)';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 14, rect.y + 14, 4, 0, Math.PI * 2);
    ctx.arc(rect.x + rect.w - 26, rect.y + 22, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The watering can, drawn big enough to read as a can at a glance.
function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#4a90d9';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-15, -17, 30, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-5, -5, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(-26, -12, -24, 2);
  ctx.stroke();
  // Spout with rose head.
  ctx.strokeStyle = '#3570ad';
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
  drawWateringCan(ctx, x, y, 1.2);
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

function drawHud(ctx, game) {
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
  ctx.fillText(`goal ${game.earned}/${GOAL_COINS} earned`, 396, 39);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  roundRect(ctx, 560, 24, 180, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 560, 24, Math.min(180, (180 * game.earned) / GOAL_COINS), 16, 8);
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

// The season calendar lives under the beds, big enough to read at a
// glance: three season bars over a 21-day tick strip, today ringed in
// gold, each bar carrying the crops it pays double for.
function drawCalendar(ctx, game) {
  const cellW = 24;
  const cellH = 22;
  const calX = 248;
  const calY = 366;
  const bonusEmoji = { Spring: '🌱🥬', Summer: '🥕🍅', Autumn: '🎃' };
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
    ctx.fillText(`${s.id} · ${s.days[0]}–${s.days[s.days.length - 1]}`, x + w / 2 - 14, calY + 15);
    ctx.font = FONT(12);
    ctx.textAlign = 'right';
    ctx.fillText(bonusEmoji[s.id], x + w - 5, calY + 16);
    ctx.textAlign = 'center';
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

// The quest board: a wooden sign in the garden band with today's job,
// its progress and its reward. It is the game's second goal, next to
// the season's coin target.
function drawQuestBoard(ctx, game, t) {
  const x = 720;
  const y = 420;
  const w = 300;
  const h = 80;
  const quest = game.quest;
  // Sign posts.
  ctx.fillStyle = '#6b4f2a';
  ctx.fillRect(x + 24, y + h - 6, 8, 22);
  ctx.fillRect(x + w - 32, y + h - 6, 8, 22);
  // Board.
  ctx.fillStyle = '#8a6b3a';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8d0';
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 8);
  ctx.fill();
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(12, true);
  ctx.textAlign = 'left';
  ctx.fillText("⭐ TODAY'S QUEST", x + 16, y + 24);
  if (!quest) return;
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(14, true);
  ctx.fillText(questText(quest), x + 16, y + 45);
  // Progress bar + reward.
  const frac = quest.target > 0 ? Math.min(1, quest.progress / quest.target) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  roundRect(ctx, x + 16, y + 54, 180, 12, 6);
  ctx.fill();
  ctx.fillStyle = quest.done ? '#5da854' : '#f2c14e';
  roundRect(ctx, x + 16, y + 54, Math.max(12, 180 * frac), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#23401f';
  ctx.font = FONT(13, true);
  ctx.textAlign = 'right';
  ctx.fillText(quest.done ? '✓ done!' : `${questProgress(game)} · +${quest.reward}c`, x + w - 14, y + 65);
  if (quest.done) {
    // A finished quest sparkles.
    const tw = 0.6 + 0.4 * Math.sin(t / 260);
    ctx.fillStyle = `rgba(255,200,40,${tw})`;
    ctx.font = FONT(16);
    ctx.textAlign = 'left';
    ctx.fillText('✦', x + w - 24, y + 26);
  }
}

// The toast message as a pill under the beds, where it never collides
// with a button.
function drawToast(ctx, game) {
  const msg = game.message.length > 80 ? game.message.slice(0, 80) + '…' : game.message;
  ctx.font = FONT(14);
  const w = Math.min(900, ctx.measureText(msg).width + 36);
  const x = 248 + (952 - w) / 2;
  const y = 322;
  ctx.fillStyle = 'rgba(20,45,20,0.78)';
  roundRect(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.fillText(msg, x + w / 2, y + 21);
}

// Floating popups: "+12" over a harvested plot, "★ Golden!" over a
// golden sprout, "Quest done!" in the middle of the garden. Each rises
// and fades over about a second and a half.
function drawPopups(ctx, game, layout) {
  const now = game.fxClock;
  for (const fx of game.fx) {
    const age = now - fx.born;
    if (age < 0 || age > 1500) continue;
    const rise = (age / 1500) * 42;
    const alpha = age < 1000 ? 1 : 1 - (age - 1000) / 500;
    let px;
    let py;
    if (fx.bed === null || fx.bed === undefined) {
      px = 640;
      py = 300 - rise;
    } else {
      const rect = layout.beds[fx.bed][fx.plot];
      px = rect.x + rect.w / 2;
      py = rect.y + 18 - rise;
    }
    const color = fx.kind === 'gold' ? '#ff9d00' : fx.kind === 'quest' ? '#7ed957' : fx.kind === 'water' ? '#7ec8f7' : '#ffd94d';
    ctx.globalAlpha = alpha;
    ctx.font = FONT(fx.kind === 'quest' ? 19 : 17, true);
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,45,20,0.85)';
    ctx.strokeText(fx.text, px, py);
    ctx.fillStyle = color;
    ctx.fillText(fx.text, px, py);
    ctx.globalAlpha = 1;
  }
}

// First-time hints: on day 1, point a new player at the first thing to
// do — plant a seed, then water it — and get out of the way once they
// have done both. The hint lives inside the plot itself, so it can never
// collide with the HUD, the bed labels or the toast.
function drawHint(ctx, game, layout, t) {
  if (game.day !== 1 || game.over) return;
  const pulse = 0.6 + 0.4 * Math.sin(t / 300);
  let text;
  let color;
  if (game.plantedCount === 0) {
    text = 'Plant here!';
    color = '#ffd94d';
  } else if (game.wateredCount === 0) {
    text = 'Water me!';
    color = '#7ec8f7';
  } else {
    return;
  }
  const rect = layout.beds[0][0];
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12);
  ctx.stroke();
  ctx.font = FONT(13, true);
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,45,20,0.9)';
  ctx.strokeText(text, rect.x + rect.w / 2, rect.y + 16);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, rect.x + rect.w / 2, rect.y + 16);
  ctx.globalAlpha = 1;
}

function drawSeedCards(ctx, game, layout) {
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(14, true);
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS — click a card', 16, 102);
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
    // Season stripe on the card's left edge.
    const seasonColor = SEASONS.find((s) => s.id === crop.season).color;
    ctx.fillStyle = seasonColor;
    ctx.fillRect(card.x + 1, card.y + 10, 5, card.h - 20);
    // Colour swatch with the crop's fruit.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(card.x + 28, card.y + 26, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    ctx.fillText(crop.emoji, card.x + 28, card.y + 31);
    ctx.fillStyle = '#23401f';
    ctx.font = FONT(15, true);
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, card.x + 50, card.y + 24);
    ctx.font = FONT(12);
    ctx.fillStyle = '#5b7a4a';
    const bonus = crop.season === seasonOf(game.day).id ? ' ★ ×2 today!' : '';
    ctx.fillText(`${crop.growDays}d · sells ${sellPrice(card.id, game.day)}c${bonus}`, card.x + 50, card.y + 42);
    ctx.fillText(`seed ${crop.seedCost}c · ${crop.season}`, card.x + 50, card.y + 60);
    ctx.fillStyle = owned > 0 ? '#2f6b33' : '#c0392b';
    ctx.font = FONT(16, true);
    ctx.textAlign = 'right';
    ctx.fillText(owned > 0 ? `×${owned}` : `buy ${crop.seedCost}c`, card.x + card.w - 12, card.y + 74);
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
    if (tool.id === 'can') drawWateringCan(ctx, tool.x + tool.w / 2, tool.y + 22, 0.9);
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
    const fx = first.x - 10;
    const fy = first.y - 10;
    const fw = last.x + last.w - first.x + 20;
    const fh = last.y + last.h - first.y + 20;
    // Wooden raised-bed frame with corner bolts.
    ctx.fillStyle = '#6b4f2a';
    roundRect(ctx, fx, fy, fw, fh, 14);
    ctx.fill();
    ctx.fillStyle = '#8a6b3a';
    roundRect(ctx, fx + 4, fy + 4, fw - 8, fh - 8, 11);
    ctx.fill();
    ctx.fillStyle = '#4e3a1e';
    for (const [bx, by] of [[fx + 10, fy + 10], [fx + fw - 10, fy + 10], [fx + 10, fy + fh - 10], [fx + fw - 10, fy + fh - 10]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5b7a3a';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'left';
    ctx.fillText(labels[b], first.x - 4, first.y - 16);
    for (let p = 0; p < PLOTS_PER_BED; p++) {
      const rect = layout.beds[b][p];
      const cell = game.beds[b][p];
      drawSoil(ctx, rect, cell.moisture);
      if (cell.crop) drawPlant(ctx, rect, cell, t);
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
  ctx.fillText(`best ${game.best} · ★ ${game.goldenCount} gold · ✓ ${game.questsDone} quests`, 16, 694);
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

function drawTitle(ctx, game, t) {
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
  ctx.fillText('21 days to earn 1500 coins from your harvests.', W / 2, 258);
  const lines = [
    '🌱 Pick a seed (1–5), click a bed to plant it.',
    '💧 Water with the can (Q) — dry soil stops growth.',
    '🍅 Ripe crops glow gold: click them to harvest and sell.',
    '☀️ End the day (N) to grow, dry the soil and roll the weather.',
    '🐛 Aphids sometimes strike — click the crop to brush them off.',
    '🎃 A scarecrow guards the beds — aphids strike half as often.',
    '⭐ A crop pays DOUBLE in its own season — plan around it!',
    '📋 A new quest every day pays bonus coins — check the board!',
    '✨ Golden crops sprout sometimes — worth TRIPLE at harvest!',
  ];
  ctx.font = FONT(16);
  ctx.textAlign = 'left';
  lines.forEach((line, i) => ctx.fillText(line, 340, 296 + i * 26));
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(t / 400);
  ctx.globalAlpha = blink;
  ctx.fillText('Click or press Space to start digging', W / 2, 566);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5b7a4a';
  ctx.font = FONT(13);
  ctx.fillText('Best score so far: ' + game.best, W / 2, 588);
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
    `Golden crops harvested: ${game.goldenCount}`,
    `Daily quests finished: ${game.questsDone}`,
    `Final score: ${score(game)}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, 400, 322 + i * 30));
  ctx.fillStyle = '#2f6b33';
  ctx.font = FONT(20, true);
  ctx.textAlign = 'center';
  const blink = 0.6 + 0.4 * Math.sin(t / 400);
  ctx.globalAlpha = blink;
  ctx.fillText('Press Space to plant again', W / 2, 522);
  ctx.globalAlpha = 1;
}

export function render(ctx, game, layout, input, screen, t) {
  const season = seasonOf(game.day);
  // Grass background, tinted by the season's sky.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#79b657';
  ctx.fillRect(0, 64, W, H - 64);
  drawSky(ctx, game, t);
  drawGrass(ctx);
  drawHud(ctx, game);
  drawSeedCards(ctx, game, layout);
  drawBeds(ctx, game, layout, input, t);
  drawToast(ctx, game);
  drawCalendar(ctx, game);
  drawStonePath(ctx);
  drawPond(ctx, t);
  drawFlowerBorder(ctx, t);
  drawScarecrow(ctx, t);
  drawButterflies(ctx, t);
  drawQuestBoard(ctx, game, t);
  drawHint(ctx, game, layout, t);
  drawBottomBar(ctx, game, layout);
  drawPopups(ctx, game, layout);
  drawCanCursor(ctx, input, game, t);
  if (screen === 'title') drawTitle(ctx, game, t);
  if (screen === 'over') drawGameOver(ctx, game, t);
}
