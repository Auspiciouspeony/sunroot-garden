// Sunroot Garden — tuning: crops, seasons, economy, quests and the win goal.
// One clear job: every number the rules use lives here, so balancing is
// editing this file and nothing else.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', emoji: '🌱',
    seedCost: 2, sellPrice: 5, growDays: 1,
    season: 'Spring', color: '#e05252', leaf: '#3f9e4d',
    blurb: 'Fast and cheap. Spring pays double.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', emoji: '🥬',
    seedCost: 3, sellPrice: 8, growDays: 2,
    season: 'Spring', color: '#7bc96f', leaf: '#5da854',
    blurb: 'Leafy and reliable. Spring pays double.',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', emoji: '🥕',
    seedCost: 4, sellPrice: 10, growDays: 2,
    season: 'Summer', color: '#ed8b33', leaf: '#4c9a45',
    blurb: 'Sweet roots. Summer pays double.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', emoji: '🍅',
    seedCost: 6, sellPrice: 16, growDays: 3,
    season: 'Summer', color: '#d9392b', leaf: '#3e8f3e',
    blurb: 'Slow but rich. Summer pays double.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', emoji: '🎃',
    seedCost: 10, sellPrice: 30, growDays: 4,
    season: 'Autumn', color: '#f08c1e', leaf: '#4a7d3a',
    blurb: 'The big one. Autumn pays double.',
  },
};
export const CROP_ORDER = ['radish', 'lettuce', 'carrot', 'tomato', 'pumpkin'];

export const SEASONS = [
  { id: 'Spring', days: [1, 2, 3, 4, 5, 6, 7], color: '#8fce6e', sky: '#bfe8a8' },
  { id: 'Summer', days: [8, 9, 10, 11, 12, 13, 14], color: '#f2c14e', sky: '#ffe9a8' },
  { id: 'Autumn', days: [15, 16, 17, 18, 19, 20, 21], color: '#e08a4c', sky: '#f7c98f' },
];
export const TOTAL_DAYS = 21;
export const GOAL_COINS = 1500; // earn this much by the end of day 21 to win
export const START_COINS = 30;
export const START_SEEDS = { radish: 2, lettuce: 1, carrot: 1, tomato: 1, pumpkin: 0 };

export const BEDS = 3;
export const PLOTS_PER_BED = 6;
export const WATER_PER_CAN = 50; // moisture added by one watering
export const MOISTURE_DECAY = 40; // moisture lost at each day end
export const GROW_MOISTURE = 25; // a crop grows only above this moisture
export const RAIN_CHANCE = 0.25;
export const RAIN_MOISTURE = 45;
export const PEST_CHANCE = 0.15; // a grown crop may catch aphids overnight
export const SCARECROW_PEST_FACTOR = 0.5; // aphids strike half as often while the scarecrow stands
export const WILT_DAYS = 2; // dry days in a row before a crop wilts

export const SEASON_BONUS = 2; // selling price multiplier in the crop's season

// Golden crops: a planted seed sometimes sprouts gold. A golden harvest
// pays triple — the lucky break that turns a slow day around.
export const GOLDEN_CHANCE = 0.12;
export const GOLDEN_MULT = 3;

// Harvest streak: from the third harvest of the same day on, every
// harvest pays a small bonus on top. Big harvest days feel rewarding.
export const COMBO_AFTER = 2; // harvests in one day before the bonus starts
export const COMBO_BONUS = 3; // extra coins per harvest past the streak line

// Daily quests: one job per day, picked deterministically from the seed
// and the day number. Finishing one pays bonus coins at once.
// kind: 'plant' | 'water' | 'harvest' | 'earn' | 'crop'
export const QUEST_POOL = [
  { kind: 'plant', target: 3, reward: 15 },
  { kind: 'water', target: 5, reward: 15 },
  { kind: 'harvest', target: 3, reward: 20 },
  { kind: 'earn', target: 40, reward: 25 },
  { kind: 'crop', target: 2, reward: 25 },
  { kind: 'plant', target: 5, reward: 25 },
  { kind: 'water', target: 8, reward: 25 },
  { kind: 'harvest', target: 5, reward: 30 },
];
