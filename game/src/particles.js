// Lightweight canvas juice: water drops, soil puffs, harvest sparkles
// and drifting leaves. Purely cosmetic; never touches game state.

export class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  spawn(x, y, opts) {
    this.particles.push({
      x, y,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      gravity: opts.gravity || 0,
      life: 0,
      ttl: opts.ttl || 0.6,
      size: opts.size || 3,
      color: opts.color || '#ffffff',
      shape: opts.shape || 'circle',
      spin: opts.spin || 0,
      angle: Math.random() * Math.PI * 2,
    });
  }

  waterBurst(x, y) {
    for (let i = 0; i < 16; i++) {
      this.spawn(x + (Math.random() - 0.5) * 44, y - 18 - Math.random() * 14, {
        vx: (Math.random() - 0.5) * 40,
        vy: 90 + Math.random() * 110,
        gravity: 260,
        ttl: 0.45 + Math.random() * 0.3,
        size: 2 + Math.random() * 2.5,
        color: 'rgba(92,168,220,0.9)',
        shape: 'drop',
      });
    }
  }

  soilPuff(x, y) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn(x, y, {
        vx: Math.cos(a) * (24 + Math.random() * 46),
        vy: Math.sin(a) * 22 - 26,
        gravity: 140,
        ttl: 0.4 + Math.random() * 0.35,
        size: 2.5 + Math.random() * 3,
        color: 'rgba(138,103,72,0.85)',
      });
    }
  }

  sparkle(x, y) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.spawn(x, y - 10, {
        vx: Math.cos(a) * (30 + Math.random() * 60),
        vy: Math.sin(a) * 40 - 50,
        gravity: 60,
        ttl: 0.55 + Math.random() * 0.4,
        size: 2 + Math.random() * 3,
        color: i % 3 === 0 ? '#ffd95e' : '#fff3b0',
        shape: 'star',
        spin: (Math.random() - 0.5) * 8,
      });
    }
  }

  leafFall(x, y) {
    this.spawn(x, y, {
      vx: (Math.random() - 0.5) * 30,
      vy: 26 + Math.random() * 22,
      gravity: 10,
      ttl: 1.6,
      size: 5,
      color: '#7fa36a',
      shape: 'leaf',
      spin: (Math.random() - 0.5) * 5,
    });
  }

  update(dt) {
    for (const p of this.particles) {
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.ttl);
  }

  draw(ctx) {
    for (const p of this.particles) {
      const t = 1 - p.life / p.ttl;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, t * 1.4));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.shape === 'drop') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.6, p.size * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'star') {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? p.size * 1.6 : p.size * 0.6;
          const a = (i / 8) * Math.PI * 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'leaf') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.3, p.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
