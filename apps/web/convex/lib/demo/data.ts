/**
 * Builds the demo's made-up world: people, stores, products and a year of
 * orders. Pure and seeded, so every reset gives the same shop with its dates
 * moved up to today. Rows point at each other by index here; demo.ts swaps
 * the indexes for real ids as it saves them.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = 12;

/** The person the /demo page signs in as: id filled in by demo.ts. */
export const VIEWER = "viewer";

export const DEMO_COUNTS = {
  buyers: 300,
  otherSellers: 30,
  staff: 4,
  viewerOrders: 1200,
  viewerProducts: 24,
} as const;

/** Small, seeded random numbers (Park-Miller), the same on every run. */
export function seededRandom(seed: number) {
  const modulus = 2_147_483_647;
  let state = Math.abs(Math.floor(seed)) % modulus || 1;
  return () => {
    state = (state * 48_271) % modulus;
    return (state - 1) / (modulus - 1);
  };
}

type Random = () => number;

function pick<T>(random: Random, items: readonly T[]): T {
  return items[Math.floor(random() * items.length)] as T;
}

const FIRST_NAMES = [
  "Amara",
  "Bola",
  "Chidi",
  "Dami",
  "Efe",
  "Femi",
  "Grace",
  "Hana",
  "Ife",
  "Jade",
  "Kemi",
  "Lola",
  "Musa",
  "Nneka",
  "Ola",
  "Priya",
  "Quinn",
  "Rami",
  "Sade",
  "Tobi",
  "Uche",
  "Vera",
  "Wale",
  "Xena",
  "Yemi",
  "Zara",
  "Ana",
  "Ben",
  "Clara",
  "Diego",
  "Elena",
  "Felix",
  "Gina",
  "Hugo",
  "Iris",
  "Jonas",
  "Kai",
  "Lena",
  "Marco",
  "Nora",
  "Omar",
  "Paula",
  "Rosa",
  "Sam",
  "Theo",
  "Uma",
  "Victor",
  "Wen",
  "Yara",
  "Zoe",
] as const;

const LAST_NAMES = [
  "Adeyemi",
  "Bello",
  "Chukwu",
  "Danjuma",
  "Eze",
  "Fashola",
  "Garba",
  "Hassan",
  "Ibrahim",
  "Johnson",
  "Kalu",
  "Lawal",
  "Mensah",
  "Nwosu",
  "Okafor",
  "Phillips",
  "Quadri",
  "Rossi",
  "Silva",
  "Tanaka",
  "Umeh",
  "Varga",
  "Williams",
  "Xu",
  "Yusuf",
  "Zhou",
  "Andersen",
  "Brooks",
  "Costa",
  "Dubois",
  "Evans",
  "Fischer",
  "Garcia",
  "Hughes",
  "Ito",
  "Jensen",
  "Kim",
  "Lopez",
  "Martin",
  "Nakamura",
  "Ortiz",
  "Patel",
  "Reyes",
  "Schmidt",
  "Torres",
  "Novak",
  "Walsh",
  "Young",
] as const;

const STORE_WORDS = [
  "Atlas",
  "Bloom",
  "Cedar",
  "Drift",
  "Ember",
  "Fable",
  "Grove",
  "Harbor",
  "Indigo",
  "Juniper",
  "Kite",
  "Lumen",
  "Maple",
  "North",
  "Orbit",
  "Pixel",
  "Quill",
  "River",
  "Sable",
  "Tide",
  "Umber",
  "Vale",
  "Willow",
  "Yonder",
  "Zest",
  "Copper",
  "Marble",
  "Saffron",
  "Tandem",
  "Velvet",
] as const;

const STORE_KINDS = [
  "Studio",
  "Supply",
  "Lab",
  "Works",
  "Press",
  "Collective",
  "Shop",
  "Co.",
] as const;

interface ProductIdea {
  category:
    | "templates"
    | "courses"
    | "ebooks"
    | "software"
    | "design"
    | "other";
  name: string;
  price: number;
  tags: string[];
}

