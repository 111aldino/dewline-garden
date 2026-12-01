// Deterministic screenshot staging. Each shot sets the state directly
// (no simulation loop) so the coordinator captures stable, rich frames.

import { CAN_CAPACITY } from './config.js';

function setPlot(state, index, cropId, growth, moisture, health = 100, wilted = false) {
  const p = state.plots[index];
  p.cropId = cropId;
  p.growth = growth;
  p.moisture = moisture;
  p.health = health;
  p.wilted = wilted;
}

function clearAll(state) {
  for (const p of state.plots) {
    p.cropId = null;
    p.growth = 0;
    p.moisture = 35;
    p.health = 100;
    p.wilted = false;
  }
}

export function stageShot(name, state) {
  clearAll(state);
  state.tool = 'water';
  state.selectedSeed = 'tomato';
  state.canLevel = CAN_CAPACITY - 2;
  state.cursor = { col: 2, row: 1 };

  if (name === 'planting') {
    state.day = 1;
    state.coins = 54;
    state.weather = 'sunny';
    state.forecast = 'cloudy';
    state.weatherHistory = ['sunny'];
    state.seeds = { radish: 3, lettuce: 3, marigold: 2, tomato: 1, pumpkin: 1 };
    state.harvest = { radish: 0, lettuce: 0, marigold: 0, tomato: 0, pumpkin: 0 };
    setPlot(state, 0, 'radish', 0.02, 80);
    setPlot(state, 1, 'radish', 0.05, 75);
    setPlot(state, 2, 'lettuce', 0.02, 82);
    setPlot(state, 6, 'lettuce', 0.04, 40);
    setPlot(state, 7, 'marigold', 0.02, 78);
    setPlot(state, 8, 'tomato', 0.03, 85);
    setPlot(state, 12, 'radish', 0.02, 38);
    setPlot(state, 13, 'pumpkin', 0.02, 80);
    state.cursor = { col: 1, row: 0 };
    state.tool = 'plant';
    return;
  }

  if (name === 'growing') {
    state.day = 9;
    state.coins = 132;
    state.weather = 'cloudy';
    state.forecast = 'rainy';
    state.weatherHistory = ['sunny', 'sunny', 'cloudy', 'rainy', 'sunny', 'dry', 'sunny', 'cloudy', 'cloudy'];
    state.seeds = { radish: 2, lettuce: 1, marigold: 1, tomato: 0, pumpkin: 0 };
    state.harvest = { radish: 3, lettuce: 1, marigold: 0, tomato: 0, pumpkin: 0 };
    const layout = [
      ['radish', 1, 88], ['radish', 0.6, 30], ['lettuce', 0.45, 76], ['lettuce', 0.9, 82], ['marigold', 0.7, 70], ['tomato', 0.35, 24],
      ['radish', 0.25, 68], ['lettuce', 1, 90], ['marigold', 1, 85], ['tomato', 0.55, 80], ['tomato', 0.8, 28], ['pumpkin', 0.3, 72],
      ['lettuce', 0.15, 66], ['radish', 0.8, 84], ['marigold', 0.4, 26], ['tomato', 1, 92], ['pumpkin', 0.5, 78], ['pumpkin', 0.2, 34],
      [null, 0, 30], ['radish', 0.1, 74], ['lettuce', 0.65, 80], ['marigold', 0.85, 88], ['tomato', 0.45, 70], ['pumpkin', 0.65, 84],
    ];
    layout.forEach(([cropId, growth, moisture], i) => {
      if (cropId) setPlot(state, i, cropId, growth, moisture);
      else state.plots[i].moisture = moisture;
    });
    state.cursor = { col: 3, row: 1 };
    return;
  }

  if (name === 'harvest') {
    state.day = 16;
    state.coins = 268;
    state.weather = 'sunny';
    state.forecast = 'sunny';
    state.weatherHistory = Array.from({ length: 16 }, (_, i) => ['sunny', 'cloudy', 'rainy', 'sunny'][i % 4]);
    state.seeds = { radish: 4, lettuce: 2, marigold: 1, tomato: 1, pumpkin: 0 };
    state.harvest = { radish: 5, lettuce: 3, marigold: 2, tomato: 2, pumpkin: 1 };
    const layout = [
      ['radish', 1, 85], ['radish', 1, 80], ['lettuce', 1, 88], ['lettuce', 1, 82], ['marigold', 1, 86], ['tomato', 1, 90],
      ['radish', 0.5, 70], ['lettuce', 1, 84], ['marigold', 1, 78], ['tomato', 1, 88], ['tomato', 0.7, 76], ['pumpkin', 1, 92],
      ['lettuce', 0.4, 66], ['radish', 1, 81], ['marigold', 0.6, 72], ['tomato', 1, 89], ['pumpkin', 1, 90], ['pumpkin', 0.8, 74],
      ['radish', 0.2, 60], ['lettuce', 0.85, 79], ['marigold', 1, 83], ['tomato', 0.55, 68], ['pumpkin', 0.45, 71], ['pumpkin', 1, 87],
    ];
    layout.forEach(([cropId, growth, moisture], i) => setPlot(state, i, cropId, growth, moisture));
    state.cursor = { col: 4, row: 0 };
    state.tool = 'harvest';
    return;
  }

  // cover (default): full mixed garden, can in hand, calendar visible
  state.day = 12;
  state.coins = 196;
  state.weather = 'sunny';
  state.forecast = 'rainy';
  state.weatherHistory = Array.from({ length: 12 }, (_, i) => ['sunny', 'sunny', 'cloudy', 'rainy', 'sunny', 'dry'][i % 6]);
  state.seeds = { radish: 3, lettuce: 2, marigold: 2, tomato: 1, pumpkin: 1 };
  state.harvest = { radish: 4, lettuce: 2, marigold: 1, tomato: 1, pumpkin: 0 };
  const layout = [
    ['radish', 1, 86], ['radish', 0.55, 72], ['lettuce', 0.4, 78], ['lettuce', 1, 84], ['marigold', 0.75, 80], ['tomato', 0.5, 88],
    ['radish', 0.2, 64], ['lettuce', 0.85, 82], ['marigold', 1, 85], ['tomato', 0.8, 90], ['tomato', 0.3, 70], ['pumpkin', 0.45, 76],
    ['lettuce', 0.15, 68], ['radish', 0.9, 83], ['marigold', 0.5, 74], ['tomato', 1, 91], ['pumpkin', 0.7, 84], ['pumpkin', 0.25, 66],
    ['radish', 0.35, 71], ['lettuce', 0.6, 79], ['marigold', 0.9, 82], ['tomato', 0.65, 87], ['pumpkin', 1, 89], ['pumpkin', 0.55, 73],
  ];
  layout.forEach(([cropId, growth, moisture], i) => setPlot(state, i, cropId, growth, moisture));
  state.cursor = { col: 2, row: 1 };
  state.tool = 'water';
}
