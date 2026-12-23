// every local module carries the same ?v= as the entry script. A local import without it is
// served from cache forever: the page reloads, the module does not, and a fix that is live in
// the repo never reaches the browser. Bump all of these together on every push.
import * as THREE from 'three';
import { PRODUCTS, SIZES } from './products.js?v=55';
import { makeGarment } from './garment3d.js?v=55';
import { preloadGarments, garmentFor, hasGarment } from './garmentglb.js?v=55';
import { paintProduct, thumbOf, wallBrand } from './paint.js?v=55';

const stage = document.getElementById('stage');
const catsEl = document.getElementById('cats');
const panelEl = document.getElementById('panel');
const hoverEl = document.getElementById('hoverlabel');
const toastEl = document.getElementById('toast');
const bagCountEl = document.getElementById('bagcount');
const bagBtnEl = document.getElementById('bag');
const infoBtnEl = document.getElementById('infobtn');
const aboutEl = document.getElementById('about');
if (infoBtnEl && aboutEl) {
  infoBtnEl.addEventListener('click', (e) => { e.stopPropagation(); aboutEl.hidden = !aboutEl.hidden; });
  aboutEl.addEventListener('click', () => { aboutEl.hidden = true; });
}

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
renderer.toneMappingExposure = 1.24;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#efece6');

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 60);

/* ------------------------------------------------------------------ room */

const WALL_Z = -3.2;
const RAIL_Y = 1.62;
const FLOOR_Y = 0.19;
// the reel's room is not framed dead-centre: the rail row sits left of the middle and the
// camera looks to the right of the room's centre, so the right wall turns the corner in frame
const ROW_CX = -0.03;
// a photo piece is a flat plane, so it needs a shallower turn than a solid model to read at
// the same width on screen: at the model's 74 degrees a flat cut-out collapses to a sliver
const PHOTO_YAW = 0.20;
const PHOTO_MAX_PROJ = 0.62;
// the rail sits on the room's centre line, as the reference's does: the camera pivot was 1.68
// world units right of it, which pushed the whole row a third of a frame to the left
const CAM_CX = 0.0;
const RAIL_CX = 0.0;
const RAIL_LEN = 3.0;
const RAIL_Z = -2.78;
const MODEL_YAW = (new URLSearchParams(location.search).get('yaw') ? parseFloat(new URLSearchParams(location.search).get('yaw')) : 1.30);
const FIT_H = (new URLSearchParams(location.search).get('fith') ? parseFloat(new URLSearchParams(location.search).get('fith')) : 0.1808);
const ROOM = { x: 3.34, z: 3.5, h: 3.5 };

// which wall holds which category, and the camera yaw that faces it
const WALLS = {
  clothing: { yaw: 0,            camYaw: 0,             nx: 0,  nz: -1, tx: 1,  tz: 0 },
  shoes:    { yaw: Math.PI / 2,  camYaw: -Math.PI / 2,  nx: 1,  nz: 0,  tx: 0,  tz: -1 },
  caps:     { yaw: -Math.PI / 2, camYaw: Math.PI / 2,   nx: -1, nz: 0,  tx: 0,  tz: 1 },
  bags:     { yaw: 0,            camYaw: Math.PI,       nx: 0,  nz: 1,  tx: -1, tz: 0 }
};

function dottedTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const grad = x.createLinearGradient(0, 0, 0, 512);
  // the reference wall is a warm off-white all the way down, not a beige that darkens toward
  // the floor: the old stops read as a grey gradient behind the rail
  grad.addColorStop(0, '#e8e1d1');
  grad.addColorStop(0.35, '#eae3d3');
  grad.addColorStop(0.60, '#c9c2b2');
  grad.addColorStop(1, '#c2bbab');
  x.fillStyle = grad;
  x.fillRect(0, 0, 512, 512);
  // a soft diagonal weave, so the wall reads as fabric-backed board rather than paper
  x.strokeStyle = 'rgba(128,110,82,0.13)';
  x.lineWidth = 1.5;
  for (let d = -512; d < 1024; d += 9) {
    x.beginPath(); x.moveTo(d, 0); x.lineTo(d + 512, 512); x.stroke();
    x.beginPath(); x.moveTo(d, 512); x.lineTo(d + 512, 0); x.stroke();
  }
  // the dot grid is now a whisper under the weave
  x.fillStyle = 'rgba(126,114,95,0.045)';
  for (let j = 0; j < 32; j++) {
    for (let i = 0; i < 32; i++) {
      x.beginPath();
      x.arc(i * 16 + 8 + (j % 2) * 8, j * 16 + 8, 1.4, 0, Math.PI * 2);
      x.fill();
    }
  }
  // fine fabric-like grain over the whole wall
  for (let k = 0; k < 9000; k++) {
    x.fillStyle = 'rgba(126,110,86,' + (0.02 + Math.random() * 0.045) + ')';
    x.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 2.6);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#ddd5c6');
  g.addColorStop(1, '#cbc3b3');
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
  // the wall's falloff is its own: one vertical gradient from the ceiling junction down, not a
  // painted plane in front of it. The weave keeps its own tiling; the gradient is clamped.
  const wallGrad = (() => {
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 1024;
    const gx = c.getContext('2d');
    const g = gx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0.00, '#aaa392');
    g.addColorStop(0.34, '#b0a998');
    g.addColorStop(0.72, '#e8e1d0');
    g.addColorStop(1.00, '#eae3d2');
    gx.fillStyle = g; gx.fillRect(0, 0, 2048, 1024);
    // the reference wall is lit by one broad pool just left of the middle and falls away hard
    // into both corners. Flat, ours read as a painted panel: the reference is 202 at the
    // shoulders, 230 under the pool and 173 in the right corner. The profile below is the
    // reference's own, sampled across the frame at 1280x720 and mapped back onto the plane.
    const KNOTS = [[0, -14], [40, -14], [100, -8], [140, -3.5], [340, -3.5], [380, 4],
      [420, 10.6], [460, 17.3], [500, 21.9], [540, 24.7], [580, 24.9], [620, 25.6],
      [660, 25.4], [700, 24.2], [740, 24.8], [780, 22], [820, 17.3], [860, 10.7],
      [900, 4.2], [940, -0.6], [980, -3.3], [1140, -3.3], [1180, -11.5], [1220, -25], [1280, -33]];
    const GP = 2.10, GN = 1.45, U0 = 0.2887, U1 = 0.7113;
    const deltaAt = (u) => {
      const sx = ((u - U0) / (U1 - U0)) * 1280;
      if (sx <= KNOTS[0][0]) return KNOTS[0][1];
      for (let i = 1; i < KNOTS.length; i++) {
        if (sx <= KNOTS[i][0]) {
          const p = KNOTS[i - 1], q = KNOTS[i];
          return p[1] + ((q[1] - p[1]) * (sx - p[0])) / (q[0] - p[0]);
        }
      }
      return KNOTS[KNOTS.length - 1][1];
    };
    for (let x = 0; x < 2048; x++) {
      const raw = deltaAt((x + 0.5) / 2048);
      const d = raw * (raw >= 0 ? GP : GN);
      if (d >= 0) {
        gx.globalCompositeOperation = 'lighter';
        gx.fillStyle = 'rgba(255,255,255,' + Math.min(1, d / 255).toFixed(4) + ')';
      } else {
        gx.globalCompositeOperation = 'source-over';
        gx.fillStyle = 'rgba(0,0,0,' + Math.min(1, -d / 200).toFixed(4) + ')';
      }
      gx.fillRect(x, 0, 1, 1024);
    }
    // the wall's own weave: a square grid of small dark dots on a 16.5px pitch at 1280x720.
    // The plane is 18 units wide and 7 tall, so one screen pixel is 1.48 texels across and
    // 2.10 down; the dots are drawn on that pitch, not on a square texel grid.
    gx.globalCompositeOperation = 'source-over';
    const PX = 11.15, PY = 14.3;
    gx.fillStyle = 'rgba(58,48,34,0.26)';
    for (let row = 0; row * PY < 1024; row++) {
      const ox = (row % 2) * (PX / 2);
      for (let col = 0; col * PX + ox < 2048; col++) {
        gx.beginPath();
        gx.arc(col * PX + ox, row * PY, 0.9, 0, Math.PI * 2);
        gx.fill();
      }
    }
    gx.globalCompositeOperation = 'source-over';
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 7),
    (() => { const t = dottedTexture(); return new THREE.MeshStandardMaterial({ map: t, color: 0x000000, roughness: 0.95, metalness: 0, emissive: 0xffffff, emissiveMap: wallGrad, emissiveIntensity: 1.0 }); })()
  );
  wall.position.set(0, 1.5, WALL_Z);
  wall.receiveShadow = true;
  scene.add(wall);

  // the wall is graded, not flat: darker at the very top, a bright band above the rail,
  // and a soft fall-off under the garments. One overlay, so nothing bands.
  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = 256; shadeCanvas.height = 512;
  const sx2 = shadeCanvas.getContext('2d');
  const sg = sx2.createLinearGradient(0, 0, 0, 512);
  sg.addColorStop(0.00, 'rgba(74,60,36,0.34)');
  sg.addColorStop(0.18, 'rgba(96,80,52,0.20)');
  sg.addColorStop(0.34, 'rgba(120,102,72,0.10)');
  sg.addColorStop(0.46, 'rgba(255,250,232,0.04)');
  sg.addColorStop(0.56, 'rgba(255,250,232,0.0)');
  sg.addColorStop(0.72, 'rgba(120,100,66,0.02)');
  sg.addColorStop(0.88, 'rgba(104,86,56,0.16)');
  sg.addColorStop(1.00, 'rgba(92,74,48,0.20)');
  sx2.fillStyle = sg; sx2.fillRect(0, 0, 256, 512);
  // the reel's wall is lit from the left: a broad warm wash left of centre, falling away
  // toward the corner
  sx2.globalCompositeOperation = 'source-over';
  const wash = sx2.createRadialGradient(141, 205, 10, 141, 205, 160);
  wash.addColorStop(0, 'rgba(255,250,238,0.34)');
  wash.addColorStop(0.55, 'rgba(255,248,234,0.14)');
  wash.addColorStop(1, 'rgba(255,247,232,0)');
  /* wash removed: the wall carries its own falloff */
  // and it falls away toward the corner: the reel's wall is measurably darker at the right
  // edge than under the light
  const fall = sx2.createLinearGradient(120, 0, 210, 0);
  fall.addColorStop(0, 'rgba(78,66,52,0)');
  fall.addColorStop(1, 'rgba(84,70,52,0.22)');
  /* corner falloff carried by the wall texture */
  sx2.globalCompositeOperation = 'source-over';
  const shadeTex = new THREE.CanvasTexture(shadeCanvas);
  shadeTex.colorSpace = THREE.SRGBColorSpace;
  // the wall carries its own falloff now: no painted plane in front of it

  // floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 16),
    new THREE.MeshStandardMaterial({ map: floorTexture(), color: 0xc8c7c4, roughness: 0.9, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  // the reference always shows the wall/floor junction under the pieces; ours sat below the
  // bottom of the frame, so every view read as wall to the floor edge with no floor at all
  floor.position.set(0, FLOOR_Y, 3);
  floor.receiveShadow = true;
  scene.add(floor);

  // the junction is a gradient in the reference: 218 on the wall, 206 just past the foot,
  // 194 a hand's width out. Ours stepped 225 to 178 in one line. One wash along the foot.
  const jwCanvas = document.createElement('canvas');
  jwCanvas.width = 8; jwCanvas.height = 128;
  const jwx = jwCanvas.getContext('2d');
  const jwg = jwx.createLinearGradient(0, 0, 0, 128);
  jwg.addColorStop(0.00, 'rgba(255,251,242,0.62)');
  jwg.addColorStop(0.35, 'rgba(255,250,240,0.40)');
  jwg.addColorStop(0.70, 'rgba(255,250,240,0.16)');
  jwg.addColorStop(1.00, 'rgba(255,250,240,0)');
  jwx.fillStyle = jwg; jwx.fillRect(0, 0, 8, 128);
  // the wall itself brightens toward its foot in the reference: 202 at the shoulders,
  // 223 a hand above the floor. Ours held 202 all the way down and read as a panel.
  const wbCanvas = document.createElement('canvas');
  wbCanvas.width = 8; wbCanvas.height = 128;
  const wbx = wbCanvas.getContext('2d');
  const wbg = wbx.createLinearGradient(0, 0, 0, 128);
  wbg.addColorStop(0.00, 'rgba(255,250,238,0)');
  wbg.addColorStop(0.55, 'rgba(255,250,238,0.22)');
  wbg.addColorStop(0.85, 'rgba(255,250,240,0.44)');
  wbg.addColorStop(1.00, 'rgba(255,251,242,0.55)');
  wbx.fillStyle = wbg; wbx.fillRect(0, 0, 8, 128);
  const wbTex = new THREE.CanvasTexture(wbCanvas);
  wbTex.colorSpace = THREE.SRGBColorSpace;
  const wb = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 1.25),
    new THREE.MeshBasicMaterial({ map: wbTex, transparent: true, depthWrite: false })
  );
  wb.position.set(0, FLOOR_Y + 0.625, WALL_Z + 0.015);
  scene.add(wb);

  const jwTex = new THREE.CanvasTexture(jwCanvas);
  jwTex.colorSpace = THREE.SRGBColorSpace;
  const jw = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 1.85),
    new THREE.MeshBasicMaterial({ map: jwTex, transparent: true, depthWrite: false })
  );
  jw.rotation.x = -Math.PI / 2;
  jw.position.set(0, FLOOR_Y + 0.005, WALL_Z + 0.925);
  scene.add(jw);

  // daylight falls through the shopfront and pools on the floor under the rail: one soft
  // elliptical wash, added on top of the boards so the junction is brightest where the
  // reference is brightest and the light dies away toward the camera
  const poolC = document.createElement('canvas');
  poolC.width = 512; poolC.height = 512;
  const ppx = poolC.getContext('2d');
  const pg = ppx.createRadialGradient(256, 210, 8, 256, 210, 250);
  pg.addColorStop(0, 'rgba(255,249,234,0.17)');
  pg.addColorStop(0.45, 'rgba(255,247,230,0.08)');
  pg.addColorStop(0.78, 'rgba(255,245,226,0.02)');
  pg.addColorStop(1, 'rgba(255,245,226,0)');
  ppx.fillStyle = pg; ppx.fillRect(0, 0, 512, 512);
  const poolTex = new THREE.CanvasTexture(poolC);
  poolTex.colorSpace = THREE.SRGBColorSpace;
  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 6),
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.4, FLOOR_Y + 0.004, 1.6);
  scene.add(pool);

  // the boards pick the pieces up as colour, not as a mirror: a faint smudge of each piece's
  // own colour on the floor under the rail, tight to the wall so it reads as sheen
  const reflC = document.createElement('canvas');
  reflC.width = 1024; reflC.height = 256;
  const rcx = reflC.getContext('2d');
  const cols = PRODUCTS.filter(p => p.category === 'clothing').map(p => p.hex);
  const n = Math.max(1, cols.length);
  for (let i = 0; i < n; i++) {
    const cxp = ((i + 0.5) / n) * 1024;
    const rg = rcx.createRadialGradient(cxp, 60, 4, cxp, 60, 104);
    const hex = cols[i] || '#cfc7b8';
    rg.addColorStop(0, hex + '33');
    rg.addColorStop(0.45, hex + '1a');
    rg.addColorStop(1, hex + '00');
    rcx.fillStyle = rg;
    rcx.save(); rcx.translate(0, 0); rcx.scale(1, 1.5); rcx.translate(0, -20);
    rcx.fillRect(cxp - 110, 0, 220, 190);
    rcx.restore();
  }
  const reflTex = new THREE.CanvasTexture(reflC);
  reflTex.colorSpace = THREE.SRGBColorSpace;
  const refl = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 3.2),
    new THREE.MeshBasicMaterial({ map: reflTex, transparent: true, depthWrite: false, opacity: 0.0 })
  );
  refl.rotation.x = -Math.PI / 2;
  refl.position.set(0.4, FLOOR_Y + 0.006, WALL_Z + 2.0);
  scene.add(refl);

  // ceiling: the reel has no hard grey bar up there, it is a soft warm gradient that melts
  // into the wall at the junction, so the plane carries a gradient instead of a flat colour
  const ceilCanvas = document.createElement('canvas');
  ceilCanvas.width = 8; ceilCanvas.height = 128;
  const cgx = ceilCanvas.getContext('2d');
  const cg = cgx.createLinearGradient(0, 0, 0, 128);
  cg.addColorStop(0.00, '#e3d6ba');
  cg.addColorStop(0.22, '#eadbc1');
  cg.addColorStop(0.55, '#eee2c9');
  cg.addColorStop(1.00, '#f1e7d1');
  cgx.fillStyle = cg; cgx.fillRect(0, 0, 8, 128);
  const ceilTex = new THREE.CanvasTexture(ceilCanvas);
  ceilTex.colorSpace = THREE.SRGBColorSpace;
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 16),
    new THREE.MeshBasicMaterial({ map: ceilTex })
  );
  ceil.rotation.x = Math.PI / 2;
  // the reel shows the wall meeting the ceiling near the top of the frame: at 4.35 the
  // junction sat above the frame and the wall ran off the top edge
  ceil.position.set(0, 3.09, 3);
  scene.add(ceil);

  // and a soft blend across the junction itself, so the ceiling does not start on a line
  const jnCanvas = document.createElement('canvas');
  jnCanvas.width = 8; jnCanvas.height = 64;
  const jnx = jnCanvas.getContext('2d');
  const jg = jnx.createLinearGradient(0, 0, 0, 64);
  jg.addColorStop(0.00, 'rgba(224,218,205,0)');
  jg.addColorStop(0.55, 'rgba(224,218,205,0.22)');
  jg.addColorStop(1.00, 'rgba(226,220,207,0.40)');
  jnx.fillStyle = jg; jnx.fillRect(0, 0, 8, 64);
  const jnTex = new THREE.CanvasTexture(jnCanvas);
  jnTex.colorSpace = THREE.SRGBColorSpace;
  const joint = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 0.9),
    new THREE.MeshBasicMaterial({ map: jnTex, transparent: true, depthWrite: false })
  );
  joint.rotation.x = Math.PI / 2;
  joint.position.set(0, 2.879, 2.55);
  scene.add(joint);

  // the junction itself still started on a line, so the wall carries a warm band that fades
  // down out of the ceiling: the two surfaces meet in a gradient, not an edge
  const bandCanvas = document.createElement('canvas');
  bandCanvas.width = 8; bandCanvas.height = 128;
  const bnx = bandCanvas.getContext('2d');
  const bgr = bnx.createLinearGradient(0, 0, 0, 128);
  bgr.addColorStop(0.00, 'rgba(229,226,222,0.30)');
  bgr.addColorStop(0.35, 'rgba(226,221,211,0.18)');
  bgr.addColorStop(0.70, 'rgba(223,217,204,0.16)');
  bgr.addColorStop(1.00, 'rgba(223,217,204,0)');
  bnx.fillStyle = bgr; bnx.fillRect(0, 0, 8, 128);
  const bandTex = new THREE.CanvasTexture(bandCanvas);
  bandTex.colorSpace = THREE.SRGBColorSpace;
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 0.85),
    new THREE.MeshBasicMaterial({ map: bandTex, transparent: true, depthWrite: false })
  );
  band.position.set(0, 2.88 - 0.425, WALL_Z + 0.009);
  scene.add(band);

  const lightbox = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.05, 0.9),
    new THREE.MeshStandardMaterial({ color: '#fffdf7', emissive: '#fff6e6', emissiveIntensity: 1.6, roughness: 1 })
  );
  lightbox.position.set(0, 2.84, -0.6);
  scene.add(lightbox);

  // side walls, kept subtle
  // the side walls and the south wall now overlap at every corner: they used to stop
  // short of each other, and the gap between them showed as a bright vertical sliver at
  // the edge of the shoe and cap views
  // the side walls carry the same emissive lift as the back wall: without it their tone
  // stepped hard against the back wall at the corner, and that step is what read as a stray
  // bright panel at the left of the shoe and cap views
  const sideTex = dottedTexture();
  // the weave was authored for the 18-unit back wall; on a 7.6-unit side plane the same
  // repeat packs it into a corkboard crosshatch, so the side walls take their own repeat
  sideTex.repeat.set(3.8, 2.6);
  const sideGrad = (() => {
    const c = document.createElement('canvas');
    c.width = 8; c.height = 256;
    const sx = c.getContext('2d');
    const g = sx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.00, '#b3ab9b');
    g.addColorStop(0.45, '#cdc5b4');
    g.addColorStop(1.00, '#e2dbc9');
    sx.fillStyle = g; sx.fillRect(0, 0, 8, 256);
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const wallMat = new THREE.MeshStandardMaterial({ map: sideTex, color: 0x2a2722, roughness: 0.95, emissive: 0xffffff, emissiveMap: sideGrad, emissiveIntensity: 0.82 });
  const rightGrad = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const rx = c.getContext('2d');
    const g = rx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0.00, '#a89f8e');
    g.addColorStop(0.14, '#bdb5a4');
    g.addColorStop(0.45, '#cbc3b3');
    g.addColorStop(1.00, '#d3cbbb');
    rx.fillStyle = g; rx.fillRect(0, 0, 128, 256);
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();
  const wallMatRight = wallMat.clone();
  wallMatRight.emissiveMap = rightGrad;
  wallMatRight.emissiveIntensity = 0.560;
  wallMat.emissiveIntensity = 0.675;
  for (const sgn of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7), sgn < 0 ? wallMat : wallMatRight);
    w.position.set(sgn * ROOM.x, 1.5, 0);
    w.rotation.y = -sgn * Math.PI / 2;
    w.receiveShadow = true;
    scene.add(w);
  }
  const south = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 7), wallMat);
  south.position.set(0, 1.5, ROOM.z);
  south.rotation.y = Math.PI;
  south.receiveShadow = true;
  scene.add(south);

  // the corner is a fold in the reel, not a panel edge: a soft crease sits in the seam,
  // dark in the middle and letting go either side, so the two faces meet in a gradient
  const creaseCanvas = document.createElement('canvas');
  creaseCanvas.width = 128; creaseCanvas.height = 8;
  const crx = creaseCanvas.getContext('2d');
  const crg = crx.createLinearGradient(0, 0, 128, 0);
  crg.addColorStop(0.00, 'rgba(66,55,40,0)');
  crg.addColorStop(0.30, 'rgba(66,55,40,0.04)');
  crg.addColorStop(0.50, 'rgba(60,50,36,0.10)');
  crg.addColorStop(0.70, 'rgba(66,55,40,0.04)');
  crg.addColorStop(1.00, 'rgba(66,55,40,0)');
  crx.fillStyle = crg; crx.fillRect(0, 0, 128, 8);
  const creaseTex = new THREE.CanvasTexture(creaseCanvas);
  creaseTex.colorSpace = THREE.SRGBColorSpace;
  for (const sgn of [-1, 1]) {
    const crease = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 7),
      new THREE.MeshBasicMaterial({ map: creaseTex, transparent: true, depthWrite: false })
    );
    crease.position.set(sgn * (ROOM.x - 0.02), 1.5, WALL_Z + 0.02);
    crease.rotation.y = -sgn * Math.PI / 4;
    scene.add(crease);
  }

  // the wall darkens slightly where it meets the floor: without this the floor and the wall
  // were the same tone and the room read as one flat surface all the way down
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = 4; baseCanvas.height = 128;
  const bx = baseCanvas.getContext('2d');
  const bg = bx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, 'rgba(96,84,68,0)');
  bg.addColorStop(0.65, 'rgba(96,84,68,0.10)');
  bg.addColorStop(1, 'rgba(86,74,58,0.20)');
  bx.fillStyle = bg; bx.fillRect(0, 0, 4, 128);
  const baseTex = new THREE.CanvasTexture(baseCanvas);
  baseTex.colorSpace = THREE.SRGBColorSpace;
  const base = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 0.55),
    new THREE.MeshBasicMaterial({ map: baseTex, transparent: true, depthWrite: false })
  );
  base.position.set(0, FLOOR_Y + 0.275, WALL_Z + 0.004);
  scene.add(base);

  // no skirting board: the reference runs wall into floor with no bright lip at its foot,
  // and the board read as a hard bright line across the bottom of every view


  // wall brand
  const brandCanvas = wallBrand(1400, 420);
  const brandTex = new THREE.CanvasTexture(brandCanvas);
  brandTex.colorSpace = THREE.SRGBColorSpace;
  brandTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const brand = new THREE.Mesh(
    new THREE.PlaneGeometry(2.52, 0.62),
    new THREE.MeshBasicMaterial({ map: brandTex, transparent: true, depthWrite: false })
  );
  // the wordmark sits clear above the rod, the way the reference has it: its bottom edge was
  // level with the rail, so the letters ran through the hooks and the collars
  brand.position.set(ROW_CX + 0.10, 2.26, WALL_Z + 0.012);
  scene.add(brand);
  brandMesh = brand;

  const wrap = (cat, fn) => {
    const before = new Set(scene.children);
    fn();
    const g = new THREE.Group();
    for (const ch of scene.children.slice()) if (!before.has(ch)) { scene.remove(ch); g.add(ch); }
    scene.add(g);
    wallProps[cat] = g;
  };
  wrap('shoes', buildShoeWall);
  wrap('caps', buildCapWall);
  wrap('bags', buildBagWall);
}

