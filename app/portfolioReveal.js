const sweepMs = 3300;
const tau = Math.PI * 2;
const clamp = n => Math.min(1, Math.max(0, n));
const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));

// Reuse one flat black hexagon across the entire reveal.
function blackHexagon() {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext('2d');
  ctx.translate(32, 32);
  ctx.fillStyle = '#000';
  for (let i = 0; i < 6; i++) {
    const a = i * tau / 6;
    ctx.lineTo(31 * Math.cos(a), 31 * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
  return sprite;
}

function lattice(canvas, link, width, height) {
  // CSS clipping and the canvas use the same viewport coordinates.
  const rect = link.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000 / (width * height)));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const cells = [];
  const unit = Math.max(7, Math.hypot(width, height) / 140);
  const dx = unit * 1.5;
  const dy = unit * Math.sqrt(3);
  const left = Math.ceil(cx / dx) + 1;
  const top = Math.ceil(cy / dy) + 1;
  for (let i = -left; i <= (width - cx) / dx + 1; i++) {
    for (let j = -top; j <= (height - cy) / dy + 1; j++) {
      const x = i * dx;
      const y = (j + (i & 1) / 2) * dy;
      const r = Math.hypot(x, y);
      cells.push({ x, y, r });
    }
  }
  cells.sort((a, b) => a.r - b.r);
  const farthest = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
  return { width, height, cx, cy, scale, cells, unit, limit: farthest + 6 * unit };
}

function paint(ctx, grid, hexagon, radius, time, waiting) {
  const { width, height, cx, cy, unit, cells, scale } = grid;
  ctx.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
  ctx.clearRect(-cx - 1, -cy - 1, width + 2, height + 2);
  const spread = unit * 5;
  const strength = smooth(time / 350);
  for (const cell of cells) {
    if (cell.r < radius - spread) continue;
    if (cell.r > radius + spread) break;
    // Scale each hexagon in place as the circular edge passes through it.
    const distance = waiting ? Math.max(0, cell.r - radius) : Math.abs(cell.r - radius);
    const size = unit * 1.9 * strength * smooth((spread - distance) / (spread - unit));
    if (size < 1) continue;
    ctx.drawImage(hexagon, cell.x - size / 2, cell.y - size / 2, size, size);
  }
}

export function preloadPortfolio(url) {
  const layer = document.createElement('div');
  layer.className = 'portfolio-reveal';
  const frame = document.createElement('iframe');
  frame.title = 'Portfolio preview';
  frame.tabIndex = -1;
  frame.setAttribute('aria-hidden', 'true');
  frame.inert = true;
  const page = { layer, frame, loaded: 0, coordinated: false };
  const origin = new URL(url).origin;
  function ready(event) {
    if (event.source === frame.contentWindow && event.origin === origin &&
        event.data === 'avefold:ready') {
      page.coordinated = true;
      page.loaded = performance.now() - 500;
    }
  }
  window.addEventListener('message', ready);
  frame.onload = () => { if (!page.loaded) page.loaded = performance.now(); };
  frame.src = url;
  layer.append(frame);
  document.body.append(layer);
  page.dispose = () => {
    clearTimeout(page.expiry);
    window.removeEventListener('message', ready);
    frame.onload = null;
    layer.remove();
  };
  return page;
}

export function startReveal(link, page, unlock) {
  const { layer, frame } = page;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.requestAnimationFrame) {
    page.dispose();
    return null;
  }
  const hexagon = blackHexagon();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  let grid;
  let sweepStart;
  let animation;
  let guard;
  let leaving = false;
  const message = document.createElement('span');
  message.textContent = 'Opening portfolio';
  canvas.setAttribute('aria-hidden', 'true');
  layer.setAttribute('role', 'status');
  layer.classList.add('running');
  layer.append(canvas, message);
  link.setAttribute('aria-busy', 'true');

  function cleanup() {
    cancelAnimationFrame(animation);
    clearTimeout(guard);
    document.removeEventListener('keydown', skip);
    motion.removeEventListener('change', direct);
    page.dispose();
    link.removeAttribute('aria-busy');
    unlock();
  }

  function navigate(coordinated) {
    if (leaving) return;
    leaving = true;
    cancelAnimationFrame(animation);
    clearTimeout(guard);
    guard = setTimeout(cleanup, 6500);
    window.location.assign(link.href + (coordinated ? '#avefold' : ''));
  }

  function direct() { navigate(false); }
  function skip(event) {
    if (event.key === 'Escape') direct();
  }

  function render(now) {
    if (!grid || grid.width !== layer.clientWidth || grid.height !== layer.clientHeight) {
      grid = lattice(canvas, link, layer.clientWidth, layer.clientHeight);
    }
    const time = now - start;
    if (!sweepStart && time > 4500) return direct();
    if (!sweepStart && time >= 550 && page.loaded && now - page.loaded >= 500) {
      sweepStart = now;
    }
    const seed = grid.unit * (1.6 + .25 * Math.sin(time * .006)) * smooth(time / 420);
    const progress = sweepStart ? (now - sweepStart) / sweepMs : 0;
    const radius = seed + grid.limit * smooth(progress);
    if (sweepStart) frame.style.clipPath = 'circle(' + radius + 'px at ' + grid.cx + 'px ' + grid.cy + 'px)';
    paint(ctx, grid, hexagon, radius, time, !sweepStart);
    if (progress >= 1) {
      frame.style.clipPath = 'none';
      canvas.remove();
      navigate(page.coordinated);
    } else {
      animation = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    try { render(now); } catch { direct(); }
  }

  motion.addEventListener('change', direct);
  document.addEventListener('keydown', skip);
  animation = requestAnimationFrame(tick);
  // A failed preview or paused animation must never block real navigation.
  guard = setTimeout(direct, 8500);
  return cleanup;
}
