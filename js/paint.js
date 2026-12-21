// Every garment / product in the store is drawn here on a canvas, from scratch.
// No stock photos, no third-party art. The result is used as a cut-out texture
// on a slightly curved plane, which is what makes the rail read like a real one.

/* ------------------------------------------------------------------ utils */

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  return c;
}

function rgb(hex) {
  if (typeof hex !== 'string') return hex;
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function css(c, a = 1) {
  return `rgba(${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)},${a})`;
}
function mix(a, b, t) {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}
function sh(hex, amt) { // amt -1..1 : darken/lighten
  const c = rgb(hex);
  return amt >= 0 ? mix(c, { r: 255, g: 255, b: 255 }, amt) : mix(c, { r: 0, g: 0, b: 0 }, -amt);
}
function isLight(hex) {
  const c = rgb(hex);
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) > 150;
}

function bodyPath(cx, topY, botY, topW, botW, bulge = 10) {
  const t = topW / 2, b = botW / 2;
  const drop = (botY - topY) * 0.035;
  const p = new Path2D();
  p.moveTo(cx - t, topY + drop);
  p.quadraticCurveTo(cx - t * 0.62, topY - drop * 0.4, cx - t * 0.22, topY - drop * 0.55);
  p.lineTo(cx + t * 0.22, topY - drop * 0.55);
  p.quadraticCurveTo(cx + t * 0.62, topY - drop * 0.4, cx + t, topY + drop);
  p.bezierCurveTo(cx + t + bulge * 0.2, topY + (botY - topY) * 0.45,
                  cx + b + bulge, botY - (botY - topY) * 0.3,
                  cx + b, botY - 6);
  p.quadraticCurveTo(cx + b, botY, cx + b - 10, botY);
  p.lineTo(cx - b + 10, botY);
  p.quadraticCurveTo(cx - b, botY, cx - b, botY - 6);
  p.bezierCurveTo(cx - b - bulge, botY - (botY - topY) * 0.3,
                  cx - t - bulge * 0.2, topY + (botY - topY) * 0.45,
                  cx - t, topY + drop);
  p.closePath();
  return p;
}

function limbPath(x0, y0, x1, y1, w0, w1) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const p = new Path2D();
  p.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2);
  p.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
  p.quadraticCurveTo(x1 + ux * w1 * 0.55, y1 + uy * w1 * 0.55, x1 - nx * w1 / 2, y1 - ny * w1 / 2);
  p.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2);
  p.quadraticCurveTo(x0 - ux * w0 * 0.45, y0 - uy * w0 * 0.45, x0 + nx * w0 / 2, y0 + ny * w0 / 2);
  p.closePath();
  return p;
}

function fillShape(ctx, p, colorIn, opts = {}) {
  const { topLight = 0.16, edge = 0.18, glow = 0.13 } = opts;
  const color = typeof colorIn === 'string' ? rgb(colorIn) : colorIn;
  ctx.save();
  ctx.fillStyle = css(color, 1);
  ctx.fill(p);
  ctx.clip(p);
  const box = opts.box;
  if (box) {
    const g = ctx.createLinearGradient(0, box.y0, 0, box.y1);
    g.addColorStop(0, css(sh(colorIn, topLight), 1));
    g.addColorStop(0.45, css(color, 0));
    g.addColorStop(1, css(sh(colorIn, -0.12), 0.85));
    ctx.fillStyle = g;
    ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);

    const rg = ctx.createRadialGradient(box.x0 + (box.x1 - box.x0) * 0.62, box.y0 + (box.y1 - box.y0) * 0.18, 0,
      box.x0 + (box.x1 - box.x0) * 0.62, box.y0 + (box.y1 - box.y0) * 0.18, (box.x1 - box.x0) * 1.0);
    rg.addColorStop(0, css({ r: 255, g: 255, b: 255 }, glow));
    rg.addColorStop(1, css({ r: 255, g: 255, b: 255 }, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);

    // soft edge darkening
    ctx.filter = `blur(${Math.max(6, (box.x1 - box.x0) * 0.02)}px)`;
    ctx.strokeStyle = css({ r: 0, g: 0, b: 0 }, edge);
    ctx.lineWidth = (box.x1 - box.x0) * 0.035;
    ctx.stroke(p);
    ctx.filter = 'none';
  }
  ctx.restore();
}