/** The signed-in demo seller's catalogue. */
const VIEWER_PRODUCTS: ProductIdea[] = [
  {
    name: "Notion life planner",
    category: "templates",
    price: 24,
    tags: ["notion", "planning"],
  },
  {
    name: "Freelance proposal kit",
    category: "templates",
    price: 39,
    tags: ["freelance", "docs"],
  },
  {
    name: "Brand guidelines template",
    category: "templates",
    price: 49,
    tags: ["branding"],
  },
  {
    name: "Pitch deck in Figma",
    category: "templates",
    price: 59,
    tags: ["figma", "startup"],
  },
  {
    name: "Content calendar 2027",
    category: "templates",
    price: 19,
    tags: ["social", "planning"],
  },
  {
    name: "Invoice and quote pack",
    category: "templates",
    price: 15,
    tags: ["freelance"],
  },
  {
    name: "Figma for beginners",
    category: "courses",
    price: 89,
    tags: ["figma", "course"],
  },
  {
    name: "Design systems in a weekend",
    category: "courses",
    price: 129,
    tags: ["course", "systems"],
  },
  {
    name: "Landing pages that sell",
    category: "courses",
    price: 99,
    tags: ["course", "web"],
  },
  {
    name: "Portfolio review masterclass",
    category: "courses",
    price: 149,
    tags: ["course", "career"],
  },
  {
    name: "The pricing playbook",
    category: "ebooks",
    price: 29,
    tags: ["ebook", "business"],
  },
  {
    name: "Writing for interfaces",
    category: "ebooks",
    price: 25,
    tags: ["ebook", "ux"],
  },
  {
    name: "First 100 customers",
    category: "ebooks",
    price: 22,
    tags: ["ebook", "marketing"],
  },
  {
    name: "Colour for screens",
    category: "ebooks",
    price: 18,
    tags: ["ebook", "colour"],
  },
  {
    name: "Grain and noise textures",
    category: "design",
    price: 16,
    tags: ["textures"],
  },
  {
    name: "Line icon set, 1,200 icons",
    category: "design",
    price: 35,
    tags: ["icons"],
  },
  { name: "3D shapes pack", category: "design", price: 45, tags: ["3d"] },
  {
    name: "Gradient mesh backgrounds",
    category: "design",
    price: 12,
    tags: ["backgrounds"],
  },
  {
    name: "Mobile UI kit",
    category: "design",
    price: 79,
    tags: ["ui kit", "mobile"],
  },
  {
    name: "Lightroom film presets",
    category: "design",
    price: 27,
    tags: ["presets", "photo"],
  },
  {
    name: "Screenshot framer",
    category: "software",
    price: 14,
    tags: ["mac", "tool"],
  },
  {
    name: "Colour contrast checker",
    category: "software",
    price: 9,
    tags: ["plugin", "a11y"],
  },
  {
    name: "Client portal starter",
    category: "software",
    price: 119,
    tags: ["code", "nextjs"],
  },
  {
    name: "Lo-fi sample pack",
    category: "other",
    price: 21,
    tags: ["audio", "music"],
  },
];

const OTHER_PRODUCT_NAMES: Record<ProductIdea["category"], string[]> = {
  templates: [
    "Resume template",
    "Budget tracker",
    "Wedding planner",
    "Course workbook",
    "Client onboarding doc",
  ],
  courses: [
    "Watercolour basics",
    "Intro to SQL",
    "Podcast launch course",
    "Sourdough at home",
    "Pottery for beginners",
  ],
  ebooks: [
    "Remote work field guide",
    "Plant care handbook",
    "Travel on a budget",
    "Cooking for one",
    "Notes on focus",
  ],
  software: [
    "Menu bar timer",
    "Markdown exporter",
    "Spreadsheet add-on",
    "Browser tab saver",
    "Invoice script",
  ],
  design: [
    "Hand-drawn doodles",
    "Poster mockups",
    "Retro fonts bundle",
    "Paper textures",
    "Emoji stickers",
  ],
  other: [
    "Ambient sound pack",
    "Printable stickers",
    "Crochet patterns",
    "Study playlist",
    "Knitting charts",
  ],
};

