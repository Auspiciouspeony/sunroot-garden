// Sunroot Garden — mouse and keyboard input.
// One clear job: turn pointer and key events into game actions, and keep
// the hovered plot, the cursor position and the selected tool up to date.
import { CROPS, CROP_ORDER, COMPOST_COST, GOLDEN_CAN_COST } from './config.js';
import { buyCompost, buyGoldenCan, buySeed, clickPlot, fillOrder } from './state.js';
import { ENDDAY, MUTE, goldenCanRect, orderRect, plotAtPoint, plotRect, pointIn, shopCardRect, toolRect } from './layout.js';
import { sfx, toggleMute } from './audio.js';
import { burst, droplets, floatText } from './particles.js';

export function createInput(game, hooks, particles) {
  const input = {
    mouse: { x: -100, y: -100, inside: false },
    hover: null, // { bed, plot } | null
  };

  function toGameCoords(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function seedCardAtPoint(x, y) {
    for (let i = 0; i < CROP_ORDER.length; i++) {
      if (pointIn(shopCardRect(i), x, y)) return CROP_ORDER[i];
    }
    return null;
  }

  function orderAtPoint(x, y) {
    for (let i = 0; i < game.orders.length; i++) {
      if (pointIn(orderRect(i), x, y)) return game.orders[i];
    }
    return null;
  }

  function toolAtPoint(x, y) {
    for (const id of ['seed', 'can', 'shovel', 'compost']) {
      if (pointIn(toolRect(id), x, y)) return id;
    }
    return null;
  }

  function actOnPlot(bed, plot) {
    const before = game.coins;
    const msg = clickPlot(game, bed, plot);
    game.message = msg;
    const r = plotRect(bed, plot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    if (msg.startsWith('Harvested')) {
      const earned = game.coins - before;
      burst(particles, cx, cy, '#ffd94d', 16);
      floatText(particles, cx, r.y + 10, `+${earned}c`);
      sfx.harvest();
      sfx.coin();
    } else if (msg.startsWith('Watered') || msg.startsWith('Golden can')) {
      droplets(particles, cx, cy);
      sfx.water();
    } else if (msg.includes('planted')) {
      burst(particles, cx, cy + 10, '#7bc96f', 8);
      sfx.plant();
    } else if (msg.includes('Compost')) {
      burst(particles, cx, cy, '#8fce6e', 10);
      sfx.plant();
    } else if (msg.includes('Aphids') || msg.includes('Slug')) {
      sfx.pest();
    } else if (msg.includes('already') || msg.startsWith('Need') || msg.startsWith('No ')) {
      sfx.error();
    }
    hooks.onAction();
  }

  return {
    input,
    attach(canvas) {
      canvas.addEventListener('pointermove', (event) => {
        const p = toGameCoords(event, canvas);
        input.mouse = { x: p.x, y: p.y, inside: true };
        input.hover = plotAtPoint(p.x, p.y);
      });
      canvas.addEventListener('pointerleave', () => {
        input.mouse.inside = false;
        input.hover = null;
      });
      canvas.addEventListener('pointerdown', (event) => {
        const p = toGameCoords(event, canvas);
        if (hooks.screen !== 'playing') {
          hooks.onAdvance();
          return;
        }
        if (pointIn(MUTE, p.x, p.y)) {
          hooks.onButton('mute');
          return;
        }
        if (pointIn(ENDDAY, p.x, p.y)) {
          hooks.onButton('endDay');
          return;
        }
        const seedId = seedCardAtPoint(p.x, p.y);
        if (seedId) {
          // A card you already hold selects the seed; an empty card buys one.
          if (game.seeds[seedId] > 0) {
            game.selectedSeed = seedId;
            game.tool = 'seed';
            game.message = `${CROPS[seedId].name} selected — click a bed to plant.`;
            sfx.click();
          } else {
            const msg = buySeed(game, seedId);
            game.message = msg;
            if (msg.startsWith('Need')) sfx.error();
            else sfx.click();
          }
          hooks.onAction();
          return;
        }
        const tool = toolAtPoint(p.x, p.y);
        if (tool) {
          game.tool = tool;
          const messages = {
            seed: 'Seeds in hand — click a bed to plant.',
            can: game.goldenCan
              ? 'Golden can in hand — waters three plots at once!'
              : 'Watering can in hand — click a bed to water it.',
            shovel: 'Shovel in hand — click a plot to clear it.',
            compost: game.compost > 0
              ? 'Compost in hand — click a growing crop to feed it.'
              : `No compost left — a bag costs ${COMPOST_COST} coins. Click to buy.`,
          };
          if (tool === 'compost' && game.compost <= 0) {
            const msg = buyCompost(game);
            game.message = msg;
            if (msg.startsWith('Need')) sfx.error();
            else sfx.click();
          } else {
            game.message = messages[tool];
            sfx.click();
          }
          hooks.onAction();
          return;
        }
        if (pointIn(goldenCanRect(), p.x, p.y)) {
          const msg = buyGoldenCan(game);
          game.message = msg;
          if (msg.startsWith('Need') || msg.includes('already')) sfx.error();
          else sfx.coin();
          hooks.onAction();
          return;
        }
        const order = orderAtPoint(p.x, p.y);
        if (order) {
          if (order.filled) {
            game.message = 'That order is already filled — a fresh one comes tomorrow.';
            sfx.click();
          } else {
            const reward = fillOrder(game, order.id);
            if (reward > 0) {
              game.message = `Order filled — ${CROPS[order.crop].name} sold for ${reward} coins!`;
              const r = orderRect(game.orders.indexOf(order));
              burst(particles, r.x + r.w / 2, r.y + r.h / 2, '#ffd94d', 12);
              sfx.order();
            } else {
              game.message = `Need ${order.qty - (game.harvest[order.crop] ?? 0)} more ${CROPS[order.crop].name} in the basket.`;
              sfx.error();
            }
          }
          hooks.onAction();
          return;
        }
        const plot = plotAtPoint(p.x, p.y);
        if (plot) actOnPlot(plot.bed, plot.plot);
      });
      window.addEventListener('keydown', (event) => {
        if (event.repeat) return;
        const key = event.key.toLowerCase();
        if (key === 'm') {
          const nowMuted = toggleMute();
          game.message = nowMuted ? 'Sound off.' : 'Sound on.';
          hooks.onAction();
          return;
        }
        if (hooks.screen !== 'playing') {
          if (key === ' ' || key === 'enter') hooks.onAdvance();
          return;
        }
        const seedIndex = ['1', '2', '3', '4', '5', '6', '7'].indexOf(key);
        if (seedIndex >= 0) {
          const id = CROP_ORDER[seedIndex];
          game.selectedSeed = id;
          game.tool = 'seed';
          game.message = `${CROPS[id].name} selected — click a bed to plant.`;
          sfx.click();
          hooks.onAction();
          return;
        }
        if (key === 'q') {
          game.tool = 'can';
          game.message = game.goldenCan
            ? 'Golden can in hand — waters three plots at once!'
            : 'Watering can in hand — click a bed to water it.';
          sfx.click();
          hooks.onAction();
          return;
        }
        if (key === 'e') {
          game.tool = 'shovel';
          game.message = 'Shovel in hand — click a plot to clear it.';
          sfx.click();
          hooks.onAction();
          return;
        }
        if (key === 'c') {
          if (game.compost > 0) {
            game.tool = 'compost';
            game.message = 'Compost in hand — click a growing crop to feed it.';
          } else {
            const msg = buyCompost(game);
            game.message = msg;
            if (msg.startsWith('Need')) sfx.error();
            else sfx.click();
          }
          sfx.click();
          hooks.onAction();
          return;
        }
        if (key === 'n' || key === 'enter') {
          hooks.onButton('endDay');
        }
      });
    },
  };
}
