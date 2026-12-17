export const categories = [
  { name: "Beds", slug: "beds", icon: "🛏️", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=85" },
  { name: "Sofas", slug: "sofas", icon: "🛋️", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=85" },
  { name: "Dining", slug: "dining", icon: "🍽️", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=85" },
  { name: "Chairs", slug: "chairs", icon: "🪑", image: "https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=800&q=85" },
  { name: "Wardrobes", slug: "wardrobes", icon: "🚪", image: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=85" },
  { name: "Office", slug: "office", icon: "💼", image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=800&q=85" },
];

export const products = [
  { id: "1", name: "The Solid Oak Queen Bed", category: "Beds", price: 48900, oldPrice: 52900, rating: 4.8, reviews: 86, wood: "Solid Oak", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85", badge: "Bestseller", description: "A refined platform bed handcrafted from premium solid oak, with a softly rounded headboard and quiet, grounded proportions." },
  { id: "2", name: "Walnut Three-Seater Sofa", category: "Sofas", price: 62500, rating: 4.9, reviews: 64, wood: "Walnut", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=85", badge: "New", description: "Deep comfort meets sculptural walnut joinery in a timeless sofa made for slow evenings." },
  { id: "3", name: "Aranya Dining Table", category: "Dining", price: 38900, rating: 4.7, reviews: 52, wood: "Sheesham", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=85", description: "A generous six-seat dining table celebrating natural grain and traditional mortise-and-tenon craftsmanship." },
  { id: "4", name: "Luna Lounge Chair", category: "Chairs", price: 14500, rating: 4.6, reviews: 38, wood: "Mango Wood", image: "https://images.unsplash.com/photo-1598300056393-4aac492f4344?auto=format&fit=crop&w=900&q=85", description: "A low lounge chair with hand-finished mango wood arms and a tailored cotton cushion." },
  { id: "5", name: "Mysa Wardrobe", category: "Wardrobes", price: 68900, rating: 4.8, reviews: 41, wood: "Teak", image: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=900&q=85", description: "A customizable wardrobe with sliding doors, adjustable shelving and discreet brass pulls." },
  { id: "6", name: "Founder Executive Desk", category: "Office", price: 32500, rating: 4.7, reviews: 29, wood: "Oak", image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=85", description: "An executive desk designed around focus, cable management and beautifully visible wood grain." },
  { id: "7", name: "Haven Storage Bed", category: "Beds", price: 44500, rating: 4.5, reviews: 33, wood: "Sheesham", image: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=85", description: "A practical storage bed with hidden drawers and a warm, hand-rubbed finish." },
  { id: "8", name: "Kinfolk Dining Bench", category: "Dining", price: 18900, rating: 4.6, reviews: 27, wood: "Teak", image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=85", description: "An extended dining bench shaped for relaxed family gatherings." },
];

export const orders = [
  { id: "WC-1048", date: "12 Dec 2026", status: "In Production", total: 48900, progress: 55, expected: "28 Dec 2026", product: "The Solid Oak Queen Bed" },
  { id: "WC-1039", date: "28 Nov 2026", status: "Delivered", total: 18900, progress: 100, expected: "14 Dec 2026", product: "Kinfolk Dining Bench" },
];