function folds(ctx, p, box, color, n = 6, strength = 0.14) {
  ctx.save();
  ctx.clip(p);
  ctx.filter = 'blur(9px)';
  for (let i = 0; i < n; i++) {
    const x = box.x0 + box.x1 * 0 + (box.x0 + (box.x1 - box.x0) * ((i + 0.5) / n)) + (Math.sin(i * 12.9) * (box.x1 - box.x0) * 0.03);
    const w = (box.x1 - box.x0) * (0.012 + 0.02 * Math.abs(Math.sin(i * 3.3)));
    const a = strength * (0.45 + 0.55 * Math.abs(Math.cos(i * 2.1)));
    ctx.fillStyle = css({ r: 0, g: 0, b: 0 }, a * 0.55);
    ctx.fillRect(x - w / 2, box.y0, w, box.y1 - box.y0);
    ctx.fillStyle = css({ r: 255, g: 255, b: 255 }, a * 0.5);
    ctx.fillRect(x + w * 0.9, box.y0, w * 0.8, box.y1 - box.y0);
  }
  ctx.filter = 'none';
  ctx.restore();
}

function noise(ctx, w, h, amount = 0.05) {
  const tile = mk(140, 140);
  const tc = tile.getContext('2d');
  const img = tc.createImageData(140, 140);
  for (let i = 0; i < img.data.length; i += 4) {
    const light = Math.random() > 0.5;
    const v = light ? 255 : 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = Math.random() * 60;
  }
  tc.putImageData(img, 0, 0);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = Math.min(1, amount * 6);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function ribbing(ctx, x, y, w, h, color, vertical = false) {
  ctx.save();
  ctx.fillStyle = css(sh(color, -0.06), 1);
  ctx.fillRect(x, y, w, h);
  const step = vertical ? 5 : 5;
  ctx.strokeStyle = css(sh(color, -0.24), 0.55);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (vertical) {
    for (let i = x; i < x + w; i += step) { ctx.moveTo(i, y); ctx.lineTo(i, y + h); }
  } else {
    for (let i = y; i < y + h; i += step) { ctx.moveTo(x, i); ctx.lineTo(x + w, i); }
  }
  ctx.stroke();
  ctx.strokeStyle = css(sh(color, 0.22), 0.4);
  ctx.beginPath();
  if (vertical) {
    for (let i = x + 2; i < x + w; i += step) { ctx.moveTo(i, y); ctx.lineTo(i, y + h); }
  } else {
    for (let i = y + 2; i < y + h; i += step) { ctx.moveTo(x, i); ctx.lineTo(x + w, i); }
  }
  ctx.stroke();
  ctx.restore();
}

function seam(ctx, x0, y0, x1, y1, color, w = 1.6, a = 0.35) {
  ctx.save();
  ctx.strokeStyle = css(sh(color, -0.45), a);
  ctx.lineWidth = w;
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.restore();
}

function mark(ctx, x, y, size, color, text = 'LOOM') {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = css(color, 0.9);
  ctx.font = `700 ${size}px Inter, Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = `${size * 0.16}px`;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function dropShadow(ctx, p, blur = 22, alpha = 0.16) {
  ctx.save();
  ctx.shadowColor = `rgba(40,32,22,${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = blur * 0.4;
  ctx.fillStyle = 'rgba(0,0,0,1)';
  ctx.globalAlpha = 0.001;
  ctx.fill(p);
  ctx.restore();
}

/* --------------------------------------------------------------- garments */

function drawHangingGarment(ctx, W, H, p) {
  const base = p.hex;
  const accent = p.accent || null;
  const cx = W / 2;
  const shoulderY = H * 0.145;
  const hemY = H * 0.895;
  const topW = W * 0.55;
  const botW = W * 0.51;

  const type = p.type;

  // ---- sleeves (behind the body) ----
  const sleeveTopY = shoulderY + H * 0.035;
  const cuffY = type === 'puffer' ? H * 0.66 : H * 0.635;
  const sOut = type === 'puffer' ? 0.425 : 0.405;
  const sW0 = W * (type === 'puffer' ? 0.175 : 0.155);
  const sW1 = W * (type === 'puffer' ? 0.13 : 0.115);
  const lx0 = cx - topW / 2 + W * 0.035, ly0 = sleeveTopY;
  const lx1 = cx - W * sOut, ly1 = cuffY;
  const rx0 = cx + topW / 2 - W * 0.035, ry0 = sleeveTopY;
  const rx1 = cx + W * sOut, ry1 = cuffY;

  const leftSleeve = limbPath(lx0, ly0, lx1, ly1, sW0, sW1);
  const rightSleeve = limbPath(rx0, ry0, rx1, ry1, sW0, sW1);

  for (const [path, x0, y0, x1, y1, w0] of [
    [leftSleeve, lx0, ly0, lx1, ly1, sW0],
    [rightSleeve, rx0, ry0, rx1, ry1, sW0]
  ]) {
    fillShape(ctx, path, base, {
      box: { x0: Math.min(x0, x1) - w0, y0, x1: Math.max(x0, x1) + w0, y1 }
    });
    // cuff ribbing
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
    const ux = dx / L, uy = dy / L;
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(Math.atan2(uy, ux));
    ribbing(ctx, -sW1 * 0.62, -sW1 * 0.5, sW1 * 0.62, sW1, base, true);
    ctx.restore();
    seam(ctx, x0, y0, x1 - ux * sW1 * 0.6, y1 - uy * sW1 * 0.6, base, 1.4, 0.18);
  }

  // ---- body ----
  const body = bodyPath(cx, shoulderY, hemY, topW, botW, W * 0.012);
  fillShape(ctx, body, base, {
    box: { x0: cx - topW / 2 - 10, y0: shoulderY - 10, x1: cx + topW / 2 + 10, y1: hemY + 6 },
    edge: 0.2
  });
  folds(ctx, body, { x0: cx - botW / 2, y0: shoulderY + H * 0.05, x1: cx + botW / 2, y1: hemY }, base, 7, 0.2);

  // ---- type specific ----
  if (type === 'puffer') {
    // quilted channels across body and sleeves
    ctx.save();
    ctx.clip(body);
    const ch = H * 0.075;
    for (let y = shoulderY + H * 0.06; y < hemY; y += ch) {
      const g = ctx.createLinearGradient(0, y, 0, y + ch);
      g.addColorStop(0, css(sh(base, -0.30), 0.55));
      g.addColorStop(0.18, css(sh(base, 0.22), 0.35));
      g.addColorStop(0.5, css(sh(base, 0.10), 0.12));
      g.addColorStop(0.88, css(sh(base, -0.22), 0.42));
      g.addColorStop(1, css(sh(base, -0.34), 0.6));
      ctx.fillStyle = g;
      ctx.fillRect(cx - topW, y, topW * 2, ch);
    }
    ctx.restore();
    // stand collar
    const collar = new Path2D();
    collar.moveTo(cx - W * 0.135, shoulderY + H * 0.012);
    collar.quadraticCurveTo(cx, shoulderY - H * 0.075, cx + W * 0.135, shoulderY + H * 0.012);
    collar.lineTo(cx + W * 0.115, shoulderY + H * 0.055);
    collar.quadraticCurveTo(cx, shoulderY - H * 0.018, cx - W * 0.115, shoulderY + H * 0.055);
    collar.closePath();
    fillShape(ctx, collar, sh(base, -0.05), { box: { x0: cx - W * 0.16, y0: shoulderY - H * 0.09, x1: cx + W * 0.16, y1: shoulderY + H * 0.07 } });
    // center zip
    ctx.save();
    ctx.strokeStyle = css(sh(base, -0.42), 0.5); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(cx, shoulderY + H * 0.03); ctx.lineTo(cx, hemY); ctx.stroke();
    ctx.restore();
  }

  if (type === 'hoodie') {
    // hood behind shoulders
    const hood = new Path2D();
    hood.moveTo(cx - W * 0.175, shoulderY + H * 0.02);
    hood.bezierCurveTo(cx - W * 0.19, shoulderY - H * 0.115, cx + W * 0.19, shoulderY - H * 0.115, cx + W * 0.175, shoulderY + H * 0.02);
    hood.bezierCurveTo(cx + W * 0.09, shoulderY - H * 0.02, cx - W * 0.09, shoulderY - H * 0.02, cx - W * 0.175, shoulderY + H * 0.02);
    hood.closePath();
    fillShape(ctx, hood, sh(base, -0.03), { box: { x0: cx - W * 0.2, y0: shoulderY - H * 0.13, x1: cx + W * 0.2, y1: shoulderY + H * 0.04 }, edge: 0.24 });
    // hood opening (soft inner shadow, not a hole)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, shoulderY + H * 0.008, W * 0.088, H * 0.036, 0, 0, Math.PI * 2);
    const hg = ctx.createLinearGradient(0, shoulderY - H * 0.03, 0, shoulderY + H * 0.045);
    hg.addColorStop(0, css(sh(base, -0.42), 0.62));
    hg.addColorStop(0.55, css(sh(base, -0.18), 0.45));
    hg.addColorStop(1, css(sh(base, 0.05), 0.25));
    ctx.fillStyle = hg;
    ctx.filter = 'blur(3px)';
    ctx.fill();
    ctx.filter = 'none';
    ctx.strokeStyle = css(sh(base, 0.18), 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    // drawstrings
    ctx.save();
    ctx.strokeStyle = css(sh(base, -0.25), 0.85); ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.055, shoulderY + H * 0.02); ctx.lineTo(cx - W * 0.05, shoulderY + H * 0.16);
    ctx.moveTo(cx + W * 0.055, shoulderY + H * 0.02); ctx.lineTo(cx + W * 0.05, shoulderY + H * 0.16);
    ctx.stroke();
    ctx.restore();
    // kangaroo pocket
    ctx.save();
    ctx.strokeStyle = css(sh(base, -0.30), 0.4); ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.175, hemY - H * 0.20);
    ctx.lineTo(cx - W * 0.155, hemY - H * 0.05);
    ctx.lineTo(cx + W * 0.155, hemY - H * 0.05);
    ctx.lineTo(cx + W * 0.175, hemY - H * 0.20);
    ctx.stroke();
    ctx.restore();
    ribbing(ctx, cx - botW / 2 + 4, hemY - H * 0.052, botW - 8, H * 0.05, base, false);
  }

  if (type === 'crew') {
    // ribbed neck
    ctx.save();
    ctx.strokeStyle = css(sh(base, -0.12), 1);
    ctx.lineWidth = W * 0.045;
    ctx.beginPath();
    ctx.ellipse(cx, shoulderY + H * 0.012, W * 0.088, H * 0.032, 0, Math.PI * 0.05, Math.PI * 0.95, true);
    ctx.stroke();
    ctx.restore();
    ribbing(ctx, cx - botW / 2 + 4, hemY - H * 0.05, botW - 8, H * 0.048, base, false);
    mark(ctx, cx - W * 0.115, shoulderY + H * 0.12, W * 0.045, sh(base, isLight(base) ? -0.35 : 0.35));
  }

  if (type === 'coach') {
    // collar
    const collar = new Path2D();
    collar.moveTo(cx - W * 0.115, shoulderY - H * 0.005);
    collar.lineTo(cx, shoulderY + H * 0.055);
    collar.lineTo(cx + W * 0.115, shoulderY - H * 0.005);
    collar.lineTo(cx + W * 0.095, shoulderY + H * 0.012);
    collar.lineTo(cx, shoulderY + H * 0.085);
    collar.lineTo(cx - W * 0.095, shoulderY + H * 0.012);
    collar.closePath();
    fillShape(ctx, collar, sh(base, -0.06), { box: { x0: cx - W * 0.13, y0: shoulderY - H * 0.02, x1: cx + W * 0.13, y1: shoulderY + H * 0.10 }, edge: 0.26 });
    // placket
    ctx.save();
    ctx.fillStyle = css(sh(base, -0.08), 0.9);
    ctx.fillRect(cx - W * 0.022, shoulderY + H * 0.07, W * 0.044, hemY - shoulderY - H * 0.12);
    ctx.strokeStyle = css(sh(base, -0.4), 0.35); ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.022, shoulderY + H * 0.07); ctx.lineTo(cx - W * 0.022, hemY - H * 0.05);
    ctx.moveTo(cx + W * 0.022, shoulderY + H * 0.07); ctx.lineTo(cx + W * 0.022, hemY - H * 0.05);
    ctx.stroke();
    // snaps
    for (let i = 0; i < 4; i++) {
      const y = shoulderY + H * 0.12 + i * (H * 0.16);
      ctx.fillStyle = css(sh(base, -0.5), 0.75);
      ctx.beginPath(); ctx.arc(cx, y, W * 0.011, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = css(sh(base, 0.35), 0.5);
      ctx.beginPath(); ctx.arc(cx - W * 0.003, y - W * 0.003, W * 0.005, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // chest embroidery
    mark(ctx, cx - W * 0.125, shoulderY + H * 0.135, W * 0.038, sh(base, isLight(base) ? -0.3 : 0.42));
    ribbing(ctx, cx - botW / 2 + 4, hemY - H * 0.055, botW - 8, H * 0.052, base, false);
  }

  if (type === 'shirt') {
    const light = isLight(base);
    // collar
    const c1 = new Path2D();
    c1.moveTo(cx - W * 0.075, shoulderY + H * 0.012);
    c1.lineTo(cx, shoulderY + H * 0.085);
    c1.lineTo(cx - W * 0.115, shoulderY + H * 0.045);
    c1.closePath();
    const c2 = new Path2D();
    c2.moveTo(cx + W * 0.075, shoulderY + H * 0.012);
    c2.lineTo(cx, shoulderY + H * 0.085);
    c2.lineTo(cx + W * 0.115, shoulderY + H * 0.045);
    c2.closePath();
    fillShape(ctx, c1, sh(base, 0.05), { box: { x0: cx - W * 0.13, y0: shoulderY, x1: cx, y1: shoulderY + H * 0.1 }, edge: 0.22 });
    fillShape(ctx, c2, sh(base, -0.02), { box: { x0: cx, y0: shoulderY, x1: cx + W * 0.13, y1: shoulderY + H * 0.1 }, edge: 0.22 });
    // placket + buttons
    ctx.save();
    ctx.fillStyle = css(sh(base, -0.04), 0.85);
    ctx.fillRect(cx - W * 0.028, shoulderY + H * 0.075, W * 0.056, hemY - shoulderY - H * 0.08);
    ctx.strokeStyle = css(sh(base, -0.3), 0.3); ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx - W * 0.028, shoulderY + H * 0.08); ctx.lineTo(cx - W * 0.028, hemY - H * 0.01);
    ctx.moveTo(cx + W * 0.028, shoulderY + H * 0.08); ctx.lineTo(cx + W * 0.028, hemY - H * 0.01);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const y = shoulderY + H * 0.13 + i * (H * 0.125);
      ctx.fillStyle = css(sh(base, light ? -0.55 : 0.25), 0.8);
      ctx.beginPath(); ctx.arc(cx, y, W * 0.009, 0, Math.PI * 2); ctx.fill();
    }
    // chest pocket
    ctx.strokeStyle = css(sh(base, -0.35), 0.3); ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - W * 0.155, shoulderY + H * 0.15, W * 0.075, H * 0.10);
    ctx.restore();
    // cuffs
    for (const [x1, y1] of [[lx1, ly1], [rx1, ry1]]) {
      ctx.save();
      ctx.fillStyle = css(sh(base, -0.05), 0.9);
      ctx.beginPath(); ctx.ellipse(x1, y1, sW1 * 0.5, sW1 * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    if (p.check) {
      ctx.save();
      ctx.clip(body);
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = css(sh(base, -0.45), 0.7);
      ctx.lineWidth = W * 0.012;
      for (let i = -H; i < W + H; i += W * 0.07) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke();
      }
      ctx.strokeStyle = css(sh(base, 0.4), 0.35);
      for (let i = -H; i < W + H; i += W * 0.07) {
        ctx.beginPath(); ctx.moveTo(i, H); ctx.lineTo(i + H, 0); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // global fabric noise on everything drawn so far
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  noise(ctx, W, H, 0.06);
  ctx.restore();
}

/* ------------------------------------------------------------ accessories */

function drawSneaker(ctx, W, H, p) {
  const base = p.hex, accent = p.accent || sh(base, -0.35);
  const light = isLight(base);
  const soleTop = H * 0.745, soleBot = H * 0.92;

  // ---- outsole ----
  const sole = new Path2D();
  sole.moveTo(W * 0.05, soleTop + H * 0.01);
  sole.quadraticCurveTo(W * 0.02, soleBot - H * 0.02, W * 0.09, soleBot);
  sole.lineTo(W * 0.86, soleBot);
  sole.quadraticCurveTo(W * 0.96, soleBot - H * 0.01, W * 0.955, soleTop - H * 0.005);
  sole.lineTo(W * 0.05, soleTop + H * 0.01);
  sole.closePath();
  fillShape(ctx, sole, sh(base, light ? -0.05 : 0.14), {
    box: { x0: W * 0.02, y0: soleTop - H * 0.02, x1: W * 0.98, y1: soleBot }, edge: 0.24
  });

  // midsole band
  ctx.save();
  ctx.strokeStyle = css(sh(base, light ? -0.18 : 0.3), 0.5);
  ctx.lineWidth = H * 0.012;
  ctx.beginPath();
  ctx.moveTo(W * 0.05, soleTop + H * 0.03);
  ctx.quadraticCurveTo(W * 0.5, soleTop + H * 0.05, W * 0.95, soleTop + H * 0.02);
  ctx.stroke();
  ctx.restore();

  // ---- upper ----
  const up = new Path2D();
  up.moveTo(W * 0.06, soleTop + H * 0.005);
  up.bezierCurveTo(W * 0.03, H * 0.52, W * 0.07, H * 0.30, W * 0.19, H * 0.275);
  up.bezierCurveTo(W * 0.25, H * 0.26, W * 0.30, H * 0.30, W * 0.33, H * 0.40);
  up.bezierCurveTo(W * 0.38, H * 0.51, W * 0.52, H * 0.57, W * 0.66, H * 0.625);
  up.bezierCurveTo(W * 0.80, H * 0.675, W * 0.90, H * 0.695, W * 0.945, soleTop);
  up.lineTo(W * 0.06, soleTop + H * 0.005);
  up.closePath();
  fillShape(ctx, up, base, { box: { x0: W * 0.03, y0: H * 0.25, x1: W * 0.96, y1: soleTop + 4 }, edge: 0.2 });
  folds(ctx, up, { x0: W * 0.10, y0: H * 0.34, x1: W * 0.90, y1: soleTop }, base, 4, 0.08);

  // toe cap seam
  ctx.save();
  ctx.strokeStyle = css(sh(base, -0.4), 0.28);
  ctx.lineWidth = H * 0.008;
  ctx.beginPath();
  ctx.moveTo(W * 0.68, H * 0.60);
  ctx.quadraticCurveTo(W * 0.76, H * 0.68, W * 0.78, soleTop);
  ctx.stroke();
  ctx.restore();

  // heel counter
  ctx.save();
  ctx.fillStyle = css(sh(base, light ? -0.16 : 0.2), 0.55);
  ctx.beginPath();
  ctx.moveTo(W * 0.06, soleTop);
  ctx.lineTo(W * 0.055, H * 0.50);
  ctx.quadraticCurveTo(W * 0.055, H * 0.31, W * 0.19, H * 0.285);
  ctx.quadraticCurveTo(W * 0.16, H * 0.42, W * 0.155, soleTop);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // padded collar
  ctx.save();
  ctx.strokeStyle = css(sh(base, light ? -0.25 : 0.35), 0.7);
  ctx.lineWidth = H * 0.022;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(W * 0.07, H * 0.315);
  ctx.quadraticCurveTo(W * 0.17, H * 0.255, W * 0.31, H * 0.315);
  ctx.stroke();
  ctx.restore();

  // tongue
  ctx.save();
  ctx.fillStyle = css(sh(base, light ? -0.12 : 0.22), 0.9);
  ctx.beginPath();
  ctx.moveTo(W * 0.30, H * 0.40);
  ctx.quadraticCurveTo(W * 0.34, H * 0.31, W * 0.42, H * 0.37);
  ctx.quadraticCurveTo(W * 0.40, H * 0.47, W * 0.36, H * 0.50);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // laces
  if (p.laces !== false) {
    ctx.save();
    ctx.strokeStyle = css(light ? sh(base, -0.45) : sh(base, 0.55), 0.9);
    ctx.lineWidth = H * 0.014;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const x = W * (0.365 + i * 0.075);
      const y = H * (0.415 + i * 0.045);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + W * 0.055, y + H * 0.035);
      ctx.stroke();
    }
    ctx.fillStyle = css(sh(base, -0.45), 0.45);
    for (let i = 0; i < 4; i++) {
      const x = W * (0.355 + i * 0.075), y = H * (0.44 + i * 0.045);
      ctx.beginPath(); ctx.arc(x, y, H * 0.007, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // side stripe / accent
  ctx.save();
  ctx.strokeStyle = css(rgb(accent), 0.8);
  ctx.lineWidth = H * 0.022;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(W * 0.16, H * 0.66);
  ctx.quadraticCurveTo(W * 0.42, H * 0.60, W * 0.62, H * 0.665);
  ctx.stroke();
  ctx.restore();

  // heel tab mark
  mark(ctx, W * 0.145, H * 0.40, W * 0.035, sh(base, light ? -0.4 : 0.45));

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  noise(ctx, W, H, 0.05);
  ctx.restore();
}

function drawCap(ctx, W, H, p) {
  const base = p.hex;
  const light = isLight(base);
  const cx = W / 2;
  const crownTop = H * 0.20;
  const crownBot = H * (p.bucket ? 0.60 : 0.64);

  if (p.bucket) {
    // all-round brim
    const brim = new Path2D();
    brim.moveTo(cx - W * 0.48, crownBot + H * 0.09);
    brim.quadraticCurveTo(cx - W * 0.30, crownBot - H * 0.04, cx, crownBot - H * 0.02);
    brim.quadraticCurveTo(cx + W * 0.30, crownBot - H * 0.04, cx + W * 0.48, crownBot + H * 0.09);
    brim.quadraticCurveTo(cx + W * 0.26, crownBot + H * 0.24, cx, crownBot + H * 0.235);
    brim.quadraticCurveTo(cx - W * 0.26, crownBot + H * 0.24, cx - W * 0.48, crownBot + H * 0.09);
    brim.closePath();
    fillShape(ctx, brim, sh(base, -0.14), { box: { x0: cx - W * 0.5, y0: crownBot - H * 0.06, x1: cx + W * 0.5, y1: crownBot + H * 0.26 }, edge: 0.24 });

    const crown = new Path2D();
    crown.moveTo(cx - W * 0.30, crownBot);
    crown.bezierCurveTo(cx - W * 0.30, H * 0.30, cx - W * 0.20, crownTop, cx, crownTop);
    crown.bezierCurveTo(cx + W * 0.20, crownTop, cx + W * 0.30, H * 0.30, cx + W * 0.30, crownBot);
    crown.closePath();
    fillShape(ctx, crown, base, { box: { x0: cx - W * 0.32, y0: crownTop - 8, x1: cx + W * 0.32, y1: crownBot }, edge: 0.2 });
    // horizontal seam bands
    ctx.save();
    ctx.strokeStyle = css(sh(base, -0.35), 0.3);
    ctx.lineWidth = 2;
    for (const f of [0.35, 0.62]) {
      const y = crownTop + (crownBot - crownTop) * f;
      ctx.beginPath();
      ctx.moveTo(cx - W * 0.30 + (f * W * 0.02), y);
      ctx.lineTo(cx + W * 0.30 - (f * W * 0.02), y);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // crown (side-front view)
    const crown = new Path2D();
    crown.moveTo(cx - W * 0.34, crownBot);
    crown.bezierCurveTo(cx - W * 0.36, H * 0.32, cx - W * 0.20, crownTop, cx + W * 0.04, crownTop);
    crown.bezierCurveTo(cx + W * 0.28, crownTop, cx + W * 0.38, H * 0.34, cx + W * 0.38, crownBot);
    crown.closePath();
    fillShape(ctx, crown, base, { box: { x0: cx - W * 0.4, y0: crownTop - 8, x1: cx + W * 0.4, y1: crownBot }, edge: 0.2 });

    // panel seams
    ctx.save();
    ctx.strokeStyle = css(sh(base, -0.35), 0.28);
    ctx.lineWidth = 2;
    for (const dx of [-0.18, 0.02, 0.22]) {
      ctx.beginPath();
      ctx.moveTo(cx + W * dx, crownBot - 2);
      ctx.quadraticCurveTo(cx + W * dx * 1.1, H * 0.34, cx + W * 0.04, crownTop + 4);
      ctx.stroke();
    }
    ctx.restore();

    // brim (to the right)
    const brim = new Path2D();
    brim.moveTo(cx - W * 0.02, crownBot - H * 0.015);
    brim.quadraticCurveTo(cx + W * 0.28, crownBot - H * 0.055, cx + W * 0.50, crownBot + H * 0.045);
    brim.quadraticCurveTo(cx + W * 0.30, crownBot + H * 0.105, cx - W * 0.02, crownBot + H * 0.055);
    brim.closePath();
    fillShape(ctx, brim, sh(base, -0.12), { box: { x0: cx - W * 0.05, y0: crownBot - H * 0.07, x1: cx + W * 0.52, y1: crownBot + H * 0.12 }, edge: 0.26 });

    // button
    ctx.save();
    ctx.fillStyle = css(sh(base, -0.15), 0.95);
    ctx.beginPath(); ctx.arc(cx + W * 0.04, crownTop + H * 0.012, W * 0.018, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // eyelets
    ctx.save();
    ctx.fillStyle = css(sh(base, -0.4), 0.4);
    for (const dx of [-0.14, 0.22]) {
      ctx.beginPath(); ctx.arc(cx + W * dx, H * 0.36, W * 0.008, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  mark(ctx, cx - W * 0.02, H * (p.bucket ? 0.44 : 0.45), W * 0.075, sh(base, light ? -0.42 : 0.5));

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  noise(ctx, W, H, 0.06);
  ctx.restore();
}

function drawTote(ctx, W, H, p) {
  const base = p.hex;
  const cx = W / 2;
  const bodyTop = H * (p.small ? 0.34 : 0.36);
  const bodyBot = H * 0.94;
  const bw = W * (p.small ? 0.62 : 0.78);

  // handles
  ctx.save();
  ctx.strokeStyle = css(sh(base, -0.16), 1);
  ctx.lineWidth = W * 0.035;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + s * bw * 0.26, bodyTop + H * 0.02);
    ctx.quadraticCurveTo(cx + s * bw * 0.26, H * 0.06, cx + s * bw * 0.05, H * 0.06);
    ctx.stroke();
  }
  ctx.restore();

  const body = new Path2D();
  body.moveTo(cx - bw / 2, bodyTop + H * 0.02);
  body.lineTo(cx + bw / 2, bodyTop + H * 0.02);
  body.lineTo(cx + bw / 2 - W * 0.01, bodyBot - H * 0.02);
  body.quadraticCurveTo(cx + bw / 2 - W * 0.01, bodyBot, cx + bw / 2 - W * 0.04, bodyBot);
  body.lineTo(cx - bw / 2 + W * 0.04, bodyBot);
  body.quadraticCurveTo(cx - bw / 2 + W * 0.01, bodyBot, cx - bw / 2 + W * 0.01, bodyBot - H * 0.02);
  body.closePath();
  fillShape(ctx, body, base, { box: { x0: cx - bw / 2 - 4, y0: bodyTop, x1: cx + bw / 2 + 4, y1: bodyBot }, edge: 0.2 });
  folds(ctx, body, { x0: cx - bw / 2 + 10, y0: bodyTop + H * 0.06, x1: cx + bw / 2 - 10, y1: bodyBot - H * 0.02 }, base, 5, 0.12);

  // top hem
  ribbing(ctx, cx - bw / 2, bodyTop + H * 0.02, bw, H * 0.035, base, true);
  // small label
  mark(ctx, cx, bodyTop + H * 0.16, W * 0.07, sh(base, isLight(base) ? -0.45 : 0.45));

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  noise(ctx, W, H, 0.07);
  ctx.restore();
}

function drawDuffel(ctx, W, H, p) {
  const base = p.hex;
  const cx = W / 2;
  const top = H * 0.34, bot = H * 0.88;
  const bw = W * 0.86;

  // strap
  ctx.save();
  ctx.strokeStyle = css(sh(base, -0.25), 1);
  ctx.lineWidth = W * 0.022;
  ctx.beginPath();
  ctx.moveTo(cx - bw * 0.3, top + H * 0.02);
  ctx.quadraticCurveTo(cx, H * 0.10, cx + bw * 0.3, top + H * 0.02);
  ctx.stroke();
  ctx.restore();

  const body = new Path2D();
  body.moveTo(cx - bw / 2, top + H * 0.10);
  body.quadraticCurveTo(cx - bw / 2, top - H * 0.02, cx - bw / 2 + W * 0.06, top - H * 0.01);
  body.quadraticCurveTo(cx, top - H * 0.06, cx + bw / 2 - W * 0.06, top - H * 0.01);
  body.quadraticCurveTo(cx + bw / 2, top - H * 0.02, cx + bw / 2, top + H * 0.10);
  body.lineTo(cx + bw / 2, bot - H * 0.06);
  body.quadraticCurveTo(cx + bw / 2, bot, cx + bw / 2 - W * 0.05, bot);
  body.lineTo(cx - bw / 2 + W * 0.05, bot);
  body.quadraticCurveTo(cx - bw / 2, bot, cx - bw / 2, bot - H * 0.06);
  body.closePath();
  fillShape(ctx, body, base, { box: { x0: cx - bw / 2 - 4, y0: top - H * 0.08, x1: cx + bw / 2 + 4, y1: bot }, edge: 0.2 });
  folds(ctx, body, { x0: cx - bw / 2 + 12, y0: top + H * 0.06, x1: cx + bw / 2 - 12, y1: bot - H * 0.02 }, base, 6, 0.1);

  // zip line
  ctx.save();
  ctx.strokeStyle = css(sh(base, 0.35), 0.55);
  ctx.lineWidth = H * 0.02;
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2 + W * 0.06, top + H * 0.005);
  ctx.quadraticCurveTo(cx, top - H * 0.045, cx + bw / 2 - W * 0.06, top + H * 0.005);
  ctx.stroke();
  ctx.restore();

  mark(ctx, cx, bot - H * 0.18, W * 0.055, sh(base, isLight(base) ? -0.45 : 0.5));

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  noise(ctx, W, H, 0.05);
  ctx.restore();
}

/* --------------------------------------------------------------- dispatch */

const PAINTERS = {
  coach: drawHangingGarment,
  hoodie: drawHangingGarment,
  puffer: drawHangingGarment,
  crew: drawHangingGarment,
  shirt: drawHangingGarment,
  sneaker: drawSneaker,
  cap: drawCap,
  tote: drawTote,
  duffel: drawDuffel
};

export function paintProduct(p, height = 1000) {
  const H = height;
  const W = Math.round(H * p.aspect);

  const prod = mk(W, H);
  const pctx = prod.getContext('2d');
  (PAINTERS[p.type] || drawHangingGarment)(pctx, W, H, p);

  // a soft baked drop shadow, so the cut-out sits on the wall like a photograph
  const shadow = mk(W, H);
  const sctx = shadow.getContext('2d');
  sctx.filter = `blur(${Math.round(W * 0.022)}px)`;
  sctx.drawImage(prod, 0, 0);
  sctx.filter = 'none';
  sctx.globalCompositeOperation = 'source-in';
  sctx.fillStyle = 'rgba(58,46,32,0.34)';
  sctx.fillRect(0, 0, W, H);

  const canvas = mk(W, H);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(shadow, -W * 0.014, H * 0.016);
  ctx.drawImage(prod, 0, 0);
  return canvas;
}

export function thumbOf(canvas, w = 220) {
  const scale = w / canvas.width;
  const t = mk(w, canvas.height * scale);
  t.getContext('2d').drawImage(canvas, 0, 0, t.width, t.height);
  return t.toDataURL('image/png');
}

/* ------------------------------------------------------------- wall brand */

export function wallBrand(w = 1400, h = 420) {
  const c = mk(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(24,24,26,0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${h * 0.52}px Inter, Helvetica, Arial, sans-serif`;
  ctx.letterSpacing = `${h * 0.10}px`;
  ctx.fillText('LOOM', w / 2, h * 0.44);
  // small woven mark under the wordmark
  ctx.strokeStyle = 'rgba(24,24,26,0.55)';
  ctx.lineWidth = h * 0.012;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(w / 2 - h * 0.11 + i * h * 0.04, h * 0.80);
    ctx.lineTo(w / 2 + h * 0.11 - i * h * 0.04, h * 0.80);
    ctx.stroke();
  }
  return c;
}
