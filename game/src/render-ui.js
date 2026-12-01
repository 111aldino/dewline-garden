// DOM side-panel rendering: seeds, harvest basket, coins, calendar,
// watering-can meter, toasts, day summaries and end screens.

import { CAN_CAPACITY, COIN_GOAL, CROPS, SEASON_DAYS, WEATHERS } from './config.js';
import { currentSellPrice, seasonGrade } from './garden-state.js';

const $ = (id) => document.getElementById(id);

let toastTimer = null;

export function showToast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

export function initUI(state, handlers) {
  const tools = $('tools');
  tools.addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-tool]');
    if (btn) handlers.onTool(btn.dataset.tool);
  });
  $('end-day').addEventListener('click', () => handlers.onEndDay());
  $('sell-all').addEventListener('click', () => handlers.onSellAll());
  $('mute-btn').addEventListener('click', () => handlers.onMute());
  $('start-btn').addEventListener('click', () => handlers.onStart());
  $('summary-ok').addEventListener('click', () => handlers.onSummaryOk());
  $('restart-btn').addEventListener('click', () => handlers.onRestart());
  refreshUI(state, handlers);
}

export function refreshUI(state, handlers) {
  $('coins').textContent = `🪙 ${state.coins}`;
  $('day-label').textContent = `Day ${Math.min(state.day, SEASON_DAYS)} / ${SEASON_DAYS}`;
  $('goal-label').textContent = `Goal ${COIN_GOAL}`;
  const wx = WEATHERS[state.weather];
  const fc = WEATHERS[state.forecast];
  $('weather-label').textContent = `${wx.icon} ${wx.label}`;
  $('forecast-label').textContent = `Tomorrow: ${fc.icon} ${fc.label}`;

  document.querySelectorAll('#tools button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  });

  $('can-fill').style.width = `${(state.canLevel / CAN_CAPACITY) * 100}%`;
  $('can-label').textContent = `${state.canLevel} / ${CAN_CAPACITY}`;

  // Seed shop / inventory
  const seedList = $('seed-list');
  seedList.innerHTML = '';
  for (const crop of CROPS) {
    const card = document.createElement('div');
    card.className = 'seed-card' + (state.selectedSeed === crop.id ? ' selected' : '');
    card.innerHTML = `
      <span class="seed-dot" style="background:${crop.fruitColor}"></span>
      <span class="seed-meta">
        <span class="seed-name">${crop.name}</span><br/>
        <span class="seed-desc">${crop.description}</span>
      </span>
      <span class="seed-count">×${state.seeds[crop.id]}</span>
      <button data-buy="${crop.id}">Buy ${crop.seedCost}🪙</button>`;
    card.addEventListener('click', (ev) => {
      const buy = ev.target.closest('button[data-buy]');
      if (buy) handlers.onBuy(crop.id);
      else handlers.onSelectSeed(crop.id);
    });
    seedList.appendChild(card);
  }

  // Harvest basket
  const harvestList = $('harvest-list');
  harvestList.innerHTML = '';
  let anyHarvest = false;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n <= 0) continue;
    anyHarvest = true;
    const price = currentSellPrice(state, crop.id);
    const row = document.createElement('div');
    row.className = 'harvest-row';
    row.innerHTML = `<span><b>${crop.name}</b> ×${n} · ${price}🪙 ea</span><button data-sell="${crop.id}">Sell ${n * price}🪙</button>`;
    row.querySelector('button').addEventListener('click', () => handlers.onSell(crop.id));
    harvestList.appendChild(row);
  }
  if (!anyHarvest) {
    harvestList.innerHTML = '<div class="hint">Basket empty — harvest ripe crops (★) to fill it.</div>';
  }

  // Season calendar
  const cal = $('calendar');
  cal.innerHTML = '';
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = document.createElement('div');
    const past = d < state.day;
    const today = d === state.day && !state.seasonOver;
    cell.className = 'cal-cell' + (past ? ' past' : '') + (today ? ' today' : '');
    const wxId = state.weatherHistory[d - 1];
    const wxIcon = wxId ? WEATHERS[wxId].icon : '·';
    cell.innerHTML = `<span>${past ? '✓' : d}</span><span class="wx">${today ? WEATHERS[state.weather].icon : wxIcon}</span>`;
    cal.appendChild(cell);
  }
}

export function hideTitle() {
  $('title-screen').classList.add('hidden');
}

export function showTitle() {
  $('title-screen').classList.remove('hidden');
}

export function showSummary(summary) {
  $('summary-title').textContent = `Day ${summary.day} Complete`;
  const lines = [
    `🌤️ Weather: ${WEATHERS[summary.weather].label}`,
    `🌱 Grew: ${summary.grew} beds`,
    `★ Ripened: ${summary.ripened}`,
    `🥀 Wilted: ${summary.wilted}`,
    `💧 Thirsty (no growth): ${summary.thirsty}`,
    `🪙 Coins: ${summary.coins} / goal ${summary.goal}`,
  ];
  if (summary.wilted > 0) lines.push('Tip: keep soil above ~30 moisture — water before ending the day.');
  $('summary-body').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
  $('summary-screen').classList.remove('hidden');
}

export function hideSummary() {
  $('summary-screen').classList.add('hidden');
}

export function showSeasonEnd(state) {
  const { grade, total, basketValue, goal } = seasonGrade(state);
  $('end-grade').textContent = grade;
  $('end-text').innerHTML =
    `Coins ${state.coins} + basket value ${basketValue} = <b>${total}</b> (goal ${goal})<br/>` +
    `Planted ${state.stats.planted} · Harvested ${state.stats.harvested} · Wilted ${state.stats.wilted} · Earned ${state.stats.earned}🪙`;
  $('end-screen').classList.remove('hidden');
}

export function hideSeasonEnd() {
  $('end-screen').classList.add('hidden');
}

export function setMuteLabel(muted) {
  $('mute-btn').textContent = muted ? '🔇 Muted' : '🔊 Sound';
}