const wallProps = {};
function showWallProps() {
  for (const k of Object.keys(wallProps)) wallProps[k].visible = (activeCat === k);
}

/* --- the reel's other three walls --------------------------------------- */

const cork = () => new THREE.MeshStandardMaterial({ color: '#c8a878', roughness: 0.92 });
const glass = () => new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, roughness: 0.15, metalness: 0 });
const wood = () => new THREE.MeshStandardMaterial({ color: '#c69a63', roughness: 0.8 });

/* a framed print on a wall, drawn on a canvas so it is ours: a thin white frame, an
   off-white mount and one ink drawing. The reference has a framed print beside the shoe
   panel and the cap board, and ours was a blank grey box that read as a stray panel. */
function framedPrint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = 480; c.height = Math.round(480 * (h / w));
  const x = c.getContext('2d');
  draw(x, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const g = new THREE.Group();
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.035),
    new THREE.MeshStandardMaterial({ color: '#f7f5f1', roughness: 0.72 }));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86 }));
  art.position.z = 0.019;
  g.add(back, art);
  return g;
}

function inkPaper(x, W, H) {
  x.fillStyle = '#f4f1ea';
  x.fillRect(0, 0, W, H);
}

function sneakerArt(x, W, H) {
  inkPaper(x, W, H);
  const s = W / 480;
  x.save();
  x.scale(s, s);
  x.translate(0, (H / s - 480) / 2);
  x.fillStyle = '#23211e';
  x.beginPath();
  x.moveTo(64, 356);
  x.bezierCurveTo(66, 300, 96, 258, 150, 252);
  x.lineTo(206, 248);
  x.bezierCurveTo(240, 214, 292, 208, 322, 236);
  x.bezierCurveTo(360, 272, 396, 300, 424, 314);
  x.bezierCurveTo(452, 328, 462, 340, 462, 356);
  x.lineTo(462, 372);
  x.bezierCurveTo(462, 384, 452, 390, 438, 390);
  x.lineTo(88, 390);
  x.bezierCurveTo(72, 390, 64, 384, 64, 372);
  x.closePath();
  x.fill();
  // sole
  x.fillRect(60, 394, 406, 14);
  // laces and collar, knocked out of the silhouette
  x.strokeStyle = '#f4f1ea';
  x.lineWidth = 9;
  x.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    x.moveTo(232 + i * 30, 262 + i * 12);
    x.lineTo(258 + i * 30, 240 + i * 12);
    x.stroke();
  }
  x.beginPath();
  x.moveTo(206, 250);
  x.bezierCurveTo(238, 268, 276, 272, 306, 258);
  x.stroke();
  x.restore();
}

function capArt(x, W, H) {
  inkPaper(x, W, H);
  const s = W / 480;
  x.save();
  x.scale(s, s);
  x.translate(0, (H / s - 480) / 2);
  x.fillStyle = '#23211e';
  x.beginPath();
  x.moveTo(96, 330);
  x.bezierCurveTo(96, 214, 160, 150, 244, 150);
  x.bezierCurveTo(328, 150, 392, 214, 392, 330);
  x.closePath();
  x.fill();
  // brim
  x.beginPath();
  x.moveTo(96, 330);
  x.bezierCurveTo(96, 356, 150, 372, 244, 372);
  x.bezierCurveTo(330, 372, 400, 366, 428, 344);
  x.bezierCurveTo(404, 336, 392, 330, 392, 330);
  x.closePath();
  x.fill();
  // button and seams
  x.beginPath();
  x.arc(244, 148, 13, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = '#f4f1ea';
  x.lineWidth = 8;
  x.lineCap = 'round';
  for (const dx of [-56, 0, 56]) {
    x.beginPath();
    x.moveTo(244 + dx * 0.25, 160);
    x.quadraticCurveTo(244 + dx * 0.8, 240, 244 + dx, 326);
    x.stroke();
  }
  x.restore();
}


function buildShoeWall() {
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.95, 2.9), cork());
  panel.position.set(ROOM.x - 0.03, 1.95, 0);
  panel.receiveShadow = true;
  scene.add(panel);

  for (let row = 0; row < 3; row++) {
    const y = 2.30 - row * 0.50 - 0.16;
    for (let col = 0; col < 3; col++) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.022, 0.62), glass());
      sh.position.set(ROOM.x - 0.20, y, (col - 1) * 0.62);
      scene.add(sh);
    }
  }

  // black sign on chains, like the reference
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#15151a'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#f4f2ee';
  x.font = '700 62px Helvetica, Arial, sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.letterSpacing = '10px';
  x.fillText('SHOES', 256, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.24, 0.02),
    [new THREE.MeshStandardMaterial({ color: '#15151a' }), new THREE.MeshStandardMaterial({ color: '#15151a' }),
     new THREE.MeshStandardMaterial({ color: '#15151a' }), new THREE.MeshStandardMaterial({ color: '#15151a' }),
     new THREE.MeshStandardMaterial({ map: tex }), new THREE.MeshStandardMaterial({ map: tex })]);
  sign.position.set(ROOM.x - 0.55, 3.02, -0.95);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  for (const sgn of [-1, 1]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.34, 6), new THREE.MeshStandardMaterial({ color: '#2a2a2c', metalness: 0.8, roughness: 0.4 }));
    chain.position.set(ROOM.x - 0.55, 3.31, -0.95 + sgn * 0.36);
    scene.add(chain);
  }

  // framed print beside the shoe panel, clear of the panel's edge
  const print = framedPrint(0.72, 0.95, sneakerArt);
  print.position.set(ROOM.x - 0.07, 2.02, 2.08);
  print.rotation.y = -Math.PI / 2;
  scene.add(print);
}

function buildCapWall() {
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 2.4), cork());
  board.position.set(-ROOM.x + 0.03, 2.10, 0);
  board.receiveShadow = true;
  scene.add(board);
  // pegboard dots
  const dotGeo = new THREE.SphereGeometry(0.012, 6, 5);
  const dotMat = new THREE.MeshStandardMaterial({ color: '#8a7454', roughness: 1 });
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, 9 * 5);
  const m = new THREE.Matrix4();
  let n = 0;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 9; c++) {
      m.makeTranslation(-ROOM.x + 0.06, 1.68 + r * 0.21, (c - 4) * 0.20);
      dots.setMatrixAt(n++, m);
    }
  }
  scene.add(dots);

  const print = framedPrint(0.66, 0.88, capArt);
  print.position.set(-ROOM.x + 0.07, 2.02, 1.92);
  print.rotation.y = Math.PI / 2;
  scene.add(print);
}

function buildBagWall() {
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.9, 0.06), wood());
  back.position.set(0, 1.55, ROOM.z - 0.03);
  back.receiveShadow = true;
  scene.add(back);

  for (const y of [1.72, 1.16]) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.05, 0.34), wood());
    sh.position.set(0, y, ROOM.z - 0.20);
    sh.receiveShadow = true;
    scene.add(sh);
  }
  // the shelf glow sat 0.1 in front of the lower packs with intensity 6, so it blew their
  // front faces out and they read as ghosts; kept as a soft warm fill, further back and dimmer
  const glow = new THREE.PointLight(0xfff0d8, 1.8, 3.2, 2);
  glow.position.set(0, 2.25, ROOM.z - 0.62);
  scene.add(glow);

  // five hooks for the small bags
  for (let i = 0; i < 5; i++) {
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.10, 8), new THREE.MeshStandardMaterial({ color: '#2a2a2c', metalness: 0.7, roughness: 0.4 }));
    hook.position.set((i - 2) * 0.40, 2.66, ROOM.z - 0.10);
    hook.rotation.x = Math.PI / 2;
    scene.add(hook);
  }
}

