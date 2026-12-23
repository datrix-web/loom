// LOOM catalogue, built to the reel's order.
// Every image is a real photograph (Unsplash Licence, or Wikimedia Commons),
// background removed, and chosen brand-free: no logo, no mark and no person
// anywhere on the walls. Each piece sits on its wall the way the reference has it.
// Categories map to a wall in the room: clothing -> rail wall, shoes -> cork
// shelf wall, caps -> pegboard wall, bags -> wooden shelf unit.

export const CATEGORIES = ['store', 'clothing', 'caps', 'bags', 'shoes'];

export const PRODUCTS = [
  // ---------- clothing rail, left to right exactly as the reel hangs them ----------
  { hex: '#f2f0ec', id: 'c01', name: 'Cotton Crew Tee', category: 'clothing', glb: 'g01', price: 38.00, colorName: 'White',
    img: 'assets/products/c01-white.jpg', alpha: 'assets/products/c01-white.png', studio: true, aspect: 0.729 },
  { hex: '#b9d3e6', id: 'c02', name: 'Fleece Hoodie', category: 'clothing', glb: 'g02', price: 92.00, colorName: 'Pale Blue',
    img: 'assets/products/c02-paleblue-denim.jpg', alpha: 'assets/products/c02-paleblue-denim.png', studio: true, aspect: 0.352 },
  { hex: '#c8202a', hex2: '#1c1c1e', id: 'c03', name: 'Slim Track Jacket', category: 'clothing', glb: 'g03', price: 98.97,tint: [0.0084, 0.0011, 0.0021], flat: true, colorName: 'Light Iron Ore / Black',
    img: 'assets/products/c03-red.jpg', alpha: 'assets/products/c03-red.png', studio: true, aspect: 1.093 },
  { hex: '#9ede3f', id: 'c04', name: 'Mesh Long Sleeve', category: 'clothing', glb: 'g04', price: 42.00,tint: [0.0387, 0.0733, 0.0147], flat: true, flat: true, colorName: 'Volt Green',
    img: 'assets/products/c04-lime.jpg', alpha: 'assets/products/c04-lime.png', studio: true, aspect: 0.58 },
  { hex: '#1f4fd8', id: 'c05', name: 'Heavyweight Hoodie', category: 'clothing', glb: 'g05', price: 74.00,tint: [0.0249, 0.0323, 0.0536], flat: true, colorName: 'Royal Blue',
    img: 'assets/products/c05-blue.jpg', alpha: 'assets/products/c05-blue.png', studio: true, aspect: 0.717 },
  { hex: '#e8451f', id: 'c06', name: 'Quilted Puffer', category: 'clothing', glb: 'g06', price: 165.00,tint: [0.261, 0.0140, 0.0022], flat: true, colorName: 'Ember Orange',
    img: 'assets/products/c06-orange.jpg', alpha: 'assets/products/c06-orange.png', studio: true, aspect: 0.651 },
  { hex: '#9fc6e8', id: 'c07', name: 'Oversized Fleece Hoodie', category: 'clothing', glb: 'g07', price: 82.00, colorName: 'Sky Blue',
    img: 'assets/products/c07-paleblue.jpg', alpha: 'assets/products/c07-paleblue.png', studio: true, aspect: 1.169 },
  { hex: '#8a5a2b', id: 'c08', name: 'Chore Jacket', category: 'clothing', glb: 'g08', price: 128.00,tint: [0.0907, 0.0260, 0.0082], flat: true, colorName: 'Brown',
    img: 'assets/products/c08-brown.jpg', alpha: 'assets/products/c08-brown.png', studio: true, aspect: 0.535 },
  { hex: '#2b2b2e', hex2: '#a8e22a', id: 'c09', name: 'Relaxed Track Jacket', category: 'clothing', glb: 'g09', price: 110.00, colorName: 'Charcoal / Lime',
    img: 'assets/products/c09-black.jpg', alpha: 'assets/products/c09-black.png', studio: true, aspect: 0.794 },
  { hex: '#1f4d33', id: 'c10', name: 'Half-Zip Fleece', category: 'clothing', glb: 'g10', price: 78.00,tint: [0.030, 0.062, 0.040], flat: true, colorName: 'Pine Green',
    img: 'assets/products/c10-green.jpg', alpha: 'assets/products/c10-green.png', studio: true, aspect: 0.981 },
  { hex: '#c9bfae', id: 'c11', name: 'Fleece Hoodie', category: 'clothing', glb: 'g02', price: 88.00, colorName: 'Stone',
    tint: [1.35, 1.06, 0.80],
    img: 'assets/products/c02-paleblue-denim.jpg', alpha: 'assets/products/c02-paleblue-denim.png', studio: true, aspect: 0.352 },

  // ---------- cap pegboard: two rows of four ----------
  { id: 'k1', name: 'Knit Beanie', category: 'caps', price: 32.00, colorName: 'Cobalt',
    img: 'assets/products/k1.png', aspect: 0.846 },
  { id: 'k2', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Red',
    img: 'assets/products/k2.png', aspect: 1.557 },
  { id: 'k3', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Lilac',
    img: 'assets/products/k3.png', aspect: 1.502 },
  { id: 'k4', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'White',
    img: 'assets/products/k4.png', aspect: 1.217 },
  { id: 'k5', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Bone',
    img: 'assets/products/k5.png', aspect: 1.553 },
  { id: 'k6', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Olive',
    img: 'assets/products/k6.png', aspect: 1.927 },
  { id: 'k7', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Green',
    img: 'assets/products/k7.png', aspect: 1.553 },
  { id: 'k8', name: 'Six-Panel Cap', category: 'caps', price: 32.00, colorName: 'Navy',
    img: 'assets/products/k8.png', aspect: 1.502 },

  // ---------- bag wall: five small bags on hooks, backpacks on the shelves ----------
  { id: 'b1', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Espresso',
    img: 'assets/products/b1.png', aspect: 0.791, row: 0 },
  { id: 'b2', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Pink',
    img: 'assets/products/b2.png', aspect: 1.11, row: 0 },
  { id: 'b3', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Mint',
    img: 'assets/products/b3.png', aspect: 0.964, row: 0 },
  { id: 'b4', name: 'Belt Bag', category: 'bags', price: 68.00, colorName: 'Black',
    img: 'assets/products/b4.png', aspect: 2.155, row: 0 },
  { id: 'b5', name: 'Mini Shoulder Bag', category: 'bags', price: 68.00, colorName: 'Espresso',
    img: 'assets/products/b5.png', aspect: 0.778, row: 0 },
  { id: 'b6', name: 'Daypack Backpack', category: 'bags', price: 96.00, colorName: 'Bone',
    img: 'assets/products/b6.png', aspect: 1.595, row: 1 },
  { id: 'b7', name: 'Roll-Top Backpack', category: 'bags', price: 96.00, colorName: 'Sand',
    img: 'assets/products/b7.png', aspect: 1.012, row: 1 },
  { id: 'b8', name: 'Daypack Backpack', category: 'bags', price: 96.00, colorName: 'Olive',
    img: 'assets/products/b8.png', aspect: 0.81, row: 1 },
  { id: 'b9', name: 'Rucksack', category: 'bags', price: 96.00, colorName: 'Slate',
    img: 'assets/products/b9.png', aspect: 0.759, row: 1 },

  // ---------- shoe wall: three rows of three on glass shelves ----------
  { id: 's1', name: 'Court Sneaker', category: 'shoes', price: 135.00, colorName: 'White',
    img: 'assets/products/s1.png', aspect: 1.316 },
  { id: 's2', name: 'Low Sneaker', category: 'shoes', price: 125.00, colorName: 'Mint',
    img: 'assets/products/s2.png', aspect: 1.577 },
  { id: 's3', name: 'Court Sneaker', category: 'shoes', price: 140.00, colorName: 'Navy',
    img: 'assets/products/s3.png', aspect: 1.593 },
  { id: 's4', name: 'Chukka Boot', category: 'shoes', price: 115.00, colorName: 'Black',
    img: 'assets/products/s4.png', aspect: 0.981 },
  { id: 's5', name: 'Derby Boot', category: 'shoes', price: 105.00, colorName: 'Navy',
    img: 'assets/products/s5.png', aspect: 1.538 },
  { id: 's6', name: 'Derby', category: 'shoes', price: 130.00, colorName: 'Tan',
    img: 'assets/products/s6.png', aspect: 1.518 },
  { id: 's7', name: 'Wingtip Derby', category: 'shoes', price: 145.00, colorName: 'Burgundy',
    img: 'assets/products/s7.png', aspect: 1.138 },
  { id: 's8', name: 'Wingtip Derby', category: 'shoes', price: 165.00, colorName: 'Brown',
    img: 'assets/products/s8.png', aspect: 1.039 },
  { id: 's9', name: 'Runner', category: 'shoes', price: 110.00, colorName: 'White',
    img: 'assets/products/s9.png', aspect: 0.91 }
];

export const SIZES = {
  clothing: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  caps: ['One size'],
  bags: ['One size'],
  shoes: ['40', '41', '42', '43', '44', '45']
};
