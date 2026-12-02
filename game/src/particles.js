// Sunroot Garden — particles and floating text.
// One clear job: the little bursts that make an action feel answered —
// harvest sparkles, water droplets, floating "+12" coin text — plus the
// ambient bees that drift over the beds. Visual only, never game state.

export function makeParticles() {
  return { list: [], texts: [] };
}

export function burst(particles, x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 40 + Math.random() * 90;
    particles.list.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 60,
      life: 0.6 + Math.random() * 0.4,
      age: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function droplets(particles, x, y, n = 10) {
  for (let i = 0; i < n; i++) {
    particles.list.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y - Math.random() * 30,
      vx: (Math.random() - 0.5) * 20,
      vy: 60 + Math.random() * 60,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
      color: '#7ec8f0',
      size: 2 + Math.random() * 2,
    });
  }
}

export function floatText(particles, x, y, text, color = '#ffd94d') {
  particles.texts.push({ x, y, text, color, age: 0, life: 1.1 });
}

export function stepParticles(particles, dt) {
  for (const p of particles.list) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 220 * dt;
  }
  particles.list = particles.list.filter((p) => p.age < p.life);
  for (const t of particles.texts) t.age += dt;
  particles.texts = particles.texts.filter((t) => t.age < t.life);
}

export function drawParticles(ctx, particles) {
  for (const p of particles.list) {
    const a = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  for (const t of particles.texts) {
    const a = 1 - t.age / t.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = t.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 3;
    const y = t.y - t.age * 40;
    ctx.strokeText(t.text, t.x, y);
    ctx.fillText(t.text, t.x, y);
  }
  ctx.globalAlpha = 1;
}

// Bees drifting over the beds, purely decorative.
export function drawBees(ctx, t) {
  for (let i = 0; i < 3; i++) {
    const bx = 300 + i * 320 + Math.sin(t / 1300 + i * 2.4) * 60;
    const by = 140 + (i % 2) * 160 + Math.cos(t / 900 + i) * 20;
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(bx, by, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b2b2b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx - 1, by - 3);
    ctx.lineTo(bx - 1, by + 3);
    ctx.moveTo(bx + 2, by - 3);
    ctx.lineTo(bx + 2, by + 3);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(bx, by - 5, 3, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