let railMat = null;
let brandMesh = null;
function fitBrand(visW) {
  if (!brandMesh) return;
  // the reel's wordmark is about a tenth of the frame width; at 0.315 ours read three
  // times that once the rail pulled back to the reel's zoom
  const k = (visW * 0.105) / 1.372;
  brandMesh.scale.set(k, k, 1);
}
function buildRail() {
  const metal = new THREE.MeshStandardMaterial({ color: '#c9c4ba', roughness: 0.35, metalness: 0.55, transparent: true, opacity: 1 });
  railMat = metal;
  const len = RAIL_LEN;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0105, len, 20), metal);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(RAIL_CX, RAIL_Y, RAIL_Z);
  bar.castShadow = false;
  scene.add(bar);

  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), metal);
    cap.castShadow = false;
    cap.position.set(RAIL_CX + s * len / 2, RAIL_Y, RAIL_Z);
    scene.add(cap);

    const armLen = RAIL_Z - WALL_Z + 0.02;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, armLen, 12), metal);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(RAIL_CX + s * (len / 2 - 0.05), RAIL_Y, WALL_Z + armLen / 2);
    scene.add(arm);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.012), metal);
    plate.position.set(RAIL_CX + s * (len / 2 - 0.05), RAIL_Y, WALL_Z + 0.008);
    scene.add(plate);
  }
}

/* ----------------------------------------------------------------- items */

const items = [];
const pickables = [];

// the flat-coloured pieces lost their albedo map, and with it the shading that reads as fabric.
// A canvas-built normal map puts vertical creases back: soft bands tilted left and right, so a
// piece has a fall of folds down it instead of one smooth slab.
const foldNormalTex = (() => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(128,128,255)';
  g.fillRect(0, 0, 256, 256);
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 256, w = 3 + rnd() * 14, tilt = (rnd() - 0.5) * 90;
    const grad = g.createLinearGradient(x - w, 0, x + w, 0);
    const amp = 0.25 + rnd() * 0.45;
    grad.addColorStop(0.0, 'rgba(128,128,255,0)');
    grad.addColorStop(0.35, 'rgba(' + Math.round(128 + 90 * amp) + ',' + Math.round(128 + tilt * amp) + ',255,0.85)');
    grad.addColorStop(0.7, 'rgba(' + Math.round(128 - 90 * amp) + ',' + Math.round(128 - tilt * amp) + ',255,0.85)');
    grad.addColorStop(1.0, 'rgba(128,128,255,0)');
    g.fillStyle = grad;
    g.save(); g.translate(x, 0); g.rotate(tilt * 0.004); g.fillRect(-w, -256, w * 2, 768); g.restore();
  }
  const tx = new THREE.CanvasTexture(c);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(2, 1.6);
  return tx;
})();

// a colour-side fold map: soft dark creases down the piece, so the shading break survives
// whatever the lights do. It multiplies the flat colour, it is not a second colour.
const foldTex = (() => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 512);
  let seed = 19;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 30; i++) {
    const x = rnd() * 256;
    const w = 5 + rnd() * 26;
    const tilt = (rnd() - 0.5) * 60;
    const dark = 0.06 + rnd() * 0.16;
    const grad = g.createLinearGradient(x - w, 0, x + w, 0);
    grad.addColorStop(0.0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.45, 'rgba(0,0,0,' + dark.toFixed(3) + ')');
    grad.addColorStop(0.62, 'rgba(0,0,0,' + (dark * 0.55).toFixed(3) + ')');
    grad.addColorStop(1.0, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.save(); g.translate(x, 256); g.rotate(tilt * 0.006); g.fillRect(-w, -512, w * 2, 1024); g.restore();
  }
  // the hem gathers: a soft dark band where the fabric bunches above the bottom edge
  const hg = g.createLinearGradient(0, 470, 0, 512);
  hg.addColorStop(0, 'rgba(0,0,0,0)');
  hg.addColorStop(1, 'rgba(0,0,0,0.16)');
  g.fillStyle = hg; g.fillRect(0, 470, 256, 42);
  const tx = new THREE.CanvasTexture(c);
  tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
})();
const woodMat = new THREE.MeshStandardMaterial({ color: '#8a7a5e', roughness: 0.78, metalness: 0.02 });
const wireMat = new THREE.MeshStandardMaterial({ color: '#9fa1a4', roughness: 0.3, metalness: 0.9 });

function buildHanger(topLocal, hookLocal, z, barW = 0.30, s = 1) {
  // every dimension is a fraction of the garment's own height, so a hanger built for a
  // fitted model reads the same as one built for a flat cut-out.
  // The reference hanger reads as three things above the collar: two pale wooden shoulders in a
  // shallow V, a thin wire, and a hook that clears the rod so it is seen against the wall.
  const g = new THREE.Group();
  for (const sgn of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.135 * s, 0.019 * s, 0.022 * s), woodMat);
    arm.position.set(sgn * 0.062 * s, topLocal + 0.040 * s, z - 0.010 * s);
    arm.rotation.z = sgn * 0.30;
    g.add(arm);
  }
  const apex = topLocal + 0.062 * s;
  const wireLen = Math.max(0.02 * s, hookLocal - apex);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0040 * s, 0.0040 * s, wireLen, 8), wireMat);
  stem.position.set(0, apex + wireLen / 2, z);
  g.add(stem);

  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.030 * s, 0.0042 * s, 8, 28, Math.PI * 1.6), wireMat);
  hook.position.set(0, hookLocal, z);
  hook.rotation.z = -Math.PI * 0.30;
  g.add(hook);
  return g;
}

function buildHook(topLocal, hookLocal, z, s = 1) {
  const g = new THREE.Group();
  const wireLen = Math.max(0.02 * s, hookLocal - topLocal);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0040 * s, 0.0040 * s, wireLen, 8), wireMat);
  stem.position.set(0, topLocal + wireLen / 2, z);
  g.add(stem);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.030 * s, 0.0042 * s, 8, 28, Math.PI * 1.6), wireMat);
  hook.position.set(0, hookLocal, z);
  hook.rotation.z = -Math.PI * 0.30;
  g.add(hook);
  return g;
}

function productSize(p) {
  if (p.category === 'clothing') return isMobile() ? 0.56 : 0.60;
  if (p.category === 'caps') return 0.24;
  if (p.category === 'shoes') return 0.28;
  if (p.category === 'bags') return p.row === 1 ? 0.46 : 0.30;
  return 0.6;
}

const softShadowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(40,36,30,0.55)');
  g.addColorStop(0.55, 'rgba(40,36,30,0.22)');
  g.addColorStop(1, 'rgba(40,36,30,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

function silhouetteShadow(src) {
  const c = document.createElement('canvas');
  const w = Math.min(220, src.width || 220);
  const h = Math.max(1, Math.round(w * (src.height || 220) / (src.width || 220)));
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.filter = 'blur(5px)';
  x.drawImage(src, 0, 0, w, h);
  x.filter = 'none';
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#241f19';
  x.fillRect(0, 0, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let group3d = null;

// The cut-outs were made against a white background, so their edge pixels are a blend of
// cloth and paper: that pale rim is what drew a halo around every piece and made them read
// as stickers on the wall. Tighten the alpha ramp so the paper-thin fringe is thrown away
// and the edge that survives is cloth, then build a blurred silhouette of the same alpha
// for the shadow the piece throws on the wall.
function cleanCutout(tex) {
  const im = tex.image;
  if (!im || !im.width) return { clean: tex, shadow: null };
  const w = Math.min(im.width, 900), h = Math.max(1, Math.round(w * im.height / im.width));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const cx = c.getContext('2d');
  cx.drawImage(im, 0, 0, w, h);
  const id = cx.getImageData(0, 0, w, h);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    if (a <= 0.02) { d[i + 3] = 0; continue; }
    // 0 below 0.30, 1 above 0.78: the fringe never reaches the frame
    const a2 = Math.min(1, Math.max(0, (a - 0.30) / 0.48));
    if (a < 0.78) {
      const inv = (1 - a) * 1.0;
      for (let k = 0; k < 3; k++) {
        const v = (d[i + k] - inv * 255) / Math.max(a, 0.35);
        d[i + k] = Math.max(0, Math.min(255, v));
      }
    }
    d[i + 3] = Math.round(a2 * 255);
  }
  // the reference's garments read deeper and more saturated than the photographs do as
  // delivered: pull each cut-out's chroma up around its own luminance and add a little contrast
  // so the cloth keeps its value range at page size
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const l2 = (l - 128) * 1.07 + 128;
    const sat = 1.42;
    d[i]     = Math.max(0, Math.min(255, l2 + (r - l) * sat));
    d[i + 1] = Math.max(0, Math.min(255, l2 + (g - l) * sat));
    d[i + 2] = Math.max(0, Math.min(255, l2 + (b - l) * sat));
  }
  cx.putImageData(id, 0, 0);
  const clean = new THREE.CanvasTexture(c);
  clean.colorSpace = THREE.SRGBColorSpace;
  clean.anisotropy = tex.anisotropy || 1;
  clean.needsUpdate = true;

  const sc = document.createElement('canvas');
  sc.width = Math.max(4, Math.round(w / 2)); sc.height = Math.max(4, Math.round(h / 2));
  const sx2 = sc.getContext('2d');
  sx2.filter = 'blur(' + Math.max(5, Math.round(sc.width * 0.030)) + 'px)';
  sx2.drawImage(c, 0, 0, sc.width, sc.height);
  sx2.filter = 'none';
  sx2.globalCompositeOperation = 'source-in';
  sx2.fillStyle = '#000';
  sx2.fillRect(0, 0, sc.width, sc.height);
  const shadow = new THREE.CanvasTexture(sc);

  // a normal map read off the photograph's own luminance: the folds printed in the image
  // become surface relief, so the room's light rakes across the cloth instead of the plane
  // passing it straight through. Small copy: only the broad shape of the folds matters.
  const nw = Math.min(420, w), nh = Math.max(2, Math.round(nw * h / w));
  const nc = document.createElement('canvas'); nc.width = nw; nc.height = nh;
  const ncx = nc.getContext('2d');
  ncx.drawImage(c, 0, 0, nw, nh);
  const nd = ncx.getImageData(0, 0, nw, nh);
  const src = nd.data;
  const lum = new Float32Array(nw * nh);
  for (let i = 0, k = 0; i < src.length; i += 4, k++) {
    const a = src[i + 3] / 255;
    lum[k] = a < 0.35 ? 0 : (0.299 * src[i] + 0.587 * src[i + 1] + 0.114 * src[i + 2]) / 255;
  }
  const STR = 2.6;
  const nout = ncx.createImageData(nw, nh);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const xm = x > 0 ? x - 1 : x, xp = x < nw - 1 ? x + 1 : x;
      const ym = y > 0 ? y - 1 : y, yp = y < nh - 1 ? y + 1 : y;
      const dx = (lum[y * nw + xp] - lum[y * nw + xm]) * STR;
      const dy = (lum[yp * nw + x] - lum[ym * nw + x]) * STR;
      const nx2 = -dx, ny2 = -dy, nz2 = 1;
      const len = Math.sqrt(nx2 * nx2 + ny2 * ny2 + nz2 * nz2) || 1;
      const i = (y * nw + x) * 4;
      nout.data[i] = Math.round((nx2 / len * 0.5 + 0.5) * 255);
      nout.data[i + 1] = Math.round((ny2 / len * 0.5 + 0.5) * 255);
      nout.data[i + 2] = Math.round((nz2 / len * 0.5 + 0.5) * 255);
      nout.data[i + 3] = 255;
    }
  }
  ncx.putImageData(nout, 0, 0);
  const normal = new THREE.CanvasTexture(nc);
  normal.colorSpace = THREE.NoColorSpace;
  return { clean, shadow, normal };
}

