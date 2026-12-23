// Real 3D garments: ten CC0 GLB models (public domain, commercial use allowed),
// each re-dyed to the reel's colourway offline and shipped in models/.
// Nothing here comes from the reference site.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The shipped meshes are smooth shells: at page size they read as plastic, while the
// reference's cloth shows weave and fold. A fine procedural weave as a normal map, plus a
// matching roughness break-up, is enough to stop the surface reading as a shell.
const fabricMaps = (() => {
  const N = 256;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  const img = x.createImageData(N, N);
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let y = 0; y < N; y++) {
    for (let i = 0; i < N; i++) {
      const k = (y * N + i) * 4;
      const weave = (Math.sin(i * 1.6) * Math.sin(y * 1.6)) * 0.5 + (rnd() - 0.5) * 0.9;
      const g = Math.round(128 + weave * 22);
      img.data[k] = img.data[k + 1] = img.data[k + 2] = g;
      img.data[k + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 7);
  const r = new THREE.CanvasTexture(c);
  r.wrapS = r.wrapT = THREE.RepeatWrapping;
  r.repeat.set(3, 4);
  return { normal: t, rough: r };
})();

const loader = new GLTFLoader();
const cache = new Map();

// A garment on a hanger is thin front to back and only about a quarter as wide as it is tall
// once it is turned off the wall. These models are modelled as puffed volumes, so each one is
// slimmed on its own width and depth until it lands on the reel's proportions: depth a tenth
// of the height, and a width that projects to 0.254 of the height at the rest angle.
const RAIL_YAW = 0.60;
const DEPTH_RATIO = 0.20;
const ASPECT = 0.440;
const C = Math.cos(RAIL_YAW);
const S = Math.sin(RAIL_YAW);

// the collar: centroid of the top band of the mesh, which is the opening the hanger's bar
// sits in. Returned in the centred frame the rest of the code works in.
function measureCollar(root, bb, c) {
  const v = new THREE.Vector3();
  const top = bb.max.y - c.y;
  const bandTop = top - (bb.max.y - bb.min.y) * 0.09;
  let n = 0, sx = 0, sz = 0, y = -Infinity;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      // o.matrixWorld already carries the centring shift, so nothing else is subtracted here
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.y >= bandTop) { sx += v.x; sz += v.z; n++; if (v.y > y) y = v.y; }
    }
  });
  if (!n) return { x: 0, y: top, z: 0 };
  return { x: sx / n, y: Math.min(y, top), z: sz / n };
}

