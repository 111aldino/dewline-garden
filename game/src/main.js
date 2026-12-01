// Dewline Garden — boot, game loop and wiring between state, input,
// rendering, particles and audio. Supports deterministic screenshot
// mode via ?shot=NAME&seed=N (sets window.__shotReady when staged).

import { COLS, CROPS, ROWS } from './config.js';
import {
  buySeed,
  clearPlot,
  createState,
  endDay,
  harvest,
  plant,
  refillCan,
  sellHarvest,
  water,
} from './garden-state.js';
import { createInput } from './input.js';
import { ParticleSystem } from './particles.js';
import { isMuted, play, resumeAudio, toggleMute } from './audio.js';
import { LAYOUT, drawGarden, plotCenter } from './render-garden.js';
import {
  hideSeasonEnd,
  hideSummary,
  hideTitle,
  initUI,
  refreshUI,
  setMuteLabel,
  showSeasonEnd,
  showSummary,
  showToast,
} from './render-ui.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 100000) + 1;

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');

let state = createState(seed);
const particles = new ParticleSystem();
let started = false;
let awaitingSummary = false;

function refresh() {
  refreshUI(state, handlers);
}

function fail(result) {
  play('error');
  showToast(result.reason || 'Cannot do that');
}

function useToolAt(index) {
  if (!started || state.seasonOver || awaitingSummary) return;
  resumeAudio();
  const center = plotCenter(index);
  let result;
  if (state.tool === 'plant') {
    result = plant(state, index);
    if (result.ok) {
      play('plant');
      particles.soilPuff(center.x, center.y + 16);
    }
  } else if (state.tool === 'water') {
    result = water(state, index);
    if (result.ok) {
      play('water');
      particles.waterBurst(center.x, center.y);
    }
  } else if (state.tool === 'harvest') {
    result = harvest(state, index);
    if (result.ok) {
      play('harvest');
      particles.sparkle(center.x, center.y);
      particles.leafFall(center.x, center.y - 20);
      showToast('Harvested! Sell from the basket →');
    }
  } else {
    result = clearPlot(state, index);
    if (result.ok) {
      play('clear');
      particles.soilPuff(center.x, center.y + 10);
    }
  }
  if (result && !result.ok) fail(result);
  refresh();
}

function doEndDay() {
  if (!started || state.seasonOver || awaitingSummary) return;
  const summary = endDay(state);
  if (!summary) return;
  play('bell');
  if (state.seasonOver) {
    refresh();
    showSeasonEnd(state);
    return;
  }
  awaitingSummary = true;
  showSummary(summary);
  refresh();
}

const handlers = {
  onTool(tool) {
    state.tool = tool;
    play('click');
    refresh();
  },
  onSelectSeed(cropId) {
    state.selectedSeed = cropId;
    state.tool = 'plant';
    play('click');
    refresh();
  },
  onBuy(cropId) {
    const result = buySeed(state, cropId);
    if (result.ok) play('buy');
    else fail(result);
    refresh();
  },
  onSell(cropId) {
    const result = sellHarvest(state, cropId);
    if (result.ok) {
      play('sell');
      showToast(`Sold for ${result.earned}🪙`);
    } else fail(result);
    refresh();
  },
  onSellAll() {
    const result = sellHarvest(state);
    if (result.ok) {
      play('sell');
      showToast(`Sold ${result.sold} crops for ${result.earned}🪙`);
    } else fail(result);
    refresh();
  },
  onEndDay: doEndDay,
  onMute() {
    setMuteLabel(toggleMute());
  },
  onStart() {
    started = true;
    resumeAudio();
    play('bell');
    hideTitle();
    showToast('Plant seeds, water them, then End Day');
  },
  onSummaryOk() {
    awaitingSummary = false;
    hideSummary();
    play('click');
  },
  onRestart() {
    state = createState(Math.floor(Math.random() * 100000) + 1);
    started = true;
    awaitingSummary = false;
    hideSeasonEnd();
    hideSummary();
    hideTitle();
    refresh();
    showToast('New season — good luck, gardener!');
  },
};

createInput(canvas, LAYOUT, (action) => {
  if (action.type === 'cursor') {
    state.cursor = { col: action.col, row: action.row };
  } else if (action.type === 'plot') {
    state.cursor = { col: action.col, row: action.row };
    useToolAt(action.index);
  } else if (action.type === 'well') {
    if (!started) return;
    const result = refillCan(state);
    if (result.ok) {
      play('refill');
      showToast('Watering can refilled 💧');
    } else fail(result);
    refresh();
  } else if (action.type === 'tool') {
    handlers.onTool(action.tool);
  } else if (action.type === 'cycle-seed') {
    const ids = CROPS.map((c) => c.id);
    const i = ids.indexOf(state.selectedSeed);
    state.selectedSeed = ids[(i + action.dir + ids.length) % ids.length];
    state.tool = 'plant';
    play('click');
    refresh();
  } else if (action.type === 'move') {
    state.cursor.col = Math.min(COLS - 1, Math.max(0, state.cursor.col + action.dc));
    state.cursor.row = Math.min(ROWS - 1, Math.max(0, state.cursor.row + action.dr));
  } else if (action.type === 'use-cursor') {
    if (!started) {
      handlers.onStart();
      return;
    }
    useToolAt(state.cursor.row * COLS + state.cursor.col);
  } else if (action.type === 'end-day') {
    doEndDay();
  } else if (action.type === 'mute') {
    handlers.onMute();
  }
});

window.addEventListener('keydown', (ev) => {
  if (!started && (ev.key === 'Enter' || ev.key === ' ')) handlers.onStart();
});

initUI(state, handlers);
setMuteLabel(isMuted());

if (shotName) {
  // Screenshot mode: stage deterministically, draw twice, signal ready.
  started = true;
  hideTitle();
  stageShot(shotName, state);
  refresh();
  let frames = 0;
  function shotFrame(ts) {
    const t = ts / 1000;
    drawGarden(ctx, state, t);
    particles.update(0.016);
    particles.draw(ctx);
    frames += 1;
    if (frames < 2) {
      requestAnimationFrame(shotFrame);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(shotFrame);
} else {
  let last = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    drawGarden(ctx, state, ts / 1000);
    particles.update(dt);
    particles.draw(ctx);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
