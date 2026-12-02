// Sunroot Garden — the playfield geometry. One clear job: every rect the
// renderer draws and the input handler hit-tests comes from here, so the
// two can never disagree about where a button or a plot is.
//
// The 1280x720 field: a top HUD bar, a seed-shop rail on the left, four
// beds (2x2) filling the middle as the hero, and a bottom strip holding
// the harvest basket, the market orders, the season calendar and End Day.

export const W = 1280;
export const H = 720;

export const TOP_H = 56;

// Seed shop rail (left).
export const SHOP = { x: 8, y: 64, w: 192, h: 648 };
export const SHOP_CARD_H = 58;
export const SHOP_CARD_GAP = 6;
export const SHOP_CARDS_Y = 90;

// Garden beds (2 columns x 2 rows).
export const GARDEN = { x: 208, y: 64, w: 1064, h: 456 };
export const BED_GAP = 12;
export const BED_LABEL_H = 24;
export const PLOT_GAP = 8;
export const BED_NAMES = ['Bed A', 'Bed B', 'Bed C', 'Bed D'];

// A slim decorative strip under the beds: pond, path, scarecrow, flowers.
export const DECOR = { x: 208, y: 524, w: 1064, h: 36 };

// Bottom strip: starts at the garden's left edge so the seed-shop rail
// keeps its full height (cards, tools, golden can) above it.
export const BOTTOM_Y = 564;
export const BOTTOM_H = 148;
export const HARVEST_ZONE = { x: 216, y: 564, w: 284, h: 148 };
export const ORDERS_ZONE = { x: 508, y: 564, w: 252, h: 148 };
export const CALENDAR_ZONE = { x: 768, y: 564, w: 320, h: 148 };
export const ENDDAY = { x: 1096, y: 584, w: 176, h: 108 };
export const MUTE = { x: 1224, y: 8, w: 44, h: 40 };

export function bedRect(bed) {
  const bw = (GARDEN.w - BED_GAP) / 2;
  const bh = (GARDEN.h - BED_GAP) / 2;
  const col = bed % 2;
  const row = Math.floor(bed / 2);
  return {
    x: GARDEN.x + col * (bw + BED_GAP),
    y: GARDEN.y + row * (bh + BED_GAP),
    w: bw,
    h: bh,
  };
}

// Plots are 3 columns x 2 rows inside a bed, under its label bar.
export function plotRect(bed, plot) {
  const b = bedRect(bed);
  const innerX = b.x + 10;
  const innerY = b.y + BED_LABEL_H + 4;
  const innerW = b.w - 20;
  const innerH = b.h - BED_LABEL_H - 12;
  const pw = (innerW - PLOT_GAP * 2) / 3;
  const ph = (innerH - PLOT_GAP) / 2;
  const col = plot % 3;
  const row = Math.floor(plot / 3);
  return {
    x: innerX + col * (pw + PLOT_GAP),
    y: innerY + row * (ph + PLOT_GAP),
    w: pw,
    h: ph,
  };
}

export function shopCardRect(i) {
  return {
    x: SHOP.x,
    y: SHOP_CARDS_Y + i * (SHOP_CARD_H + SHOP_CARD_GAP),
    w: SHOP.w,
    h: SHOP_CARD_H,
  };
}

// The four tool buttons sit in a 2x2 grid under the seed cards.
export function toolRect(name) {
  const order = ['seed', 'can', 'shovel', 'compost'];
  const i = order.indexOf(name);
  const x0 = SHOP.x;
  const y0 = SHOP_CARDS_Y + 7 * (SHOP_CARD_H + SHOP_CARD_GAP) + 8;
  const bw = (SHOP.w - 8) / 2;
  const bh = 40;
  return {
    x: x0 + (i % 2) * (bw + 8),
    y: y0 + Math.floor(i / 2) * (bh + 8),
    w: bw,
    h: bh,
  };
}

// Golden-can upgrade button, under the tools.
export function goldenCanRect() {
  const t = toolRect('shovel');
  return { x: SHOP.x, y: t.y + t.h + 10, w: SHOP.w, h: 34 };
}

// One market-order row inside the orders zone.
export function orderRect(i) {
  return {
    x: ORDERS_ZONE.x + 4,
    y: ORDERS_ZONE.y + 30 + i * 38,
    w: ORDERS_ZONE.w - 8,
    h: 34,
  };
}

export function pointIn(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function plotAtPoint(x, y) {
  for (let b = 0; b < 4; b++) {
    for (let p = 0; p < 6; p++) {
      if (pointIn(plotRect(b, p), x, y)) return { bed: b, plot: p };
    }
  }
  return null;
}