function makeItem(p) {
  let tex, canvas = null, aspect = p.aspect;
  if (p.photo) {
    tex = p.photo;
    aspect = tex.image.width / tex.image.height;
    if (p.studio && p.alphaImg) {
      const SW = tex.image.width, SH = tex.image.height;
      const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH;
      const cx2 = cv.getContext('2d');
      cx2.drawImage(tex.image, 0, 0, SW, SH);
      // the cut-out was pasted into the sweep at 78% of the card height, 14% down: the alpha
      // has to land on exactly that rectangle or the backdrop survives around the piece
      const av = document.createElement('canvas'); av.width = SW; av.height = SH;
      const aW = SH * 0.78 * p.alphaImg.width / p.alphaImg.height;
      const aH = SH * 0.78;
      const acx = av.getContext('2d');
      acx.drawImage(p.alphaImg, (SW - aW) / 2, SH * 0.14, aW, aH);
      const ad = acx.getImageData(0, 0, SW, SH).data;
      const bd = cx2.getImageData(0, 0, SW, SH).data;
      for (let i = 0; i < ad.length; i += 4) {
        const a = ad[i + 3] / 255;
        if (a <= 0.02 || a >= 0.985) continue;
        // pull the sweep back out of the rim: the edge pixel was cloth over the backdrop
        const y = Math.floor((i / 4) / SW);
        const t2 = y / (SH - 1);
        const br = 246 - 14 * t2, bg2 = 242 - 14 * t2, bb = 230 - 16 * t2;
        bd[i] = Math.max(0, Math.min(255, (bd[i] - br * (1 - a)) / a));
        bd[i + 1] = Math.max(0, Math.min(255, (bd[i + 1] - bg2 * (1 - a)) / a));
        bd[i + 2] = Math.max(0, Math.min(255, (bd[i + 2] - bb * (1 - a)) / a));
      }
      cx2.putImageData(new ImageData(new Uint8ClampedArray(bd), SW, SH), 0, 0);
      cx2.globalCompositeOperation = 'destination-in';
      cx2.drawImage(av, 0, 0);
      const dd = cx2.getImageData(0, 0, SW, SH).data;
      let x0 = SW, y0 = SH, x1 = -1, y1 = -1;
      for (let y = 0; y < SH; y++) {
        for (let x = 0; x < SW; x++) {
          if (dd[(y * SW + x) * 4 + 3] > 8) {
            if (x < x0) x0 = x; if (x > x1) x1 = x;
            if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
        }
      }
      let out = cv;
      if (x1 > x0 && y1 > y0) {
        const pad = 3;
        x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
        x1 = Math.min(SW - 1, x1 + pad); y1 = Math.min(SH - 1, y1 + pad);
        const cw = x1 - x0 + 1, chh = y1 - y0 + 1;
        const tc = document.createElement('canvas'); tc.width = cw; tc.height = chh;
        tc.getContext('2d').drawImage(cv, x0, y0, cw, chh, 0, 0, cw, chh);
        out = tc;
      }
      canvas = out;
      tex = new THREE.CanvasTexture(out);
      aspect = out.width / out.height;
    }
  } else {
    canvas = paintProduct(p, 1000);
    tex = new THREE.CanvasTexture(canvas);
    aspect = canvas.width / canvas.height;
  }
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  // a photographed piece gets its matte cleaned and a silhouette shadow built from it;
  // a painted one already has a clean edge
  let shadowTex = null, normalTex = null;
  if (p.img) {
    const cleaned = cleanCutout(tex);
    tex = cleaned.clean;
    shadowTex = cleaned.shadow;
    normalTex = cleaned.normal;
  }

  let h = productSize(p);
  if (p.category === 'clothing' && !(p.glb && hasGarment(p.glb) && !new URLSearchParams(location.search).has('flat'))) {
    const projW = h * aspect * Math.cos(PHOTO_YAW);
    if (projW > PHOTO_MAX_PROJ) h *= PHOTO_MAX_PROJ / projW;
  }
  const params = new URLSearchParams(location.search);
  const wantModel = p.category === 'clothing' && !!p.glb && !params.has('flat') && hasGarment(p.glb);
  const w = h * aspect;
  const geo = new THREE.PlaneGeometry(w, h, 26, 26);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const nx = x / (w / 2);
    const ny = y / (h / 2);
    const FLAT = !new URLSearchParams(location.search).has('curve');
    const bulge = FLAT ? 0 : 0.055 * (1 - nx * nx) * (1 - 0.25 * ny * ny);
    const drape = FLAT ? 0 : 0.006 * Math.sin(y * 11 + p.id.length) + 0.004 * Math.cos(x * 9);
    pos.setZ(i, bulge + drape);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    normalMap: normalTex || null,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 1,
    metalness: 0,
    color: 0xffffff
  });

  let mesh = new THREE.Mesh(geo, mat);
  // the piece sits off the hook, not centred on it: the shoulder takes the weight on one side
  if (p.category === 'clothing') mesh.position.x = w * 0.055;
  const USE_GM = wantModel;
  let model3d = null;
  if (USE_GM && p.glb) {
    const gm = garmentFor(p.glb, h);
    if (gm) {
      model3d = gm.group;
      model3d.userData.natW = gm.w || gm.size.x;
      model3d.userData.natD = gm.d;
      model3d.userData.collar = gm.collar;
      mesh = null;
      model3d.traverse((o) => { if (!mesh && o.isMesh) mesh = o; });
      if (mesh) mesh.userData.item = null;
    }
  }
  const USE3D = new URLSearchParams(location.search).has('g3d');
  if (USE3D && p.category === 'clothing') {
    const g = makeGarment(tex, { w, h, depth: 0.10 });
    mesh = g.front;
    group3d = g.group;
  }
  // a photographed piece casts a real shadow: the alpha-tested plane goes into the key
  // light's shadow map, so the wall takes the piece's own outline, raked by the light
  if (p.img) {
    mesh.castShadow = true;
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: tex,
      alphaTest: 0.45,
      side: THREE.DoubleSide
    });
  } else {
    mesh.castShadow = false;
  }

  const group = new THREE.Group();
  if (model3d) { group.add(model3d); }
  else if (typeof group3d !== 'undefined' && group3d) { group.add(group3d); group3d = null; }
  else group.add(mesh);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 2.2, h * 1.15),
    new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, depthWrite: false, opacity: 0.40 })
  );
  shadow.position.set(0, -h * 0.62, -0.072);
  shadow.scale.set(1.25, 1.5, 1);
  // A garment-shaped drop shadow behind the piece: the piece's own cleaned alpha, blurred,
  // pushed right and down the way the reel's left-hand light throws it, so the wall darkens
  // in the piece's own outline and the piece sits on the wall instead of floating in front.
  const drop = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.16, h * 1.06),
    new THREE.MeshBasicMaterial({
      map: shadowTex || tex,
      color: shadowTex ? 0x241d14 : 0x241f19,
      transparent: true,
      opacity: shadowTex ? 0.82 : 0.20,
      depthWrite: false
    })
  );
  drop.position.set(w * 0.10, -h * 0.15, -0.045);
  drop.renderOrder = -1;
  // the drop copy is a garment trick: on the shelf walls it lands in front of the piece and
  // shows the cut-out as a ghost, so only the clothing wall gets it
  if (p.category !== 'clothing') drop.material.opacity = 0;
  if (!new URLSearchParams(location.search).has('noshadow')) {
    if (model3d) {
      // a model gets the soft smear only: its own cast shadow rakes across the wall at an
      // angle the reference never shows
      drop.material.opacity = 0;
      // a long, soft pool of shadow behind the piece, the way the reference wall darkens under
      // the rail, rather than a tight contact smear right under the hem
      shadow.material.opacity = 0.20;
      shadow.scale.set(1.30, 1.55, 1);
      shadow.position.set(0, -h * 0.62, -0.075);
      group.add(shadow);
      // a tighter, darker contact shadow right under the hem: the pool alone read as haze,
      // and the reel's wall goes properly dark where each piece meets it
      const contact = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 1.30, h * 0.30),
        new THREE.MeshBasicMaterial({ map: softShadowTex, color: 0x2a231a, transparent: true, depthWrite: false, opacity: 0.34 })
      );
      contact.position.set(0, -h * 0.46, -0.070);
      group.add(contact);
      const sideShade = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 1.05, h * 1.10),
        new THREE.MeshBasicMaterial({ map: softShadowTex, color: 0x2a231a, transparent: true, depthWrite: false, opacity: 0.30 })
      );
      sideShade.position.set(w * 0.55, -h * 0.14, -0.068);
      group.add(sideShade);
      model3d.traverse((o) => { o.castShadow = false; });
    }
    else { group.add(drop); group.add(shadow); }
  }

  // a photographed piece already carries its own hanger in the image, so it gets no 3D one:
  // the two together read as a hanger floating above a hanger
  const photoPiece = p.category === 'clothing' && p.img && !model3d;
  const hangs = ['clothing', 'shirts'].includes(p.category) && p.hanger !== false && !photoPiece;
  let hookF = 0;
  if (photoPiece && tex.image && tex.image.width) {
    try {
      const im = tex.image;
      const cw = Math.min(im.width, 220);
      const chh = Math.min(im.height, Math.round(220 * im.height / im.width));
      const cc = document.createElement('canvas'); cc.width = cw; cc.height = chh;
      const cx2 = cc.getContext('2d'); cx2.drawImage(im, 0, 0, cw, chh);
      const dd = cx2.getImageData(0, 0, cw, chh).data;
      outer: for (let y = 0; y < chh; y++) {
        for (let x = 0; x < cw; x++) {
          if (dd[(y * cw + x) * 4 + 3] > 40) { hookF = y / chh; break outer; }
        }
      }
    } catch (e) { hookF = 0.02; }
  }
  let hangerMesh = null;
  if (p.category === 'clothing' && !hangs && !model3d) {
    // the photograph already carries the hanger; the run from its top up over the rod does not
    hangerMesh = buildHanger(h / 2 - 0.100, h / 2 + 0.148, 0.012);
    group.add(hangerMesh);
  }
  if (hangs && !model3d) {
    // the models are measured after the fit, so their hangers are built there instead
    hangerMesh = buildHanger(h / 2, h / 2 + 0.178, 0.012);
    group.add(hangerMesh);
  }

  // A 15% horizontal squeeze on the cut-out itself: enough to let more pieces share the rail,
  // not enough to distort the garment. No yaw - the pieces stay square to the camera.
  let yawBase = 0;
  // the reference hangs each piece turned on the hanger: you see it at an angle, the near
  // shoulder toward the camera, not laid flat and facing you. Alternating sides keeps the row
  // from reading as one repeated stamp.
  if (p.category === 'clothing') {
    const n = parseInt(String(p.id).replace(/\D/g, ''), 10) || 0;
    yawBase = (n % 2 ? 1 : -1) * 0.40;
  }
  let sx = 1;
  if (p.category === 'clothing') {
    // every piece is normalised to the same on-screen width, so ten of them sit shoulder to
    // shoulder across the frame at the reference's 0.31 height
    // ten pieces plus nine gaps of 0.23 of a piece must total the frame width, so each piece
    // reads at frame / 12.07 - the reel's proportion - with every piece fully inside the frame
    const target = isMobile() ? 0.30 : 0.3405;
    sx = Math.max(0.30, Math.min(0.95, target / Math.max(0.01, h * aspect * Math.cos(PHOTO_YAW))));
  }
  const it = {
    data: p, group, mesh, canvas, tex,
    drop, soft: shadow, hv: 0, tapReveal: false, model: model3d,
    h, w: model3d ? h * 0.26 : w, hangs, yawBase, sx: model3d ? 1 : sx, hanger: hangerMesh,
    collar: model3d ? model3d.userData.collar : null,
    modelH0: h, hookF,
    slot: 0,
    // live transform
    px: 0, py: 0, pz: 0, sc: 1, op: 1,
    // targets
    tx: 0, ty: 0, tz: 0, ts: 1, to: 1,
    hover: 0, hoverTarget: 0,
    sway: Math.random() * Math.PI * 2
  };
  // the boards carry the pieces as a long soft smear running toward the camera: a flat quad
  // on the floor, the piece's own photograph flipped, fading out as it comes forward
  if (p.category === 'clothing' && !model3d) {
    const fc = document.createElement('canvas');
    fc.width = 16; fc.height = 256;
    const fx = fc.getContext('2d');
    const fg = fx.createLinearGradient(0, 0, 0, 256);
    fg.addColorStop(0.00, 'rgba(255,255,255,0.95)');
    fg.addColorStop(0.45, 'rgba(255,255,255,0.42)');
    fg.addColorStop(1.00, 'rgba(255,255,255,0)');
    fx.fillStyle = fg; fx.fillRect(0, 0, 16, 256);
    const fadeTex = new THREE.CanvasTexture(fc);
    const smearMat = new THREE.MeshBasicMaterial({
      map: tex, transparent: true, opacity: 0.10, depthWrite: false,
      alphaMap: fadeTex, side: THREE.DoubleSide
    });
    const smear = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, 1.5), smearMat);
    smear.rotation.x = -Math.PI / 2;
    smear.rotation.z = Math.PI;
    smear.position.set(0, FLOOR_Y + 0.012, WALL_Z + 0.86);
    scene.add(smear);
    it.smear = smear;
  }
  if (model3d && p.tint) {
    model3d.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      o.material = o.material.clone();
      if (p.tint.length === 3 && p.tint[0] > 0 && p.tint[1] > 0 && p.tint[2] > 0 && p.flat) {
        o.material.map = foldTex;
        const hex = '#' + [0, 1, 2].map((k) => Math.round(Math.min(1, Math.max(0, p.tint[k])) * 255).toString(16).padStart(2, '0')).join('');
        o.material.color.setStyle(hex);
        o.material.roughness = 0.9;
        o.material.normalMap = foldNormalTex;
        o.material.normalScale.set(1.15, 1.15);
      } else {
        o.material.color.multiply(new THREE.Color(p.tint[0], p.tint[1], p.tint[2]));
      }
      o.material.needsUpdate = true;
    });
  }
  items.push(it);
  if (model3d) {
    model3d.traverse((o) => { if (o.isMesh) { o.userData.item = it; pickables.push(o); } });
  } else {
    pickables.push(mesh);
    mesh.userData.item = it;
  }
  scene.add(group);
  return it;
}

