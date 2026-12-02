// Sunroot Garden — weather and pests. One clear job: everything the night
// does to the garden that is not growth — the sky for tomorrow, the rain
// that waters every bed, the storm that may flatten a crop, and the pests
// that arrive while the gardener sleeps.

import { CROPS, PESTS, WEATHER } from './config.js';
import { chance, pick } from './random.js';

// Roll tomorrow's weather: storm is rare, rain is common, the rest is sun.
export function rollWeather(rand) {
  const roll = rand();
  if (roll < WEATHER.stormChance) return 'storm';
  if (roll < WEATHER.stormChance + WEATHER.rainChance) return 'rain';
  if (roll < WEATHER.stormChance + WEATHER.rainChance + WEATHER.cloudyChance) return 'cloudy';
  return 'sunny';
}

// Water every bed from the sky and report what happened.
export function applyWeather(game) {
  const report = [];
  if (game.weather === 'rain') {
    for (const bed of game.beds) {
      for (const cell of bed) cell.moisture = Math.min(100, cell.moisture + WEATHER.rainMoisture);
    }
    report.push('Rain fell overnight — every bed is watered.');
  } else if (game.weather === 'storm') {
    for (const bed of game.beds) {
      for (const cell of bed) cell.moisture = Math.min(100, cell.moisture + WEATHER.stormMoisture);
    }
    report.push('A storm soaked every bed.');
    if (chance(game.rand, WEATHER.stormWiltChance)) {
      const growing = [];
      game.beds.forEach((bed, b) => bed.forEach((cell, p) => {
        if (cell.crop && !cell.wilted) growing.push([b, p]);
      }));
      if (growing.length > 0) {
        const [b, p] = pick(game.rand, growing);
        game.beds[b][p].wilted = true;
        report.push('The storm flattened a crop — shovel it out.');
      }
    }
  }
  return report;
}

// Aphids stop a crop growing; slugs eat a ripe crop if left overnight.
// The scarecrow halves both chances. Returns the night's pest report.
export function nightPests(game) {
  const report = [];
  const factor = game.scarecrow ? PESTS.scarecrowFactor : 1;
  const growing = [];
  const ripe = [];
  game.beds.forEach((bed, b) => bed.forEach((cell, p) => {
    if (!cell.crop || cell.wilted || cell.pests) return;
    if (cell.growth >= CROPS[cell.crop].growDays) ripe.push([b, p]);
    else growing.push([b, p]);
  }));
  if (growing.length > 0 && chance(game.rand, PESTS.aphidChance * factor)) {
    const [b, p] = pick(game.rand, growing);
    game.beds[b][p].pests = 'aphids';
    report.push('Aphids on a growing crop! Click it to brush them off.');
  }
  if (ripe.length > 0 && chance(game.rand, PESTS.slugChance * factor)) {
    const [b, p] = pick(game.rand, ripe);
    game.beds[b][p].pests = 'slug';
    report.push('A slug is eyeing a ripe crop! Click it to shoo it away.');
  }
  return report;
}
