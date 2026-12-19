const sweepMs = 3300;
const soloMs = 460;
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

// Interpolate random values across the grid so neighbors tend to open
// together. There is no shared perimeter or direction of travel.
function noise(x, y, seed) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = smooth(x - i);
  const v = smooth(y - j);
  function sample(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7 + seed) * 43758.5453;
    return n - Math.floor(n);
  }
  const top = sample(i, j) * (1 - u) + sample(i + 1, j) * u;
  const bottom = sample(i, j + 1) * (1 - u) + sample(i + 1, j + 1) * u;
  return top * (1 - v) + bottom * v;
}

const growMs = 185;
const fadeMs = 160;

function lattice(canvas, link, width, height, seed) {
  const rect = link.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const scale = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1300000 / (width * height)));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const cells = [];
  const mask = document.createElement('canvas');
  mask.width = canvas.width;
  mask.height = canvas.height;
  const ink = mask.getContext('2d');
  ink.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
  const unit = Math.max(8, Math.hypot(width, height) / 120);
  const dx = unit * 1.5;
  const dy = unit * Math.sqrt(3);
  for (let i = -Math.ceil(cx / dx); i <= (width - cx) / dx + 1; i++) {
    for (let j = -Math.ceil(cy / dy) - 1; j <= (height - cy) / dy + 1; j++) {
      const x = i * dx;
      const y = (j + (i & 1) / 2) * dy;
      const distance = Math.hypot(x, y) / unit;
      if (!distance) continue;
      const patch = noise(x / (unit * 13), y / (unit * 13), seed);
      const detail = noise(x / (unit * 5), y / (unit * 5), seed + 17);
      const jitter = noise(i, j, seed + 39);
      // Give the button a short head start. Distant clusters open independently.
      const rank = .62 * patch + .29 * detail + .09 * jitter
        - .95 * Math.exp(-distance / 4);
      cells.push({ x, y, rank });
    }
  }
  cells.sort((a, b) => a.rank - b.rank);
  cells.forEach((cell, i) => {
    cell.at = Math.sqrt(i / (cells.length - 1)) * (sweepMs - growMs - fadeMs);
  });
  return { width, height, cx, cy, scale, cells, unit, mask, ink, stamped: 0, first: 0 };
}

