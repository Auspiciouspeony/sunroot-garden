// Sunroot Garden — deterministic screenshot scenes for `?shot=<name>&seed=N`.

// Plant a crop at a growth stage with a moisture level, directly.
// `golden` marks a triple-value golden crop.
function setPlot(game, bed, plot, cropId, growth, moisture = 80, golden = false) {
  const cell = game.beds[bed][plot];
  cell.crop = cropId;
  cell.growth = growth;
  cell.moisture = moisture;
  cell.pests = false;
  cell.wilted = false;
  cell.dryDays = 0;
  cell.golden = golden;
}

// Set the day's quest to a fixed one, so the quest board reads the same
// in every screenshot run.
function setQuest(game, kind, target, progress, reward, crop) {
  game.quest = { kind, target, progress, done: progress >= target, day: game.day, reward };
  if (crop) game.quest.crop = crop;
}

export function applyShot(game, input, name, seed) {
  const put = (fn) => fn();
  if (name === 'cover') {
    // Day 6, Spring: beds full of crops at every stage, a golden tomato
    // glowing in bed B, the can in hand, and a quest half done.
    game.day = 6;
    game.coins = 47;
    game.earned = 63;
    game.seeds = { radish: 3, lettuce: 2, carrot: 2, tomato: 1, pumpkin: 0 };
    game.harvest = { radish: 4, lettuce: 2, carrot: 1, tomato: 0, pumpkin: 0 };
    game.harvestedCount = 7;
    game.goldenCount = 1;
    game.questsDone = 1;
    setQuest(game, 'harvest', 3, 2, 20);
    game.selectedSeed = 'tomato';
    game.tool = 'can';
    put(() => {
      setPlot(game, 0, 0, 'radish', 1, 90);
      setPlot(game, 0, 1, 'radish', 1, 60);
      setPlot(game, 0, 2, 'lettuce', 1, 85);
      setPlot(game, 0, 3, 'lettuce', 2, 40);
      setPlot(game, 0, 4, 'carrot', 2, 75);
      setPlot(game, 0, 5, 'carrot', 1, 30);
      setPlot(game, 1, 0, 'tomato', 2, 80);
      setPlot(game, 1, 1, 'tomato', 3, 65, true);
      setPlot(game, 1, 2, 'tomato', 1, 90);
      setPlot(game, 1, 3, 'lettuce', 2, 55);
      setPlot(game, 1, 4, 'radish', 1, 70);
      setPlot(game, 1, 5, 'carrot', 2, 45);
      setPlot(game, 2, 0, 'pumpkin', 1, 85);
      setPlot(game, 2, 1, 'pumpkin', 2, 60);
      setPlot(game, 2, 2, 'tomato', 3, 70);
      setPlot(game, 2, 3, 'carrot', 2, 80);
      setPlot(game, 2, 4, 'lettuce', 1, 35);
      setPlot(game, 2, 5, 'radish', 1, 90);
      // One thirsty plot the can is about to water.
      game.beds[0][5].moisture = 12;
    });
    // The can hovers over the thirsty carrot plot.
    input.mouse = { x: 496, y: 259, inside: true };
    input.hover = { bed: 0, plot: 5 };
    game.message = 'Watering can in hand — this carrot is thirsty!';
    return true;
  }
  if (name === 'growth') {
    // Day 3, Spring: every bed planted, rain just fell, sprouts and young
    // plants at every early stage, and a fresh quest on the board.
    game.day = 3;
    game.weather = 'rain';
    game.lastRain = true;
    game.coins = 24;
    game.earned = 10;
    game.seeds = { radish: 4, lettuce: 2, carrot: 1, tomato: 1, pumpkin: 0 };
    game.harvest = { radish: 2, lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 };
    game.harvestedCount = 2;
    setQuest(game, 'plant', 3, 1, 15);
    game.selectedSeed = 'radish';
    game.tool = 'seed';
    put(() => {
      setPlot(game, 0, 0, 'radish', 0, 95);
      setPlot(game, 0, 1, 'radish', 0, 95);
      setPlot(game, 0, 2, 'lettuce', 0, 95);
      setPlot(game, 0, 3, 'lettuce', 1, 90);
      setPlot(game, 0, 4, 'carrot', 0, 95);
      setPlot(game, 0, 5, 'carrot', 1, 90);
      setPlot(game, 1, 0, 'tomato', 0, 95);
      setPlot(game, 1, 1, 'tomato', 1, 90);
      setPlot(game, 1, 2, 'carrot', 1, 90);
      setPlot(game, 1, 3, 'lettuce', 1, 92);
      setPlot(game, 1, 4, 'lettuce', 1, 90);
      setPlot(game, 1, 5, 'tomato', 0, 95);
      setPlot(game, 2, 0, 'pumpkin', 0, 95);
      setPlot(game, 2, 1, 'radish', 0, 90);
      setPlot(game, 2, 2, 'pumpkin', 1, 88);
      setPlot(game, 2, 3, 'carrot', 0, 95);
      setPlot(game, 2, 4, 'lettuce', 0, 92);
      setPlot(game, 2, 5, 'tomato', 1, 90);
    });
    game.message = 'Rain fell overnight — every bed is watered.';
    return true;
  }
  if (name === 'harvest') {
    // Day 12, Summer: ripe tomatoes and carrots, a golden pumpkin ready
    // to pick, baskets filling up, and a finished quest on the board.
    game.day = 12;
    game.coins = 148;
    game.earned = 186;
    game.seeds = { radish: 1, lettuce: 1, carrot: 3, tomato: 2, pumpkin: 1 };
    game.harvest = { radish: 9, lettuce: 5, carrot: 6, tomato: 4, pumpkin: 0 };
    game.harvestedCount = 24;
    game.goldenCount = 2;
    game.questsDone = 3;
    setQuest(game, 'harvest', 3, 3, 20);
    game.selectedSeed = 'pumpkin';
    game.tool = 'seed';
    put(() => {
      setPlot(game, 0, 0, 'tomato', 3, 70);
      setPlot(game, 0, 1, 'tomato', 3, 65);
      setPlot(game, 0, 2, 'carrot', 2, 80);
      setPlot(game, 0, 3, 'carrot', 2, 75);
      setPlot(game, 0, 4, 'tomato', 2, 60);
      setPlot(game, 0, 5, 'lettuce', 2, 55);
      setPlot(game, 1, 0, 'pumpkin', 3, 70, true);
      setPlot(game, 1, 1, 'pumpkin', 4, 60);
      setPlot(game, 1, 2, 'tomato', 3, 70);
      setPlot(game, 1, 3, 'carrot', 2, 65);
      setPlot(game, 1, 4, 'lettuce', 2, 50);
      setPlot(game, 1, 5, 'tomato', 3, 70);
      setPlot(game, 2, 0, 'carrot', 2, 80);
      setPlot(game, 2, 1, 'pumpkin', 2, 75);
      setPlot(game, 2, 2, 'pumpkin', 3, 65);
      setPlot(game, 2, 3, 'tomato', 3, 70);
      setPlot(game, 2, 4, 'tomato', 2, 60);
      setPlot(game, 2, 5, 'lettuce', 2, 55);
    });
    game.message = 'Harvested Tomato for 32 coins — season bonus!';
    return true;
  }
  if (name === 'title') {
    return 'title';
  }
  return false;
}
