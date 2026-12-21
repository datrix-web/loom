// Product catalogue for the LOOM virtual store.
// Every product is drawn from scratch by paint.js — no stock photography.

export const CATEGORIES = ['shoes', 'clothing', 'caps', 'bags', 'shirts'];

export const PRODUCTS = [
  // ---------------- clothing ----------------
  {
    id: 'ridge-coach', name: 'Ridge Corduroy Coach Jacket', category: 'clothing',
    price: 98.97, colorName: 'Clay Brown', hex: '#a9663a', type: 'coach', aspect: 0.80
  },
  {
    id: 'northwind-hoodie', name: 'Northwind Full-Zip Hoodie', category: 'clothing',
    price: 88.00, colorName: 'Crimson / Black', hex: '#c31f2c', accent: '#17171a', type: 'hoodie', aspect: 0.80
  },
  {
    id: 'alto-puffer', name: 'Alto Quilted Puffer Jacket', category: 'clothing',
    price: 129.00, colorName: 'Signal Orange', hex: '#e8501c', type: 'puffer', aspect: 0.82
  },
  {
    id: 'halo-hoodie', name: 'Halo Cotton Hoodie', category: 'clothing',
    price: 76.50, colorName: 'Sky Blue', hex: '#a9c8e0', type: 'hoodie', aspect: 0.80
  },
  {
    id: 'meadow-crew', name: 'Meadow Crewneck Sweatshirt', category: 'clothing',
    price: 62.00, colorName: 'Forest Green', hex: '#2f5c46', type: 'crew', aspect: 0.82
  },
  {
    id: 'nocturne-shell', name: 'Nocturne Shell Jacket', category: 'clothing',
    price: 112.00, colorName: 'Black / Volt', hex: '#1b1c1e', accent: '#c6e12b', type: 'coach', aspect: 0.80
  },

  // ---------------- shirts ----------------
  {
    id: 'atlas-oxford', name: 'Atlas Oxford Shirt', category: 'shirts',
    price: 54.00, colorName: 'Optic White', hex: '#f1eee7', type: 'shirt', aspect: 0.78
  },
  {
    id: 'camp-linen', name: 'Linen Camp Shirt', category: 'shirts',
    price: 58.00, colorName: 'Desert Sand', hex: '#cdb28c', type: 'shirt', aspect: 0.78
  },
  {
    id: 'poplin-overshirt', name: 'Poplin Overshirt', category: 'shirts',
    price: 68.00, colorName: 'Slate Blue', hex: '#54677f', type: 'shirt', aspect: 0.78
  },
  {
    id: 'flannel-work', name: 'Flannel Work Shirt', category: 'shirts',
    price: 64.00, colorName: 'Rust Check', hex: '#9d4b32', type: 'shirt', check: true, aspect: 0.78
  },

  // ---------------- shoes ----------------
  {
    id: 'court-01', name: 'Court 01 Leather Sneaker', category: 'shoes',
    price: 110.00, colorName: 'Off White', hex: '#efeae1', type: 'sneaker', aspect: 1.85
  },
  {
    id: 'trail-runner', name: 'Trail Runner GT', category: 'shoes',
    price: 124.00, colorName: 'Grey / Volt', hex: '#8c8f92', accent: '#c6e12b', type: 'sneaker', aspect: 1.85
  },
  {
    id: 'studio-slipon', name: 'Studio Slip-On', category: 'shoes',
    price: 78.00, colorName: 'Black', hex: '#232427', type: 'sneaker', laces: false, aspect: 1.85
  },

  // ---------------- caps ----------------
  {
    id: 'twill-cap', name: 'Six-Panel Twill Cap', category: 'caps',
    price: 32.00, colorName: 'Navy', hex: '#25324b', type: 'cap', aspect: 1.28
  },
  {
    id: 'cord-cap', name: 'Corduroy Dad Cap', category: 'caps',
    price: 34.00, colorName: 'Camel', hex: '#b08a5c', type: 'cap', aspect: 1.28
  },
  {
    id: 'trail-bucket', name: 'Trail Bucket Hat', category: 'caps',
    price: 38.00, colorName: 'Olive', hex: '#5d6144', type: 'cap', bucket: true, aspect: 1.30
  },

  // ---------------- bags ----------------
  {
    id: 'canvas-tote', name: 'Canvas Tote 18L', category: 'bags',
    price: 45.00, colorName: 'Ecru', hex: '#ded3bd', type: 'tote', aspect: 0.95
  },
  {
    id: 'weekender', name: 'Weekender Duffel', category: 'bags',
    price: 120.00, colorName: 'Black', hex: '#1d1e21', type: 'duffel', aspect: 1.62
  },
  {
    id: 'crossbody', name: 'Crossbody Pouch', category: 'bags',
    price: 38.00, colorName: 'Olive', hex: '#5a6046', type: 'tote', small: true, aspect: 1.05
  }
];

export const SIZES = {
  clothing: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  shirts: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  shoes: ['40', '41', '42', '43', '44', '45'],
  caps: ['One size'],
  bags: ['One size']
};
