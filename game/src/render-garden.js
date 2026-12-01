// Canvas rendering of the garden: sky, fence, well, soil beds with
// visible moisture, recognisable crop stages, the gardener holding a
// watering can, and the plot cursor.

import { COLS, CROP_BY_ID, PALETTE, ROWS, WEATHERS } from './config.js';
import { plotColRow } from './garden-state.js';

export const LAYOUT = {
  originX: 46,
  originY: 150,
  cellW: 112,
  cellH: 118,
  gap: 12,
  well: { x: 724, y: 34, w: 106, h: 96 },
};

export function plotRect(index) {
  const { col, row } = plotColRow(index);
  return {
    x: LAYOUT.originX + col * (LAYOUT.cellW + LAYOUT.gap),
    y: LAYOUT.originY + row * (LAYOUT.cellH + LAYOUT.gap),
    w: LAYOUT.cellW,
    h: LAYOUT.cellH,
  };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function soilColor(moisture) {
  if (moisture < 50) return lerpColor(PALETTE.soilDry, PALETTE.soilMid, moisture / 50);
  return lerpColor(PALETTE.soilMid, PALETTE.soilWet, (moisture - 50) / 50);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, w, state, time) {
  const skyByWeather = {
    sunny: PALETTE.skySunny,
    cloudy: PALETTE.skyCloudy,
    rainy: PALETTE.skyRainy,
    dry: PALETTE.skyDry,
  };
  ctx.fillStyle = skyByWeather[state.weather] || PALETTE.skySunny;
  ctx.fillRect(0, 0, w, 140);
  // Sun / clouds
  if (state.weather === 'sunny' || state.weather === 'dry') {
    ctx.fillStyle = '#ffd95e';
    ctx.beginPath();
    ctx.arc(70, 52, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,94,.35)';
    ctx.beginPath();
    ctx.arc(70, 52, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  const cloudXs = [180, 420, 600];
  for (let i = 0; i < cloudXs.length; i++) {
    const cx = cloudXs[i] + Math.sin(time * 0.15 + i * 2) * 8;
    const cy = 38 + (i % 2) * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 44, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 4, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.weather === 'rainy') {
    ctx.strokeStyle = 'rgba(70,120,170,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const rx = ((i * 53 + Math.floor(time * 220)) % w);
      const ry = ((i * 37 + Math.floor(time * 320)) % 140);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
    }
    ctx.stroke();
  }
  // Grass strip + fence
  ctx.fillStyle = '#a9c98b';
  ctx.fillRect(0, 108, w, 34);
  ctx.fillStyle = '#b98d5f';
  for (let x = 8; x < w - 8; x += 46) {
    ctx.fillRect(x, 92, 10, 44);
  }
  ctx.fillRect(0, 104, w, 7);
  ctx.fillRect(0, 122, w, 7);
}

function drawWell(ctx) {
  const { x, y, w, h } = LAYOUT.well;
  ctx.save();
  ctx.fillStyle = '#9aa3a8';
  roundRect(ctx, x, y + 34, w, h - 34, 8);
  ctx.fill();
  ctx.fillStyle = '#7d868c';
  ctx.fillRect(x, y + 52, w, 5);
  ctx.fillRect(x, y + 70, w, 5);
  ctx.fillStyle = '#5d8aa8';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 38, w / 2 - 10, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6748';
  ctx.fillRect(x + 6, y + 6, 8, 34);
  ctx.fillRect(x + w - 14, y + 6, 8, 34);
  ctx.fillStyle = '#c46a3d';
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 12);
  ctx.lineTo(x + w / 2, y - 10);
  ctx.lineTo(x + w + 4, y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3b3126';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL · refill', x + w / 2, y + h + 14);
  ctx.restore();
}

function drawLeaves(ctx, cx, cy, s, color, count = 5) {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(s * 0.7, 0, s * 0.75, s * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlant(ctx, plot, rect, time) {
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 18;
  const sway = Math.sin(time * 1.6 + rect.x * 0.05) * 1.5;

  if (plot.wilted) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 6, baseY - 16, cx + 14, baseY - 10);
    ctx.stroke();
    ctx.fillStyle = '#a08b5f';
    ctx.beginPath();
    ctx.ellipse(cx + 16, baseY - 9, 9, 4, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d5f4c';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wilted', cx, rect.y + 16);
    return;
  }
  if (!plot.cropId) return;

  const crop = CROP_BY_ID[plot.cropId];
  const g = plot.growth;

  // Seed stage: small mound + dot
  if (g < 0.12) {
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e6c8';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 3, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Sprout stage
  if (g < 0.32) {
    ctx.strokeStyle = crop.leafColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + sway, baseY - 12, cx + sway, baseY - 20);
    ctx.stroke();
    drawLeaves(ctx, cx + sway, baseY - 20, 8, crop.leafColor, 2);
    return;
  }

  const h = 26 + g * 30;
  ctx.strokeStyle = '#4e7d3f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway * 1.4, baseY - h);
  ctx.stroke();
  drawLeaves(ctx, cx + sway * 0.6, baseY - h * 0.55, 10 + g * 8, crop.leafColor, 4);
  drawLeaves(ctx, cx + sway * 1.4, baseY - h, 9 + g * 9, crop.leafColor, 5);

  if (g < 0.62) return; // leafy stage, no fruit yet

  const topX = cx + sway * 1.4;
  const topY = baseY - h;
  if (crop.id === 'radish') {
    // White-red root shoulder peeking from soil
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.accentColor;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 8, 11, 5, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'lettuce') {
    drawLeaves(ctx, cx, baseY - 14, 20, crop.fruitColor, 7);
    drawLeaves(ctx, cx, baseY - 16, 13, '#dff2c4', 5);
  } else if (crop.id === 'marigold') {
    for (const [ox, oy] of [[-12, -8], [10, -14], [0, -2]]) {
      ctx.fillStyle = crop.fruitColor;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(topX + ox + Math.cos(a) * 6, topY + oy + Math.sin(a) * 6, 6, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.accentColor;
      ctx.beginPath();
      ctx.arc(topX + ox, topY + oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'tomato') {
    for (const [ox, oy] of [[-14, 6], [13, 2], [0, 12]]) {
      ctx.fillStyle = g >= 1 ? crop.fruitColor : '#e8a13c';
      ctx.beginPath();
      ctx.arc(topX + ox, topY + oy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.beginPath();
      ctx.arc(topX + ox - 3, topY + oy - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'pumpkin') {
    const r = 12 + g * 10;
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.ellipse(cx + 16, baseY - r * 0.6, r, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.accentColor;
    ctx.lineWidth = 2;
    for (const f of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.ellipse(cx + 16 + f * r * 0.7, baseY - r * 0.6, r * 0.3, r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#5d7a3a';
    ctx.fillRect(cx + 13, baseY - r * 1.45, 6, 8);
  }

  if (g >= 1) {
    ctx.fillStyle = '#ffd95e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ ripe', cx, rect.y + 16);
  }
}

function drawGardener(ctx, state) {
  const idx = state.cursor.row * COLS + state.cursor.col;
  const r = plotRect(idx);
  const gx = r.x + r.w - 14;
  const gy = r.y + r.h - 6;
  const bob = Math.sin(performance.now() / 280) * 1.5;
  ctx.save();
  ctx.translate(gx, gy + bob);
  // legs + boots
  ctx.fillStyle = '#5d6e8a';
  ctx.fillRect(-7, -22, 6, 18);
  ctx.fillRect(2, -22, 6, 18);
  ctx.fillStyle = '#3b3126';
  ctx.fillRect(-9, -5, 9, 5);
  ctx.fillRect(1, -5, 9, 5);
  // body / shirt
  ctx.fillStyle = '#c46a3d';
  roundRect(ctx, -10, -46, 20, 26, 6);
  ctx.fill();
  // head + hat
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(0, -56, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(0, -62, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-7, -70, 14, 8);
  // arm + watering can (always visible, tilted when Water tool active)
  const tilt = state.tool === 'water' ? -0.5 : -0.08;
  ctx.strokeStyle = '#f2c79b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(8, -40);
  ctx.lineTo(20, -30);
  ctx.stroke();
  ctx.save();
  ctx.translate(26, -26);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7d9db5';
  roundRect(ctx, -9, -9, 18, 16, 3);
  ctx.fill();
  ctx.fillStyle = '#5d7f99';
  ctx.beginPath();
  ctx.moveTo(9, -4);
  ctx.lineTo(22, -10);
  ctx.lineTo(23, -4);
  ctx.lineTo(9, 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(23, -7, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d7f99';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-2, -10, 7, Math.PI, Math.PI * 2);
  ctx.stroke();
  if (state.tool === 'water' && state.canLevel > 0) {
    ctx.strokeStyle = 'rgba(92,168,220,.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, -5);
    ctx.lineTo(30, 6);
    ctx.moveTo(22, -4);
    ctx.lineTo(24, 8);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

export function drawGarden(ctx, state, time) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.fillStyle = '#cbb98d';
  ctx.fillRect(0, 0, w, h);
  drawSky(ctx, w, state, time);
  drawWell(ctx);

  // Day / weather banner
  ctx.fillStyle = 'rgba(255,250,240,.92)';
  roundRect(ctx, 46, 146 - 108, 330, 30, 9);
  ctx.fill();
  ctx.fillStyle = '#3b3126';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const wx = WEATHERS[state.weather];
  ctx.fillText(`Day ${Math.min(state.day, 28)} · ${wx.icon} ${wx.label}`, 60, 59);

  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    const r = plotRect(i);
    // wooden frame
    ctx.fillStyle = '#a67c52';
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
    ctx.fill();
    ctx.fillStyle = soilColor(plot.moisture);
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    // furrows
    ctx.strokeStyle = 'rgba(0,0,0,.16)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      const fy = r.y + (r.h / 4) * f;
      ctx.beginPath();
      ctx.moveTo(r.x + 8, fy);
      ctx.lineTo(r.x + r.w - 8, fy);
      ctx.stroke();
    }
    // moisture sheen when wet
    if (plot.moisture > 62) {
      ctx.fillStyle = 'rgba(120,180,230,.22)';
      roundRect(ctx, r.x + 6, r.y + r.h - 22, r.w - 12, 12, 6);
      ctx.fill();
    }
    drawPlant(ctx, plot, r, time);
    // growth bar
    if (plot.cropId && !plot.wilted) {
      ctx.fillStyle = 'rgba(255,250,240,.85)';
      roundRect(ctx, r.x + 8, r.y + r.h - 12, r.w - 16, 6, 3);
      ctx.fill();
      ctx.fillStyle = plot.growth >= 1 ? '#d9a441' : '#7fa36a';
      roundRect(ctx, r.x + 8, r.y + r.h - 12, (r.w - 16) * plot.growth, 6, 3);
      ctx.fill();
    }
  }

  // cursor
  const cursorIdx = state.cursor.row * COLS + state.cursor.col;
  const cr = plotRect(cursorIdx);
  ctx.strokeStyle = '#fff7e8';
  ctx.lineWidth = 4;
  roundRect(ctx, cr.x - 5, cr.y - 5, cr.w + 10, cr.h + 10, 12);
  ctx.stroke();
  ctx.strokeStyle = '#c46a3d';
  ctx.lineWidth = 2;
  roundRect(ctx, cr.x - 5, cr.y - 5, cr.w + 10, cr.h + 10, 12);
  ctx.stroke();

  drawGardener(ctx, state);
}
