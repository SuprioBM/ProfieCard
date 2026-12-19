const sweepMs = 3300;
const soloMs = 620;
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

// A spatially varying arrival time lets neighboring groups advance together.
// The offsets taper at the button, so the first cell is always its center.
function arrival(x, y, unit) {
  const u = x / unit;
  const v = y / unit;
  const distance = Math.hypot(u, v);
  const warp = 8 * Math.sin(u / 8 + v / 16)
    + 6 * Math.sin(v / 6 - u / 10)
    + 3 * Math.cos(u / 3 + v / 4)
    + 1.8 * Math.sin(u * .9 - v * .5);
  const diagonal = Math.abs(u * .8 + v * .6) + Math.abs(v * .8 - u * .6);
  return Math.max(distance * .42, diagonal * .78 + warp * smooth(distance / 23));
}

function lattice(canvas, link, width, height) {
  // CSS clipping and the canvas use the same viewport coordinates.
  const rect = link.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000 / (width * height)));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const columns = [];
  let limit = 0;
  const unit = Math.max(7, Math.hypot(width, height) / 140);
  const dx = unit * 1.5;
  const dy = unit * Math.sqrt(3);
  const left = Math.ceil(cx / dx) + 1;
  const top = Math.ceil(cy / dy) + 1;
  for (let i = -left; i <= (width - cx) / dx + 1; i++) {
    const column = [];
    for (let j = -top; j <= (height - cy) / dy + 1; j++) {
      const x = i * dx;
      const y = (j + (i & 1) / 2) * dy;
      const at = arrival(x, y, unit);
      limit = Math.max(limit, at);
      column.push({ x, y, at });
    }
    columns.push(column);
  }
  return { width, height, cx, cy, scale, columns, dx, dy, unit, limit: limit + 6 };
}

// Combine consecutive revealed cells into a single vertical strip per run.
// One CSS path reveals the actual live page, even in disconnected clusters.
function paint(ctx, grid, hexagon, front, elapsed) {
  const { width, height, cx, cy, unit, columns, scale, dx, dy } = grid;
  ctx.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
  ctx.clearRect(-cx - 1, -cy - 1, width + 2, height + 2);
  // Reveal the nearest six neighbors first, then the larger clusters.
  const reach = elapsed / 78;
  let path = '';
  for (const column of columns) {
    let first = -1;
    for (let j = 0; j < column.length; j++) {
      const { x, y, at } = column[j];
      if (at <= front) {
        if (first < 0) first = j;
        if (j === column.length - 1 || column[j + 1].at > front) {
          const left = Math.floor(cx + x - dx / 2);
          const top = Math.floor(cy + column[first].y - dy / 2);
          const right = Math.ceil(cx + x + dx / 2);
          const bottom = Math.ceil(cy + y + dy / 2);
          path += 'M' + left + ' ' + top + 'H' + right + 'V' + bottom + 'H' + left + 'Z';
          first = -1;
        }
      }
      const delta = Math.abs(at - front);
      if (delta >= 6 || !at) continue;
      const strength = smooth((reach - Math.hypot(x, y) / unit + 1.74) / 3);
      const size = unit * 2.08 * strength * smooth((6 - delta) / 4);
      if (size >= 1) ctx.drawImage(hexagon, x - size / 2, y - size / 2, size, size);
    }
  }
  return path;
}

// Cut the same small opening in both the live page mask and the canvas.
// Keep it clear while the surrounding black cells gather around it.
function firstHexagon(ctx, grid, elapsed) {
  const { cx, cy, scale } = grid;
  const radius = 14 * smooth(elapsed / 360);
  ctx.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
  ctx.beginPath();
  let path = '';
  for (let i = 0; i < 6; i++) {
    const x = radius * Math.cos(i * tau / 6);
    const y = radius * Math.sin(i * tau / 6);
    ctx.lineTo(x, y);
    path += (i ? 'L' : 'M') + (cx + x) + ' ' + (cy + y);
  }
  ctx.closePath();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  const outline = 1 - smooth((elapsed - soloMs) / 260);
  if (outline > 0) {
    ctx.strokeStyle = 'rgba(210, 210, 210, ' + (.75 * outline) + ')';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  return path + 'Z';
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
  let revealStart;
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
    if (!revealStart && time > 4500) return direct();
    if (!revealStart && time >= 200 && page.loaded && now - page.loaded >= 500) {
      revealStart = now;
    }
    const elapsed = revealStart ? now - revealStart : 0;
    const sweep = Math.max(0, elapsed - soloMs);
    const progress = sweep / sweepMs;
    let path = '';
    if (!sweep) {
      const { cx, cy, scale, width, height } = grid;
      ctx.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
      ctx.clearRect(-cx - 1, -cy - 1, width + 2, height + 2);
      const size = 30 * smooth(time / 240);
      ctx.drawImage(hexagon, -size / 2, -size / 2, size, size);
    } else {
      path = paint(ctx, grid, hexagon, grid.limit * smooth(progress), sweep);
    }
    if (elapsed > 0) path += firstHexagon(ctx, grid, elapsed);
    if (path) frame.style.clipPath = "path('" + path + "')";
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
  guard = setTimeout(direct, 9200);
  return cleanup;
}
