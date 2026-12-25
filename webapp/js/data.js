/* ==========================================================================
   BiteDash Realistic Seed Data (data.js)
   Rich restaurants, cuisines, menus, coupons, sample users & orders.
   ========================================================================== */

const SEED_DATA = {
  cuisines: [
    { name: "Pizza", image: "assets/images/foods/pizza.jpg" },
    { name: "Burgers", image: "assets/images/foods/burger.jpg" },
    { name: "Biryani", image: "assets/images/foods/biryani.jpg" },
    { name: "Chinese", image: "assets/images/foods/hakka-noodles.jpg" },
    { name: "Desserts", image: "assets/images/foods/cold-coffee.jpg" },
    { name: "North Indian", image: "assets/images/foods/paneer-tikka.jpg" },
    { name: "South Indian", image: "assets/images/foods/masala-dosa.jpg" },
    { name: "Sushi", image: "assets/images/foods/sushi.jpg" },
    { name: "Mexican", image: "assets/images/foods/tacos.jpg" },
    { name: "Cafe", image: "assets/images/foods/quinoa-bowl.jpg" }
  ],

  testimonials: [
    {
      name: "Ananya Deshmukh",
      location: "Indiranagar, Bengaluru",
      rating: 5,
      dish: "Hyderabadi Chicken Dum Biryani",
      restaurant: "Royal Nizam Kitchen",
      quote: "The biryani arrived steaming hot in 22 minutes with every spice intact. BiteDash has completely replaced calling restaurants directly for our weekend dinners.",
      date: "2 days ago"
    },
    {
      name: "Karthik Subramanian",
      location: "Koramangala, Bengaluru",
      rating: 5,
      dish: "Neapolitan Margherita Pizza",
      restaurant: "Forno Verde Pizzeria",
      quote: "Clean interface, transparent billing with zero hidden surprises, and coupon codes actually work seamlessly. The sourdough pizza was crisp right out of the box.",
      date: "5 days ago"
    },
    {
      name: "Sneha Nair",
      location: "Domlur, Bengaluru",
      rating: 4.5,
      dish: "Classic Ghee Roast Masala Dosa",
      restaurant: "Dakshin Tiffin Express",
      quote: "Ordered breakfast at 8 AM and it reached before my morning stand-up. Packaging kept the sambar hot and chutneys fresh. Super reliable experience!",
      date: "1 week ago"
    }
  ],

  coupons: [
    { code: "WELCOME50", type: "percent", value: 50, maxDiscount: 120, minOrder: 199, label: "50% off up to ₹120 on orders above ₹199" },
    { code: "FLAT100", type: "flat", value: 100, minOrder: 399, label: "Flat ₹100 off on orders above ₹399" },
    { code: "FREEDEL", type: "free_delivery", value: 0, minOrder: 149, label: "Free delivery on orders above ₹149" }
  ],

  users: [
    {
      id: "usr-demo",
      name: "Aarav Sharma",
      email: "aarav@bitedash.in",
      phone: "9876543210",
      password: "Password@123",
      role: "CUSTOMER",
      joinedAt: "2026-08-12T10:15:00Z"
    },
    {
      id: "usr-admin",
      name: "Priya Nair",
      email: "admin@bitedash.in",
      phone: "9845012345",
      password: "Admin@123",
      role: "ADMIN",
      joinedAt: "2026-06-01T08:00:00Z"
    },
    {
      id: "usr-rohan",
      name: "Rohan Kulkarni",
      email: "rohan.k@example.com",
      phone: "9900112233",
      password: "Password@123",
      role: "CUSTOMER",
      joinedAt: "2026-10-04T14:20:00Z"
    },
    {
      id: "usr-meera",
      name: "Meera Iyer",
      email: "meera.iyer@example.com",
      phone: "9741223344",
      password: "Password@123",
      role: "CUSTOMER",
      joinedAt: "2026-11-18T17:45:00Z"
    }
  ],

  addresses: [
    {
      id: "addr-1",
      userId: "usr-demo",
      label: "Home",
      line: "Flat 402, Oakwood Residency, 12th Main Road, HAL 2nd Stage",
      city: "Indiranagar, Bengaluru - 560038",
      phone: "9876543210",
      isDefault: true
    },
    {
      id: "addr-2",
      userId: "usr-demo",
      label: "Work",
      line: "Floor 6, Horizon Tech Park, 80 Feet Road",
      city: "Koramangala 4th Block, Bengaluru - 560034",
      phone: "9876543210",
      isDefault: false
    }
  ],

  restaurants: [
    {
      id: "royal-nizam",
      name: "Royal Nizam Kitchen",
      cuisines: ["Biryani", "North Indian", "Mughlai"],
      area: "Indiranagar · 1.8 km",
      address: "100 Feet Road, Near Metro Station, Indiranagar, Bengaluru",
      rating: 4.6,
      reviewCount: 3420,
      deliveryTime: "25–30",
      costForTwo: 550,
      pureVeg: false,
      isOpen: true,
      offer: "50% OFF up to ₹120",
      image: "assets/images/foods/biryani.jpg",
      menu: [
        { id: "rn-1", name: "Hyderabadi Chicken Dum Biryani", category: "Signature Biryanis", price: 329, isVeg: false, bestseller: true, rating: 4.8, available: true, description: "Slow-cooked saffron basmati rice layered with marinated chicken, caramelized onions, fresh mint, and raita.", image: "assets/images/foods/biryani.jpg" },
        { id: "rn-2", name: "Paneer Zafrani Biryani", category: "Signature Biryanis", price: 279, isVeg: true, bestseller: true, rating: 4.5, available: true, description: "Char-grilled cottage cheese cubes cooked in fragrant whole spices and aged long-grain basmati rice.", image: "assets/images/foods/paneer-tikka.jpg" },
        { id: "rn-3", name: "Butter Chicken Masala", category: "Royal Curries", price: 349, isVeg: false, bestseller: true, rating: 4.7, available: true, description: "Tandoori chicken simmered in velvety tomato-cashew gravy finished with cultured butter and kasuri methi.", image: "assets/images/foods/paneer-tikka.jpg" },
        { id: "rn-4", name: "Smoky Paneer Tikka Skewers", category: "Tandoor Starters", price: 269, isVeg: true, bestseller: false, rating: 4.6, available: true, description: "Skewered malai paneer marinated in hung curd, Kashmiri chili, and roasted with crisp peppers.", image: "assets/images/foods/paneer-tikka.jpg" },
        { id: "rn-5", name: "Warm Choco Lava Delight", category: "Desserts", price: 159, isVeg: true, bestseller: false, rating: 4.7, available: true, description: "Rich molten chocolate cake paired with a dusting of icing sugar.", image: "assets/images/foods/cold-coffee.jpg" }
      ]
    },
    {
      id: "forno-verde",
      name: "Forno Verde Pizzeria",
      cuisines: ["Pizza", "Italian", "Desserts"],
      area: "Koramangala · 2.4 km",
      address: "5th Block, 1st A Cross Road, Koramangala, Bengaluru",
      rating: 4.7,
      reviewCount: 2890,
      deliveryTime: "20–25",
      costForTwo: 650,
      pureVeg: true,
      isOpen: true,
      offer: "FLAT ₹100 OFF above ₹399",
      image: "assets/images/foods/pizza.jpg",
      menu: [
        { id: "fv-1", name: "Neapolitan Margherita Pizza", category: "Wood-Fired Pizzas", price: 349, isVeg: true, bestseller: true, rating: 4.8, available: true, description: "Hand-stretched sourdough base topped with San Marzano tomatoes, fresh fior di latte, and sweet basil.", image: "assets/images/foods/pizza.jpg" },
        { id: "fv-2", name: "Truffle Mushroom & Herb Pizza", category: "Wood-Fired Pizzas", price: 429, isVeg: true, bestseller: true, rating: 4.7, available: true, description: "Roasted wild mushrooms, caramelized shallots, mozzarella, thyme, and aromatic white truffle oil.", image: "assets/images/foods/pizza.jpg" },
        { id: "fv-3", name: "Peri-Peri Paneer Flatbread", category: "Wood-Fired Pizzas", price: 389, isVeg: true, bestseller: false, rating: 4.5, available: true, description: "Smoky paneer, blistered bell peppers, jalapeños, and house peri-peri drizzle on crisp crust.", image: "assets/images/foods/paneer-tikka.jpg" },
        { id: "fv-4", name: "Molten Lava Cake & Gelato", category: "Desserts", price: 219, isVeg: true, bestseller: true, rating: 4.9, available: true, description: "Warm dark chocolate cake with gooey ganache center and vanilla bean ice cream.", image: "assets/images/foods/cold-coffee.jpg" },
        { id: "fv-5", name: "Iced Caramel Latte", category: "Beverages", price: 189, isVeg: true, bestseller: false, rating: 4.6, available: true, description: "Double-shot espresso swirled over chilled milk, ice, and toasted caramel syrup.", image: "assets/images/foods/cold-coffee.jpg" }
      ]
    },
    {
      id: "ember-bun",
      name: "Ember & Bun Burger Co.",
      cuisines: ["Burgers", "American", "Beverages"],
      area: "HSR Layout · 2.9 km",
      address: "27th Main Road, Sector 1, HSR Layout, Bengaluru",
      rating: 4.5,
      reviewCount: 1940,
      deliveryTime: "22–28",
      costForTwo: 480,
      pureVeg: false,
      isOpen: true,
      offer: "FREE DELIVERY above ₹149",
      image: "assets/images/foods/burger.jpg",
      menu: [
        { id: "eb-1", name: "Double Smash Cheeseburger", category: "Gourmet Burgers", price: 289, isVeg: false, bestseller: true, rating: 4.8, available: true, description: "Two seared juicy patties, melted aged cheddar, pickles, caramelized onions, and smoky orange sauce on brioche.", image: "assets/images/foods/burger.jpg" },
        { id: "eb-2", name: "Crispy Fiery Paneer Burger", category: "Gourmet Burgers", price: 239, isVeg: true, bestseller: true, rating: 4.5, available: true, description: "Crunchy spiced paneer fillet, crisp iceberg slaw, jalapeños, and tangy chipotle mayo.", image: "assets/images/foods/burger.jpg" },
        { id: "eb-3", name: "Loaded Street Taco Trio", category: "Sides & Tacos", price: 259, isVeg: true, bestseller: false, rating: 4.4, available: true, description: "Three toasted corn tortillas packed with roasted veggies, guacamole, salsa fresca, and lime.", image: "assets/images/foods/tacos.jpg" },
        { id: "eb-4", name: "Caramel Cold Brew Float", category: "Beverages", price: 179, isVeg: true, bestseller: false, rating: 4.6, available: true, description: "Smooth cold coffee topped with whipped cream and golden caramel ribbon.", image: "assets/images/foods/cold-coffee.jpg" }
      ]
    },
    {
      id: "curry-copper",
      name: "Copper Handi House",
      cuisines: ["North Indian", "Tandoor", "Biryani"],
      area: "Indiranagar · 1.2 km",
      address: "CMH Road, Indiranagar, Bengaluru",
      rating: 4.4,
      reviewCount: 2510,
      deliveryTime: "28–35",
      costForTwo: 600,
      pureVeg: false,
      isOpen: true,
      offer: "40% OFF up to ₹100",
      image: "assets/images/foods/paneer-tikka.jpg",
      menu: [
        { id: "cc-1", name: "Signature Butter Chicken & Naan", category: "Main Course", price: 379, isVeg: false, bestseller: true, rating: 4.8, available: true, description: "Rich tomato butter curry served with two soft garlic butter naans and pickled shallots.", image: "assets/images/foods/paneer-tikka.jpg" },
        { id: "cc-2", name: "Charred Tandoori Paneer Tikka", category: "Starters", price: 289, isVeg: true, bestseller: true, rating: 4.6, available: true, description: "Clay-oven roasted cottage cheese chunks tossed in aromatic chaat spice and mint dip.", image: "assets/images/foods/paneer-tikka.jpg" },
        { id: "cc-3", name: "Royal Chicken Dum Biryani", category: "Rice & Biryani", price: 339, isVeg: false, bestseller: false, rating: 4.5, available: true, description: "Aromatic spiced basmati rice slow-steamed with tender chicken and fried onions.", image: "assets/images/foods/biryani.jpg" },
        { id: "cc-4", name: "Smoky Tandoori Momos (8 pcs)", category: "Starters", price: 219, isVeg: true, bestseller: true, rating: 4.7, available: true, description: "Crisp char-grilled dumplings glazed in red tandoori masala with chili garlic chutney.", image: "assets/images/foods/momos.jpg" }
      ]
    },
    {
      id: "dakshin-tiffin",
      name: "Dakshin Tiffin Express",
      cuisines: ["South Indian", "Pure Veg", "Breakfast"],
      area: "Domlur · 1.5 km",
      address: "1st Main, Inner Ring Road, Domlur, Bengaluru",
      rating: 4.8,
      reviewCount: 4180,
      deliveryTime: "15–20",
      costForTwo: 280,
      pureVeg: true,
      isOpen: true,
      offer: "₹60 OFF above ₹199",
      image: "assets/images/foods/masala-dosa.jpg",
      menu: [
        { id: "dt-1", name: "Classic Ghee Roast Masala Dosa", category: "Crispy Dosas", price: 149, isVeg: true, bestseller: true, rating: 4.9, available: true, description: "Paper-thin fermented crepe roasted in pure cow ghee with spiced potato masala, sambar, and 3 chutneys.", image: "assets/images/foods/masala-dosa.jpg" },
        { id: "dt-2", name: "Mysore Garlic Masala Dosa", category: "Crispy Dosas", price: 169, isVeg: true, bestseller: true, rating: 4.7, available: true, description: "Crispy dosa layered with fiery Mysore red garlic chutney and buttery potato palya.", image: "assets/images/foods/masala-dosa.jpg" },
        { id: "dt-3", name: "Filter Cold Coffee", category: "Beverages", price: 129, isVeg: true, bestseller: false, rating: 4.6, available: true, description: "Strong Chikmagalur decoction chilled with frothy milk and brown sugar.", image: "assets/images/foods/cold-coffee.jpg" }
      ]
    },
    {
      id: "wok-bamboo",
      name: "Wok & Bamboo Asian",
      cuisines: ["Asian", "Chinese", "Momos"],
      area: "Koramangala · 2.1 km",
      address: "80 Feet Road, 6th Block, Koramangala, Bengaluru",
      rating: 4.3,
      reviewCount: 1730,
      deliveryTime: "26–32",
      costForTwo: 500,
      pureVeg: false,
      isOpen: true,
      offer: "20% OFF up to ₹80",
      image: "assets/images/foods/hakka-noodles.jpg",
      menu: [
        { id: "wb-1", name: "Wok-Tossed Hakka Noodles & Manchurian", category: "Noodles & Combos", price: 249, isVeg: true, bestseller: true, rating: 4.6, available: true, description: "Smoky stir-fried noodles with crunchy bell peppers, scallions, sesame, and saucy veg Manchurian balls.", image: "assets/images/foods/hakka-noodles.jpg" },
        { id: "wb-2", name: "Tandoori Glazed Momos (8 pcs)", category: "Dim Sum & Momos", price: 229, isVeg: true, bestseller: true, rating: 4.8, available: true, description: "Juicy steamed dumplings coated in smoky red spice marinade and roasted to perfection.", image: "assets/images/foods/momos.jpg" },
        { id: "wb-3", name: "Artisan Sushi Platter (10 pcs)", category: "Sushi Rolls", price: 499, isVeg: false, bestseller: false, rating: 4.5, available: true, description: "Fresh salmon nigiri, creamy avocado maki, wasabi, pickled ginger, and soy dip.", image: "assets/images/foods/sushi.jpg" }
      ]
    },
    {
      id: "kyoto-bar",
      name: "Kyoto Maki & Sushi Bar",
      cuisines: ["Sushi", "Japanese", "Healthy"],
      area: "Ulsoor · 3.1 km",
      address: "Cambridge Layout, Ulsoor, Bengaluru",
      rating: 4.7,
      reviewCount: 980,
      deliveryTime: "30–35",
      costForTwo: 950,
      pureVeg: false,
      isOpen: true,
      offer: "FREE GYOZA above ₹699",
      image: "assets/images/foods/sushi.jpg",
      menu: [
        { id: "kb-1", name: "Chef's Salmon & Avocado Sushi Box", category: "Sushi Platters", price: 549, isVeg: false, bestseller: true, rating: 4.9, available: true, description: "Hand-rolled Norwegian salmon nigiri and Hass avocado maki served with freshly grated wasabi.", image: "assets/images/foods/sushi.jpg" },
        { id: "kb-2", name: "Green Harvest Quinoa Bowl", category: "Healthy Bowls", price: 329, isVeg: true, bestseller: true, rating: 4.6, available: true, description: "Protein-rich quinoa, avocado, roasted chickpeas, cherry tomatoes, cucumber, and tahini dressing.", image: "assets/images/foods/quinoa-bowl.jpg" },
        { id: "kb-3", name: "Spicy Chili Garlic Momos", category: "Small Plates", price: 239, isVeg: true, bestseller: false, rating: 4.5, available: true, description: "Hand-folded dumplings seared and tossed in house chili-sesame oil.", image: "assets/images/foods/momos.jpg" }
      ]
    },
    {
      id: "verde-mesa",
      name: "Verde Mesa Mexican",
      cuisines: ["Mexican", "Healthy", "Bowls"],
      area: "Indiranagar · 2.0 km",
      address: "12th Main, Defence Colony, Indiranagar, Bengaluru",
      rating: 4.5,
      reviewCount: 1120,
      deliveryTime: "24–30",
      costForTwo: 520,
      pureVeg: true,
      isOpen: true,
      offer: "BUY 1 GET 1 on Tacos",
      image: "assets/images/foods/tacos.jpg",
      menu: [
        { id: "vm-1", name: "Charred Veggie Street Tacos", category: "Tacos", price: 269, isVeg: true, bestseller: true, rating: 4.7, available: true, description: "Three soft corn tacos filled with fajita peppers, whipped guacamole, purple slaw, and pico de gallo.", image: "assets/images/foods/tacos.jpg" },
        { id: "vm-2", name: "Mediterranean Quinoa Power Bowl", category: "Power Bowls", price: 319, isVeg: true, bestseller: true, rating: 4.6, available: true, description: "Nutritious warm quinoa topped with roasted chickpeas, feta, cucumber, avocado, and herb dressing.", image: "assets/images/foods/quinoa-bowl.jpg" },
        { id: "vm-3", name: "Molten Dark Chocolate Cake", category: "Desserts", price: 199, isVeg: true, bestseller: false, rating: 4.8, available: true, description: "Warm cocoa cake oozing chocolate ganache with vanilla bean ice cream.", image: "assets/images/foods/cold-coffee.jpg" }
      ]
    },
    {
      id: "velvet-roast",
      name: "Velvet Roast Cafe & Bakery",
      cuisines: ["Cafe", "Desserts", "Healthy"],
      area: "Indiranagar · 1.1 km",
      address: "100 Feet Road, Near ESI Hospital, Indiranagar, Bengaluru",
      rating: 4.8,
      reviewCount: 2290,
      deliveryTime: "18–22",
      costForTwo: 420,
      pureVeg: true,
      isOpen: true,
      offer: "30% OFF up to ₹90",
      image: "assets/images/foods/cold-coffee.jpg",
      menu: [
        { id: "vr-1", name: "Iced Caramel Latte & Croissant", category: "Coffee & Combos", price: 269, isVeg: true, bestseller: true, rating: 4.9, available: true, description: "Chilled artisanal caramel latte paired with two freshly baked flaky butter croissants.", image: "assets/images/foods/cold-coffee.jpg" },
        { id: "vr-2", name: "Belgian Chocolate Lava Cake", category: "Signature Desserts", price: 229, isVeg: true, bestseller: true, rating: 4.9, available: true, description: "Rich 70% dark chocolate lava cake dusted with powdered sugar, berries, and gelato.", image: "assets/images/foods/cold-coffee.jpg" },
        { id: "vr-3", name: "Avocado Chickpea Power Bowl", category: "All-Day Brunch", price: 299, isVeg: true, bestseller: false, rating: 4.6, available: true, description: "Freshly sliced avocado, roasted chickpeas, cherry tomatoes, feta, and lemon tahini drizzle.", image: "assets/images/foods/quinoa-bowl.jpg" }
      ]
    }
  ],

  orders: [
    {
      id: "BD-845921",
      userId: "usr-demo",
      userName: "Aarav Sharma",
      userEmail: "aarav@bitedash.in",
      restaurantId: "royal-nizam",
      restaurantName: "Royal Nizam Kitchen",
      restaurantImage: "assets/images/foods/biryani.jpg",
      items: [
        { id: "rn-1", name: "Hyderabadi Chicken Dum Biryani", price: 329, quantity: 2, isVeg: false, restaurantId: "royal-nizam", restaurantName: "Royal Nizam Kitchen", image: "assets/images/foods/biryani.jpg" },
        { id: "rn-4", name: "Smoky Paneer Tikka Skewers", price: 269, quantity: 1, isVeg: true, restaurantId: "royal-nizam", restaurantName: "Royal Nizam Kitchen", image: "assets/images/foods/paneer-tikka.jpg" }
      ],
      address: "Flat 402, Oakwood Residency, Indiranagar, Bengaluru",
      paymentMethod: "UPI",
      notes: "Extra raita please",
      status: "OUT_FOR_DELIVERY",
      subtotal: 927,
      discount: 100,
      gst: 46,
      deliveryFee: 0,
      packaging: 15,
      total: 888,
      createdAt: "2026-12-24T11:55:00Z"
    },
    {
      id: "BD-841204",
      userId: "usr-demo",
      userName: "Aarav Sharma",
      userEmail: "aarav@bitedash.in",
      restaurantId: "forno-verde",
      restaurantName: "Forno Verde Pizzeria",
      restaurantImage: "assets/images/foods/pizza.jpg",
      items: [
        { id: "fv-1", name: "Neapolitan Margherita Pizza", price: 349, quantity: 1, isVeg: true, restaurantId: "forno-verde", restaurantName: "Forno Verde Pizzeria", image: "assets/images/foods/pizza.jpg" },
        { id: "fv-4", name: "Molten Lava Cake & Gelato", price: 219, quantity: 1, isVeg: true, restaurantId: "forno-verde", restaurantName: "Forno Verde Pizzeria", image: "assets/images/foods/cold-coffee.jpg" }
      ],
      address: "Flat 402, Oakwood Residency, Indiranagar, Bengaluru",
      paymentMethod: "Card",
      notes: "Leave at security gate",
      status: "DELIVERED",
      subtotal: 568,
      discount: 100,
      gst: 28,
      deliveryFee: 0,
      packaging: 15,
      total: 511,
      createdAt: "2026-12-21T19:42:00Z"
    },
    {
      id: "BD-838712",
      userId: "usr-rohan",
      userName: "Rohan Kulkarni",
      userEmail: "rohan.k@example.com",
      restaurantId: "dakshin-tiffin",
      restaurantName: "Dakshin Tiffin Express",
      restaurantImage: "assets/images/foods/masala-dosa.jpg",
      items: [
        { id: "dt-1", name: "Classic Ghee Roast Masala Dosa", price: 149, quantity: 2, isVeg: true, restaurantId: "dakshin-tiffin", restaurantName: "Dakshin Tiffin Express", image: "assets/images/foods/masala-dosa.jpg" }
      ],
      address: "24th Main, HSR Layout, Bengaluru",
      paymentMethod: "COD",
      notes: "",
      status: "PREPARING",
      subtotal: 298,
      discount: 0,
      gst: 15,
      deliveryFee: 39,
      packaging: 15,
      total: 367,
      createdAt: "2026-12-24T12:18:00Z"
    },
    {
      id: "BD-837490",
      userId: "usr-meera",
      userName: "Meera Iyer",
      userEmail: "meera.iyer@example.com",
      restaurantId: "kyoto-bar",
      restaurantName: "Kyoto Maki & Sushi Bar",
      restaurantImage: "assets/images/foods/sushi.jpg",
      items: [
        { id: "kb-1", name: "Chef's Salmon & Avocado Sushi Box", price: 549, quantity: 1, isVeg: false, restaurantId: "kyoto-bar", restaurantName: "Kyoto Maki & Sushi Bar", image: "assets/images/foods/sushi.jpg" },
        { id: "kb-2", name: "Green Harvest Quinoa Bowl", price: 329, quantity: 1, isVeg: true, restaurantId: "kyoto-bar", restaurantName: "Kyoto Maki & Sushi Bar", image: "assets/images/foods/quinoa-bowl.jpg" }
      ],
      address: "Cambridge Layout, Ulsoor, Bengaluru",
      paymentMethod: "UPI",
      notes: "Extra soy sauce",
      status: "DELIVERED",
      subtotal: 878,
      discount: 100,
      gst: 44,
      deliveryFee: 0,
      packaging: 15,
      total: 837,
      createdAt: "2026-12-20T20:10:00Z"
    }
  ],

  weeklyRevenue: [
    { day: "Mon", value: 18400 },
    { day: "Tue", value: 22100 },
    { day: "Wed", value: 20500 },
    { day: "Thu", value: 26800 },
    { day: "Fri", value: 34200 },
    { day: "Sat", value: 41600 },
    { day: "Sun", value: 38900 }
  ]
};
