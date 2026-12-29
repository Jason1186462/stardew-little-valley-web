export const STORAGE_KEY = "stardew-little-valley-save-v1";

export const MAX_MAP_ROWS = 10;
export const MAX_MAP_COLS = 20;
export const MAX_BACKPACK_ITEMS = 10;
export const CROP_MATURE_DAYS = 2;
export const WORK_ENERGY_COST = 2;
export const FOREST_UNLOCK_COINS = 150;
export const WOOD_TASK_COST = 3;
export const WOOD_TASK_REWARD = 3;
export const FOREST_NPC_RADISH_COST = 5;
export const FOREST_NPC_PUMPKIN_COST = 5;
export const MINE_TASK_STONE_COST = 5;
export const SLIME_TASK_BALL_COST = 3;
export const SLIME_TASK_REWARD_COINS = 30;
export const SWORD_DAMAGE = 6;

export const INITIAL_ENERGY = 30;
export const INITIAL_HEALTH = 40;
export const INITIAL_COINS = 80;
export const INITIAL_RADISH_SEEDS = 4;

export const MAP_ORDER = ["house", "farm", "forest", "mine"];

export const MAP_DEFS = {
  house: {
    id: "house",
    name: "小屋",
    subtitle: "炉火正暖",
    terrain: [
      "####################",
      "#..................#",
      "#..B...........S...#",
      "#..................#",
      "#..................#",
      "#..............U...#",
      "#..................#",
      "#..................#",
      "#..................#",
      "#########F##########",
    ],
    portals: [
      {
        row: 9,
        col: 9,
        targetMap: "farm",
        targetRow: 6,
        targetCol: 1,
      },
    ],
  },
  farm: {
    id: "farm",
    name: "农场",
    subtitle: "泥土与青草香",
    terrain: [
      "####################",
      "#..................#",
      "#..xxxx....xxxx....#",
      "#..xxxx....xxxx....#",
      "#..xxxx....xxxx....#",
      "#.................W#",
      "H..................#",
      "#..................#",
      "#..................#",
      "####################",
    ],
    portals: [
      {
        row: 6,
        col: 0,
        targetMap: "house",
        targetRow: 8,
        targetCol: 9,
      },
      {
        row: 5,
        col: 18,
        targetMap: "forest",
        targetRow: 5,
        targetCol: 1,
      },
    ],
  },
  forest: {
    id: "forest",
    name: "森林",
    subtitle: "风穿过古树",
    terrain: [
      "####################",
      "#..T.........R....E#",
      "#.....R....T.......#",
      "#..T..........R....#",
      "#........T.........#",
      "W..................#",
      "#..R........T......#",
      "#.......R..........#",
      "#........N.........#",
      "####################",
    ],
    portals: [
      {
        row: 5,
        col: 0,
        targetMap: "farm",
        targetRow: 5,
        targetCol: 17,
      },
      {
        row: 1,
        col: 18,
        targetMap: "mine",
        targetRow: 8,
        targetCol: 1,
      },
    ],
  },
  mine: {
    id: "mine",
    name: "矿洞",
    subtitle: "晶石在深处回响",
    terrain: [
      "####################",
      "#..................#",
      "#....O.......O.....#",
      "#........M.........#",
      "#........O.........#",
      "#....M.........M...#",
      "#....O.......O.....#",
      "#........G.........#",
      "E..................#",
      "####################",
    ],
    portals: [
      {
        row: 8,
        col: 0,
        targetMap: "forest",
        targetRow: 1,
        targetCol: 17,
      },
    ],
  },
};

