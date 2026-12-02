// Sunroot Garden — boot and the frame loop.
// One clear job: own the canvas, the screen state (title / playing /
// game over), the best score, and the deterministic `?shot=` scenes.
// The game is exposed as window.__sunroot so the headless playtest driver
// can read the live state and prove the game plays.
import { render, W, H } from './render.js';
import { endDay, newGame, score } from './state.js';
import { createInput } from './input.js';
import { applyShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';
import { makeParticles, stepParticles } from './particles.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const game = newGame(seed);
try {
  game.best = Number(localStorage.getItem('sunroot-best') ?? 0) || 0;
} catch {
  game.best = 0;
}
window.__sunroot = game;

const particles = makeParticles();
let screen = 'title';

const hooks = {
  get screen() {
    return screen;
  },
  onAction() {
    // Nothing to do: the loop redraws every frame.
  },
  onAdvance() {
    if (screen === 'title') {
      screen = 'playing';
      sfx.click();
    } else if (screen === 'over') {
      restart();
    }
  },
  onButton(name) {
    if (name === 'endDay' && screen === 'playing') {
      const msg = endDay(game);
      game.message = msg;
      if (game.over) {
        screen = 'over';
        const s = score(game);
        if (s > game.best) {
          game.best = s;
          try {
            localStorage.setItem('sunroot-best', String(s));
          } catch {
            // Private mode: best score just does not persist.
          }
        }
        sfx.day();
      } else {
        sfx.day();
        if (game.weather === 'rain') sfx.rain();
      }
    } else if (name === 'mute') {
      const nowMuted = toggleMute();
      game.message = nowMuted ? 'Sound off.' : 'Sound on.';
    }
  },
};

const { input, attach } = createInput(game, hooks, particles);
attach(canvas);

function restart() {
  const fresh = newGame((seed + Date.now()) % 2147483647);
  fresh.best = game.best;
  Object.assign(game, fresh);
  screen = 'playing';
  sfx.click();
}

// Deterministic screenshot scenes: jump straight into a set-up garden.
if (shotName) {
  const result = applyShot(game, input, shotName, seed);
  if (result === 'title') {
    screen = 'title';
  } else if (result) {
    screen = 'playing';
  }
}

// Mute button label reflects the flag; the canvas button is drawn by render.
window.__shotReady = false;
let firstFrame = true;
let lastT = 0;

function frame(t) {
  const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
  lastT = t;
  stepParticles(particles, dt);
  render(ctx, game, input, screen, particles, t);
  if (firstFrame) {
    firstFrame = false;
    // Let the browser paint once, then tell the screenshot driver we are ready.
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
