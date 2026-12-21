// LOOM catalogue.
// Every image is a real photograph from Unsplash (Unsplash Licence: free for
// commercial use, no attribution required), background removed, so each piece
// reads as a garment hanging on the wall the way the reference store does.

export const CATEGORIES = ['shoes', 'clothing', 'caps', 'bags', 'shirts'];

export const PRODUCTS = [
  // ---------------- clothing ----------------
  {
    id: 'brown-knit', name: 'Marl Knit Sweater', category: 'clothing',
    price: 98.97, colorName: 'Chestnut Brown', img: 'assets/products/brown-knit.png',
    aspect: 0.837, hanger: false
  },
  {
    id: 'navy-knit', name: 'Fisherman Rib Sweater', category: 'clothing',
    price: 88.00, colorName: 'Deep Navy', img: 'assets/products/navy-knit.png',
    aspect: 0.718, hanger: false
  },
  {
    id: 'leather-jacket', name: 'Worn Leather Jacket', category: 'clothing',
    price: 189.00, colorName: 'Cognac', img: 'assets/products/leather-jacket.png',
    aspect: 0.535, hanger: true
  },
  {
    id: 'jeans', name: 'Straight Leg Denim', category: 'clothing',
    price: 72.00, colorName: 'Mid Blue Wash', img: 'assets/products/jeans.png',
    aspect: 0.406, hanger: false
  },

  // ---------------- shirts ----------------
  {
    id: 'white-shirt', name: 'Poplin Dress Shirt', category: 'shirts',
    price: 54.00, colorName: 'Optic White', img: 'assets/products/white-shirt.png',
    aspect: 0.837, hanger: false
  },
  {
    id: 'blue-shirt', name: 'Oxford Button-Down', category: 'shirts',
    price: 58.00, colorName: 'Sky Blue', img: 'assets/products/blue-shirt.png',
    aspect: 1.169, hanger: true
  },
  {
    id: 'white-polo', name: 'Pique Polo Shirt', category: 'shirts',
    price: 44.00, colorName: 'Off White', img: 'assets/products/white-polo.png',
    aspect: 0.69, hanger: true
  },

  // ---------------- shoes ----------------
  {
    id: 'derby-shoes', name: 'Leather Derby Shoes', category: 'shoes',
    price: 145.00, colorName: 'Burgundy', img: 'assets/products/derby-shoes.png',
    aspect: 1.129
  },
  {
    id: 'white-sneakers', name: 'Court Leather Sneaker', category: 'shoes',
    price: 110.00, colorName: 'White', img: 'assets/products/white-sneakers.png',
    aspect: 0.976
  },

  // ---------------- caps ----------------
  {
    id: 'yellow-cap', name: 'Six-Panel Cotton Cap', category: 'caps',
    price: 32.00, colorName: 'Saffron', img: 'assets/products/yellow-cap.png',
    aspect: 1.547
  },

  // ---------------- bags ----------------
  {
    id: 'leather-bag', name: 'Leather Top-Handle Bag', category: 'bags',
    price: 210.00, colorName: 'Tan', img: 'assets/products/leather-bag.png',
    aspect: 1.116
  },
  {
    id: 'leather-bag2', name: 'Leather Weekender', category: 'bags',
    price: 240.00, colorName: 'Chestnut', img: 'assets/products/leather-bag2.png',
    aspect: 0.966
  },
  {
    id: 'round-bag', name: 'Round Hat-Box Bag', category: 'bags',
    price: 180.00, colorName: 'Espresso', img: 'assets/products/round-bag.png',
    aspect: 0.778
  }
];

export const SIZES = {
  clothing: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  shirts: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  shoes: ['40', '41', '42', '43', '44', '45'],
  caps: ['One size'],
  bags: ['One size']
};
