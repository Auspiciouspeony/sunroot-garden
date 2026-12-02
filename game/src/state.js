// Sunroot Garden — the garden's state and rules: planting, watering,
// growth, pests, harvest, the shop, daily quests, golden crops, harvest
// streaks, the day end and the season.
// One clear job: pure game logic, no drawing and no input. Every action
// returns a short message for the toast line. Visual popups (floating
// "+N coins" labels) are recorded on the game as data — {bed, plot, text,
// kind, born} — and the renderer draws them; state never touches a canvas.
import {
  BEDS, COMBO_AFTER, COMBO_BONUS, CROPS, CROP_ORDER, GOAL_COINS,
  GOLDEN_CHANCE, GOLDEN_MULT, GROW_MOISTURE, MOISTURE_DECAY,
  PEST_CHANCE, PLOTS_PER_BED, QUEST_POOL, RAIN_CHANCE, RAIN_MOISTURE,
  SEASONS, SCARECROW_PEST_FACTOR, SEASON_BONUS, START_COINS, START_SEEDS,
  TOTAL_DAYS, WATER_PER_CAN, WILT_DAYS,
} from './config.js';
import { chance, mulberry32 } from './random.js';

export function seasonOf(day) {
  return SEASONS.find((s) => s.days.includes(day)) ?? SEASONS[SEASONS.length - 1];
}

export function seasonBonusCrop(seasonId) {
  return CROP_ORDER.filter((id) => CROPS[id].season === seasonId);
}

export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  return crop.sellPrice * (crop.season === seasonOf(day).id ? SEASON_BONUS : 1);
}

// One quest per day, picked from the pool by a hash of the seed and the
// day, so the same seed always deals the same quests. A 'crop' quest
// names one of the five crops, also by hash.
export function questForDay(seed, day) {
  const pick = mulberry32(seed * 7919 + day * 131);
  const template = QUEST_POOL[Math.floor(pick() * QUEST_POOL.length)];
  const quest = { ...template, progress: 0, done: false, day };
  if (template.kind === 'crop') {
    quest.crop = CROP_ORDER[Math.floor(pick() * CROP_ORDER.length)];
  }
  return quest;
}

export function questText(quest) {
  if (!quest) return '';
  switch (quest.kind) {
    case 'plant': return `Plant ${quest.target} seeds`;
    case 'water': return `Water ${quest.target} plots`;
    case 'harvest': return `Harvest ${quest.target} crops`;
    case 'earn': return `Earn ${quest.target} coins`;
    case 'crop': return `Harvest ${quest.target} ${CROPS[quest.crop].name}s`;
    default: return '';
  }
}

// Record a floating label for the renderer: text that rises and fades
// over one plot (or over the garden when bed/plot are null).
export function addPopup(game, bed, plot, text, kind) {
  game.fx.push({ bed, plot, text, kind: kind || 'coin', born: game.fxClock });
  if (game.fx.length > 24) game.fx.splice(0, game.fx.length - 24);
}

export function emptyPlot() {
  return {
    crop: null, growth: 0, moisture: 30, dryDays: 0,
    pests: false, wilted: false, golden: false,
  };
}

export function newGame(seed) {
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(emptyPlot());
    beds.push(plots);
  }
  return {
    seed,
    rand: mulberry32(seed),
    day: 1,
    coins: START_COINS,
    earned: 0, // coins earned from harvests and quests, ever (the win goal counts this)
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROP_ORDER.map((id) => [id, 0])),
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    harvestsToday: 0, // resets each morning; past COMBO_AFTER it pays a streak bonus
    earnedToday: 0, // coins earned today; resets each morning; drives 'earn' quests
    goldenCount: 0, // golden crops harvested, ever
    questsDone: 0,
    quest: questForDay(seed, 1),
    beds,
    selectedSeed: 'radish',
    tool: 'seed', // 'seed' | 'can' | 'shovel'
    scarecrow: true, // stands in the garden; aphids strike half as often
    weather: 'sunny', // 'sunny' | 'rain'
    lastRain: false,
    message: 'Pick a seed, click a bed to plant it.',
    over: false,
    won: false,
    best: 0,
    fx: [], // floating popups for the renderer
    fxClock: 0, // animation clock the frame loop keeps up to date
  };
}

export function plotAt(game, bed, plot) {
  return game.beds[bed][plot];
}

