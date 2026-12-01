// Dewline Garden — crop catalogue, tuning constants and palette.
// All balance lives here so the season can be retuned in one place.

export const COLS = 6;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;
export const SEASON_DAYS = 28;
export const CAN_CAPACITY = 8;
export const START_COINS = 60;
export const COIN_GOAL = 400;

export const PALETTE = {
  cream: '#f6efdd',
  paper: '#fffaf0',
  ink: '#3b3126',
  sage: '#7fa36a',
  sageDark: '#56744a',
  terra: '#c46a3d',
  terraDark: '#9c4f28',
  soilDry: '#b98d5f',
  soilMid: '#8a6748',
  soilWet: '#5d4230',
  skySunny: '#bfe3ea',
  skyCloudy: '#cfd8d3',
  skyRainy: '#9db8c4',
  skyDry: '#f2d9a7',
  gold: '#d9a441',
  water: '#3f87b8',
};

export const WEATHERS = {
  sunny: { id: 'sunny', label: 'Sunny', icon: '☀️', dryRate: 26, rain: 0 },
  cloudy: { id: 'cloudy', label: 'Cloudy', icon: '☁️', dryRate: 16, rain: 0 },
  rainy: { id: 'rainy', label: 'Rainy', icon: '🌧️', dryRate: 4, rain: 42 },
  dry: { id: 'dry', label: 'Dry spell', icon: '🔆', dryRate: 36, rain: 0 },
};

export const CROPS = [
  {
    id: 'radish',
    name: 'Radish',
    seedCost: 4,
    sellPrice: 11,
    daysToMature: 2,
    waterNeed: 16,
    leafColor: '#6da34f',
    fruitColor: '#e8e3d8',
    accentColor: '#d64b4b',
    description: 'Fast cash · 2 days · sips water',
  },
  {
    id: 'lettuce',
    name: 'Lettuce',
    seedCost: 6,
    sellPrice: 17,
    daysToMature: 3,
    waterNeed: 22,
    leafColor: '#8fce6e',
    fruitColor: '#bfe39a',
    accentColor: '#5d9b45',
    description: 'Steady greens · 3 days',
  },
  {
    id: 'marigold',
    name: 'Marigold',
    seedCost: 8,
    sellPrice: 20,
    daysToMature: 4,
    waterNeed: 14,
    leafColor: '#5f8f52',
    fruitColor: '#f29c2e',
    accentColor: '#e06a1f',
    description: '4 days · neighbours grow +20%',
  },
  {
    id: 'tomato',
    name: 'Tomato',
    seedCost: 12,
    sellPrice: 36,
    daysToMature: 5,
    waterNeed: 32,
    leafColor: '#4e7d3f',
    fruitColor: '#d63b2f',
    accentColor: '#b02a20',
    description: 'Thirsty · 5 days · big payout if kept wet',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    seedCost: 18,
    sellPrice: 58,
    daysToMature: 7,
    waterNeed: 26,
    leafColor: '#5d8a46',
    fruitColor: '#e07b24',
    accentColor: '#b95a12',
    description: 'Slow giant · 7 days · top price',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = ['plant', 'water', 'harvest', 'clear'];

export const START_SEEDS = { radish: 6, lettuce: 4, marigold: 2, tomato: 2, pumpkin: 1 };
