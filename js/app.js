import * as THREE from 'three';
import { PRODUCTS, SIZES } from './products.js';
import { paintProduct, thumbOf, wallBrand } from './paint.js';

const stage = document.getElementById('stage');
const catsEl = document.getElementById('cats');
const panelEl = document.getElementById('panel');
const hoverEl = document.getElementById('hoverlabel');
const toastEl = document.getElementById('toast');
const bagCountEl = document.getElementById('bagcount');

const isMobile = () => window.innerWidth <= 820;
const INSTANT = new URLSearchParams(location.search).has('instant');

/* --------------------------------------------------------------- renderer */

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#efece6');

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 60);

/* ------------------------------------------------------------------ room */

const WALL_Z = -3.0;
const RAIL_Y = 1.62;

function dottedTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#f5f2ec';
  x.fillRect(0, 0, 512, 512);
  x.fillStyle = 'rgba(120,110,95,0.10)';
  for (let j = 0; j < 32; j++) {
    for (let i = 0; i < 32; i++) {
      x.beginPath();
      x.arc(i * 16 + 8 + (j % 2) * 8, j * 16 + 8, 1.15, 0, Math.PI * 2);
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 2.6);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#efe8dc');
  g.addColorStop(1, '#e4dccd');
  x.fillStyle = g;
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = `rgba(120,105,85,${Math.random() * 0.05})`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1.4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}

function buildRoom() {
  // back wall
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 5),
    new THREE.MeshStandardMaterial({ map: dottedTexture(), color: 0xffffff, roughness: 0.95, metalness: 0 })
  );
  wall.position.set(0, 2.5, WALL_Z);
  wall.receiveShadow = true;
  scene.add(wall);

  // floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 16),
    new THREE.MeshStandardMaterial({ map: floorTexture(), color: 0xffffff, roughness: 0.9, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 3);
  floor.receiveShadow = true;
  scene.add(floor);

  // ceiling with a recessed light box, like the reference
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 16),
    new THREE.MeshStandardMaterial({ color: '#efece6', roughness: 1 })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 3.55, 3);
  scene.add(ceil);

  const lightbox = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.05, 0.9),
    new THREE.MeshStandardMaterial({ color: '#fffdf7', emissive: '#fff6e6', emissiveIntensity: 1.6, roughness: 1 })
  );
  lightbox.position.set(0, 3.52, -0.6);
  scene.add(lightbox);

  // side walls, kept subtle
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 5),
      new THREE.MeshStandardMaterial({ color: '#f0ece5', roughness: 1 })
    );
    w.position.set(s * 9, 2.5, 3);
    w.rotation.y = -s * Math.PI / 2;
    w.receiveShadow = true;
    scene.add(w);
  }

  // skirting board
  const sk = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.09, 0.03),
    new THREE.MeshStandardMaterial({ color: '#e6e0d6', roughness: 0.8 })
  );
  sk.position.set(0, 0.045, WALL_Z + 0.02);
  scene.add(sk);

  // wall brand
  const brandCanvas = wallBrand(1400, 420);
  const brandTex = new THREE.CanvasTexture(brandCanvas);
  brandTex.colorSpace = THREE.SRGBColorSpace;
  brandTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const brand = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 0.615),
    new THREE.MeshBasicMaterial({ map: brandTex, transparent: true, depthWrite: false })
  );
  brand.position.set(0, 2.34, WALL_Z + 0.012);
  scene.add(brand);
}

let railMat = null;
function buildRail() {
  const metal = new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 0.35, metalness: 0.9, transparent: true, opacity: 1 });
  railMat = metal;
  const len = 6.4;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 20), metal);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, RAIL_Y, WALL_Z + 0.16);
  bar.castShadow = false;
  scene.add(bar);

  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), metal);
    cap.castShadow = false;
    cap.position.set(s * len / 2, RAIL_Y, WALL_Z + 0.16);
    scene.add(cap);

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 12), metal);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(s * (len / 2 - 0.05), RAIL_Y, WALL_Z + 0.08);
    scene.add(arm);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.012), metal);
    plate.position.set(s * (len / 2 - 0.05), RAIL_Y, WALL_Z + 0.008);
    scene.add(plate);
  }
}