export const ITEMS = {
  hoe: {
    id: "hoe",
    name: "锄头",
    shortName: "锄头",
    category: "tool",
    description: "在农场开垦相邻的荒地",
    tone: "#b77948",
  },
  pickaxe: {
    id: "pickaxe",
    name: "镐子",
    shortName: "镐子",
    category: "tool",
    description: "开采森林石块与矿洞矿石",
    tone: "#6f8090",
  },
  axe: {
    id: "axe",
    name: "斧头",
    shortName: "斧头",
    category: "tool",
    description: "砍伐森林中的树木",
    tone: "#a45f3f",
  },
  sword: {
    id: "sword",
    name: "剑",
    shortName: "剑",
    category: "weapon",
    description: "手持后靠近怪物发起战斗",
    tone: "#6aa6b6",
  },
  radish_seed: {
    id: "radish_seed",
    name: "萝卜种子",
    shortName: "萝卜种",
    category: "seed",
    description: "播种后第 2 天成熟，可食用",
    tone: "#d46955",
  },
  pumpkin_seed: {
    id: "pumpkin_seed",
    name: "南瓜种子",
    shortName: "南瓜种",
    category: "seed",
    description: "播种后第 2 天成熟，售价更高",
    tone: "#d78a38",
  },
  radish: {
    id: "radish",
    name: "萝卜",
    shortName: "萝卜",
    category: "food",
    description: "恢复 10 点体力或战斗生命",
    tone: "#d95f62",
  },
  pumpkin: {
    id: "pumpkin",
    name: "南瓜",
    shortName: "南瓜",
    category: "food",
    description: "恢复 8 点体力或战斗生命",
    tone: "#e38a37",
  },
  wood: {
    id: "wood",
    name: "木材",
    shortName: "木材",
    category: "resource",
    description: "森林树木掉落，可提交任务",
    tone: "#9a6540",
  },
  stone: {
    id: "stone",
    name: "石头",
    shortName: "石头",
    category: "resource",
    description: "森林石块掉落，可解锁矿洞",
    tone: "#7f8a8f",
  },
  ore: {
    id: "ore",
    name: "矿石",
    shortName: "矿石",
    category: "resource",
    description: "矿洞晶石掉落，商店可收购",
    tone: "#50b9b1",
  },
  slime_ball: {
    id: "slime_ball",
    name: "粘液球",
    shortName: "粘液球",
    category: "resource",
    description: "击败史莱姆获得，可提交任务",
    tone: "#6fc77b",
  },
};

export const FOOD = {
  radish: { energy: 10, health: 10 },
  pumpkin: { energy: 8, health: 8 },
};

export const SHOP_ITEMS = [
  { item: "radish_seed", buyPrice: 8, sellPrice: 0 },
  { item: "pumpkin_seed", buyPrice: 20, sellPrice: 0 },
  { item: "radish", buyPrice: 0, sellPrice: 20 },
  { item: "pumpkin", buyPrice: 0, sellPrice: 55 },
  { item: "wood", buyPrice: 0, sellPrice: 5 },
  { item: "stone", buyPrice: 0, sellPrice: 2 },
  { item: "ore", buyPrice: 0, sellPrice: 6 },
];

export function createFarmLayer() {
  return Array.from({ length: MAX_MAP_ROWS }, () =>
    Array.from({ length: MAX_MAP_COLS }, () => ({
      state: "untilled",
      crop: null,
      matureDay: 0,
    })),
  );
}

export function createMap(mapId) {
  const definition = MAP_DEFS[mapId];
  if (!definition) {
    throw new Error(`Unknown map: ${mapId}`);
  }

  return {
    ...definition,
    terrain: definition.terrain.map((row) => row.split("")),
    portals: definition.portals.map((portal) => ({ ...portal })),
    farmLayer:
      mapId === "farm"
        ? createFarmLayer()
        : Array.from({ length: MAX_MAP_ROWS }, () =>
            Array.from({ length: MAX_MAP_COLS }, () => null),
          ),
  };
}

export function createInitialState() {
  const backpack = [
    { id: "hoe", count: 1 },
    { id: "pickaxe", count: 1 },
    { id: "axe", count: 1 },
    { id: "radish_seed", count: INITIAL_RADISH_SEEDS },
  ];

  return {
    version: 1,
    maps: {
      house: createMap("house"),
      farm: createMap("farm"),
      forest: createMap("forest"),
      mine: createMap("mine"),
    },
    currentMapId: "house",
    mode: "map",
    day: 1,
    shopIndex: 0,
    forestUnlocked: false,
    mineUnlocked: false,
    tasks: {
      forestDone: false,
      woodDone: false,
      mineDone: false,
      slimeDone: false,
    },
    player: {
      row: 8,
      col: 9,
      facing: "down",
      energy: INITIAL_ENERGY,
      maxEnergy: INITIAL_ENERGY,
      health: INITIAL_HEALTH,
      maxHealth: INITIAL_HEALTH,
      coins: INITIAL_COINS,
      selectedSlot: 0,
      backpack,
    },
    battle: null,
    message: "欢迎来到星露小谷！按 B 打开背包。",
    effects: [],
    nextEffectId: 1,
    lastEvent: { id: 0, type: "none" },
  };
}

export function itemName(itemId) {
  return ITEMS[itemId]?.name ?? "空手";
}