const FEEDBACK = [
  {
    type: "feature",
    subject: "Discount codes",
    message:
      "Could I make a code for my newsletter readers? Twenty per cent off for a week.",
  },
  {
    type: "bug",
    subject: "Cover crops oddly on mobile",
    message:
      "My product cover cuts off the title on a small phone. Looks fine on desktop.",
  },
  {
    type: "improvement",
    subject: "Export customers",
    message: "A CSV of my customers would help me thank them by email.",
  },
  {
    type: "feature",
    subject: "Bundles",
    message:
      "I'd love to sell three of my templates together at a lower price.",
  },
  {
    type: "other",
    subject: "Love the new dashboard",
    message: "The sales chart is so much clearer now. Thank you!",
  },
  {
    type: "bug",
    subject: "Payout date unclear",
    message:
      "I couldn't tell when this week's payout lands. Maybe show the date?",
  },
  {
    type: "improvement",
    subject: "Reorder products",
    message: "Let me drag products into the order they show on my store.",
  },
  {
    type: "feature",
    subject: "Pay what you want",
    message:
      "Some buyers want to tip. A minimum price with no maximum would be great.",
  },
] as const;

export interface DemoPerson {
  createdAt: number;
  email: string;
  name: string;
  personId: string;
  role: "user" | "staff";
  userType: "buyer" | "seller" | "both";
}

export interface DemoProduct {
  category: string;
  compareAtPrice?: number;
  coverIndex: number;
  createdAt: number;
  description: string;
  name: string;
  price: number;
  sales: number;
  slug: string;
  status: "active" | "draft";
  tags: string[];
}

export interface DemoStore {
  createdAt: number;
  name: string;
  /** VIEWER, or a demo person's id. */
  ownerId: string;
  products: DemoProduct[];
  slug: string;
}

export interface DemoOrder {
  /** VIEWER, or a demo person's id. */
  buyerId: string;
  /** Indexes into the store's products. */
  items: number[];
  paidAt: number;
  storeIndex: number;
}

export interface DemoPlan {
  feedback: Array<{
    createdAt: number;
    message: string;
    subject: string;
    type: "bug" | "feature" | "improvement" | "other";
    userId: string;
  }>;
  invites: Array<{ createdAt: number; email: string; role: "staff" }>;
  orders: DemoOrder[];
  people: DemoPerson[];
  stores: DemoStore[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/gu, "")
    .trim()
    .replace(/\s+/gu, "-");
}

/** Orders lean on weekdays and grow over the year, like a shop finding its feet. */
function orderTimes(random: Random, count: number, now: number): number[] {
  const span = MONTHS * 30 * DAY_MS;
  const start = now - span;
  const times: number[] = [];
  while (times.length < count) {
    // A steady base plus growth: the square root skews later dates up.
    const progress = random() < 0.35 ? random() : Math.sqrt(random());
    const time = start + progress * span;
    const day = new Date(time).getUTCDay();
    const weekend = day === 0 || day === 6;
    if (weekend && random() < 0.35) {
      continue;
    }
    times.push(Math.min(time, now - 60_000));
  }
  return times.sort((left, right) => right - left);
}

function describe(idea: { category: string; name: string }): string {
  const lines: Record<string, string> = {
    templates: "Ready to copy and make your own, with notes on every page.",
    courses:
      "Short video lessons you can watch at your own pace, with exercises.",
    ebooks: "A practical guide you can read in an afternoon, in PDF and EPUB.",
    software: "A small tool that does one job well. Free updates for a year.",
    design: "High-resolution files that work in Figma, Sketch and Photoshop.",
    other: "Instant download, yours to keep.",
  };
  return `${idea.name}. ${lines[idea.category] ?? lines.other}`;
}