/* ----------------------------------------------------------------- items */

const items = [];
const pickables = [];
const woodMat = new THREE.MeshStandardMaterial({ color: '#c19a6b', roughness: 0.62, metalness: 0.05 });
const hookMat = new THREE.MeshStandardMaterial({ color: '#8d8d90', roughness: 0.4, metalness: 0.85 });

function buildHanger(topLocal, hookLocal, z) {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.018, 0.026), woodMat);
  bar.position.set(0, topLocal, z - 0.012);
  bar.castShadow = true;
  g.add(bar);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, Math.max(0.02, hookLocal - topLocal - 0.02), 8), hookMat);
  stem.position.set(0, (topLocal + hookLocal) / 2, z);
  g.add(stem);

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0042, 8, 22, Math.PI * 1.35), hookMat);
  hook.position.set(0, hookLocal, z);
  hook.rotation.z = -Math.PI * 0.18;
  g.add(hook);
  return g;
}

function productSize(p) {
  if (p.category === 'clothing') return 0.86;
  if (p.category === 'shirts') return 0.84;
  if (p.category === 'caps') return 0.42;
  if (p.category === 'shoes') return 0.40;
  return p.type === 'duffel' ? 0.50 : 0.62;
}

function makeItem(p) {
  let tex, canvas = null, aspect = p.aspect;
  if (p.photo) {
    tex = p.photo;
    aspect = tex.image.width / tex.image.height;
  } else {
    canvas = paintProduct(p, 1000);
    tex = new THREE.CanvasTexture(canvas);
    aspect = canvas.width / canvas.height;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const h = productSize(p);
  const w = h * aspect;
  const geo = new THREE.PlaneGeometry(w, h, 26, 26);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const nx = x / (w / 2);
    const ny = y / (h / 2);
    const bulge = 0.055 * (1 - nx * nx) * (1 - 0.25 * ny * ny);
    const drape = 0.006 * Math.sin(y * 11 + p.id.length) + 0.004 * Math.cos(x * 9);
    pos.setZ(i, bulge + drape);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.06,
    side: THREE.DoubleSide,
    roughness: 0.94,
    metalness: 0
  });

  const mesh = new THREE.Mesh(geo, mat);
  // the cut-out carries its own baked contact shadow, so it needs no shadow-map pass
  mesh.castShadow = false;

  const group = new THREE.Group();
  group.add(mesh);

  const hangs = ['clothing', 'shirts'].includes(p.category) && p.hanger !== false;
  if (hangs) {
    const hanger = buildHanger(h / 2 - h * 0.132, h / 2 + 0.02, 0.012);
    group.add(hanger);
  }

  const it = {
    data: p, group, mesh, canvas, tex,
    h, w, hangs,
    slot: 0,
    // live transform
    px: 0, py: 0, pz: 0, sc: 1, op: 1,
    // targets
    tx: 0, ty: 0, tz: 0, ts: 1, to: 1,
    hover: 0, hoverTarget: 0,
    sway: Math.random() * Math.PI * 2
  };
  items.push(it);
  pickables.push(mesh);
  mesh.userData.item = it;
  scene.add(group);
  return it;
}

/* --------------------------------------------------------------- layout */

let activeCat = 'clothing';
let selected = null;

function baseYFor(it) {
  const p = it.data;
  if (it.hangs) return RAIL_Y - 0.02 - it.h / 2;
  if (p.category === 'caps') return RAIL_Y - 0.36;
  if (p.category === 'shoes') return RAIL_Y - 0.40;
  return RAIL_Y - 0.46;
}