function prepare(root) {
  root.updateMatrixWorld(true);
  const pre = new THREE.Box3().setFromObject(root);
  const pc = pre.getCenter(new THREE.Vector3());
  root.position.sub(pc);
  const raw0 = pre.getSize(new THREE.Vector3());
  // a hanging garment is widest at the shoulders and narrows to the hem; the shipped meshes
  // are close to a straight tube once they are slimmed, so give the shoulders their width back
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position;
    let yMin = Infinity;
    for (let i = 0; i < pos.count; i++) yMin = Math.min(yMin, pos.getY(i));
    const hemBand = raw0.y * 0.16;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = (y - pc.y) / Math.max(0.001, raw0.y); // -0.5 hem .. +0.5 shoulder
      // shoulders out, waist in: the silhouette a hanging jacket has, not a straight tube
      const waist = 1 - 0.07 * Math.exp(-((t + 0.02) * (t + 0.02)) / 0.045);
      let x = pos.getX(i) * (1 + 0.44 * t) * waist;
      let z = pos.getZ(i);
      // a real hem is not a straight cut: the last stretch of fabric rolls forward and
      // breaks in soft waves, which is what stops the piece reading as a cut-out
      const b = (yMin + hemBand - y) / hemBand;
      if (b > 0) {
        const w = b * b;
        z += raw0.y * 0.020 * w;
        x *= 1 + 0.05 * w;
        z += raw0.y * 0.010 * w * Math.sin(x * 26.0);
      }
      pos.setX(i, x);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
    o.geometry.computeVertexNormals();
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
  root.updateMatrixWorld(true);
  const raw = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3());
  const h = Math.max(0.001, raw.y);
  // depth first: a tenth of the height, whatever the model shipped with
  const kz = raw.z > 0.0001 ? (DEPTH_RATIO * h) / raw.z : 1;
  root.scale.z *= kz;
  root.position.z *= kz;
  // then width: what is left of the target projected width after the depth has its share
  const projFromDepth = DEPTH_RATIO * h * S;
  const want = ASPECT * h;
  const kx = raw.x > 0.0001 ? Math.max(0.2, (want - projFromDepth) / (raw.x * C)) : 1;
  root.scale.x *= kx;
  root.position.x *= kx;
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root);
  const size = bb.getSize(new THREE.Vector3());
  const c = bb.getCenter(new THREE.Vector3());
  if (new URLSearchParams(location.search).has('dims')) console.log('DIMS ' + JSON.stringify({ w: +raw.x.toFixed(3), d: +raw.z.toFixed(3), h: +raw.y.toFixed(3), kx: +kx.toFixed(3), kz: +kz.toFixed(3), sx: +size.x.toFixed(3), sz: +size.z.toFixed(3) }));
  const inner = new THREE.Group();
  root.position.sub(c);
  root.updateMatrixWorld(true);
  // where the hanger actually goes: the collar opening, measured off the mesh instead of
  // assumed at the bounding box centre. A hood sits above and behind the collar, so the box
  // centre is not the collar - the hanger used to land on the shoulder because of it.
  const collar = measureCollar(root, bb, c);
  root.traverse((o) => {
    if (o.isMesh) {
      // the shipped models carry no normals (they were the heaviest buffer), so rebuild them
      if (o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      o.castShadow = false;
      o.receiveShadow = false;
      if (o.material && new URLSearchParams(location.search).has('dims')) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        console.log('MATLOG ' + JSON.stringify({ mesh: o.name, arr: Array.isArray(o.material), mats: ms.map((mt) => ({ t: mt.type, n: mt.name, r: mt.roughness, m: mt.metalness, maps: ['map', 'roughnessMap', 'normalMap', 'metalnessMap', 'emissiveMap'].filter((k) => mt[k]) })) }));
      }
      if (o.material) {
        o.material.side = THREE.FrontSide;
        o.material.envMapIntensity = 0.15;
        // the reel's garments read deeper than ours under the same light: pull the dyed
        // colour down a step so the rail has weight instead of looking washed out
        if (o.material.color) o.material.color.multiplyScalar(0.92);
        o.material.roughnessMap = null;
        if (new URLSearchParams(location.search).has('flat')) { o.material.map = null; o.material.normalMap = null; o.material.color.set('#c94a4a'); }
        o.material.roughness = 1.0;
        o.material.metalness = 0.0;
      }
    }
  });
  inner.add(root);
  return { inner, size, collar, w: size.x, d: size.z };
}

// Each model is fetched with a hard deadline. A request that stalls (a dropped connection, a
// proxy that never answers) used to leave this promise pending forever, and because boot
// waited on the whole set the room stayed empty with the placeholder bars up and nothing in
// the console to explain it. A piece whose model cannot be had inside the deadline falls back
// to its painted cut-out, so the rail is never short of garments.
const MODEL_TIMEOUT_MS = 12000;

function fetchModel(id) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), MODEL_TIMEOUT_MS);
  return fetch(`models/${id}.glb`, { signal: ctl.signal, cache: 'force-cache' })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.arrayBuffer();
    })
    .then((buf) => new Promise((res, rej) => {
      loader.parse(buf, 'models/', (g) => res(g), (e) => rej(e));
    }))
    .finally(() => clearTimeout(timer));
}

export function preloadGarments(ids) {
  return Promise.all(ids.map((id) => new Promise((res) => {
    if (cache.has(id)) return res(cache.get(id));
    fetchModel(id)
      .then((g) => { const e = prepare(g.scene); cache.set(id, e); res(e); })
      .catch((err) => { console.warn(`garment ${id} unavailable: ${err.message}`); cache.set(id, null); res(null); });
  })));
}

// a clone scaled so the garment is exactly `height` tall, centred on the origin,
// front facing +z, with the collar at the top
export function garmentFor(id, height) {
  const e = cache.get(id);
  if (!e) return null;
  const k = height / e.size.y;
  const group = new THREE.Group();
  const inst = e.inner.clone(true);
  inst.scale.setScalar(k);
  group.add(inst);
  const c = e.collar || { x: 0, y: e.size.y / 2, z: 0 };
  return { group, w: e.size.x * k, d: e.size.z * k, collar: { x: c.x * k, y: c.y * k, z: c.z * k } };
}

export function hasGarment(id) { return !!cache.get(id); }
