// Sunroot Garden — the market: orders, shop prices and the harvest combo.
// One clear job: everything about coins in and coins out, so the rules
// file never does arithmetic on money.

import { CROPS, CROP_ORDER, MARKET, SEASONS } from './config.js';
import { intBetween, pickWeighted } from './random.js';

// The price a crop sells for today: double in its own season.
export function seasonOf(day) {
  return SEASONS.find((s) => s.days.includes(day)) ?? SEASONS[SEASONS.length - 1];
}

export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  return crop.sellPrice * (crop.season === seasonOf(day).id ? 2 : 1);
}

// Roll one market order: a crop (in-season crops are twice as likely),
// a quantity, and a reward worth well more than the plain sell price.
export function rollOrder(rand, day, usedIds) {
  const season = seasonOf(day).id;
  const entries = CROP_ORDER.filter((id) => !usedIds.has(id)).map((id) => ({
    value: id,
    weight: CROPS[id].season === season ? 2 : 1,
  }));
  const crop = pickWeighted(rand, entries);
  const maxQty = crop === 'pumpkin' || crop === 'corn' ? 2 : 4;
  const qty = intBetween(rand, 2, maxQty);
  const reward = Math.round(sellPrice(crop, day) * qty * MARKET.orderPriceMult) + MARKET.orderFlatBonus;
  return { id: `o${Math.floor(rand() * 1e9)}`, crop, qty, reward, filled: false };
}

// Top the market up to its full row of orders.
export function topUpOrders(game) {
  const used = new Set(game.orders.filter((o) => !o.filled).map((o) => o.crop));
  while (game.orders.filter((o) => !o.filled).length < MARKET.maxOrders) {
    game.orders.push(rollOrder(game.rand, game.day, used));
    used.add(game.orders[game.orders.length - 1].crop);
  }
}

// A filled order leaves its row showing FILLED until the next morning.
export function refreshOrders(game) {
  game.orders = game.orders.filter((o) => !o.filled);
  topUpOrders(game);
}

// Fill an order from the harvest basket. Returns the reward or 0.
export function fillOrder(game, orderId) {
  const order = game.orders.find((o) => o.id === orderId);
  if (!order || order.filled) return 0;
  if ((game.harvest[order.crop] ?? 0) < order.qty) return 0;
  game.harvest[order.crop] -= order.qty;
  game.coins += order.reward;
  game.earned += order.reward;
  game.ordersFilled += 1;
  order.filled = true;
  return order.reward;
}

// The harvest combo: every ripe crop picked after the first, same day,
// pays a small bonus on top of its sell price.
export function comboBonus(game) {
  return Math.min(game.comboDay, 5) * 2;
}

// Buy a seed card: pay the seed cost, take one seed, select that crop.
export function buySeed(game, id) {
  const crop = CROPS[id];
  if (game.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  game.coins -= crop.seedCost;
  game.seeds[id] += 1;
  game.selectedSeed = id;
  game.tool = 'seed';
  return `${crop.name} seed bought — click a bed to plant it.`;
}