function layout(animate = true) {
  const list = items.filter(it => it.data.category === activeCat);
  const n = list.length;
  const wide = window.innerWidth > 1100;
  const gap = isMobile() ? 0.58 : wide ? 0.74 : 0.66;
  list.forEach((it, i) => {
    it.slot = i;
    const x = (i - (n - 1) / 2) * gap;
    it.tx = x;
    it.ty = baseYFor(it);
    it.tz = 0;
    it.ts = isMobile() ? 0.92 : 1;
    it.to = 1;
  });
  items.filter(it => it.data.category !== activeCat).forEach(it => {
    it.to = 0;
    it.ts = 0.9;
    it.tx = it.px * 1.05;
  });
}

/* ----------------------------------------------------------------- camera */

const cam = {
  pan: 0, tpan: 0,
  yaw: 0, pitch: 0, tyaw: 0, tpitch: 0,
  dist: 4.7, tdist: 4.7,
  pivot: new THREE.Vector3(0, 1.42, WALL_Z),
  tpivot: new THREE.Vector3(0, 1.42, WALL_Z),
  px: 0, py: 0, tpx: 0, tpy: 0
};

function updateCamera(dt) {
  cam.yaw += (cam.tyaw - cam.yaw) * Math.min(1, dt * 6);
  cam.pitch += (cam.tpitch - cam.pitch) * Math.min(1, dt * 6);
  cam.dist += (cam.tdist - cam.dist) * Math.min(1, dt * 4);
  cam.px += (cam.tpx - cam.px) * Math.min(1, dt * 3);
  cam.py += (cam.tpy - cam.py) * Math.min(1, dt * 3);
  cam.pan += (cam.tpan - cam.pan) * Math.min(1, dt * 6);
  cam.pivot.lerp(cam.tpivot, Math.min(1, dt * 4));

  const d = cam.dist;
  const x = cam.pivot.x + Math.sin(cam.yaw) * d * Math.cos(cam.pitch) + cam.px + cam.pan;
  const y = cam.pivot.y + Math.sin(cam.pitch) * d + cam.py;
  const z = cam.pivot.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * d;
  camera.position.set(x, y, z);
  camera.lookAt(cam.pivot);
}

/* ------------------------------------------------------------ interaction */

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-10, -10);
let hovered = null;
let dragging = false;
let dragMoved = 0;
let lastPointer = { x: 0, y: 0 };
let downAt = 0;

function onPointerMove(e) {
  const x = e.clientX, y = e.clientY;
  pointer.x = (x / window.innerWidth) * 2 - 1;
  pointer.y = -(y / window.innerHeight) * 2 + 1;

  if (e.pointerType === 'mouse') {
    cam.tpx = pointer.x * 0.16;
    cam.tpy = -pointer.y * 0.05;
  }

  if (dragging) {
    const dx = x - lastPointer.x;
    const dy = y - lastPointer.y;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    if (isMobile()) {
      cam.tpan = THREE.MathUtils.clamp(cam.tpan + dx * 0.0045, -1.5, 1.5);
    } else {
      cam.tyaw = THREE.MathUtils.clamp(cam.tyaw - dx * 0.0016, -0.34, 0.34);
      cam.tpitch = THREE.MathUtils.clamp(cam.tpitch + dy * 0.0011, -0.10, 0.13);
    }
  }
  lastPointer = { x, y };
}

function pick() {
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  for (const h of hits) {
    const it = h.object.userData.item;
    if (it.to > 0.5) return it;
  }
  return null;
}

function setHover(it) {
  if (hovered === it) return;
  hovered = it;
  document.body.style.cursor = it ? 'pointer' : 'default';
  if (it && !selected) {
    hoverEl.textContent = it.data.name;
    hoverEl.classList.add('show');
  } else {
    hoverEl.classList.remove('show');
  }
}

