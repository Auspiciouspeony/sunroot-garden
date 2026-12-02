// Sunroot Garden — tuning: crops, seasons, economy, weather and pests.
// One clear job: every number the rules use lives here, so balancing is
// editing this file and nothing else.

export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', icon: '🌱',
    seedCost: 2, sellPrice: 5, growDays: 1,
    season: 'Spring', color: '#e05252', leaf: '#3f9e4d',
    blurb: 'Fast and cheap. Spring pays double.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', icon: '🥬',
    seedCost: 3, sellPrice: 8, growDays: 2,
    season: 'Spring', color: '#7bc96f', leaf: '#5da854',
    blurb: 'Leafy and reliable. Spring pays double.',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', icon: '🍓',
    seedCost: 4, sellPrice: 12, growDays: 2,
    season: 'Spring', color: '#e8354a', leaf: '#3f9e4d',
    blurb: 'Sweet berries. Spring pays double.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', icon: '🥕',
    seedCost: 4, sellPrice: 10, growDays: 2,
    season: 'Summer', color: '#ed8b33', leaf: '#4c9a45',
    blurb: 'Sweet roots. Summer pays double.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', icon: '🍅',
    seedCost: 6, sellPrice: 16, growDays: 3,
    season: 'Summer', color: '#d9392b', leaf: '#3e8f3e',
    blurb: 'Slow but rich. Summer pays double.',
  },
  corn: {
    id: 'corn', name: 'Corn', icon: '🌽',
    seedCost: 7, sellPrice: 22, growDays: 3,
    season: 'Summer', color: '#f2c230', leaf: '#4c9a45',
    blurb: 'Tall gold. Summer pays double.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', icon: '🎃',
    seedCost: 10, sellPrice: 30, growDays: 4,
    season: 'Autumn', color: '#f08c1e', leaf: '#4a7d3a',
    blurb: 'The big one. Autumn pays double.',
  },
};
export const CROP_ORDER = ['radish', 'lettuce', 'strawberry', 'carrot', 'tomato', 'corn', 'pumpkin'];

export const SEASONS = [
  { id: 'Spring', days: [1, 2, 3, 4, 5, 6, 7], color: '#8fce6e', skyTop: '#9fd8f0', skyBot: '#cfeec0', accent: '#5da854' },
  { id: 'Summer', days: [8, 9, 10, 11, 12, 13, 14], color: '#f2c14e', skyTop: '#7ec8f0', skyBot: '#ffe9a8', accent: '#e8a13a' },
  { id: 'Autumn', days: [15, 16, 17, 18, 19, 20, 21], color: '#e08a4c', skyTop: '#f0b27a', skyBot: '#f7d9a0', accent: '#c96a2e' },
];
export const TOTAL_DAYS = 21;
export const GOAL_COINS = 2200; // earn this much by the end of day 21 to win
export const START_COINS = 40;
export const START_SEEDS = { radish: 3, lettuce: 2, strawberry: 1, carrot: 1, tomato: 1, corn: 0, pumpkin: 0 };

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const WATER_PER_CAN = 50; // moisture added by one watering
export const MOISTURE_DECAY = 40; // moisture lost at each day end
export const GROW_MOISTURE = 25; // a crop grows only above this moisture
export const WILT_DAYS = 2; // dry days in a row before a crop wilts

// Weather rolled each night for the new day.
export const WEATHER = {
  rainChance: 0.25,   // rain waters every bed free
  stormChance: 0.08,  // storm waters all, but may flatten one crop
  cloudyChance: 0.20, // cloudy: no effect, just the sky
  rainMoisture: 45,
  stormMoisture: 60,
  stormWiltChance: 0.30,
};

// Pests: aphids stop growth, slugs eat a ripe crop if left overnight.
export const PESTS = {
  aphidChance: 0.16,
  slugChance: 0.11,
  scarecrowFactor: 0.5, // aphids and slugs strike half as often while the scarecrow stands
};

// The market: orders pay well above the plain sell price.
export const MARKET = {
  maxOrders: 3,
  orderQty: [2, 3, 4],
  orderPriceMult: 1.5, // reward = sell value x 1.5, plus the flat bonus below
  orderFlatBonus: 10,
  orderRerollPerDay: 1, // a fresh order appears each morning when a slot is free
};

// Tools and upgrades.
export const COMPOST_COST = 8;   // one bag: a plot grows twice as fast until harvest
export const GOLDEN_CAN_COST = 50; // waters the clicked plot and its neighbours
export const COMBO_BONUS = 2;    // extra coins per harvest after the first, same day

export const SEASON_BONUS = 2; // selling price multiplier in the crop's season