// Advance the day's quest by one step of the given kind. An 'earn' quest
// tracks the coins earned today, not a count of actions; every other
// quest counts matching actions one by one. When the target is reached
// the reward lands at once, with a fanfare message and popup.
export function questStep(game, kind, cropId, bed, plot) {
  const quest = game.quest;
  if (!quest || quest.done) return null;
  if (quest.kind === 'earn') {
    // Only a paying action can move an earn quest, and its progress is
    // the day's earned total, which the caller updated just before.
    if (kind !== 'earn') return null;
    quest.progress = game.earnedToday;
  } else if (quest.kind === 'crop') {
    if (kind !== 'crop' || cropId !== quest.crop) return null;
    quest.progress += 1;
  } else {
    if (quest.kind !== kind) return null;
    quest.progress += 1;
  }
  if (quest.progress < quest.target) return null;
  quest.done = true;
  game.questsDone += 1;
  game.coins += quest.reward;
  game.earned += quest.reward;
  game.earnedToday += quest.reward;
  addPopup(game, bed ?? null, plot ?? null, `Quest done! +${quest.reward}`, 'quest');
  return `Quest complete — ${questText(quest)}! +${quest.reward} coins.`;
}

export function questProgress(game) {
  const quest = game.quest;
  if (!quest) return '';
  return quest.done ? 'done!' : `${Math.min(quest.progress, quest.target)}/${quest.target}`;
}

// Plant the selected seed in an empty plot. Buys the seed first when the
// player holds none (if they can afford it). A planted seed sometimes
// sprouts golden — worth triple at harvest.
export function plant(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.crop) return cell.wilted ? 'That crop wilted — shovel it out first.' : 'Something already grows here.';
  const id = game.selectedSeed;
  if (game.seeds[id] <= 0) {
    if (game.coins < CROPS[id].seedCost) return `No ${CROPS[id].name} seeds — and only ${game.coins} coins.`;
    game.coins -= CROPS[id].seedCost;
    game.seeds[id] += 1;
  }
  game.seeds[id] -= 1;
  cell.crop = id;
  cell.growth = 0;
  cell.pests = false;
  cell.wilted = false;
  cell.dryDays = 0;
  cell.golden = chance(game.rand, GOLDEN_CHANCE);
  game.plantedCount += 1;
  const done = questStep(game, 'plant', id, bed, plot);
  if (cell.golden) {
    addPopup(game, bed, plot, '★ Golden!', 'gold');
    return done ?? `A GOLDEN ${CROPS[id].name} sprouted — worth triple at harvest!`;
  }
  return done ?? `${CROPS[id].name} planted. Keep it watered!`;
}

export function water(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.moisture >= 100) return 'This soil is soaked already.';
  cell.moisture = Math.min(100, cell.moisture + WATER_PER_CAN);
  cell.dryDays = 0;
  game.wateredCount += 1;
  addPopup(game, bed, plot, '+💧', 'water');
  const done = questStep(game, 'water', null, bed, plot);
  return done ?? (cell.crop ? `Watered the ${CROPS[cell.crop].name}.` : 'Watered the soil.');
}

export function clearPlot(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.crop && cell.moisture < 100) return 'Nothing to clear here.';
  const was = cell.crop ? CROPS[cell.crop].name : null;
  cell.crop = null;
  cell.growth = 0;
  cell.pests = false;
  cell.wilted = false;
  cell.dryDays = 0;
  cell.golden = false;
  return was ? `Cleared the ${was}.` : 'Soil turned over.';
}

export function clearPests(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.pests) return null;
  cell.pests = false;
  return 'Aphids brushed off — crop saved!';
}

export function isRipe(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  return !!cell.crop && !cell.wilted && cell.growth >= CROPS[cell.crop].growDays;
}

export function harvest(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (!cell.crop) return 'Nothing to harvest here.';
  if (cell.wilted) return 'It wilted — shovel it out.';
  if (!isRipe(game, bed, plot)) {
    return `${CROPS[cell.crop].name} is still growing (${cell.growth}/${CROPS[cell.crop].growDays} days).`;
  }
  const id = cell.crop;
  let price = sellPrice(id, game.day);
  const seasonBonus = CROPS[id].season === seasonOf(game.day).id;
  const golden = cell.golden;
  if (golden) price *= GOLDEN_MULT;
  game.harvestsToday += 1;
  let streak = 0;
  if (game.harvestsToday > COMBO_AFTER) streak = COMBO_BONUS;
  price += streak;
  game.coins += price;
  game.earned += price;
  game.earnedToday += price;
  game.harvest[id] += 1;
  game.harvestedCount += 1;
  if (golden) game.goldenCount += 1;
  const label = golden
    ? `★ Golden ${CROPS[id].name} +${price}`
    : `+${price}`;
  addPopup(game, bed, plot, label, golden ? 'gold' : 'coin');
  cell.crop = null;
  cell.growth = 0;
  cell.pests = false;
  cell.dryDays = 0;
  cell.golden = false;
  const done = questStep(game, 'harvest', id, bed, plot)
    ?? questStep(game, 'crop', id, bed, plot)
    ?? questStep(game, 'earn', id, bed, plot);
  // The 'earn' quest counts coins as they land, so check it after the
  // harvest pays out; its progress is the day's earned total.
  if (done) return done;
  const bits = [];
  if (golden) bits.push('GOLDEN');
  if (seasonBonus) bits.push('season bonus');
  if (streak > 0) bits.push(`streak +${streak}`);
  const suffix = bits.length > 0 ? ` — ${bits.join(' · ')}!` : '.';
  return `Harvested ${CROPS[id].name} for ${price} coins${suffix}`;
}