function buildPeople(random: Random, yearAgo: number): DemoPerson[] {
  const people: DemoPerson[] = [];
  const usedNames = new Set<string>();
  const total =
    DEMO_COUNTS.buyers + DEMO_COUNTS.otherSellers + DEMO_COUNTS.staff;
  const sellersFrom = DEMO_COUNTS.buyers;
  const staffFrom = DEMO_COUNTS.buyers + DEMO_COUNTS.otherSellers;
  let tries = 0;
  while (people.length < total) {
    tries += 1;
    const first = pick(random, FIRST_NAMES);
    const last = pick(random, LAST_NAMES);
    const name = `${first} ${last}`;
    if (usedNames.has(name) && tries < total * 20) {
      continue;
    }
    usedNames.add(name);
    const position = people.length;
    const number = String(position + 1).padStart(3, "0");
    people.push({
      createdAt: yearAgo - random() * 90 * DAY_MS + random() * 330 * DAY_MS,
      // example.com is reserved for examples, so nothing is ever sent there.
      email: `${slugify(first)}.${slugify(last)}${number}@example.com`,
      name,
      personId: `demo_person_${number}`,
      role: position >= staffFrom ? "staff" : "user",
      userType:
        position >= sellersFrom && position < staffFrom ? "seller" : "buyer",
    });
  }
  return people;
}

function buildViewerStore(yearAgo: number): DemoStore {
  return {
    createdAt: yearAgo - 20 * DAY_MS,
    name: "Northwind Studio",
    ownerId: VIEWER,
    slug: "demo-northwind-studio",
    products: VIEWER_PRODUCTS.map((idea, index) => ({
      category: idea.category,
      compareAtPrice:
        index % 6 === 0 ? Math.round(idea.price * 1.4) : undefined,
      coverIndex: index,
      createdAt: yearAgo + index * 9 * DAY_MS,
      description: describe(idea),
      name: idea.name,
      price: idea.price,
      sales: 0,
      slug: `demo-${slugify(idea.name)}`,
      status: index === VIEWER_PRODUCTS.length - 1 ? "draft" : "active",
      tags: idea.tags,
    })),
  };
}

function buildOtherStore(
  random: Random,
  seller: DemoPerson,
  sellerIndex: number,
  words: string[]
): DemoStore {
  const word =
    words.splice(Math.floor(random() * words.length), 1)[0] ?? "Maple";
  const name = `${word} ${pick(random, STORE_KINDS)}`;
  const count = 3 + Math.floor(random() * 6);
  const categories = Object.keys(
    OTHER_PRODUCT_NAMES
  ) as ProductIdea["category"][];
  const products: DemoProduct[] = [];
  for (let index = 0; index < count; index += 1) {
    const category = pick(random, categories);
    const productName = pick(random, OTHER_PRODUCT_NAMES[category]);
    products.push({
      category,
      coverIndex: Math.floor(random() * VIEWER_PRODUCTS.length),
      createdAt: seller.createdAt + index * 5 * DAY_MS,
      description: describe({ category, name: productName }),
      name: productName,
      price: 5 + Math.round(random() * 60),
      sales: 0,
      slug: `demo-${slugify(name)}-${slugify(productName)}-${sellerIndex}-${index}`,
      status: "active",
      tags: [category],
    });
  }
  return {
    createdAt: seller.createdAt,
    name,
    ownerId: seller.personId,
    products,
    slug: `demo-${slugify(name)}-${sellerIndex}`,
  };
}

function viewerOrders(
  random: Random,
  store: DemoStore,
  buyers: DemoPerson[],
  now: number
): DemoOrder[] {
  // A few buyers come back again and again; most buy once or twice.
  const loyal = buyers.slice(0, 40);
  const active = store.products
    .map((product, index) => ({ product, index }))
    .filter(({ product }) => product.status === "active");
  return orderTimes(random, DEMO_COUNTS.viewerOrders, now).map((paidAt) => {
    const buyer = random() < 0.35 ? pick(random, loyal) : pick(random, buyers);
    const size = random() < 0.8 ? 1 : 2;
    const items = new Set<number>();
    while (items.size < size) {
      const choice = pick(random, active);
      // Pricier products sell less often.
      if (choice.product.price <= 90 || random() < 0.5) {
        items.add(choice.index);
      }
    }
    return {
      buyerId: buyer.personId,
      items: [...items],
      paidAt,
      storeIndex: 0,
    };
  });
}

