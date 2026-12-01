// Pure garden simulation: plots, inventory, coins, weather, market and
// the end-of-day growth step. No DOM or canvas access in this file.

import {
  CAN_CAPACITY,
  COLS,
  COIN_GOAL,
  CROPS,
  CROP_BY_ID,
  PLOT_COUNT,
  ROWS,
  SEASON_DAYS,
  START_COINS,
  START_SEEDS,
  WEATHERS,
} from './config.js';
import { createRng } from './random.js';

export function plotIndex(col, row) {
  return row * COLS + col;
}

export function plotColRow(index) {
  return { col: index % COLS, row: Math.floor(index / COLS) };
}

function emptyPlot() {
  return { cropId: null, growth: 0, moisture: 35, health: 100, wilted: false };
}

function rollWeather(rng) {
  const r = rng.next();
  if (r < 0.42) return 'sunny';
  if (r < 0.68) return 'cloudy';
  if (r < 0.86) return 'rainy';
  return 'dry';
}

export function createState(seed = 1) {
  const rng = createRng(seed);
  const market = {};
  for (const crop of CROPS) market[crop.id] = 1;
  const state = {
    rng,
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    coins: START_COINS,
    day: 1,
    seasonOver: false,
    weather: rollWeather(rng),
    forecast: rollWeather(rng),
    canLevel: CAN_CAPACITY,
    tool: 'plant',
    selectedSeed: 'radish',
    cursor: { col: 0, row: 0 },
    market,
    stats: { planted: 0, harvested: 0, wilted: 0, earned: 0, spent: 0 },
    weatherHistory: [],
  };
  state.weatherHistory.push(state.weather);
  return state;
}

export function currentSellPrice(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  return Math.max(1, Math.round(crop.sellPrice * state.market[cropId]));
}

export function plant(state, index, cropId = state.selectedSeed) {
  const plot = state.plots[index];
  if (!plot || plot.cropId || plot.wilted) return { ok: false, reason: 'Bed is occupied' };
  if ((state.seeds[cropId] || 0) <= 0) return { ok: false, reason: `No ${CROP_BY_ID[cropId].name} seeds — buy more` };
  state.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.health = 100;
  state.stats.planted += 1;
  return { ok: true, cropId };
}

export function water(state, index) {
  const plot = state.plots[index];
  if (!plot) return { ok: false, reason: 'No bed there' };
  if (state.canLevel <= 0) return { ok: false, reason: 'Can is empty — click the well' };
  if (plot.moisture >= 98) return { ok: false, reason: 'Soil is already soaked' };
  state.canLevel -= 1;
  plot.moisture = Math.min(100, plot.moisture + 45);
  return { ok: true };
}

export function refillCan(state) {
  if (state.canLevel >= CAN_CAPACITY) return { ok: false, reason: 'Can is already full' };
  state.canLevel = CAN_CAPACITY;
  return { ok: true };
}

export function harvest(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.cropId) return { ok: false, reason: 'Nothing to harvest' };
  if (plot.wilted) return { ok: false, reason: 'That plant wilted — clear it' };
  if (plot.growth < 1) return { ok: false, reason: 'Not ripe yet' };
  const cropId = plot.cropId;
  state.harvest[cropId] += 1;
  state.stats.harvested += 1;
  plot.cropId = null;
  plot.growth = 0;
  plot.health = 100;
  return { ok: true, cropId };
}

export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || (!plot.cropId && !plot.wilted)) return { ok: false, reason: 'Bed is already clear' };
  plot.cropId = null;
  plot.growth = 0;
  plot.health = 100;
  plot.wilted = false;
  return { ok: true };
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (state.coins < crop.seedCost) return { ok: false, reason: 'Not enough coins' };
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.stats.spent += crop.seedCost;
  return { ok: true, cropId };
}

export function sellHarvest(state, cropId = null) {
  let earned = 0;
  let sold = 0;
  const ids = cropId ? [cropId] : CROPS.map((c) => c.id);
  for (const id of ids) {
    const n = state.harvest[id] || 0;
    if (n <= 0) continue;
    earned += n * currentSellPrice(state, id);
    sold += n;
    state.harvest[id] = 0;
  }
  if (sold === 0) return { ok: false, reason: 'Basket is empty', earned: 0, sold: 0 };
  state.coins += earned;
  state.stats.earned += earned;
  return { ok: true, earned, sold };
}

function hasMarigoldNeighbour(state, index) {
  const { col, row } = plotColRow(index);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dc, dr] of dirs) {
    const c = col + dc;
    const r = row + dr;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
    const n = state.plots[plotIndex(c, r)];
    if (n.cropId === 'marigold' && !n.wilted && n.growth >= 0.5) return true;
  }
  return false;
}

export function endDay(state) {
  if (state.seasonOver) return null;
  const weather = WEATHERS[state.weather];
  const summary = { day: state.day, grew: 0, ripened: 0, wilted: 0, thirsty: 0, weather: state.weather };

  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    // Rain soaks every bed; then sun and thirst draw moisture down.
    plot.moisture = Math.min(100, plot.moisture + weather.rain);
    if (plot.cropId && !plot.wilted) {
      const crop = CROP_BY_ID[plot.cropId];
      const wasRipe = plot.growth >= 1;
      let rate = 0;
      if (plot.moisture >= 30) rate = 1 / crop.daysToMature;
      else if (plot.moisture >= 15) rate = 0.5 / crop.daysToMature;
      if (rate > 0) {
        if (plot.cropId !== 'marigold' && hasMarigoldNeighbour(state, i)) rate *= 1.2;
        plot.growth = Math.min(1, plot.growth + rate);
        plot.health = Math.min(100, plot.health + 12);
        summary.grew += 1;
        if (!wasRipe && plot.growth >= 1) summary.ripened += 1;
      } else {
        plot.health -= 34;
        summary.thirsty += 1;
        if (plot.health <= 0) {
          plot.wilted = true;
          plot.health = 0;
          summary.wilted += 1;
          state.stats.wilted += 1;
        }
      }
      plot.moisture = Math.max(0, plot.moisture - crop.waterNeed);
    }
    plot.moisture = Math.max(0, plot.moisture - weather.dryRate * 0.55);
  }

  // Market drift: each crop's price multiplier random-walks daily.
  for (const crop of CROPS) {
    const drift = state.rng.range(-0.14, 0.16);
    state.market[crop.id] = Math.min(1.5, Math.max(0.75, state.market[crop.id] + drift));
  }

  state.day += 1;
  state.weather = state.forecast;
  state.forecast = rollWeather(state.rng);
  state.weatherHistory.push(state.weather);
  if (state.day > SEASON_DAYS) {
    state.seasonOver = true;
    summary.seasonOver = true;
  }
  summary.coins = state.coins;
  summary.goal = COIN_GOAL;
  return summary;
}

export function seasonGrade(state) {
  const basketValue = CROPS.reduce((sum, c) => sum + state.harvest[c.id] * currentSellPrice(state, c.id), 0);
  const total = state.coins + basketValue;
  let grade = 'D';
  if (total >= COIN_GOAL * 1.6) grade = 'S';
  else if (total >= COIN_GOAL * 1.25) grade = 'A';
  else if (total >= COIN_GOAL) grade = 'B';
  else if (total >= COIN_GOAL * 0.6) grade = 'C';
  return { grade, total, basketValue, goal: COIN_GOAL };
}
