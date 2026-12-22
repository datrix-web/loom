// Real 3D garments: ten CC0 GLB models (public domain, commercial use allowed),
// each re-dyed to the reel's colourway offline and shipped in models/.
// Nothing here comes from the reference site.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const cache = new Map();

// a garment on a hanger is thin: these models are modelled as puffed volumes (depth close to
// their width), so squash them along z to the depth a real hanging piece has, about a tenth
// of its height. Without this the pieces stay fat when turned side-on and the rail reads wide.
const FLATTEN_Z = 0.10;

function prepare(root) {
  root.updateMatrixWorld(true);
  const pre = new THREE.Box3().setFromObject(root);
  const pc = pre.getCenter(new THREE.Vector3());
  root.position.sub(pc);
  root.scale.z *= FLATTEN_Z;
  root.position.z *= FLATTEN_Z;
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root);
  const size = bb.getSize(new THREE.Vector3());
  const c = bb.getCenter(new THREE.Vector3());
  const inner = new THREE.Group();
  root.position.sub(c);
  root.traverse((o) => {
    if (o.isMesh) {
      // the shipped models carry no normals (they were the heaviest buffer), so rebuild them
      if (o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      o.castShadow = false;
      o.receiveShadow = false;
      if (o.material) {
        o.material.side = THREE.FrontSide;
        o.material.envMapIntensity = 0.6;
      }
    }
  });
  inner.add(root);
  return { inner, size };
}

export function preloadGarments(ids) {
  return Promise.all(ids.map((id) => new Promise((res) => {
    if (cache.has(id)) return res(cache.get(id));
    loader.load(`models/${id}.glb`, (g) => {
      const e = prepare(g.scene);
      cache.set(id, e);
      res(e);
    }, undefined, () => { cache.set(id, null); res(null); });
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
  return { group, w: e.size.x * k, d: e.size.z * k };
}

export function hasGarment(id) { return !!cache.get(id); }
