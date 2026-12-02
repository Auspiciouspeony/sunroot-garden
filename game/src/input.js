// Sunroot Garden — mouse and keyboard input.
// One clear job: turn pointer and key events into game actions, and keep
// the hovered plot, the cursor position and the selected tool up to date.
import { CROPS, CROP_ORDER } from './config.js';
import { buySeed, clickPlot } from './state.js';
import { sfx, toggleMute } from './audio.js';

export function createInput(game, layout, hooks) {
  const input = {
    mouse: { x: -100, y: -100, inside: false },
    hover: null, // { bed, plot } | null
  };

  function plotAtPoint(x, y) {
    for (let b = 0; b < layout.beds.length; b++) {
      for (let p = 0; p < layout.beds[b].length; p++) {
        const r = layout.beds[b][p];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { bed: b, plot: p };
      }
    }
    return null;
  }

  function seedCardAtPoint(x, y) {
    for (const card of layout.seedCards) {
      if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) return card.id;
    }
    return null;
  }

  function buttonAtPoint(x, y) {
    for (const name of Object.keys(layout.buttons)) {
      const r = layout.buttons[name];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return name;
    }
    return null;
  }

  function toGameCoords(event, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function actOnPlot(gameState, bed, plot) {
    const before = JSON.stringify([gameState.coins, gameState.harvestedCount]);
    const msg = clickPlot(gameState, bed, plot);
    gameState.message = msg;
    const after = JSON.stringify([gameState.coins, gameState.harvestedCount]);
    if (msg.includes('Quest complete')) sfx.quest();
    else if (msg.includes('GOLDEN')) sfx.gold();
    else if (msg.includes('Harvested')) sfx.harvest();
    else if (msg.includes('Watered')) sfx.water();
    else if (msg.includes('planted')) sfx.plant();
    else if (msg.includes('Aphids')) sfx.click();
    else if (before === after && msg.includes('already')) sfx.error();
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
        const button = buttonAtPoint(p.x, p.y);
        if (button) {
          hooks.onButton(button);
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
        const tool = layout.tools.find((t) => p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h);
        if (tool) {
          game.tool = tool.id;
          game.message = tool.id === 'can'
            ? 'Watering can in hand — click a bed to water it.'
            : tool.id === 'shovel'
              ? 'Shovel in hand — click a plot to clear it.'
              : 'Seeds in hand — click a bed to plant.';
          sfx.click();
          hooks.onAction();
          return;
        }
        const plot = plotAtPoint(p.x, p.y);
        if (plot) actOnPlot(game, plot.bed, plot.plot);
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
        const seedIndex = ['1', '2', '3', '4', '5'].indexOf(key);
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
          game.message = 'Watering can in hand — click a bed to water it.';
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
        if (key === 'n' || key === 'enter') {
          hooks.onButton('endDay');
        }
      });
    },
  };
}
