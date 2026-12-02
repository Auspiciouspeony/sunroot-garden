// Sunroot Garden — deterministic screenshot scenes for `?shot=<name>&seed=N`.
// Each scene sets up a garden that shows the game at its best: beds full
// of crops at several stages, the can in hand, the seed and harvest
// inventories, the market orders and the season calendar on screen.

// Plant a crop at a growth stage with a moisture level, directly.
function setPlot(game, bed, plot, cropId, growth, moisture = 80, extra = {}) {
  const cell = game.beds[bed][plot];
  cell.crop = cropId;
  cell.growth = growth;
  cell.moisture = moisture;
  cell.pests = extra.pests ?? null;
  cell.wilted = extra.wilted ?? false;
  cell.fertilized = extra.fertilized ?? false;
  cell.dryDays = 0;
}

function setOrders(game, orders) {
  game.orders = orders.map((o, i) => ({
    id: `shot-o${i}`,
    crop: o.crop,
    qty: o.qty,
    reward: o.reward,
    filled: !!o.filled,
  }));
}

export function applyShot(game, input, name, seed) {
  if (name === 'cover') {
    // Day 9, Summer: four beds full of crops at every stage, the golden
    // can in hand over a thirsty carrot, one order ready to fill.
    game.day = 9;
    game.weather = 'sunny';
    game.coins = 512;
    game.earned = 906;
    game.seeds = { radish: 3, lettuce: 2, strawberry: 1, carrot: 2, tomato: 2, corn: 1, pumpkin: 0 };
    game.harvest = { radish: 6, lettuce: 3, strawberry: 2, carrot: 4, tomato: 3, corn: 1, pumpkin: 0 };
    game.harvestedCount = 19;
    game.ordersFilled = 2;
    game.goldenCan = true;
    game.compost = 2;
    game.selectedSeed = 'tomato';
    game.tool = 'can';
    setOrders(game, [
      { crop: 'tomato', qty: 3, reward: 82 },
      { crop: 'carrot', qty: 2, reward: 40 },
      { crop: 'corn', qty: 2, reward: 76, filled: true },
    ]);
    setPlot(game, 0, 0, 'radish', 1, 90);
    setPlot(game, 0, 1, 'lettuce', 1, 60);
    setPlot(game, 0, 2, 'strawberry', 2, 85);
    setPlot(game, 0, 3, 'tomato', 2, 40);
    setPlot(game, 0, 4, 'carrot', 2, 75);
    setPlot(game, 0, 5, 'corn', 1, 30, { fertilized: true });
    setPlot(game, 1, 0, 'tomato', 3, 80);
    setPlot(game, 1, 1, 'tomato', 3, 65);
    setPlot(game, 1, 2, 'corn', 3, 90);
    setPlot(game, 1, 3, 'lettuce', 2, 55);
    setPlot(game, 1, 4, 'radish', 1, 70);
    setPlot(game, 1, 5, 'carrot', 2, 12, { pests: 'aphids' });
    setPlot(game, 2, 0, 'pumpkin', 1, 85);
    setPlot(game, 2, 1, 'pumpkin', 2, 60);
    setPlot(game, 2, 2, 'strawberry', 3, 70);
    setPlot(game, 2, 3, 'carrot', 2, 80);
    setPlot(game, 2, 4, 'lettuce', 0, 35);
    setPlot(game, 2, 5, 'radish', 1, 90);
    setPlot(game, 3, 0, 'corn', 2, 75);
    setPlot(game, 3, 1, 'tomato', 2, 60);
    setPlot(game, 3, 2, 'carrot', 2, 85);
    setPlot(game, 3, 3, 'pumpkin', 3, 70);
    setPlot(game, 3, 4, 'strawberry', 1, 55);
    setPlot(game, 3, 5, 'lettuce', 2, 80);
    // The golden can hovers over the thirsty, aphid-struck carrot plot.
    const r = { x: 746, y: 64, w: 526, h: 222 };
    const plotX = r.x + 10 + 2 * ((r.w - 20 - 16) / 3 + 8);
    const plotY = r.y + 24 + 4 + ((r.h - 24 - 12 - 8) / 2 + 8);
    input.mouse = { x: plotX + 80, y: plotY + 44, inside: true };
    input.hover = { bed: 1, plot: 5 };
    game.message = 'Golden can in hand — that carrot is thirsty and has aphids!';
    return true;
  }
  if (name === 'growth') {
    // Day 4, Spring: every bed freshly planted, rain just fell, sprouts
    // and young plants at every early stage, wet soil glistening.
    game.day = 4;
    game.weather = 'rain';
    game.coins = 26;
    game.earned = 12;
    game.seeds = { radish: 4, lettuce: 2, strawberry: 1, carrot: 1, tomato: 1, corn: 0, pumpkin: 0 };
    game.harvest = { radish: 2, lettuce: 0, strawberry: 0, carrot: 0, tomato: 0, corn: 0, pumpkin: 0 };
    game.harvestedCount = 2;
    game.selectedSeed = 'radish';
    game.tool = 'seed';
    setOrders(game, [
      { crop: 'radish', qty: 3, reward: 33 },
      { crop: 'lettuce', qty: 2, reward: 34 },
      { crop: 'carrot', qty: 2, reward: 40 },
    ]);
    setPlot(game, 0, 0, 'radish', 0, 95);
    setPlot(game, 0, 1, 'radish', 0, 95);
    setPlot(game, 0, 2, 'lettuce', 0, 95);
    setPlot(game, 0, 3, 'lettuce', 1, 92);
    setPlot(game, 0, 4, 'strawberry', 0, 95);
    setPlot(game, 0, 5, 'carrot', 1, 90);
    setPlot(game, 1, 0, 'tomato', 0, 95);
    setPlot(game, 1, 1, 'tomato', 1, 90);
    setPlot(game, 1, 2, 'carrot', 1, 90);
    setPlot(game, 1, 3, 'lettuce', 1, 92);
    setPlot(game, 1, 4, 'radish', 1, 90);
    setPlot(game, 1, 5, 'strawberry', 1, 95);
    setPlot(game, 2, 0, 'pumpkin', 0, 95);
    setPlot(game, 2, 1, 'radish', 0, 90);
    setPlot(game, 2, 2, 'pumpkin', 1, 88);
    setPlot(game, 2, 3, 'carrot', 0, 95);
    setPlot(game, 2, 4, 'lettuce', 0, 92);
    setPlot(game, 2, 5, 'tomato', 1, 90);
    setPlot(game, 3, 0, 'corn', 0, 95);
    setPlot(game, 3, 1, 'corn', 1, 90);
    setPlot(game, 3, 2, 'strawberry', 0, 95);
    setPlot(game, 3, 3, 'pumpkin', 0, 95);
    setPlot(game, 3, 4, 'carrot', 1, 92);
    setPlot(game, 3, 5, 'lettuce', 1, 90);
    game.message = 'Rain fell overnight — every bed is watered.';
    return true;
  }
  if (name === 'harvest') {
    // Day 17, Autumn: ripe pumpkins, corn and tomatoes glowing gold,
    // the harvest basket full, two orders filled, the goal in sight.
    game.day = 17;
    game.weather = 'sunny';
    game.coins = 1140;
    game.earned = 1906;
    game.seeds = { radish: 1, lettuce: 1, strawberry: 0, carrot: 3, tomato: 2, corn: 1, pumpkin: 2 };
    game.harvest = { radish: 11, lettuce: 6, strawberry: 4, carrot: 8, tomato: 7, corn: 3, pumpkin: 2 };
    game.harvestedCount = 41;
    game.ordersFilled = 5;
    game.goldenCan = true;
    game.compost = 1;
    game.selectedSeed = 'pumpkin';
    game.tool = 'seed';
    setOrders(game, [
      { crop: 'pumpkin', qty: 2, reward: 190, filled: true },
      { crop: 'tomato', qty: 3, reward: 82, filled: true },
      { crop: 'corn', qty: 2, reward: 76 },
    ]);
    setPlot(game, 0, 0, 'pumpkin', 4, 70);
    setPlot(game, 0, 1, 'pumpkin', 4, 65);
    setPlot(game, 0, 2, 'corn', 3, 80);
    setPlot(game, 0, 3, 'tomato', 3, 75);
    setPlot(game, 0, 4, 'tomato', 3, 60);
    setPlot(game, 0, 5, 'carrot', 2, 55);
    setPlot(game, 1, 0, 'pumpkin', 3, 70);
    setPlot(game, 1, 1, 'corn', 3, 60);
    setPlot(game, 1, 2, 'tomato', 3, 70);
    setPlot(game, 1, 3, 'carrot', 2, 65);
    setPlot(game, 1, 4, 'lettuce', 2, 50);
    setPlot(game, 1, 5, 'pumpkin', 4, 70);
    setPlot(game, 2, 0, 'carrot', 2, 80);
    setPlot(game, 2, 1, 'pumpkin', 2, 75);
    setPlot(game, 2, 2, 'pumpkin', 4, 65);
    setPlot(game, 2, 3, 'tomato', 3, 70);
    setPlot(game, 2, 4, 'corn', 3, 60);
    setPlot(game, 2, 5, 'lettuce', 2, 55);
    setPlot(game, 3, 0, 'strawberry', 2, 80);
    setPlot(game, 3, 1, 'tomato', 3, 70);
    setPlot(game, 3, 2, 'pumpkin', 4, 65);
    setPlot(game, 3, 3, 'corn', 3, 70);
    setPlot(game, 3, 4, 'carrot', 2, 60);
    setPlot(game, 3, 5, 'radish', 1, 85);
    game.message = 'Harvested Pumpkin for 60 coins — season bonus! Goal 1906/2200.';
    return true;
  }
  if (name === 'title') {
    return 'title';
  }
  return false;
}
