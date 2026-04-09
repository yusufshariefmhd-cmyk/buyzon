const bcrypt = require('bcryptjs');
const { getDb } = require('./init');

function seedDatabase() {
  const db = getDb();

  // Only seed if DB is empty
  const count = db.prepare('SELECT COUNT(*) as c FROM products').get();
  if (count.c > 0) return;

  console.log('🌱 Seeding database...');

  // ─── Categories ────────────────────────────────────────────────────────────
  const categories = [
    { name: 'Electronics', slug: 'electronics', icon: '💻' },
    { name: 'Fashion Men', slug: 'fashion-men', icon: '👔' },
    { name: 'Fashion Women', slug: 'fashion-women', icon: '👗' },
    { name: 'Sports & Fitness', slug: 'sports-fitness', icon: '🏋️' },
    { name: 'Home & Kitchen', slug: 'home-kitchen', icon: '🏠' },
    { name: 'Books', slug: 'books', icon: '📚' },
    { name: 'Gaming', slug: 'gaming', icon: '🎮' },
  ];

  const insertCat = db.prepare('INSERT OR IGNORE INTO categories (name, slug, icon) VALUES (?, ?, ?)');
  categories.forEach(c => insertCat.run(c.name, c.slug, c.icon));

  // ─── Users ─────────────────────────────────────────────────────────────────
  const hashedPass = bcrypt.hashSync('password123', 10);
  const adminPass = bcrypt.hashSync('admin123', 10);

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (name, email, password, gender, age_group, loyalty_tier, loyalty_points)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertUser.run('Rahul Sharma', 'rahul@buyzen.com', hashedPass, 'male', 'young_adult', 'silver', 350);
  insertUser.run('Priya Patel', 'priya@buyzen.com', hashedPass, 'female', 'young_adult', 'gold', 820);
  insertUser.run('Admin User', 'admin@buyzen.com', adminPass, 'male', 'adult', 'platinum', 5000);

  // ─── Products ──────────────────────────────────────────────────────────────
  const insertProduct = db.prepare(`
    INSERT OR IGNORE INTO products
    (name, slug, description, price, original_price, category_id, category_name, subcategory, brand, tags, images, rating, review_count, stock, is_featured, is_new, mood_tags)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const products = [
    // ── Electronics ──────────────────────────────────────────────────────────
    {
      name: 'OnePlus 12 5G (Flowy Emerald, 256GB)',
      slug: 'oneplus-12-5g-256gb',
      desc: 'Snapdragon 8 Gen 3, 50MP Hasselblad camera, 100W SUPERVOOC charging, 5400mAh battery. The ultimate flagship killer experience.',
      price: 64999, orig: 69999, cat: 1, catName: 'Electronics', sub: 'Smartphones',
      brand: 'OnePlus',
      tags: '["smartphone","5g","flagship","gaming phone","oneplus","android","camera phone"]',
      img: '["https://picsum.photos/seed/phone1/400/400","https://picsum.photos/seed/phone1b/400/400"]',
      rating: 4.5, reviews: 2847, stock: 45, featured: 1, isnew: 0,
      moods: '["tech","gifting","premium"]'
    },
    {
      name: 'Samsung Galaxy M34 5G (Midnight Blue, 128GB)',
      slug: 'samsung-galaxy-m34-5g',
      desc: 'Exynos 1280, 50MP triple camera, 6000mAh battery, 120Hz Super AMOLED+ display. Best battery life in segment.',
      price: 18999, orig: 22999, cat: 1, catName: 'Electronics', sub: 'Smartphones',
      brand: 'Samsung',
      tags: '["smartphone","5g","budget","samsung","battery","android"]',
      img: '["https://picsum.photos/seed/phone2/400/400","https://picsum.photos/seed/phone2b/400/400"]',
      rating: 4.2, reviews: 5621, stock: 120, featured: 0, isnew: 0,
      moods: '["budget","gifting"]'
    },
    {
      name: 'MacBook Air M3 (13-inch, 8GB/256GB)',
      slug: 'macbook-air-m3-13',
      desc: 'Apple M3 chip, 18-hour battery, Liquid Retina display, 1080p FaceTime HD camera. Thin. Light. Incredibly powerful.',
      price: 114999, orig: 119999, cat: 1, catName: 'Electronics', sub: 'Laptops',
      brand: 'Apple',
      tags: '["laptop","macbook","apple","m3","ultrabook","creative","student"]',
      img: '["https://picsum.photos/seed/laptop1/400/400","https://picsum.photos/seed/laptop1b/400/400"]',
      rating: 4.8, reviews: 1203, stock: 28, featured: 1, isnew: 1,
      moods: '["work","creative","premium","study"]'
    },
    {
      name: 'Acer Nitro 5 Gaming Laptop (i5-13th/RTX 4050)',
      slug: 'acer-nitro-5-rtx4050',
      desc: 'Intel Core i5-13420H, NVIDIA RTX 4050, 16GB DDR5, 512GB NVMe SSD, 144Hz IPS display. Dominate every game.',
      price: 65990, orig: 79990, cat: 1, catName: 'Electronics', sub: 'Laptops',
      brand: 'Acer',
      tags: '["gaming laptop","rtx","gaming","laptop","acer","nitro"]',
      img: '["https://picsum.photos/seed/laptop2/400/400","https://picsum.photos/seed/laptop2b/400/400"]',
      rating: 4.3, reviews: 987, stock: 32, featured: 0, isnew: 0,
      moods: '["gaming","tech"]'
    },
    {
      name: 'Sony WH-1000XM5 Wireless Headphones',
      slug: 'sony-wh-1000xm5',
      desc: 'Industry-leading noise cancellation, 30hr battery, Auto NC Optimizer, Speak-to-Chat. The gold standard of ANC headphones.',
      price: 26990, orig: 34990, cat: 1, catName: 'Electronics', sub: 'Headphones',
      brand: 'Sony',
      tags: '["headphones","wireless","anc","noise cancelling","sony","premium audio","wfh"]',
      img: '["https://picsum.photos/seed/headphone1/400/400","https://picsum.photos/seed/headphone1b/400/400"]',
      rating: 4.7, reviews: 3412, stock: 67, featured: 1, isnew: 0,
      moods: '["workout","work","travel","music","premium"]'
    },
    {
      name: 'boAt Rockerz 550 Pro Wireless Headphones',
      slug: 'boat-rockerz-550-pro',
      desc: '40mm drivers, 80hr playback, BT 5.3, ENx tech for clear calls. Premium sound without the premium price.',
      price: 1299, orig: 3990, cat: 1, catName: 'Electronics', sub: 'Headphones',
      brand: 'boAt',
      tags: '["headphones","wireless","budget","boat","music","student"]',
      img: '["https://picsum.photos/seed/headphone2/400/400"]',
      rating: 4.1, reviews: 18234, stock: 200, featured: 0, isnew: 0,
      moods: '["budget","music","gifting"]'
    },
    {
      name: 'Fire-Boltt Phoenix Ultra Smartwatch',
      slug: 'fireboltt-phoenix-ultra',
      desc: '1.96" AMOLED display, Bluetooth calling, health monitoring, GPS. Smart living made affordable.',
      price: 2499, orig: 6999, cat: 1, catName: 'Electronics', sub: 'Smartwatches',
      brand: 'Fire-Boltt',
      tags: '["smartwatch","fitness","budget","health tracker","bt calling"]',
      img: '["https://picsum.photos/seed/watch1/400/400"]',
      rating: 4.0, reviews: 8921, stock: 150, featured: 0, isnew: 0,
      moods: '["workout","gifting","budget"]'
    },
    {
      name: 'Apple iPad Air 5th Gen (Wi-Fi, 64GB)',
      slug: 'apple-ipad-air-5-64gb',
      desc: 'M1 chip, 10.9" Liquid Retina, 12MP ultra-wide front camera, 5G capable. Serious performance for serious work and play.',
      price: 54900, orig: 59900, cat: 1, catName: 'Electronics', sub: 'Tablets',
      brand: 'Apple',
      tags: '["tablet","ipad","apple","creative","student","drawing","m1"]',
      img: '["https://picsum.photos/seed/tablet1/400/400"]',
      rating: 4.6, reviews: 1876, stock: 40, featured: 0, isnew: 0,
      moods: '["creative","study","premium","gifting"]'
    },
    {
      name: 'Logitech MX Master 3S Wireless Mouse',
      slug: 'logitech-mx-master-3s',
      desc: '8000 DPI sensor, MagSpeed scroll, ultra-quiet clicks, USB-C, works on glass. The last mouse you will ever need.',
      price: 8495, orig: 9999, cat: 1, catName: 'Electronics', sub: 'Accessories',
      brand: 'Logitech',
      tags: '["mouse","wireless","productivity","wfh","office","ergonomic"]',
      img: '["https://picsum.photos/seed/mouse1/400/400"]',
      rating: 4.6, reviews: 4231, stock: 88, featured: 0, isnew: 0,
      moods: '["work","wfh","tech"]'
    },
    {
      name: 'Keychron K2 Pro Mechanical Keyboard',
      slug: 'keychron-k2-pro',
      desc: 'Bluetooth 5.1 / USB-C, hot-swappable Gateron switches, RGB backlight, Mac & Windows layout. Type like never before.',
      price: 7499, orig: 8999, cat: 1, catName: 'Electronics', sub: 'Accessories',
      brand: 'Keychron',
      tags: '["keyboard","mechanical","wireless","gaming","wfh","productivity","rgb"]',
      img: '["https://picsum.photos/seed/keyboard1/400/400"]',
      rating: 4.5, reviews: 2198, stock: 55, featured: 0, isnew: 1,
      moods: '["work","gaming","wfh","tech"]'
    },

    // ── Fashion Men ───────────────────────────────────────────────────────────
    {
      name: "Levi's 511 Slim Jeans (Dark Wash)",
      slug: 'levis-511-slim-dark-wash',
      desc: "Classic slim fit with stretch denim. Sits below waist, slim through hip and thigh. The perfect everyday jean.",
      price: 2699, orig: 3999, cat: 2, catName: 'Fashion Men', sub: 'Jeans',
      brand: "Levi's",
      tags: '["jeans","slim fit","denim","casual","levis","everyday"]',
      img: '["https://picsum.photos/seed/jeans1/400/400"]',
      rating: 4.4, reviews: 3421, stock: 180, featured: 1, isnew: 0,
      moods: '["casual","party","date"]'
    },
    {
      name: 'Nike Air Force 1 Low (White)',
      slug: 'nike-air-force-1-low-white',
      desc: 'The legend lives on. Perforated leather upper, Air cushioning, pivot circles at heel. Iconic since 1982.',
      price: 7495, orig: 9995, cat: 2, catName: 'Fashion Men', sub: 'Sneakers',
      brand: 'Nike',
      tags: '["sneakers","nike","white shoes","casual","iconic","streetwear"]',
      img: '["https://picsum.photos/seed/shoes1/400/400"]',
      rating: 4.5, reviews: 6781, stock: 90, featured: 1, isnew: 0,
      moods: '["casual","party","streetwear"]'
    },
    {
      name: 'H&M Oversized Hoodie (Black)',
      slug: 'hm-oversized-hoodie-black',
      desc: 'Relaxed-fit hooded top in soft cotton blend. Kangaroo pocket, ribbed cuffs. Perfect for lazy days and cool evenings.',
      price: 1799, orig: 2499, cat: 2, catName: 'Fashion Men', sub: 'Hoodies',
      brand: 'H&M',
      tags: '["hoodie","oversized","casual","comfortable","winter","streetwear"]',
      img: '["https://picsum.photos/seed/hoodie1/400/400"]',
      rating: 4.2, reviews: 1934, stock: 200, featured: 0, isnew: 0,
      moods: '["casual","lounge","winter"]'
    },
    {
      name: 'Peter England Formal Slim Shirt (White)',
      slug: 'peter-england-formal-slim-white',
      desc: 'Premium cotton-blend fabric, wrinkle-resistant, slim fit, spread collar. Office-ready, interview-perfect.',
      price: 1199, orig: 1799, cat: 2, catName: 'Fashion Men', sub: 'Shirts',
      brand: 'Peter England',
      tags: '["formal shirt","office","slim fit","white shirt","interview","professional"]',
      img: '["https://picsum.photos/seed/shirt1/400/400"]',
      rating: 4.3, reviews: 4521, stock: 250, featured: 0, isnew: 0,
      moods: '["formal","work","interview"]'
    },
    {
      name: 'Puma Velocity Nitro 2 Running Shoes',
      slug: 'puma-velocity-nitro-2',
      desc: 'NITROFOAM midsole, PUMAGRIP rubber outsole, breathable mesh upper. Engineered for your fastest runs.',
      price: 5999, orig: 8999, cat: 2, catName: 'Fashion Men', sub: 'Sports Shoes',
      brand: 'Puma',
      tags: '["running shoes","sports","puma","gym","fitness","marathon"]',
      img: '["https://picsum.photos/seed/runshoes1/400/400"]',
      rating: 4.4, reviews: 2134, stock: 75, featured: 0, isnew: 1,
      moods: '["workout","sports","fitness"]'
    },
    {
      name: 'Roadster Slim Fit Joggers (Navy)',
      slug: 'roadster-slim-joggers-navy',
      desc: 'Cotton-blend slim joggers with elastic waistband, zip pockets. Goes from gym to street seamlessly.',
      price: 799, orig: 1299, cat: 2, catName: 'Fashion Men', sub: 'Bottomwear',
      brand: 'Roadster',
      tags: '["joggers","casual","comfortable","gym","athleisure","budget"]',
      img: '["https://picsum.photos/seed/jogger1/400/400"]',
      rating: 4.1, reviews: 8234, stock: 350, featured: 0, isnew: 0,
      moods: '["casual","workout","lounge"]'
    },
    {
      name: 'Fossil Minimalist Leather Strap Watch',
      slug: 'fossil-minimalist-watch',
      desc: 'Slim 40mm case, genuine leather strap, sapphire crystal glass. Effortlessly classic design for every occasion.',
      price: 5995, orig: 8495, cat: 2, catName: 'Fashion Men', sub: 'Watches',
      brand: 'Fossil',
      tags: '["watch","fossil","leather","minimalist","formal","gifting"]',
      img: '["https://picsum.photos/seed/watch2/400/400"]',
      rating: 4.3, reviews: 1876, stock: 65, featured: 0, isnew: 0,
      moods: '["formal","gifting","date","premium"]'
    },
    {
      name: 'Campus OFC Running Shoes (Black/Red)',
      slug: 'campus-ofc-running-black',
      desc: 'Lightweight EVA midsole, mesh upper, anti-skid rubber outsole. Great performance at an unbeatable price.',
      price: 1299, orig: 2499, cat: 2, catName: 'Fashion Men', sub: 'Sports Shoes',
      brand: 'Campus',
      tags: '["running shoes","budget","campus","sports","gym","daily wear"]',
      img: '["https://picsum.photos/seed/shoes3/400/400"]',
      rating: 4.0, reviews: 12456, stock: 400, featured: 0, isnew: 0,
      moods: '["workout","budget","daily"]'
    },

    // ── Fashion Women ─────────────────────────────────────────────────────────
    {
      name: 'AND Floral Wrap Midi Dress',
      slug: 'and-floral-wrap-midi',
      desc: 'Soft georgette fabric, floral print, V-neck wrap design, flutter sleeves. From brunch to evening.',
      price: 1599, orig: 2799, cat: 3, catName: 'Fashion Women', sub: 'Dresses',
      brand: 'AND',
      tags: '["dress","floral","midi","women","party","casual","western"]',
      img: '["https://picsum.photos/seed/dress1/400/400"]',
      rating: 4.3, reviews: 2341, stock: 120, featured: 1, isnew: 0,
      moods: '["party","casual","date","gifting"]'
    },
    {
      name: 'Biba Anarkali Kurta with Palazzo (Pink)',
      slug: 'biba-anarkali-kurta-pink',
      desc: 'Cotton-blend anarkali with printed palazzo. Festive embroidery, full sleeves. Celebrate every occasion.',
      price: 1699, orig: 2799, cat: 3, catName: 'Fashion Women', sub: 'Ethnic Wear',
      brand: 'Biba',
      tags: '["kurta","anarkali","ethnic","festive","pink","traditional","women"]',
      img: '["https://picsum.photos/seed/kurta1/400/400"]',
      rating: 4.4, reviews: 3891, stock: 95, featured: 0, isnew: 0,
      moods: '["festive","casual","gifting"]'
    },
    {
      name: "Levi's Women's 311 Shaping Skinny Jeans",
      slug: 'levis-women-311-skinny',
      desc: 'Advanced stretch shaping technology, premium denim. Lifts and sculpts in all the right places.',
      price: 2799, orig: 3999, cat: 3, catName: 'Fashion Women', sub: 'Jeans',
      brand: "Levi's",
      tags: '["jeans","skinny","women","levis","denim","premium","casual"]',
      img: '["https://picsum.photos/seed/wjeans1/400/400"]',
      rating: 4.3, reviews: 4521, stock: 160, featured: 0, isnew: 0,
      moods: '["casual","date","party"]'
    },
    {
      name: 'Nike Air Max 270 Women (Pink/White)',
      slug: 'nike-airmax-270-women-pink',
      desc: 'Max Air unit in heel, breathable mesh upper, foam midsole. Looks great, feels better.',
      price: 9995, orig: 12995, cat: 3, catName: 'Fashion Women', sub: 'Sneakers',
      brand: 'Nike',
      tags: '["sneakers","women","nike","airmax","sports","casual","pink"]',
      img: '["https://picsum.photos/seed/wshoes1/400/400"]',
      rating: 4.5, reviews: 3201, stock: 80, featured: 1, isnew: 0,
      moods: '["workout","casual","party","sports"]'
    },
    {
      name: 'Libas Printed Straight Kurta Set',
      slug: 'libas-straight-kurta-set',
      desc: 'Rayon fabric, block print, comes with matching dupatta. Comfortable and stylish everyday ethnic wear.',
      price: 1099, orig: 1999, cat: 3, catName: 'Fashion Women', sub: 'Ethnic Wear',
      brand: 'Libas',
      tags: '["kurta","ethnic","women","casual","printed","dupatta","budget"]',
      img: '["https://picsum.photos/seed/kurta2/400/400"]',
      rating: 4.2, reviews: 6782, stock: 200, featured: 0, isnew: 0,
      moods: '["casual","festive","budget"]'
    },
    {
      name: 'Zara Tailored Blazer (Beige)',
      slug: 'zara-tailored-blazer-beige',
      desc: 'Structured lapels, two-button closure, welt pockets, unlined construction. Power dressing, redefined.',
      price: 4990, orig: 6999, cat: 3, catName: 'Fashion Women', sub: 'Blazers',
      brand: 'Zara',
      tags: '["blazer","formal","women","zara","office","beige","western","professional"]',
      img: '["https://picsum.photos/seed/blazer1/400/400"]',
      rating: 4.4, reviews: 1234, stock: 45, featured: 0, isnew: 1,
      moods: '["formal","work","party","premium"]'
    },
    {
      name: 'H&M Sports Bra (High Support, Black)',
      slug: 'hm-sports-bra-high-support',
      desc: 'High-impact support, moisture-wicking fabric, removable pads, adjustable straps. Train harder, stay supported.',
      price: 1299, orig: 1799, cat: 3, catName: 'Fashion Women', sub: 'Activewear',
      brand: 'H&M',
      tags: '["sports bra","activewear","gym","fitness","women","workout","yoga"]',
      img: '["https://picsum.photos/seed/sportsbra1/400/400"]',
      rating: 4.1, reviews: 2891, stock: 180, featured: 0, isnew: 0,
      moods: '["workout","yoga","fitness"]'
    },

    // ── Sports & Fitness ──────────────────────────────────────────────────────
    {
      name: 'Decathlon Yoga Mat 8mm (Purple)',
      slug: 'decathlon-yoga-mat-8mm',
      desc: 'Non-slip surface, 8mm cushioning, eco-friendly material, carrying strap included. Perfect for all yoga levels.',
      price: 799, orig: 1299, cat: 4, catName: 'Sports & Fitness', sub: 'Yoga',
      brand: 'Domyos',
      tags: '["yoga mat","yoga","fitness","gym","decathlon","meditation","exercise"]',
      img: '["https://picsum.photos/seed/yogamat1/400/400"]',
      rating: 4.3, reviews: 14231, stock: 300, featured: 0, isnew: 0,
      moods: '["workout","yoga","home fitness"]'
    },
    {
      name: 'Boldfit Adjustable Dumbbell Set (5-25kg)',
      slug: 'boldfit-adjustable-dumbbell-set',
      desc: 'Chrome-plated steel, anti-slip grip, adjustable weights from 5 to 25kg. Complete home gym solution.',
      price: 3899, orig: 6999, cat: 4, catName: 'Sports & Fitness', sub: 'Gym Equipment',
      brand: 'Boldfit',
      tags: '["dumbbell","gym","home gym","fitness","strength training","weights"]',
      img: '["https://picsum.photos/seed/dumbbell1/400/400"]',
      rating: 4.2, reviews: 3421, stock: 85, featured: 0, isnew: 0,
      moods: '["workout","home fitness","gym"]'
    },
    {
      name: 'Nisei Fighter Size 5 Football',
      slug: 'nisei-fighter-football-5',
      desc: 'FIFA quality TPU outer, latex inner tube, 32-panel construction. Consistent performance on all surfaces.',
      price: 599, orig: 999, cat: 4, catName: 'Sports & Fitness', sub: 'Ball Sports',
      brand: 'Nisei',
      tags: '["football","soccer","outdoor","sports","ball","kids","adults"]',
      img: '["https://picsum.photos/seed/football1/400/400"]',
      rating: 4.0, reviews: 5678, stock: 200, featured: 0, isnew: 0,
      moods: '["outdoor","sports","gifting"]'
    },
    {
      name: 'Fitness First Pro Resistance Bands Set',
      slug: 'resistance-bands-set-5',
      desc: '5 resistance levels (10-50lbs), latex-free, includes door anchor and handles. Full body workout anywhere.',
      price: 599, orig: 1299, cat: 4, catName: 'Sports & Fitness', sub: 'Gym Equipment',
      brand: 'Fitness First',
      tags: '["resistance bands","gym","home workout","fitness","portable","stretching"]',
      img: '["https://picsum.photos/seed/bands1/400/400"]',
      rating: 4.1, reviews: 8932, stock: 400, featured: 0, isnew: 0,
      moods: '["workout","home fitness","yoga","travel"]'
    },
    {
      name: 'MuscleBlaze Raw Whey Protein 1kg (Chocolate)',
      slug: 'muscleblaze-raw-whey-1kg',
      desc: '25g protein per serving, 5.5g BCAA, microfiltration process, no added sugar. FSSAI certified.',
      price: 1799, orig: 2499, cat: 4, catName: 'Sports & Fitness', sub: 'Supplements',
      brand: 'MuscleBlaze',
      tags: '["protein","whey","gym","fitness","supplements","muscle","post-workout"]',
      img: '["https://picsum.photos/seed/protein1/400/400"]',
      rating: 4.4, reviews: 21345, stock: 150, featured: 1, isnew: 0,
      moods: '["workout","gym","fitness"]'
    },
    {
      name: 'Adidas 0.75L Water Bottle (Black)',
      slug: 'adidas-water-bottle-750ml',
      desc: 'BPA-free Tritan material, leak-proof lid, ergonomic grip, dishwasher safe. Stay hydrated, stay active.',
      price: 799, orig: 1299, cat: 4, catName: 'Sports & Fitness', sub: 'Accessories',
      brand: 'Adidas',
      tags: '["water bottle","gym","sports","hydration","adidas","fitness","eco-friendly"]',
      img: '["https://picsum.photos/seed/bottle1/400/400"]',
      rating: 4.3, reviews: 4521, stock: 300, featured: 0, isnew: 0,
      moods: '["workout","gym","outdoor","daily"]'
    },

    // ── Home & Kitchen ────────────────────────────────────────────────────────
    {
      name: 'Prestige Nakshatra Alpha 5L Pressure Cooker',
      slug: 'prestige-nakshatra-alpha-5l',
      desc: 'Stainless steel, safety valve, gasket release system, induction base. Cook faster, eat healthier.',
      price: 1999, orig: 2999, cat: 5, catName: 'Home & Kitchen', sub: 'Cookware',
      brand: 'Prestige',
      tags: '["pressure cooker","kitchen","cooking","stainless steel","induction","home"]',
      img: '["https://picsum.photos/seed/cooker1/400/400"]',
      rating: 4.4, reviews: 9234, stock: 200, featured: 0, isnew: 0,
      moods: '["home","gifting","kitchen","cooking"]'
    },
    {
      name: 'Philips NA120 4.1L Digital Air Fryer',
      slug: 'philips-air-fryer-na120',
      desc: 'Rapid Air Technology, 90% less fat, 7 pre-set programs, 1400W, non-stick basket. Guilt-free fried food.',
      price: 6295, orig: 9999, cat: 5, catName: 'Home & Kitchen', sub: 'Appliances',
      brand: 'Philips',
      tags: '["air fryer","philips","kitchen","healthy cooking","appliance","home"]',
      img: '["https://picsum.photos/seed/airfryer1/400/400"]',
      rating: 4.5, reviews: 5678, stock: 60, featured: 1, isnew: 0,
      moods: '["home","cooking","gifting","healthy"]'
    },
    {
      name: 'Solimo Microfibre Double Bedsheet Set',
      slug: 'solimo-microfibre-double-bedsheet',
      desc: '100% microfibre, 210 TC, machine washable, comes with 2 pillow covers. Soft, durable, and easy to care for.',
      price: 699, orig: 1299, cat: 5, catName: 'Home & Kitchen', sub: 'Bed & Bath',
      brand: 'Solimo',
      tags: '["bedsheet","bedroom","home","soft","microfibre","amazon basics","gifting"]',
      img: '["https://picsum.photos/seed/bedsheet1/400/400"]',
      rating: 4.1, reviews: 18923, stock: 500, featured: 0, isnew: 0,
      moods: '["home","gifting","cozy"]'
    },
    {
      name: 'Wonderchef Granite Non-Stick 3-Piece Set',
      slug: 'wonderchef-granite-3piece',
      desc: '5-layer PFOA-free granite coating, soft-touch handles, induction compatible, dishwasher safe. Chef-grade at home.',
      price: 2499, orig: 4999, cat: 5, catName: 'Home & Kitchen', sub: 'Cookware',
      brand: 'Wonderchef',
      tags: '["cookware","non-stick","granite","cooking","induction","kitchen","home"]',
      img: '["https://picsum.photos/seed/cookware1/400/400"]',
      rating: 4.3, reviews: 4321, stock: 90, featured: 0, isnew: 0,
      moods: '["home","cooking","gifting"]'
    },
    {
      name: 'Syska Smart LED Bulb 9W (Pack of 4)',
      slug: 'syska-smart-led-9w-4pack',
      desc: 'Wi-Fi enabled, 16 million colors, voice control (Alexa/Google), 15000 hours life. Smart home made easy.',
      price: 1299, orig: 1999, cat: 5, catName: 'Home & Kitchen', sub: 'Smart Home',
      brand: 'Syska',
      tags: '["smart bulb","led","smart home","alexa","wifi","home automation","rgb"]',
      img: '["https://picsum.photos/seed/bulb1/400/400"]',
      rating: 4.0, reviews: 6712, stock: 300, featured: 0, isnew: 1,
      moods: '["home","smart home","gifting","tech"]'
    },
    {
      name: 'Pigeon 1.7L Electric Kettle (Black)',
      slug: 'pigeon-electric-kettle-1700ml',
      desc: '1500W rapid heating, auto-shutoff, dry-boil protection, concealed heating element, BPA-free. Ready in 2 minutes.',
      price: 649, orig: 999, cat: 5, catName: 'Home & Kitchen', sub: 'Appliances',
      brand: 'Pigeon',
      tags: '["kettle","electric","kitchen","office","tea","coffee","budget"]',
      img: '["https://picsum.photos/seed/kettle1/400/400"]',
      rating: 4.2, reviews: 31245, stock: 400, featured: 0, isnew: 0,
      moods: '["home","office","budget","gifting"]'
    },

    // ── Books ─────────────────────────────────────────────────────────────────
    {
      name: 'Atomic Habits — James Clear',
      slug: 'atomic-habits-james-clear',
      desc: 'The no.1 Sunday Times bestseller. Tiny changes, remarkable results. A proven framework for building good habits.',
      price: 399, orig: 599, cat: 6, catName: 'Books', sub: 'Self Help',
      brand: 'Penguin',
      tags: '["self help","habits","productivity","bestseller","non-fiction","personal development"]',
      img: '["https://picsum.photos/seed/book1/400/400"]',
      rating: 4.8, reviews: 45231, stock: 500, featured: 1, isnew: 0,
      moods: '["study","motivation","gifting","personal growth"]'
    },
    {
      name: "Rich Dad Poor Dad — Robert Kiyosaki",
      slug: 'rich-dad-poor-dad',
      desc: "The #1 personal finance book of all time. What the rich teach their kids about money that the poor and middle class do not.",
      price: 249, orig: 399, cat: 6, catName: 'Books', sub: 'Finance',
      brand: 'Business Plus',
      tags: '["finance","investing","bestseller","money","personal finance","business"]',
      img: '["https://picsum.photos/seed/book2/400/400"]',
      rating: 4.6, reviews: 38921, stock: 500, featured: 0, isnew: 0,
      moods: '["study","motivation","gifting","finance"]'
    },
    {
      name: 'Zero to One — Peter Thiel',
      slug: 'zero-to-one-peter-thiel',
      desc: 'Notes on startups, or how to build the future. Must-read for every entrepreneur and builder.',
      price: 349, orig: 499, cat: 6, catName: 'Books', sub: 'Business',
      brand: 'Currency',
      tags: '["startup","entrepreneurship","business","tech","innovation","non-fiction"]',
      img: '["https://picsum.photos/seed/book3/400/400"]',
      rating: 4.5, reviews: 12341, stock: 300, featured: 0, isnew: 0,
      moods: '["study","motivation","business","gifting"]'
    },
    {
      name: 'Deep Work — Cal Newport',
      slug: 'deep-work-cal-newport',
      desc: 'Rules for focused success in a distracted world. A rigorous guide to developing your own deep work practice.',
      price: 449, orig: 649, cat: 6, catName: 'Books', sub: 'Productivity',
      brand: 'Hachette',
      tags: '["productivity","focus","work","non-fiction","self help","career"]',
      img: '["https://picsum.photos/seed/book4/400/400"]',
      rating: 4.6, reviews: 8923, stock: 250, featured: 0, isnew: 0,
      moods: '["study","work","motivation"]'
    },
    {
      name: 'Ikigai — Héctor García & Francesc Miralles',
      slug: 'ikigai-garcia-miralles',
      desc: 'The Japanese secret to a long and happy life. A beautiful book about finding your reason for being.',
      price: 249, orig: 399, cat: 6, catName: 'Books', sub: 'Self Help',
      brand: 'Hutchinson',
      tags: '["self help","japanese","happiness","philosophy","life","wellbeing","gifting"]',
      img: '["https://picsum.photos/seed/book5/400/400"]',
      rating: 4.5, reviews: 21456, stock: 400, featured: 0, isnew: 0,
      moods: '["motivation","gifting","study","personal growth"]'
    },
    {
      name: 'The Alchemist — Paulo Coelho',
      slug: 'the-alchemist-coelho',
      desc: 'One of the most beloved novels of all time. A magical story about following your dreams and finding your Personal Legend.',
      price: 175, orig: 299, cat: 6, catName: 'Books', sub: 'Fiction',
      brand: 'HarperCollins',
      tags: '["fiction","classic","inspirational","coelho","gifting","novel","bestseller"]',
      img: '["https://picsum.photos/seed/book6/400/400"]',
      rating: 4.7, reviews: 56234, stock: 600, featured: 1, isnew: 0,
      moods: '["gifting","motivation","personal growth","casual reading"]'
    },

    // ── Gaming ────────────────────────────────────────────────────────────────
    {
      name: 'Corsair T3 Rush Gaming Chair (Charcoal)',
      slug: 'corsair-t3-rush-gaming-chair',
      desc: 'High-density foam, breathable fabric, 4D armrests, adjustable lumbar, 285lb weight capacity. Game in maximum comfort.',
      price: 18999, orig: 28999, cat: 7, catName: 'Gaming', sub: 'Gaming Furniture',
      brand: 'Corsair',
      tags: '["gaming chair","ergonomic","pc gaming","desk","office chair","comfort"]',
      img: '["https://picsum.photos/seed/chair1/400/400"]',
      rating: 4.4, reviews: 1234, stock: 35, featured: 1, isnew: 0,
      moods: '["gaming","work","wfh","premium"]'
    },
    {
      name: 'Razer DeathAdder V3 Gaming Mouse',
      slug: 'razer-deathadder-v3',
      desc: 'Focus Pro 30K optical sensor, 5 programmable buttons, 90hr battery, HyperSpeed wireless. Built for performance.',
      price: 5499, orig: 7499, cat: 7, catName: 'Gaming', sub: 'Gaming Peripherals',
      brand: 'Razer',
      tags: '["gaming mouse","razer","wireless","fps","esports","gaming peripherals"]',
      img: '["https://picsum.photos/seed/gmouse1/400/400"]',
      rating: 4.6, reviews: 3421, stock: 65, featured: 0, isnew: 1,
      moods: '["gaming","tech"]'
    },
    {
      name: 'Xbox Core Wireless Controller (Robot White)',
      slug: 'xbox-core-controller-white',
      desc: 'Textured grip, hybrid D-pad, USB-C charging, up to 40hr battery. Works with Xbox Series X|S and PC.',
      price: 5390, orig: 6290, cat: 7, catName: 'Gaming', sub: 'Controllers',
      brand: 'Microsoft',
      tags: '["xbox","controller","gamepad","gaming","pc gaming","wireless","console"]',
      img: '["https://picsum.photos/seed/controller1/400/400"]',
      rating: 4.5, reviews: 8921, stock: 80, featured: 0, isnew: 0,
      moods: '["gaming","gifting","tech"]'
    },
    {
      name: 'SteelSeries Arctis Nova 3 Gaming Headset',
      slug: 'steelseries-arctis-nova-3',
      desc: 'Neodymium drivers, ClearCast Gen 2 mic, Comfort-First Suspension headband, PC/PlayStation/Switch compatible.',
      price: 6999, orig: 9999, cat: 7, catName: 'Gaming', sub: 'Gaming Peripherals',
      brand: 'SteelSeries',
      tags: '["gaming headset","headphones","steelseries","microphone","surround sound","gaming","esports"]',
      img: '["https://picsum.photos/seed/gheadset1/400/400"]',
      rating: 4.4, reviews: 2345, stock: 50, featured: 0, isnew: 0,
      moods: '["gaming","tech","wfh"]'
    },
    {
      name: 'BenQ MOBIUZ EX2710U 4K Gaming Monitor',
      slug: 'benq-mobiuz-ex2710u-4k',
      desc: '4K UHD, 144Hz, 1ms GtG, HDMI 2.1, FreeSync Premium Pro. See the game like never before.',
      price: 54999, orig: 69999, cat: 7, catName: 'Gaming', sub: 'Gaming Monitors',
      brand: 'BenQ',
      tags: '["gaming monitor","4k","144hz","benq","ultra hd","pc gaming","premium"]',
      img: '["https://picsum.photos/seed/monitor1/400/400"]',
      rating: 4.7, reviews: 567, stock: 20, featured: 1, isnew: 1,
      moods: '["gaming","work","premium","tech"]'
    },
  ];

  const seedTx = db.transaction(() => {
    for (const p of products) {
      insertProduct.run(
        p.name, p.slug, p.desc, p.price, p.orig,
        p.cat, p.catName, p.sub, p.brand,
        p.tags, p.img,
        p.rating, p.reviews, p.stock, p.featured, p.isnew,
        p.moods
      );
    }
  });
  seedTx();

  // ─── Seed some behavior history for recommendation engine ──────────────────
  // Rahul (user 1) - tech/gaming enthusiast
  const insertBehavior = db.prepare(`
    INSERT INTO user_behaviors (user_id, product_id, event_type, category_name, session_id, weight)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const behaviorTx = db.transaction(() => {
    const rahulBehaviors = [
      [1, 1, 'purchase', 'Electronics', 'seed-s1', 5],
      [1, 3, 'view', 'Electronics', 'seed-s1', 1],
      [1, 4, 'add_to_wishlist', 'Electronics', 'seed-s1', 3],
      [1, 9, 'purchase', 'Electronics', 'seed-s2', 5],
      [1, 10, 'add_to_cart', 'Electronics', 'seed-s2', 4],
      [1, 43, 'purchase', 'Gaming', 'seed-s3', 5],
      [1, 44, 'view', 'Gaming', 'seed-s3', 1],
      [1, 45, 'add_to_wishlist', 'Gaming', 'seed-s3', 3],
      [1, 11, 'view', 'Fashion Men', 'seed-s4', 1],
      [1, 12, 'add_to_cart', 'Fashion Men', 'seed-s4', 4],
    ];
    // Priya (user 2) - fashion/wellness/books
    const priyaBehaviors = [
      [2, 20, 'purchase', 'Fashion Women', 'seed-p1', 5],
      [2, 21, 'purchase', 'Fashion Women', 'seed-p1', 5],
      [2, 23, 'add_to_wishlist', 'Fashion Women', 'seed-p2', 3],
      [2, 18, 'view', 'Sports & Fitness', 'seed-p2', 1],
      [2, 24, 'purchase', 'Sports & Fitness', 'seed-p3', 5],
      [2, 40, 'view', 'Books', 'seed-p3', 1],
      [2, 41, 'purchase', 'Books', 'seed-p4', 5],
      [2, 43, 'view', 'Books', 'seed-p4', 1],
      [2, 35, 'purchase', 'Home & Kitchen', 'seed-p5', 5],
      [2, 8, 'add_to_wishlist', 'Electronics', 'seed-p5', 3],
    ];

    [...rahulBehaviors, ...priyaBehaviors].forEach(b => insertBehavior.run(...b));
  });
  behaviorTx();

  console.log(`✅ Seeded ${products.length} products, 3 users, and behavior history`);
}

module.exports = { seedDatabase };