/* --------------------------------------------------------------- layout */

// the camera's world matrix and its inverse must match its current pose before a projection;
// three only refreshes them during render, which is too late for the fit
function syncCamera() {
  camera.updateMatrixWorld(true);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
}

let activeCat = 'clothing';
let selected = null;

function slotFor(it, i, n) {
  const p = it.data;
  const w = WALLS[p.category] || WALLS.clothing;
  if (p.category === 'clothing') {
    // the reel leaves clear wall between pieces: each piece is followed by a gap of about a
    // fifth of its own width, so the row runs wider than the frame and drags to the ends
    const R = -0.354;
    const cl = items.filter((x) => x.data.category === 'clothing');
    const wOf = (x) => (x.model ? x.w * x.sx : x.w * x.sx * Math.cos(PHOTO_YAW));
    let x = 0;
    for (let k = 0; k < i && k < cl.length; k++) x += wOf(cl[k]) * (1 + R);
    x += wOf(it) / 2;
    let total = 0;
    for (const c of cl) total += wOf(c) * (1 + R);
    if (cl.length) total -= wOf(cl[cl.length - 1]) * R;
    // models hang a little lower so the collar sits under the rod and only the hook is above it
    // a narrow frame shows fewer pieces at the same world pitch, which reads as a sparse rail:
    // pull the row together so the gaps stay a fifth of a piece on a phone too
    // the pieces are narrower than they were when this was tuned, so 0.60 piled them on
    // top of each other on a phone; 0.92 keeps the desktop gaps at any width
    const tight = isMobile() ? 0.92 : 1;
    return [(x - total / 2) * tight + ROW_CX, RAIL_Y - it.h / 2 - 0.055 + (it.model ? 0.049 - it.h * 0.05 : -0.108), (it.model ? RAIL_Z : WALL_Z + 0.12) + (i % 2 ? 0.02 : 0)];
  }
  if (p.category === 'shoes') {
    const row = Math.floor(i / 3), col = i % 3;
    return [ROOM.x - 0.26, 2.30 - row * 0.50 - 0.14 + it.h / 2, (col - 1) * 0.62];
  }
  if (p.category === 'caps') {
    const row = Math.floor(i / 4), col = i % 4;
    return [-ROOM.x + 0.34, 2.34 - row * 0.44, (col - 1.5) * 0.44];
  }
  // bags: five small bags on hooks, four packs on two shelves
  if (p.row === 1) {
    const k = i - 5;
    const shelf = k < 2 ? 0 : 1;
    const col = k % 2;
    // in front of the board's front face: at ROOM.z - 0.26 the packs sat inside the board's
    // depth and its edge cut across their lower half
    return [(col - 0.5) * 0.60, (shelf === 0 ? 1.745 : 1.185) + it.h / 2, ROOM.z - 0.40];
  }
  return [(i - 2) * 0.40, 2.52, ROOM.z - 0.18];
}

// The reel's pieces read at about 7.4% of the frame width at rest, where each hangs turned
// nearly side-on. Solve the world height that lands that projected width on screen, using the
// camera distance the layout actually settled on, and scale every garment model to it.
// debug: report each piece's on-screen bounding box in percent of the frame
function probePieces() {
  const v = new THREE.Vector3();
  const out = [];
  fittedFor = null;
  maybeFit();
  for (const it of items) {
    if (it.data.category !== 'clothing') continue;
    const box = new THREE.Box3().setFromObject(it.model);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
      v.project(camera);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x);
      y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    out.push(`${it.data.id} w=${(100 * (x1 - x0) / 2).toFixed(1)}% h=${(100 * (y1 - y0) / 2).toFixed(1)}% x=${(100 * (x0 + 1) / 2).toFixed(1)}..${(100 * (x1 + 1) / 2).toFixed(1)} boxY=${(box.max.y - box.min.y).toFixed(3)} itH=${it.h.toFixed(3)} sc=${it.sc.toFixed(2)} modelSc=${it.model ? it.model.scale.x.toFixed(3) : '-'}`);
  }
  const hg = items.find((x) => x.model && x.hanger);
  if (hg) {
    const wp = new THREE.Vector3(); hg.hanger.getWorldPosition(wp);
    const hp = hg.hanger.children[hg.hanger.children.length - 1];
    const hwp = new THREE.Vector3(); hp.getWorldPosition(hwp);
    const sp = hwp.clone().project(camera);
    out.push(`HOOK world=${wp.y.toFixed(2)} hookY=${hwp.y.toFixed(2)} rodY=${RAIL_Y.toFixed(2)} hookScreenY=${(100*(1-sp.y)/2).toFixed(1)}% visible=${hg.hanger.visible}`);
  } else out.push('HOOK none');
  console.log('PROBE ' + out.join(' | '));
}

function fitModels() {
  // scale each garment so it reads at FIT_H of the frame from the camera the rail view
  // settles on. Measured off the model's own world box and iterated, so a model whose
  // stored height is not its drawn height still lands on the number.
  // The camera matrices must be in step with the pose before anything is measured through
  // them: on the boot path nothing has been rendered yet, so camera.matrixWorld still held
  // the identity and every projection below measured the wrong frame. That is what let the
  // same page land on two different rail sizes depending on whether a frame had been drawn.
  syncCamera();
  const t = Math.tan((camera.fov * Math.PI) / 360);
  for (const it of items) {
    if (!it.model) continue;
    it.model.scale.setScalar(1);
    // measure the piece as the rail shows it: turned off the wall, not square to the camera
    it.group.rotation.y = it.model ? MODEL_YAW : PHOTO_YAW;
    it.group.updateMatrixWorld(true);
    const anchor = new THREE.Vector3(it.tx || it.px || 0, RAIL_Y, RAIL_Z);
    const d = camera.position.distanceTo(anchor);
    // Ten in frame at the reel's proportions, at any viewport. A piece is fitted to a share
    // of the frame height, so on a narrower frame the same row covers more of the width and
    // the ends run off: at 1000x970 the row spanned 142% and only seven pieces showed. Drive
    // the height from the frame's aspect as well, so the row always lands inside the frame.
    // a phone keeps the reel's own overflow (the row drags sideways there); desktop frames
    // that are narrower than 16:9 shrink the row instead, with a floor so it never goes tiny
    const aspectFit = isMobile() ? 1 : Math.max(0.55, Math.min(1, camera.aspect / 1.77));
    const target = FIT_H * aspectFit * 2 * t * d;
    for (let pass = 0; pass < 2; pass++) {
      const bb = new THREE.Box3().setFromObject(it.model);
      const hh = Math.max(0.02, bb.max.y - bb.min.y);
      it.model.scale.multiplyScalar(target / hh);
      it.group.updateMatrixWorld(true);
    }
    // the height fit is done; now put every piece on the reel's 8.1% projected width,
    // measured through the camera rather than trusted from the model's own proportions
    const WANT_W = 0.115;
    // one exact step, not a loop of clamped ones: the projected width is linear in scale.x at
    // a fixed pose, so a single solve lands on the target. A loop of clamped passes did not
    // converge and left the row at a different size depending on how many times the fit ran.
    it.group.updateMatrixWorld(true);
    for (let pass = 0; pass < 3; pass++) {
      const b = new THREE.Box3().setFromObject(it.model);
      const p = new THREE.Vector3();
      let x0 = 1e9, x1 = -1e9;
      for (let k = 0; k < 4; k++) {
        p.set(k & 1 ? b.max.x : b.min.x, (b.min.y + b.max.y) / 2, k & 2 ? b.max.z : b.min.z).project(camera);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
      }
      const frac = Math.max(0.001, (x1 - x0) / 2);
      it.model.scale.x *= THREE.MathUtils.clamp(WANT_W / frac, 0.12, 2.5);
    }
    // what the piece actually covers on screen, in world units at the rail: the row is pitched
    // by this, not by the turned model's bounding box, which is nearly twice as wide and is
    // what pushed the ends of the row off the frame
    {
      const b = new THREE.Box3().setFromObject(it.model);
      const p = new THREE.Vector3();
      let x0 = 1e9, x1 = -1e9;
      for (let k = 0; k < 4; k++) {
        p.set(k & 1 ? b.max.x : b.min.x, (b.min.y + b.max.y) / 2, k & 2 ? b.max.z : b.min.z).project(camera);
        x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
      }
      it.pw = Math.max(0.02, ((x1 - x0) / 2) * 2 * t * camera.aspect * d);
    }
    const bb = new THREE.Box3().setFromObject(it.model);
    it.h = Math.max(0.02, bb.max.y - bb.min.y);
    it.w = Math.max(0.02, bb.max.x - bb.min.x);
    // the reel's pieces are turned on the rail, so each reads narrower than its box: ours
    // touched shoulder to shoulder where the reference leaves 4-22px of wall and hook between
    // them. The row keeps its measured span; only the garment in each slot narrows.
    it.model.scale.x *= 0.62;
    it.model.scale.z *= 0.94;
    it.baseSX = it.model.scale.x;
  }

  fitHangers();
  if (new URLSearchParams(location.search).has('dims')) {
    window.__items = items; window.__THREE = THREE; window.__loom = { items: items.map((it) => ({ id: it.data.id, model: !!it.model, w: +it.w.toFixed(3), pw: +(it.pw || 0).toFixed(3), tx: +it.tx.toFixed(3), h: +it.h.toFixed(3) })), aspect: camera.aspect, fov: camera.fov };
  }
}

