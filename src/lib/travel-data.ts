export type OptionType = "flight" | "hotel" | "car" | "attraction" | "restaurant";

export type TravelOption = {
  id: string;
  type: OptionType;
  title: string;
  provider: string;
  price: number;
  rating: number;
  description: string;
  image: string;
  tags: string[];
};

const img = (seed: string) => `https://picsum.photos/seed/${seed}/640/420`;

export const optionTypeLabels: Record<OptionType, string> = {
  flight: "Flights",
  hotel: "Hotels",
  car: "Rental cars",
  attraction: "Attractions",
  restaurant: "Restaurants",
};

export const travelOptions: TravelOption[] = [
  {
    id: "fl-1",
    type: "flight",
    title: "Morning non-stop · 2h 10m",
    provider: "IndiGo",
    price: 5480,
    rating: 4.4,
    description: "Departs 06:15, arrives 08:25. Cabin bag 7kg + 15kg check-in included.",
    image: img("flight-a"),
    tags: ["Non-stop", "Cheapest"],
  },
  {
    id: "fl-2",
    type: "flight",
    title: "Afternoon non-stop · 2h 25m",
    provider: "Vistara",
    price: 7320,
    rating: 4.7,
    description: "Departs 13:40, arrives 16:05. Meal, seat selection and 20kg baggage.",
    image: img("flight-b"),
    tags: ["Best rated", "Meal"],
  },
  {
    id: "fl-3",
    type: "flight",
    title: "Red-eye 1 stop · 5h 05m",
    provider: "Air India",
    price: 4290,
    rating: 4.0,
    description: "Departs 22:50 with a short layover. Great for saving a hotel night.",
    image: img("flight-c"),
    tags: ["Budget", "1 stop"],
  },
  {
    id: "ht-1",
    type: "hotel",
    title: "Harbour View Boutique",
    provider: "Standard · 3.5★",
    price: 3600,
    rating: 4.3,
    description: "Sea-facing rooms, breakfast buffet, 900m from the old town.",
    image: img("hotel-a"),
    tags: ["Breakfast", "Sea view"],
  },
  {
    id: "ht-2",
    type: "hotel",
    title: "The Marigold Grand",
    provider: "Luxury · 5★",
    price: 11400,
    rating: 4.8,
    description: "Rooftop infinity pool, spa, and an award-winning fine dining floor.",
    image: img("hotel-b"),
    tags: ["Luxury", "Pool", "Spa"],
  },
  {
    id: "ht-3",
    type: "hotel",
    title: "Wanderer's Hostel & Suites",
    provider: "Budget · 2★",
    price: 1250,
    rating: 4.1,
    description: "Private and shared rooms, co-working lounge, free walking tours.",
    image: img("hotel-c"),
    tags: ["Budget", "Solo friendly"],
  },
  {
    id: "cr-1",
    type: "car",
    title: "Compact hatchback · self drive",
    provider: "Zoom Rentals",
    price: 1850,
    rating: 4.2,
    description: "Per day with 200km free. Ideal for city hopping and tight lanes.",
    image: img("car-a"),
    tags: ["Self drive", "Automatic"],
  },
  {
    id: "cr-2",
    type: "car",
    title: "7-seater SUV with driver",
    provider: "RoadKing",
    price: 4600,
    rating: 4.6,
    description: "Per day including driver allowance. Perfect for family day trips.",
    image: img("car-b"),
    tags: ["Family", "With driver"],
  },
  {
    id: "at-1",
    type: "attraction",
    title: "Old Town heritage walk",
    provider: "Local Guides Co.",
    price: 850,
    rating: 4.9,
    description: "Three-hour guided walk through markets, temples and hidden courtyards.",
    image: img("attr-a"),
    tags: ["Guided", "Top pick"],
  },
  {
    id: "at-2",
    type: "attraction",
    title: "Sunset catamaran cruise",
    provider: "BlueLine",
    price: 2100,
    rating: 4.7,
    description: "Two hours on the water with snacks, music and swimming stop.",
    image: img("attr-b"),
    tags: ["Couples", "Sunset"],
  },
  {
    id: "at-3",
    type: "attraction",
    title: "Museum + gardens day pass",
    provider: "City Pass",
    price: 600,
    rating: 4.3,
    description: "Skip-the-line entry to four museums and the botanical gardens.",
    image: img("attr-c"),
    tags: ["Family", "Skip line"],
  },
  {
    id: "rs-1",
    type: "restaurant",
    title: "Saffron & Salt",
    provider: "Regional fine dining",
    price: 1600,
    rating: 4.8,
    description: "Tasting menu of coastal classics. Book two days ahead.",
    image: img("rest-a"),
    tags: ["Fine dining", "Reserve"],
  },
  {
    id: "rs-2",
    type: "restaurant",
    title: "Night Market Food Trail",
    provider: "Street eats",
    price: 450,
    rating: 4.6,
    description: "Ten tastings across the night market with a local food host.",
    image: img("rest-b"),
    tags: ["Budget", "Local"],
  },
];

export type Destination = {
  name: string;
  country: string;
  blurb: string;
  fromPrice: number;
  image: string;
};

export const recommendedDestinations: Destination[] = [
  {
    name: "Goa",
    country: "India",
    blurb: "Beaches, Portuguese lanes and the best sunsets on the west coast.",
    fromPrice: 12500,
    image: img("dest-goa"),
  },
  {
    name: "Jaipur",
    country: "India",
    blurb: "Forts, pink sandstone bazaars and rooftop dinners.",
    fromPrice: 9800,
    image: img("dest-jaipur"),
  },
  {
    name: "Bali",
    country: "Indonesia",
    blurb: "Rice terraces, surf towns and temple mornings.",
    fromPrice: 46000,
    image: img("dest-bali"),
  },
  {
    name: "Manali",
    country: "India",
    blurb: "Pine valleys, river cafés and high mountain passes.",
    fromPrice: 8600,
    image: img("dest-manali"),
  },
  {
    name: "Dubai",
    country: "UAE",
    blurb: "Desert safaris, skyline views and duty-free shopping.",
    fromPrice: 39500,
    image: img("dest-dubai"),
  },
  {
    name: "Kyoto",
    country: "Japan",
    blurb: "Shrines, bamboo groves and slow autumn walks.",
    fromPrice: 72000,
    image: img("dest-kyoto"),
  },
];

export const expenseCategories = [
  "transport",
  "stay",
  "food",
  "activities",
  "shopping",
  "other",
] as const;

export type ExpenseCategory = (typeof expenseCategories)[number];

export const categoryColors: Record<ExpenseCategory, string> = {
  transport: "var(--chart-1)",
  stay: "var(--chart-2)",
  food: "var(--chart-3)",
  activities: "var(--chart-4)",
  shopping: "var(--chart-5)",
  other: "var(--muted-foreground)",
};