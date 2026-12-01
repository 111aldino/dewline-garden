// Keyboard + mouse input. Translates raw events into structured
// actions that main.js applies to the garden state.

import { COLS, CROPS, ROWS, TOOLS } from './config.js';

export function createInput(canvas, layout, onAction) {
  function plotAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    if (layout.well && x >= layout.well.x && x <= layout.well.x + layout.well.w &&
        y >= layout.well.y && y <= layout.well.y + layout.well.h) {
      return { kind: 'well' };
    }
    const col = Math.floor((x - layout.originX) / (layout.cellW + layout.gap));
    const row = Math.floor((y - layout.originY) / (layout.cellH + layout.gap));
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
    const px = layout.originX + col * (layout.cellW + layout.gap);
    const py = layout.originY + row * (layout.cellH + layout.gap);
    if (x > px + layout.cellW || y > py + layout.cellH) return null;
    return { kind: 'plot', col, row, index: row * COLS + col, x, y };
  }

  canvas.addEventListener('pointermove', (ev) => {
    const hit = plotAt(ev.clientX, ev.clientY);
    if (hit && hit.kind === 'plot') onAction({ type: 'cursor', col: hit.col, row: hit.row });
  });

  canvas.addEventListener('pointerdown', (ev) => {
    const hit = plotAt(ev.clientX, ev.clientY);
    if (!hit) return;
    if (hit.kind === 'well') onAction({ type: 'well' });
    else onAction({ type: 'plot', col: hit.col, row: hit.row, index: hit.index, x: hit.x, y: hit.y });
  });

  window.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
    if (key >= '1' && key <= '4') {
      onAction({ type: 'tool', tool: TOOLS[Number(key) - 1] });
    } else if (key === 'q' || key === 'e' || key === 'tab') {
      ev.preventDefault();
      onAction({ type: 'cycle-seed', dir: key === 'q' ? -1 : 1 });
    } else if (key === 'arrowup' || key === 'w') onAction({ type: 'move', dc: 0, dr: -1 });
    else if (key === 'arrowdown' || key === 's') onAction({ type: 'move', dc: 0, dr: 1 });
    else if (key === 'arrowleft' || key === 'a') onAction({ type: 'move', dc: -1, dr: 0 });
    else if (key === 'arrowright' || key === 'd') onAction({ type: 'move', dc: 1, dr: 0 });
    else if (key === ' ' || key === 'enter') onAction({ type: 'use-cursor' });
    else if (key === 'n') onAction({ type: 'end-day' });
    else if (key === 'm') onAction({ type: 'mute' });
  });

  return { plotAt, cropCount: CROPS.length };
}