// a wooden hanger built to the fitted garment: bar across the shoulders, stem and wire hook
// reaching exactly to the rod, so only the hook shows above the collar
function fitHangers() {
  for (const it of items) {
    if (!it.model || !it.hangs) continue;
    if (it.hanger) it.group.remove(it.hanger);
    const h = it.h;
    // hang it off the piece's own collar: the bar sits inside the opening and the wire hook
    // reaches the rod, instead of the hanger hanging off a shoulder at the box centre
    const c = it.collar || { x: 0, y: h / 2, z: 0 };
    // the collar is measured in the model's own frame, but the width solve squeezes the model's
    // x and not the hanger's, so the collar's offset has to carry that squeeze or the hanger
    // ends up hanging beside the neck instead of in it
    const sy = it.model.scale.y || 1;
    const kx = (it.model.scale.x || 1) / sy;
    const cx = 0;
    const cy = c.y * sy;
    const cz = c.z * sy;
    const barY = Math.min(cy - h * 0.075, h / 2 - h * 0.075);
    // the bar is narrower than the collar opening and sits back inside it, so what shows is the
    // hook above the collar and a hint of wood in the neck, the way the reference has it
    it.hanger = buildHanger(barY, h * 0.55 + 0.020, 0, 0.66, 1);
    it.hanger.position.set(cx, 0, cz - h * 0.02);
    it.group.add(it.hanger);
  }
}

// the fit needs the camera in its settled rail position, so it runs from the render loop
// once the camera has arrived; a new category or a new viewport asks for it again
let fittedFor = null;
function maybeFit() {
  if (selected) return;
  const key = `${activeCat}:${window.innerWidth}x${window.innerHeight}:${cam.tdist.toFixed(3)}:${cam.tyaw.toFixed(3)}:${cam.tpivot.y.toFixed(3)}`;
  if (fittedFor === key) return;
  // the rail pose first: on a slow load the fit used to run before the category camera was set,
  // which measured the wrong frame and left the row at whatever size that frame implied
  if (typeof setCatCamera === 'function') setCatCamera();
  if (!INSTANT && Math.abs(cam.dist - cam.tdist) > 0.02) return;
  // put the camera on the rail pose the render will actually use before measuring, or the fit
  // measures a frame the page never shows and the row lands at a different size every load
  cam.yaw = cam.tyaw; cam.pitch = cam.tpitch; cam.pivot.copy(cam.tpivot);
  updateCamera(1);
  camera.updateMatrixWorld(true);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  camera.updateProjectionMatrix();
  // widths change the slot pitch, which changes where each piece sits in the frame, so fit and
  // lay out together twice and let the two settle on each other
  for (let pass = 0; pass < 3; pass++) {
    fitModels();
    layout(false);
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  }
  // snap to the new layout so a still taken straight after the fit is never half-moved
  for (const it of items) {
    it.px = it.tx; it.py = it.ty; it.sc = it.ts; it.op = it.to;
  }
  fittedFor = key;
  if (!new URLSearchParams(location.search).has('skel')) {
    document.body.classList.add('ready');
    // take the placeholder out of the page once it has faded, so a stalled transition can
    // never leave faint bars showing behind the garments
    const skel = document.getElementById('railskeleton');
    if (skel) setTimeout(() => skel.remove(), 700);
  }
}

function layout(animate = true) {
  if (typeof setCatCamera === 'function') setCatCamera();
  if (activeCat === 'store') {
    const byCat = {};
    for (const it of items) {
      const c = it.data.category;
      byCat[c] = byCat[c] || [];
      byCat[c].push(it);
    }
    for (const c of Object.keys(byCat)) {
      const list = byCat[c];
      list.forEach((it, i) => {
        const [x, y, z] = slotFor(it, i, list.length);
        it.tx = x; it.ty = y; it.tz = z;
        it.rotY = (WALLS[c] || WALLS.clothing).yaw + Math.PI + (it.yawBase || 0);
        it.ts = 1; it.to = 1;
      });
    }
    // the rail is centred on the frame, whatever the pitch bookkeeping worked out to: the
    // reference's row sits on the room's centre line, and a row that leans left reads as a
    // mistake before anything else about it is seen
    {
      const cl = byCat.clothing || [];
      if (cl.length) {
        const mid = cl.reduce((a, it) => a + it.tx, 0) / cl.length;
        for (const it of cl) it.tx += ROW_CX - mid;
      }
    }
    return;
  }
  const list = items.filter(it => it.data.category === activeCat);
  const n = list.length;
  list.forEach((it, i) => {
    it.slot = i;
    const [x, y, z] = slotFor(it, i, n);
    it.tx = x; it.ty = y; it.tz = z;
    it.rotY = (WALLS[it.data.category] || WALLS.clothing).yaw + Math.PI + (it.yawBase || 0);
    it.ts = isMobile() ? 0.9 : 1;
    it.to = 1;
  });
  items.filter(it => it.data.category !== activeCat).forEach(it => {
    it.to = 0;
    it.ts = 0.9;
  });
}

/* ----------------------------------------------------------------- camera */

const cam = {
  pan: 0, tpan: 0,
  yaw: 0, pitch: 0, tyaw: 0, tpitch: 0,
  dist: 2.9, tdist: 2.9,
  pivot: new THREE.Vector3(0, 1.5, 0),
  tpivot: new THREE.Vector3(0, 1.5, 0),
  px: 0, py: 0, tpx: 0, tpy: 0
};