function otherOrders(
  random: Random,
  stores: DemoStore[],
  buyers: DemoPerson[],
  now: number
): DemoOrder[] {
  const orders: DemoOrder[] = [];
  for (const [offset, store] of stores.entries()) {
    const count = 5 + Math.floor(random() * 50);
    for (const paidAt of orderTimes(random, count, now)) {
      orders.push({
        buyerId: pick(random, buyers).personId,
        items: [Math.floor(random() * store.products.length)],
        paidAt: Math.max(paidAt, store.createdAt + DAY_MS),
        storeIndex: offset + 1,
      });
    }
  }
  // The demo seller shops too, so Buying has a library to show.
  for (let offset = 0; offset < Math.min(9, stores.length); offset += 1) {
    orders.push({
      buyerId: VIEWER,
      items: [0],
      paidAt: now - (offset * 23 + 3) * DAY_MS,
      storeIndex: offset + 1,
    });
  }
  return orders;
}

function countSales(stores: DemoStore[], orders: DemoOrder[]) {
  for (const order of orders) {
    const products = stores[order.storeIndex]?.products ?? [];
    for (const item of order.items) {
      const product = products[item];
      if (product) {
        product.sales += 1;
      }
    }
  }
}

export function buildDemoPlan(now: number, seed = 2027): DemoPlan {
  const random = seededRandom(seed);
  const yearAgo = now - MONTHS * 30 * DAY_MS;

  const people = buildPeople(random, yearAgo);
  const buyers = people.slice(0, DEMO_COUNTS.buyers);
  const sellers = people.slice(
    DEMO_COUNTS.buyers,
    DEMO_COUNTS.buyers + DEMO_COUNTS.otherSellers
  );

  const viewerStore = buildViewerStore(yearAgo);
  const words = [...STORE_WORDS];
  const otherStores = sellers.map((seller, index) =>
    buildOtherStore(random, seller, index, words)
  );
  const stores = [viewerStore, ...otherStores];
  const orders = [
    ...viewerOrders(random, viewerStore, buyers, now),
    ...otherOrders(random, otherStores, buyers, now),
  ];
  countSales(stores, orders);

  const feedback = FEEDBACK.map((entry, index) => ({
    createdAt: now - (index * 4 + 1) * DAY_MS,
    message: entry.message,
    subject: entry.subject,
    type: entry.type,
    userId: sellers[index % sellers.length]?.personId ?? VIEWER,
  }));

  const invites = [
    {
      createdAt: now - 2 * DAY_MS,
      email: "new.hire@example.com",
      role: "staff" as const,
    },
    {
      createdAt: now - 6 * DAY_MS,
      email: "support.lead@example.com",
      role: "staff" as const,
    },
  ];

  return { feedback, invites, orders, people, stores };
}

/** A cover image for each of the demo seller's products: simple gradient art. */
export function coverSvg(index: number): string {
  const palettes = [
    ["#7c3aed", "#c4b5fd"],
    ["#2563eb", "#93c5fd"],
    ["#db2777", "#f9a8d4"],
    ["#ea580c", "#fdba74"],
    ["#16a34a", "#86efac"],
    ["#0f172a", "#64748b"],
  ];
  const [from, to] = palettes[index % palettes.length] ?? [
    "#7c3aed",
    "#c4b5fd",
  ];
  const random = seededRandom(index + 11);
  const shapes = Array.from({ length: 4 }, () => {
    const x = Math.round(random() * 800);
    const y = Math.round(random() * 600);
    const r = Math.round(60 + random() * 180);
    const o = (0.15 + random() * 0.3).toFixed(2);
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity="${o}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/>${shapes}</svg>`;
}