function updateHoverLabel() {
  if (!hovered || selected) return;
  const v = new THREE.Vector3();
  hovered.mesh.getWorldPosition(v);
  v.y -= hovered.h * 0.5 + 0.08;
  v.project(camera);
  const x = (v.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
  hoverEl.style.left = `${x}px`;
  hoverEl.style.top = `${y}px`;
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  dragging = true;
  dragMoved = 0;
  downAt = performance.now();
  lastPointer = { x: e.clientX, y: e.clientY };
  renderer.domElement.setPointerCapture(e.pointerId);
});

renderer.domElement.addEventListener('pointermove', onPointerMove);

renderer.domElement.addEventListener('pointerup', (e) => {
  dragging = false;
  const quick = performance.now() - downAt < 450;
  if (dragMoved < 8 && quick) {
    const it = pick();
    if (it) openProduct(it); else if (selected) closeProduct();
  }
});

renderer.domElement.addEventListener('pointerleave', () => {
  dragging = false;
  cam.tpx = 0; cam.tpy = 0;
  setHover(null);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeProduct();
  if (e.key === 'ArrowRight' && selected) step(1);
  if (e.key === 'ArrowLeft' && selected) step(-1);
});

/* ----------------------------------------------------------------- panel */

const el = {
  cat: document.getElementById('pcat'),
  title: document.getElementById('ptitle'),
  price: document.getElementById('pprice'),
  color: document.getElementById('pcolor'),
  sizes: document.getElementById('sizes'),
  add: document.getElementById('add'),
  thumb: document.getElementById('pthumb'),
  close: document.getElementById('close'),
  prev: document.getElementById('prev'),
  next: document.getElementById('next'),
  hint: document.getElementById('hint')
};

let chosenSize = null;

function catLabel(c) {
  return { clothing: 'Clothing', shirts: 'Shirts', shoes: 'Shoes', caps: 'Caps', bags: 'Bags' }[c];
}

function renderSizes(p) {
  const list = SIZES[p.category] || ['One size'];
  el.sizes.innerHTML = '';
  chosenSize = null;
  list.forEach(s => {
    const b = document.createElement('button');
    b.className = 'size' + (list.length === 1 ? ' wide' : '');
    b.textContent = s;
    b.addEventListener('click', () => {
      chosenSize = s;
      [...el.sizes.children].forEach(c => c.classList.remove('sel'));
      b.classList.add('sel');
    });
    el.sizes.appendChild(b);
  });
  if (list.length === 1) chosenSize = list[0];
}

function openProduct(it) {
  if (selected === it) return;
  const first = !selected;
  selected = it;
  const p = it.data;

  el.cat.textContent = catLabel(p.category);
  el.title.textContent = p.name;
  el.price.textContent = `$${p.price.toFixed(2)}`;
  el.color.textContent = p.colorName;
  el.thumb.src = it.canvas ? thumbOf(it.canvas, 240) : it.tex.image.src;
  renderSizes(p);
  el.add.textContent = 'Add to Cart';
  el.add.classList.remove('done');

  panelEl.classList.add('open');
  panelEl.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-open');
  el.prev.classList.add('show');
  el.next.classList.add('show');
  hoverEl.classList.remove('show');

  cam.tdist = isMobile() ? 3.9 : 3.9;
  cam.tpivot.x = isMobile() ? 0 : -0.62;
  cam.tpivot.y = isMobile() ? 0.85 : (p.category === 'caps' || p.category === 'shoes' ? 1.30 : 1.42);
  cam.tyaw = 0;
  cam.tpitch = 0;
  cam.tpx = 0; cam.tpy = 0;
  if (first) el.hint.classList.add('gone');
}

function closeProduct() {
  if (!selected) return;
  selected = null;
  panelEl.classList.remove('open');
  panelEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('is-open');
  el.prev.classList.remove('show');
  el.next.classList.remove('show');
  cam.tdist = isMobile() ? 3.6 : 4.7;
  cam.tpivot.x = 0;
  cam.tpivot.y = isMobile() ? 1.52 : 1.42;
}