// Bake the portfolio hero crop and shading once per viewport size.
function backdrop(photo, logo, canvas, grid) {
  const buffer = document.createElement('canvas');
  const w = buffer.width = canvas.width;
  const h = buffer.height = canvas.height;
  const ctx = buffer.getContext('2d');
  const mobile = grid.width < 1024;
  const width = mobile ? w : Math.min(.72 * w, 900 * grid.scale);
  const left = w - width;
  const ratio = Math.max(width / photo.naturalWidth, h / photo.naturalHeight);
  const iw = photo.naturalWidth * ratio;
  const ih = photo.naturalHeight * ratio;
  if (mobile) {
    ctx.fillStyle = '#0c0e14';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.save();
  ctx.translate(left, 0);
  ctx.beginPath();
  ctx.rect(0, 0, width, h);
  ctx.clip();
  ctx.globalAlpha = mobile ? .7 : 1;
  ctx.drawImage(photo, (width - iw) / 2, mobile ? (h - ih) / 2 : 0, iw, ih);
  ctx.globalAlpha = 1;
  ctx.scale(width, h);
  const shade = ctx.createRadialGradient(.5, .5, 0, .5, .5, Math.SQRT1_2);
  shade.addColorStop(mobile ? .24 : .4, 'rgba(12,14,20,0)');
  if (mobile) shade.addColorStop(.55, 'rgba(12,14,20,.45)');
  shade.addColorStop(1, 'rgba(12,14,20,.95)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1, 1);
  const fade = mobile ? ctx.createLinearGradient(0, 1, 0, .55)
    : ctx.createLinearGradient(0, 0, .3, 0);
  fade.addColorStop(0, '#0c0e14');
  fade.addColorStop(1, 'rgba(12,14,20,0)');
  if (!mobile) ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 1, 1);
  ctx.restore();
  if (!mobile && logo) {
    // Match the portfolio watermark and feather the square JPEG into the hero.
    const size = Math.max(.68 * w, 700 * grid.scale);
    const x = -.18 * w;
    const y = (h - size) / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.globalAlpha = .3;
    ctx.filter = 'grayscale(1) blur(1px)';
    ctx.drawImage(logo, x, y, size, size);
    ctx.restore();
    const horizontal = ctx.createLinearGradient(x + .79 * size, 0, x + size, 0);
    horizontal.addColorStop(0, 'rgba(12,14,20,0)');
    horizontal.addColorStop(1, '#0c0e14');
    ctx.fillStyle = horizontal;
    ctx.fillRect(0, 0, left, h);
    const vertical = ctx.createLinearGradient(0, y, 0, y + size);
    vertical.addColorStop(0, '#0c0e14');
    vertical.addColorStop(.2, 'rgba(12,14,20,0)');
    vertical.addColorStop(.8, 'rgba(12,14,20,0)');
    vertical.addColorStop(1, '#0c0e14');
    ctx.fillStyle = vertical;
    ctx.fillRect(0, 0, left, h);
  }
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#0c0e14';
  ctx.fillRect(0, 0, w, h);
  return buffer;
}

function paint(ctx, grid, hexagon, elapsed, time) {
  const { width, height, cx, cy, unit, cells, scale } = grid;
  ctx.setTransform(scale, 0, 0, scale, cx * scale, cy * scale);
  ctx.clearRect(-cx - 1, -cy - 1, width + 2, height + 2);
  const sweep = Math.max(0, elapsed - soloMs);
  const progress = clamp(sweep / sweepMs);
  const opening = 14 * smooth(elapsed / soloMs);
  if (sweep < fadeMs) {
    const size = 31 * smooth(time / 240);
    ctx.drawImage(hexagon, -size / 2, -size / 2, size, size);
  }
  if (!grid.photo) return 0;
  if (progress === 1) {
    ctx.resetTransform();
    ctx.drawImage(grid.photo, 0, 0);
    return 1;
  }

  // Stamp each finished tile once. A slight overlap prevents hairline seams.
  const size = unit * 2.15 + 1 / scale;
  if (!grid.stamped) {
    grid.ink.clearRect(-20, -20, 40, 40);
    const radius = Math.max(opening, size / 2 * smooth(sweep / growMs));
    grid.ink.drawImage(hexagon, -radius, -radius, radius * 2, radius * 2);
  }
  while (grid.stamped < cells.length && cells[grid.stamped].at + growMs <= sweep) {
    const cell = cells[grid.stamped++];
    grid.ink.drawImage(hexagon, cell.x - size / 2, cell.y - size / 2, size, size);
  }
  ctx.save();
  ctx.resetTransform();
  ctx.drawImage(grid.mask, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(grid.photo, 0, 0);
  ctx.restore();

  // Only moving tiles need individual draw calls.
  while (grid.first < cells.length && cells[grid.first].at + growMs + fadeMs <= sweep) grid.first++;
  for (let i = grid.first; i < cells.length; i++) {
    const cell = cells[i];
    const age = sweep - cell.at;
    if (age <= 0) break;
    const side = size * smooth(age / growMs);
    ctx.globalAlpha = 1 - smooth((age - growMs) / fadeMs);
    ctx.drawImage(hexagon, cell.x - side / 2, cell.y - side / 2, side, side);
  }
  ctx.globalAlpha = 1;
  return progress;
}

export function preloadPortfolio(url) {
  const layer = document.createElement('div');
  layer.className = 'portfolio-reveal';
  const photo = new Image();
  photo.alt = '';
  photo.src = '/portrait-mono.jpg';

  // Warm the document without running a second page's scripts during the sweep.
  const hint = document.createElement('link');
  hint.rel = 'prefetch';
  hint.as = 'document';
  hint.href = url;
  document.head.append(hint);
  const page = { layer, photo, ready: false };
  if (matchMedia('(min-width: 1024px)').matches) {
    const logo = new Image();
    logo.src = '/sbm-logo.jpg';
    // Optional asset. Never hold up navigation if the watermark is unavailable.
    logo.decode().then(() => { page.logo = logo; }, () => {});
  }
  photo.decode().then(() => { page.ready = true; }, () => { page.failed = true; });
  page.dispose = () => {
    clearTimeout(page.expiry);
    hint.remove();
    layer.remove();
  };
  return page;
}

export function startReveal(link, page, unlock) {
  const { layer, photo } = page;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.requestAnimationFrame) {
    page.dispose();
    return null;
  }
  const hexagon = blackHexagon();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const start = performance.now();
  const seed = Math.random() * 1000;
  let grid;
  let elapsed = 0;
  let previous = 0;
  let dirty = true;
  const resize = () => { dirty = true; };
  let animation;
  let guard;
  let leaving = false;
  const message = document.createElement('span');
  message.textContent = 'Opening portfolio';
  canvas.setAttribute('aria-hidden', 'true');
  layer.setAttribute('role', 'status');
  layer.classList.add('running');
  layer.append(canvas, message);
  document.body.append(layer);
  link.setAttribute('aria-busy', 'true');

  function cleanup() {
    cancelAnimationFrame(animation);
    clearTimeout(guard);
    window.removeEventListener('resize', resize);
    document.removeEventListener('keydown', skip);
    motion.removeEventListener?.('change', direct);
    page.dispose();
    link.removeAttribute('aria-busy');
    unlock();
  }

  function direct() {
    if (leaving) return;
    leaving = true;
    cancelAnimationFrame(animation);
    clearTimeout(guard);
    // A pending navigation can outlast any timer. Keep an opaque frame even
    // if the browser drops the canvas backing store during the handoff.
    layer.style.backgroundColor = '#0c0e14';
    if (grid?.photo) {
      ctx.resetTransform();
      ctx.drawImage(grid.photo, 0, 0);
    } else {
      canvas.remove();
    }
    guard = setTimeout(() => {
      const cancel = document.createElement('button');
      cancel.className = 'cancel-visit';
      cancel.textContent = 'Return to profile';
      cancel.onclick = () => {
        window.stop();
        cleanup();
        link.focus({ preventScroll: true });
      };
      layer.append(cancel);
    }, 6500);
    try {
      window.location.assign(link.href);
    } catch {
      cleanup();
    }
  }

  function skip(event) {
    if (event.key === 'Escape') direct();
  }

  function render(now) {
    if (dirty) {
      grid = lattice(canvas, link, layer.clientWidth, layer.clientHeight, seed);
      dirty = false;
    }
    const time = now - start;
    if (page.failed || (!page.ready && time > 1200)) return direct();
    if (page.ready) {
      if (!grid.photo || (page.logo && !grid.logo && elapsed < soloMs)) {
        grid.logo = page.logo;
        grid.photo = backdrop(photo, grid.logo, canvas, grid);
      }
      // Limit jumps after a dropped frame while keeping timing refresh-rate independent.
      elapsed += previous ? Math.min(40, now - previous) : 1;
      previous = now;
    }
    const progress = paint(ctx, grid, hexagon, elapsed, time);
    if (progress >= 1) {
      // Let the completed image paint before starting a cached navigation.
      animation = requestAnimationFrame(direct);
    } else {
      animation = requestAnimationFrame(tick);
    }
  }

  function tick(now) {
    try { render(now); } catch { direct(); }
  }

  window.addEventListener('resize', resize);
  motion.addEventListener?.('change', direct);
  document.addEventListener('keydown', skip);
  animation = requestAnimationFrame(tick);
  // A failed preview or paused animation must never block real navigation.
  guard = setTimeout(direct, 9200);
  return cleanup;
}