export function buySeed(game, id) {
  const crop = CROPS[id];
  if (game.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  game.coins -= crop.seedCost;
  game.seeds[id] += 1;
  game.selectedSeed = id;
  game.tool = 'seed';
  return `${crop.name} seed bought — click a bed to plant it.`;
}

// Click behaviour: ripe crops harvest on click whatever tool is held;
// infested crops get cleared on click; otherwise the held tool applies.
export function clickPlot(game, bed, plot) {
  const cell = plotAt(game, bed, plot);
  if (cell.pests && cell.crop) return clearPests(game, bed, plot);
  if (isRipe(game, bed, plot)) return harvest(game, bed, plot);
  if (game.tool === 'can') return water(game, bed, plot);
  if (game.tool === 'shovel') return clearPlot(game, bed, plot);
  return plant(game, bed, plot);
}

// End the day: crops grow where the soil stayed wet, soil dries, weather
// rolls, pests may arrive, and the season may turn. A fresh quest is
// dealt for the new day. Returns the day report.
export function endDay(game) {
  if (game.over) return 'The season is over.';
  const report = [];
  let grew = 0;
  let wilted = 0;
  for (const bed of game.beds) {
    for (const cell of bed) {
      if (!cell.crop) {
        cell.moisture = Math.max(0, cell.moisture - MOISTURE_DECAY);
        continue;
      }
      if (cell.wilted) continue;
      if (cell.moisture >= GROW_MOISTURE && !cell.pests) {
        cell.growth += 1;
        grew += 1;
      } else if (cell.moisture < GROW_MOISTURE) {
        cell.dryDays += 1;
        if (cell.dryDays >= WILT_DAYS) {
          cell.wilted = true;
          wilted += 1;
        }
      }
      cell.moisture = Math.max(0, cell.moisture - MOISTURE_DECAY);
    }
  }
  // Weather for the new day.
  game.lastRain = chance(game.rand, RAIN_CHANCE);
  game.weather = game.lastRain ? 'rain' : 'sunny';
  if (game.lastRain) {
    for (const bed of game.beds) {
      for (const cell of bed) cell.moisture = Math.min(100, cell.moisture + RAIN_MOISTURE);
    }
    report.push('Rain fell overnight — every bed is watered.');
  }
  // Pests arrive on a random growing crop; the scarecrow halves the odds.
  if (chance(game.rand, PEST_CHANCE * (game.scarecrow ? SCARECROW_PEST_FACTOR : 1))) {
    const growing = [];
    game.beds.forEach((bed, b) => bed.forEach((cell, p) => {
      if (cell.crop && !cell.wilted && !cell.pests) growing.push([b, p]);
    }));
    if (growing.length > 0) {
      const [b, p] = growing[Math.floor(game.rand() * growing.length)];
      game.beds[b][p].pests = true;
      report.push(`Aphids on a ${CROPS[game.beds[b][p].crop].name}! Click it to brush them off.`);
    }
  }
  if (grew > 0) report.push(`${grew} crop${grew > 1 ? 's' : ''} grew.`);
  if (wilted > 0) report.push(`${wilted} crop${wilted > 1 ? 's' : ''} wilted from thirst — shovel them out.`);
  game.day += 1;
  game.harvestsToday = 0;
  game.earnedToday = 0;
  if (game.day > TOTAL_DAYS) {
    game.over = true;
    game.won = game.earned >= GOAL_COINS;
    game.message = game.won
      ? `Season complete — ${game.earned} coins earned. The garden thrived!`
      : `Season complete — ${game.earned} of ${GOAL_COINS} coins. Plant smarter next season!`;
    return game.message;
  }
  // A fresh quest for the new day.
  game.quest = questForDay(game.seed, game.day);
  const season = seasonOf(game.day);
  const prevSeason = seasonOf(game.day - 1);
  if (season.id !== prevSeason.id) {
    report.unshift(`🍂 ${season.id} has come — ${seasonBonusCrop(season.id).map((id) => CROPS[id].name).join(' and ')} pay double now!`);
  }
  report.push(`New quest: ${questText(game.quest)} (+${game.quest.reward} coins).`);
  game.message = report.length > 0 ? report.join(' ') : `Day ${game.day} — ${season.id}. Water what thirsts.`;
  return game.message;
}

export function score(game) {
  return game.earned + game.harvestedCount * 5 + Math.min(game.day, TOTAL_DAYS) * 10;
}

export function growthStage(cell) {
  if (!cell.crop) return -1;
  if (cell.wilted) return 99;
  const crop = CROPS[cell.crop];
  if (cell.growth >= crop.growDays) return 3; // ripe
  if (cell.growth === 0) return 0; // sprout
  return cell.growth >= crop.growDays - 1 ? 2 : 1; // growing / nearly there
}