function step(dir) {
  const list = items.filter(it => it.data.category === activeCat);
  if (!list.length) return;
  const i = list.indexOf(selected);
  const next = list[(i + dir + list.length) % list.length];
  selected = null;
  openProduct(next);
}

el.close.addEventListener('click', closeProduct);
el.prev.addEventListener('click', () => step(-1));
el.next.addEventListener('click', () => step(1));

el.add.addEventListener('click', () => {
  if (!selected) return;
  if (!chosenSize) {
    el.sizes.animate(
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
      { duration: 320, easing: 'ease-in-out' }
    );
    return;
  }
  const n = (parseInt(bagCountEl.textContent, 10) || 0) + 1;
  bagCountEl.textContent = n;
  bagCountEl.classList.add('pop');
  setTimeout(() => bagCountEl.classList.remove('pop'), 320);
  el.add.textContent = 'Added to bag';
  el.add.classList.add('done');
  toastEl.textContent = `${selected.data.name} · ${chosenSize}`;
  toastEl.classList.add('show');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2100);
  setTimeout(() => {
    if (selected) {
      el.add.textContent = 'Add to Cart';
      el.add.classList.remove('done');
    }
  }, 1800);
});

/* ------------------------------------------------------------------ cats */

catsEl.addEventListener('click', (e) => {
  const b = e.target.closest('.cat');
  if (!b) return;
  const cat = b.dataset.cat;
  if (cat === activeCat) return;
  activeCat = cat;
  [...catsEl.children].forEach(c => c.classList.toggle('is-active', c === b));
  if (selected) closeProduct();
  cam.tpan = 0;
  layout();
  el.hint.classList.add('gone');
});

/* ------------------------------------------------------------------ loop */

const clock = new THREE.Clock();

function tick() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // hover state
  if (!dragging && !selected) {
    const it = pick();
    setHover(it);
  } else if (selected) {
    setHover(null);
  }

  for (const it of items) {
    const isSel = it === selected;
    let tx = it.tx, ty = it.ty, tz = it.tz, ts = it.ts, to = it.to;

    if (isSel) {
      tx = isMobile() ? 0 : -0.88;
      ty = (it.data.category === 'caps' || it.data.category === 'shoes') ? 1.28 : 1.40;
      tz = 0.95;
      ts = isMobile() ? 0.85 : 1.5;
      to = 1;
    } else if (selected) {
      to = 0;
      ts = it.ts * 0.92;
      tx = it.tx * 1.12;
    } else if (hovered === it) {
      tz = 0.10;
      ts = it.ts * 1.035;
    }

    const k = (isSel ? 3.4 : selected ? 7.0 : 5.0) * (INSTANT ? 60 : 1);
    const f = Math.min(1, dt * k);
    it.px += (tx - it.px) * f;
    it.py += (ty - it.py) * f;
    it.pz += (tz - it.pz) * f;
    it.sc += (ts - it.sc) * f;
    it.op += (to - it.op) * f;

    const sway = Math.sin(t * 0.7 + it.sway) * 0.006;
    it.group.position.set(it.px, it.py + (isSel ? Math.sin(t * 1.1) * 0.004 : 0), WALL_Z + 0.16 + it.pz);
    it.group.rotation.z = sway * (it.hangs ? 1 : 0.4);
    it.group.rotation.y = (isSel ? 0.06 : 0) + Math.sin(t * 0.5 + it.sway) * 0.008;
    it.group.scale.setScalar(it.sc);
    it.mesh.material.opacity = it.op;
    it.group.visible = it.op > 0.02;
  }

  updateCamera(dt);
  if (railMat) {
    const t = selected ? 0 : 1;
    railMat.opacity += (t - railMat.opacity) * Math.min(1, dt * 5);
    railMat.visible = railMat.opacity > 0.01;
  }
  if (location.search.includes('diag')) {
    const it = items[0];
    window.__diagEl = window.__diagEl || (() => { const d = document.createElement('pre'); d.style.cssText='position:fixed;left:8px;top:60px;z-index:99;background:#fff;font:11px monospace;padding:6px;'; document.body.appendChild(d); return d; })();
    window.__diagEl.textContent = JSON.stringify({
      cam: [camera.position.x.toFixed(2), camera.position.y.toFixed(2), camera.position.z.toFixed(2)],
      fov: camera.fov, dist: cam.dist.toFixed(2), pivot: [cam.pivot.x.toFixed(2), cam.pivot.y.toFixed(2), cam.pivot.z.toFixed(2)],
      item: { px: it.px.toFixed(2), py: it.py.toFixed(2), pz: it.pz.toFixed(2), sc: it.sc.toFixed(2), h: it.h, w: it.w.toFixed(2) },
      geo: it.mesh.geometry.parameters,
      win: [window.innerWidth, window.innerHeight], dpr: window.devicePixelRatio,
      size: [renderer.domElement.width, renderer.domElement.height]
    }, null, 1);
  }
  updateHoverLabel();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

