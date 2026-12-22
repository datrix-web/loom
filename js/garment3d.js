// Spike: a garment as a shallow 3D volume instead of a flat photograph.
//
// The cut-out supplies the silhouette and the surface colour. On top of that we build:
//   - a front shell that bulges out in the middle and curves back at the edges,
//   - a back shell a few centimetres behind it,
//   - a rim strip around the silhouette that carries the fabric's own edge colour,
// so the piece has thickness at the outline and reads as cloth rather than card.
import * as THREE from 'three';

const MASK_W = 160;

function alphaMask(img) {
  const w = MASK_W;
  const h = Math.max(1, Math.round(w * img.height / img.width));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const a = new Float32Array(w * h);
  for (let i = 0, n = w * h; i < n; i++) a[i] = d[i * 4 + 3] / 255;
  return { w, h, a };
}

function bulge(nx, ny) {
  return 0.55 * (1 - nx * nx) * (0.62 + 0.38 * (1 - ny * ny));
}

export function makeGarment(tex, { w, h, depth = 0.095, seg = 40 }) {
  const group = new THREE.Group();
  const mask = alphaMask(tex.image);

  // front shell
  const geo = new THREE.PlaneGeometry(w, h, seg, Math.round(seg * h / w));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / (w / 2);
    const ny = pos.getY(i) / (h / 2);
    pos.setZ(i, depth * bulge(nx, ny));
  }
  geo.computeVertexNormals();

  // keep the photograph's own colour and shading, and let the lighting only add the volume
  const cloth = new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.62,
    transparent: true, alphaTest: 0.35, side: THREE.FrontSide,
    roughness: 0.92, metalness: 0
  });
  const front = new THREE.Mesh(geo, cloth);
  group.add(front);

  // back shell, same silhouette, flat, a shade darker
  const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: tex, transparent: true, alphaTest: 0.35, side: THREE.BackSide,
    color: 0x8d8880, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35,
    roughness: 0.95, metalness: 0
  }));
  back.position.z = -depth;
  group.add(back);

  // average garment colour: the rim is a flat fabric tone, so it never shows the cut-out's
  // antialiased edge pixels as stripes
  let ar = 0, ag = 0, ab = 0, an = 0;
  {
    const c = document.createElement('canvas');
    c.width = mask.w; c.height = mask.h;
    const x = c.getContext('2d');
    x.drawImage(tex.image, 0, 0, mask.w, mask.h);
    const d = x.getImageData(0, 0, mask.w, mask.h).data;
    for (let i = 0, n = mask.w * mask.h; i < n; i++) {
      if (d[i * 4 + 3] > 200) { ar += d[i * 4]; ag += d[i * 4 + 1]; ab += d[i * 4 + 2]; an++; }
    }
  }
  const rimColor = an ? new THREE.Color(
    Math.pow(ar / an / 255, 2.2) * 0.9, Math.pow(ag / an / 255, 2.2) * 0.9, Math.pow(ab / an / 255, 2.2) * 0.9
  ) : new THREE.Color(0x888888);

  // rim: two vertical strips, one down each side of every row's silhouette span
  const rows = mask.h;
  const verts = [], uvs = [], idx = [];
  let prevBase = -1;
  for (let r = 0; r < rows; r++) {
    let x0 = -1, x1 = -1;
    for (let c = 0; c < mask.w; c++) {
      if (mask.a[r * mask.w + c] > 0.5) { if (x0 < 0) x0 = c; x1 = c; }
    }
    // thin parts (the hanger hook) are not garment edges: skip them or they grow tabs
    if (x0 < 0 || (x1 - x0) < mask.w * 0.06) { prevBase = -1; continue; }
    const y = h / 2 - (r + 0.5) / rows * h;
    const base = verts.length / 3;
    for (const c of [x0, x1]) {
      const x = (c + 0.5) / mask.w * w - w / 2;
      const zf = depth * bulge(x / (w / 2), y / (h / 2));
      const u = (c + 0.5) / mask.w, v = 1 - (r + 0.5) / rows;
      verts.push(x, y, zf, x, y, zf - depth);
      uvs.push(u, v, u, v);
    }
    if (prevBase >= 0) {
      const p = prevBase, b = base;
      idx.push(p, p + 1, b, p + 1, b + 1, b);          // left strip
      idx.push(p + 2, b + 2, p + 3, p + 3, b + 2, b + 3); // right strip
    }
    prevBase = base;
  }
  if (idx.length) {
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rg.setIndex(idx);
    // horizontal normals so the rim shades like a folded edge, not a ribbed strip
    const nrm = [];
    for (let i = 0; i < verts.length / 3; i += 4) {
      nrm.push(-1, 0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0);
    }
    rg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    group.add(new THREE.Mesh(rg, new THREE.MeshStandardMaterial({
      color: rimColor, roughness: 0.95, metalness: 0, side: THREE.DoubleSide
    })));
  }
  return { group, front };
}