function setCatCamera() {
  if (selected) return;
  if (typeof showWallProps === 'function') showWallProps();
  const w = WALLS[activeCat];
  if (activeCat === 'store') {
    cam.tyaw = -0.72; cam.tdist = isMobile() ? 3.4 : 3.0; cam.tpivot.set(0, 1.45, 0);
    return;
  }
  cam.tyaw = w ? w.camYaw : 0;
  if (activeCat === 'clothing') {
    // the rail runs past both edges of the frame: the distance is set so a piece reads at about
    // 31% of the frame height, not so that the whole row fits inside the width
    const halfFov = Math.tan(camera.fov * Math.PI / 360);
    // the rail distance is fixed: it was tuned against the reel's framing, and tying it to the
    // piece size moved the whole room whenever the pieces changed size
    let dist = 5.88;
    cam.tdist = dist;
    cam.tpivot.set(CAM_CX, RAIL_Y - dist * halfFov * 0.198, WALL_Z);
    fitBrand(2 * dist * halfFov * (window.innerWidth / window.innerHeight));
    const look = new URLSearchParams(location.search).get('look');
    if (look) cam.tyaw += parseFloat(look);
  } else {
    const D = { shoes: 0.9, caps: 0.9, bags: 0.9 }[activeCat] || 0.9;
    cam.tdist = isMobile() ? 0.55 : D;
    cam.tpivot.set(0, 1.5, 0);
    fitBrand(2 * cam.tdist * Math.tan(camera.fov * Math.PI / 360) * (window.innerWidth / window.innerHeight));
  }
  if (INSTANT) { cam.dist = cam.tdist; cam.yaw = cam.tyaw; cam.pivot.copy(cam.tpivot); }
}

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
      cam.tyaw = cam.tyaw - dx * 0.0035;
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
  v.y -= hovered.h * 0.5 * (hovered.sc || 1) * (hovered.model ? 1.02 : 1) + (hovered.model ? 0.035 : 0.11);
  v.project(camera);
  const x = (v.x * 0.5 + 0.5) * window.innerWidth;
  // never let the name slide under the nav pill, however far the hem drops
  const y = Math.min((-v.y * 0.5 + 0.5) * window.innerHeight, window.innerHeight - 96);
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
    if (it) {
      // on touch there is no hover: the first tap opens the piece up like a hover,
      // the second tap on the same piece opens the product panel
      if (e.pointerType !== 'mouse' && !it.tapReveal) {
        for (const x of items) x.tapReveal = false;
        it.tapReveal = true;
        hoverEl.textContent = it.data.name;
        hoverEl.classList.add('show');
      } else {
        it.tapReveal = false;
        openProduct(it);
      }
    } else if (selected) {
      closeProduct();
    } else {
      for (const x of items) x.tapReveal = false;
    }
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
  if (c === 'store') return 'Store';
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

  const w = WALLS[p.category] || WALLS.clothing;
  const ip = it.group.position;
  const halfFov = Math.tan(camera.fov * Math.PI / 360);
  const aspect = window.innerWidth / window.innerHeight;
  const wantH = isMobile() ? 0.40 : 0.49;
  const dist = Math.max(0.6, it.h / (2 * halfFov * wantH));
  cam.tpivot.set(ip.x, ip.y + 0.02, ip.z);
  cam.tyaw = w.camYaw;
  cam.tdist = dist;
  const visW = 2 * dist * halfFov * aspect;
  cam.tpan = isMobile() ? 0 : 0.26 * visW;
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
  setCatCamera();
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
  bagCountEl.dataset.empty = '0';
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
  const FORCE_HOVER = new URLSearchParams(location.search).get('hover');
  if (FORCE_HOVER !== null && !selected) {
    const cl0 = items.filter((x) => x.data.category === 'clothing');
    setHover(cl0[parseInt(FORCE_HOVER, 10)] || null);
  } else if (!dragging && !selected) {
    const it = pick();
    setHover(it);
  } else if (selected) {
    setHover(null);
  }

  // the piece under the cursor (or the one tapped on a phone) opens up; its neighbours
  // slide aside by about half the width it gains, so the row makes room instead of jumping
  const reveal = hovered || items.find((x) => x.tapReveal) || null;
  const cl = items.filter((x) => x.data.category === 'clothing');
  const rIdx = reveal && reveal.data.category === 'clothing' ? cl.indexOf(reveal) : -1;
  const REVEAL_SCALE = 1.25;

  for (const it of items) {
    const isSel = it === selected;
    let tx = it.tx, ty = it.ty, tz = 0, ts = it.ts, to = it.to;
    if (rIdx >= 0 && !isSel) {
      const k2 = cl.indexOf(it);
      if (k2 >= 0 && k2 !== rIdx) {
        const d = k2 - rIdx, ad = Math.abs(d);
        const fall = ad === 1 ? (it.model ? 0.55 : 0.18) : 0;
        tx += Math.sign(d) * fall * (it.w * it.sx) * (REVEAL_SCALE - 1) * 0.5 * (reveal.pz / (reveal.model ? 0.85 : 0.30) || 0);
      }
    }

    if (isSel) {
      tx = it.tx;
      ty = it.ty;
      tz = 0.35;
      ts = isMobile() ? 0.95 : 1.22;
      to = 1;
    } else if (selected) {
      to = 0;
      ts = it.ts * 0.92;
      tx = it.tx * 1.12;
    } else if (reveal === it) {
      // a turned garment is deep: the piece has to come well past its neighbours' near edges
      tz = it.model ? 0.85 : 0.30;
      ts = it.ts * REVEAL_SCALE;
      // hang from the rod: the collar stays just under it however far the piece grows
      // the piece grows twice on hover (reveal scale, then the hover grow), so the drop
      // from the rod has to allow for both or the collar climbs over the rod
      ty = it.model ? (RAIL_Y - 0.020 - it.h * 0.08 - it.h * ts * 1.25 * 0.5) : it.ty - it.h * 0.05;
    }

    const k = (isSel ? 3.4 : selected ? 7.0 : 5.0) * (INSTANT ? 60 : 1);
    const f = Math.min(1, dt * k);
    it.px += (tx - it.px) * f;
    it.py += (ty - it.py) * f;
    it.pz += (tz - it.pz) * f;
    it.sc += (ts - it.sc) * f;
    it.op += (to - it.op) * f;

    const hr = Math.min(1, Math.max(0, it.pz / (it.model ? 0.85 : 0.30)));
    if (it.drop) {
      it.drop.material.opacity = 0.56 + 0.14 * hr;
      it.soft.material.opacity = 0.22 + 0.15 * hr;
    }
    const sway = Math.sin(t * 0.7 + it.sway) * 0.006;
    const w = WALLS[it.data.category] || WALLS.clothing;
    const off = 0.10 - it.pz;
    it.group.position.set(
      it.px + w.nx * off,
      it.py + (isSel ? Math.sin(t * 1.1) * 0.004 : 0),
      it.pz !== undefined && w.nz !== 0 ? it.pz : it.pz
    );
    it.group.position.x = it.px + w.nx * off;
    if (it.smear) {
      it.smear.position.x = it.group.position.x + 0.10;
      it.smear.material.opacity = 0.10 * it.op;
    }
    it.group.position.z = it.tz + w.nz * off;
    it.group.rotation.z = sway * (it.hangs ? 1 : 0.4) + 0.05 * hr;
    if (it.model) {
      it.group.rotation.y = (it.model ? MODEL_YAW : PHOTO_YAW) * (1 - hr) + Math.sin(t * 0.5 + it.sway) * 0.006;
      // the hanger turns with the piece, the way a real one does on the rod
      it.group.rotation.z = sway * 0.4 + 0.03 * hr;
      if (it.soft) {
        const yaw = it.group.rotation.y;
        it.soft.rotation.y = -yaw;
        it.soft.position.set(0.07 * Math.sin(yaw), -it.h * 0.5, -0.07 * Math.cos(yaw));
      }
    } else {
      it.group.rotation.y = (it.rotY || 0) + Math.sin(t * 0.5 + it.sway) * 0.008 - 0.26 * hr;
    }
    if (it.model) {
      const k = 1 + 0.12 * hr;
      // the rest pose squashes x so ten pieces fit the rail side-on; turned to face the
      // viewer the same garment is far wider, so the slimming comes back out on hover
      it.group.scale.set(it.sc * k, it.sc * k, it.sc * k);
      // the rest pose squashes x so ten pieces fit the rail side-on; turned to face the
      // viewer the same garment is far wider, so the slimming comes back out on the model
      // alone - the hanger and its shadow stay the size a real one is
      if (it.baseSX) it.model.scale.x = it.baseSX * (1 + 1.15 * hr);
    } else {
      const esx = (it.sx || 1) + (1.5 - (it.sx || 1)) * hr;
      it.group.scale.set(it.sc * esx, it.sc, it.sc);
    }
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
      size: [renderer.domElement.width, renderer.domElement.height],
      aspect: camera.aspect,
      perItem: items.filter(i=>i.data.category===activeCat).map(i=>({id:i.data.id, px:+i.px.toFixed(2), op:+i.op.toFixed(2), to:i.to, ts:i.ts, tex:!!(i.tex&&i.tex.image)})),
      measure: (() => {
        const vis = items.filter(i => i.to > 0.5);
        if (!vis.length) return null;
        const bb = new THREE.Box3();
        vis.forEach(i => bb.expandByObject(i.group));
        const sz = bb.getSize(new THREE.Vector3());
        const a = bb.min.clone().project(camera), b = bb.max.clone().project(camera);
        return { n: vis.length, w: +sz.x.toFixed(2), h: +sz.y.toFixed(2),
                 ndcW: +Math.abs(b.x - a.x).toFixed(3), ndcH: +Math.abs(b.y - a.y).toFixed(3) };
      })()
    }, null, 1);
  }
  updateHoverLabel();
  renderer.render(scene, camera);

  requestAnimationFrame(tick);
}

/* -------------------------------------------------------------- startup */

function buildLights() {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe8dfd2, 1.00));
  scene.add(new THREE.AmbientLight(0xffffff, 0.26));

  const key = new THREE.DirectionalLight(0xfff4e4, 2.70);
  key.position.set(0.9, 3.3, 5.8);
  key.castShadow = true;
  key.shadow.mapSize.set(3072, 3072);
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

  const fill = new THREE.DirectionalLight(0xffeedd, 0.62);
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
  fitModels();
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

// one way to bring the rail up, used by every path that finishes booting
function revealRail() {
  if (new URLSearchParams(location.search).has('skel')) return;
  document.body.classList.add('ready');
  const sk = document.getElementById('railskeleton');
  if (sk) setTimeout(() => sk.remove(), 700);
}

function loadPhotos() {
  const loader = new THREE.TextureLoader();
  return Promise.all(PRODUCTS.map(p => new Promise(res => {
    if (!p.img) return res();
    loader.load(p.img, t => {
      p.photo = t;
      if (!p.alpha) return res();
      // a studio shot carries its backdrop; the piece's own cut-out supplies the edge, so the
      // photograph's colour arrives with the sweep graded in and the wall never shows a card
      const im = new Image();
      im.onload = () => { p.alphaImg = im; res(); };
      im.onerror = () => res();
      im.src = p.alpha;
    }, undefined, () => res());
  })));
}

// a request that never settles must not be able to hold the room hostage: every load the
// first frame depends on gets a deadline, and the page opens with whatever arrived
function deadline(promise, ms, label) {
  return Promise.race([
    promise.catch(() => null),
    new Promise((res) => setTimeout(() => { console.warn(`${label} deadline hit`); res(null); }, ms))
  ]);
}

async function boot() {
  if (document.fonts && document.fonts.ready) {
    try { await deadline(document.fonts.ready, 1500, 'fonts'); } catch (e) { /* ignore */ }
  }
  buildLights();
  buildRoom();
  buildRail();
  await deadline(loadPhotos(), 8000, 'photos');
  await deadline(preloadGarments(PRODUCTS.filter((p) => p.glb).map((p) => p.glb)), 14000, 'garments');
  PRODUCTS.forEach(makeItem);
  camera.fov = isMobile() ? 52 : 40;
  camera.updateProjectionMatrix();
  layout(false);
  cam.dist = cam.tdist; cam.yaw = cam.tyaw; cam.pivot.copy(cam.tpivot);
  // settle the camera before the first frame, fit the garments against it, then place them
  updateCamera(1);
  // widths set the slot pitch and the pitch sets where each piece is measured, so fit and lay
  // out together until the two agree instead of fitting once against the first guess
  for (let pass = 0; pass < 3; pass++) {
    fitModels();
    layout(false);
    syncCamera();
  }
  fittedFor = `${activeCat}:${window.innerWidth}x${window.innerHeight}`;
  // the boot path does its own fit, so it never passes through maybeFit: reveal the rail and
  // drop the cold-load placeholder here, or the placeholder stays up behind the garments
  revealRail();
  for (const it of items) { it.px = it.tx; it.py = it.ty; it.pz = it.tz; it.sc = it.ts; it.op = it.to; }
  // start each item at its target so nothing flies in on load
  for (const it of items) {
    it.px = it.tx; it.py = it.ty; it.pz = it.tz; it.sc = it.ts; it.op = it.to;
  }
  tick();
  if (new URLSearchParams(location.search).has('probe')) setTimeout(probePieces, 2600);
  setTimeout(() => el.hint.classList.add('gone'), 7000);

  const qc = new URLSearchParams(location.search).get('c');
  if (qc) window.__loom.setCat(qc);
  const qp = new URLSearchParams(location.search).get('p');
  if (qp) setTimeout(() => window.__loom.open(qp), 350);
}

// if boot throws the room must still open rather than sit on the placeholder, and if it is
// somehow still not open after 25s it opens anyway with whatever is on the scene
boot().catch((e) => { console.error('boot failed', e); revealRail(); });
setTimeout(() => { if (!document.body.classList.contains('ready')) { console.warn('boot watchdog: revealing'); revealRail(); } }, 25000);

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

// debug probe: lets an automated check read the rail's real state instead of guessing from a
// screenshot (same spirit as the ?diag overlay, no effect on the page)
window.__loomState = () => ({
  ready: document.body.classList.contains('ready'),
  skel: !!document.getElementById('railskeleton'),
  cat: activeCat,
  cam: { dist: +cam.dist.toFixed(2), tdist: +cam.tdist.toFixed(2) },
  brand: brandMesh ? { scale: +brandMesh.scale.x.toFixed(3), visible: brandMesh.visible } : null,
  items: items.map(i => ({ id: i.data.id, op: +i.op.toFixed(2), to: i.to, vis: i.group.visible, h: +i.h.toFixed(3), model: !!i.model }))
});