/* -------------------------------------------------------------- startup */

function buildLights() {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8dfd2, 1.45));
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));

  const key = new THREE.DirectionalLight(0xfff4e4, 1.7);
  key.position.set(0.9, 3.3, 5.8);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -4.5;
  key.shadow.camera.right = 4.5;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -2;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 16;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 2.5;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xe4ecff, 0.55);
  fill.position.set(-4.5, 3, 3.5);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 0.4);
  rim.position.set(0, 2.5, 6);
  scene.add(rim);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = isMobile() ? 52 : 40;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  layout(false);
  if (selected) {
    cam.tdist = isMobile() ? 3.9 : 3.9;
    cam.tpivot.x = isMobile() ? 0 : -0.62;
    cam.tpivot.y = isMobile() ? 0.85 : 1.42;
  } else {
    cam.tdist = isMobile() ? 3.6 : 4.7;
    cam.tpivot.x = 0;
  }
}
window.addEventListener('resize', onResize);

function loadPhotos() {
  const loader = new THREE.TextureLoader();
  return Promise.all(PRODUCTS.map(p => new Promise(res => {
    if (!p.img) return res();
    loader.load(p.img, t => { p.photo = t; res(); }, undefined, () => res());
  })));
}

async function boot() {
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (e) { /* ignore */ }
  }
  buildLights();
  buildRoom();
  buildRail();
  await loadPhotos();
  PRODUCTS.forEach(makeItem);
  camera.fov = isMobile() ? 52 : 40;
  camera.updateProjectionMatrix();
  cam.dist = cam.tdist = isMobile() ? 3.6 : 4.7;
  cam.tpivot.y = isMobile() ? 1.52 : 1.42;
  layout(false);
  // start each item at its target so nothing flies in on load
  for (const it of items) {
    it.px = it.tx; it.py = it.ty; it.pz = it.tz; it.sc = it.ts; it.op = it.to;
  }
  tick();
  setTimeout(() => el.hint.classList.add('gone'), 7000);

  const qc = new URLSearchParams(location.search).get('c');
  if (qc) window.__loom.setCat(qc);
  const qp = new URLSearchParams(location.search).get('p');
  if (qp) setTimeout(() => window.__loom.open(qp), 350);
}

boot();

// expose a tiny hook so a screenshot pass can open a product deterministically
window.__loom = {
  open: (id) => {
    const it = items.find(i => i.data.id === id);
    if (it) { activeCat = it.data.category; layout(false); openProduct(it); }
  },
  close: () => closeProduct(),
  setCat: (c) => {
    activeCat = c;
    [...catsEl.children].forEach(b => b.classList.toggle('is-active', b.dataset.cat === c));
    layout();
  }
};
