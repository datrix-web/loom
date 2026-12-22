// LOOM catalogue, built to the reel's order.
// Every image is a real photograph from Unsplash (Unsplash Licence), background
// removed, so each piece sits on the wall the way the reference does.
// Categories map to a wall in the room: clothing -> rail wall, shoes -> cork
// shelf wall, caps -> pegboard wall, bags -> wooden shelf unit.

export const CATEGORIES = ['store', 'clothing', 'caps', 'bags', 'shoes'];

export const PRODUCTS = [
  // ---------- clothing rail, left to right exactly as the reel hangs them ----------
  { glb: 'g01', gtype: 'tee', hex: '#f2f0ec', id: 'c01', name: 'Cotton Crew Tee', category: 'clothing', price: 38.00, colorName: 'White',
    img: 'assets/products/c01-white.png', aspect: 0.729, hanger: false },
  { glb: 'g02', gtype: 'hoodie', hex: '#b9d3e6', id: 'c02', name: 'Fleece Hoodie', category: 'clothing', price: 92.00, colorName: 'Pale Blue',
    img: 'assets/products/c02-paleblue-denim.png', aspect: 0.352, hanger: false },
  { glb: 'g03', gtype: 'windrunner', hex: '#c8202a', hex2: '#1c1c1e', id: 'c03', name: 'Tech Fleece Windrunner', category: 'clothing', price: 98.97, colorName: 'Light Iron Ore / Black',
    img: 'assets/products/c03-red.png', aspect: 1.093, hanger: false },
  { glb: 'g04', gtype: 'hoodie', hex: '#9ede3f', id: 'c04', name: 'Dri-Fit Long Sleeve', category: 'clothing', price: 42.00, colorName: 'Volt Green',
    img: 'assets/products/c04-lime.png', aspect: 0.58, hanger: false },
  { glb: 'g05', gtype: 'hoodie', hex: '#1f4fd8', id: 'c05', name: 'Club Fleece Hoodie', category: 'clothing', price: 74.00, colorName: 'Royal Blue',
    img: 'assets/products/c05-blue.png', aspect: 0.717, hanger: false },
  { glb: 'g06', gtype: 'quilted', hex: '#e8451f', id: 'c06', name: 'Aero-Layer Windrunner', category: 'clothing', price: 165.00, colorName: 'Ember Orange',
    img: 'assets/products/c06-orange.png', aspect: 0.651, hanger: false },
  { glb: 'g07', gtype: 'hoodie', hex: '#9fc6e8', id: 'c07', name: 'Oversized Fleece Hoodie', category: 'clothing', price: 82.00, colorName: 'Sky Blue',
    img: 'assets/products/c07-paleblue.png', aspect: 1.169, hanger: false },
  { glb: 'g08', gtype: 'chore', hex: '#8a5a2b', id: 'c08', name: 'Chore Jacket', category: 'clothing', price: 128.00, colorName: 'Brown',
    img: 'assets/products/c08-brown.png', aspect: 0.535, hanger: false },
  { glb: 'g09', gtype: 'windrunner', hex: '#2b2b2e', hex2: '#a8e22a', id: 'c09', name: 'Loose Windrunner', category: 'clothing', price: 110.00, colorName: 'Charcoal / Lime',
    img: 'assets/products/c09-black.png', aspect: 0.794, hanger: false },
  { glb: 'g10', gtype: 'hoodie', hex: '#1f4d33', id: 'c10', name: 'Half-Zip Club Fleece', category: 'clothing', price: 78.00, colorName: 'Pine Green',
    img: 'assets/products/c10-green.png', aspect: 0.981, hanger: false },

  // ---------- cap pegboard: two rows of four ----------
  { id: 'k1', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Blue',
    img: 'assets/products/k1.png', aspect: 0.846 },
  { id: 'k2', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Red',
    img: 'assets/products/k2.png', aspect: 0.94 },
  { id: 'k3', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Lilac',
    img: 'assets/products/k3.png', aspect: 1.502 },
  { id: 'k4', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'White',
    img: 'assets/products/k4.png', aspect: 1.217 },
  { id: 'k5', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Bone',
    img: 'assets/products/k5.png', aspect: 1.553 },
  { id: 'k6', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Olive',
    img: 'assets/products/k6.png', aspect: 1.927 },
  { id: 'k7', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Saffron',
    img: 'assets/products/k7.png', aspect: 1.553 },
  { id: 'k8', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Charcoal',
    img: 'assets/products/k8.png', aspect: 1.502 },

  // ---------- bag wall: five small bags on hooks, backpacks on the shelves ----------
  { id: 'b1', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Burgundy',
    img: 'assets/products/b1.png', aspect: 0.796, row: 0 },
  { id: 'b2', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Pink',
    img: 'assets/products/b2.png', aspect: 1.11, row: 0 },
  { id: 'b3', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Mint',
    img: 'assets/products/b3.png', aspect: 0.964, row: 0 },
  { id: 'b4', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Bone',
    img: 'assets/products/b4.png', aspect: 1.441, row: 0 },
  { id: 'b5', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Espresso',
    img: 'assets/products/b5.png', aspect: 0.778, row: 0 },
  { id: 'b6', name: 'Daypack Backpack', category: 'bags', price: 96.00, colorName: 'Cobalt',
    img: 'assets/products/b6.png', aspect: 0.877, row: 1 },
  { id: 'b7', name: 'Daypack Backpack', category: 'bags', price: 96.00, colorName: 'Coral',
    img: 'assets/products/b7.png', aspect: 0.601, row: 1 },
  { id: 'b8', name: 'Daypack Backpack', category: 'bags', price: 96.00, colorName: 'Neon Green',
    img: 'assets/products/b8.png', aspect: 0.808, row: 1 },
  { id: 'b9', name: 'Daypack Backpack', category: 'bags', price: 96.00, colorName: 'Slate',
    img: 'assets/products/b9.png', aspect: 0.539, row: 1 },

  // ---------- shoe wall: three rows of three on glass shelves ----------
  { id: 's1', name: 'Pegasus Road Runner', category: 'shoes', price: 135.00, colorName: 'Storm Blue',
    img: 'assets/products/s1.png', aspect: 1.462 },
  { id: 's2', name: 'Structure Trainer', category: 'shoes', price: 125.00, colorName: 'Glacier',
    img: 'assets/products/s2.png', aspect: 1.258 },
  { id: 's3', name: 'Air Cushion Runner', category: 'shoes', price: 140.00, colorName: 'Graphite',
    img: 'assets/products/s3.png', aspect: 1.31 },
  { id: 's4', name: 'High-Top Court', category: 'shoes', price: 115.00, colorName: 'White / Mint',
    img: 'assets/products/s4.png', aspect: 0.859 },
  { id: 's5', name: 'Low Court Sneaker', category: 'shoes', price: 105.00, colorName: 'White',
    img: 'assets/products/s5.png', aspect: 1.684 },
  { id: 's6', name: 'Trail Low', category: 'shoes', price: 130.00, colorName: 'Black',
    img: 'assets/products/s6.png', aspect: 0.423 },
  { id: 's7', name: 'Distance Runner', category: 'shoes', price: 145.00, colorName: 'Steel',
    img: 'assets/products/s7.png', aspect: 1.462 },
  { id: 's8', name: 'Leather Derby', category: 'shoes', price: 165.00, colorName: 'Burgundy',
    img: 'assets/products/s8.png', aspect: 1.129 },
  { id: 's9', name: 'Court Leather', category: 'shoes', price: 110.00, colorName: 'Off White',
    img: 'assets/products/s9.png', aspect: 0.976 }
];

export const SIZES = {
  clothing: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  caps: ['One size'],
  bags: ['One size'],
  shoes: ['40', '41', '42', '43', '44', '45']
};
