import {
  CROP_MATURE_DAYS,
  FOOD,
  FOREST_NPC_PUMPKIN_COST,
  FOREST_NPC_RADISH_COST,
  FOREST_UNLOCK_COINS,
  ITEMS,
  MAP_DEFS,
  MAX_BACKPACK_ITEMS,
  MINE_TASK_STONE_COST,
  SHOP_ITEMS,
  SLIME_TASK_BALL_COST,
  SLIME_TASK_REWARD_COINS,
  SWORD_DAMAGE,
  WOOD_TASK_COST,
  WOOD_TASK_REWARD,
  WORK_ENERGY_COST,
  createInitialState,
  createMap,
  itemName,
} from "./data.js";

const DIRECTIONS = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

const ADJACENT_OFFSETS = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

function cloneState(state) {
  const maps = Object.fromEntries(
    Object.entries(state.maps).map(([id, map]) => [
      id,
      {
        ...map,
        terrain: map.terrain.map((row) => [...row]),
        portals: map.portals.map((portal) => ({ ...portal })),
        farmLayer: map.farmLayer.map((row) =>
          row.map((land) => (land ? { ...land } : null)),
        ),
      },
    ]),
  );

  return {
    ...state,
    maps,
    player: {
      ...state.player,
      backpack: state.player.backpack.map((entry) => ({ ...entry })),
    },
    tasks: { ...state.tasks },
    battle: state.battle
      ? {
          ...state.battle,
          monster: { ...state.battle.monster },
        }
      : null,
    effects: state.effects.map((effect) => ({ ...effect })),
    lastEvent: { ...state.lastEvent },
  };
}

function markEvent(state, type) {
  state.lastEvent = {
    id: state.lastEvent.id + 1,
    type,
  };
}

function addEffect(state, type, row, col, text = "") {
  const now = Date.now();
  const freshEffects = state.effects.filter(
    (effect) => now - effect.createdAt < 1800,
  );
  freshEffects.push({
    id: state.nextEffectId,
    type,
    row,
    col,
    text,
    createdAt: now,
  });
  state.effects = freshEffects.slice(-14);
  state.nextEffectId += 1;
}

function samePosition(left, right) {
  return left.row === right.row && left.col === right.col;
}

function isInsideMap(map, position) {
  return (
    position.row >= 0 &&
    position.row < map.terrain.length &&
    position.col >= 0 &&
    position.col < map.terrain[position.row].length
  );
}

function isSolidTile(map, position) {
  if (!isInsideMap(map, position)) {
    return true;
  }
  const tile = map.terrain[position.row][position.col];
  return (
    tile === "#" ||
    tile === "B" ||
    tile === "S" ||
    tile === "U" ||
    tile === "T" ||
    tile === "R" ||
    tile === "O" ||
    tile === "N" ||
    tile === "M" ||
    tile === "G"
  );
}

function findPortal(map, position) {
  return map.portals.find((portal) =>
    samePosition(
      { row: portal.row, col: portal.col },
      { row: position.row, col: position.col },
    ),
  );
}

function getAdjacentTiles(position) {
  return ADJACENT_OFFSETS.map((offset) => ({
    row: position.row + offset.row,
    col: position.col + offset.col,
  }));
}

function findAdjacentTile(map, center, tile) {
  for (const adjacent of getAdjacentTiles(center)) {
    if (
      isInsideMap(map, adjacent) &&
      map.terrain[adjacent.row][adjacent.col] === tile
    ) {
      return adjacent;
    }
  }
  return { row: -1, col: -1 };
}

function findAdjacentMonster(map, center) {
  for (const adjacent of getAdjacentTiles(center)) {
    if (!isInsideMap(map, adjacent)) {
      continue;
    }
    const tile = map.terrain[adjacent.row][adjacent.col];
    if (tile === "M" || tile === "G") {
      return adjacent;
    }
  }
  return { row: -1, col: -1 };
}

function findAdjacentFarmLand(state, landState) {
  const farm = state.maps.farm;
  for (const adjacent of getAdjacentTiles({
    row: state.player.row,
    col: state.player.col,
  })) {
    if (!isInsideMap(farm, adjacent)) {
      continue;
    }
    if (farm.terrain[adjacent.row][adjacent.col] !== "x") {
      continue;
    }
    if (farm.farmLayer[adjacent.row][adjacent.col]?.state === landState) {
      return adjacent;
    }
  }
  return { row: -1, col: -1 };
}

function farmLandAt(state, position) {
  return state.maps.farm.farmLayer[position.row][position.col];
}

function isMatureCrop(state, position) {
  const farm = state.maps.farm;
  if (
    !isInsideMap(farm, position) ||
    farm.terrain[position.row][position.col] !== "x"
  ) {
    return false;
  }
  return farmLandAt(state, position)?.state === "ripe";
}

function normalizeSelection(player) {
  if (player.backpack.length === 0) {
    player.selectedSlot = 0;
  } else if (player.selectedSlot >= player.backpack.length) {
    player.selectedSlot = player.backpack.length - 1;
  } else if (player.selectedSlot < 0) {
    player.selectedSlot = 0;
  }
}

export function heldItem(state) {
  const { backpack, selectedSlot } = state.player;
  if (backpack.length === 0) {
    return null;
  }
  return backpack[selectedSlot]?.id ?? null;
}

export function itemCount(state, itemId) {
  return (
    state.player.backpack.find((entry) => entry.id === itemId)?.count ?? 0
  );
}

export function canAddItem(state, itemId) {
  if (!ITEMS[itemId]) {
    return false;
  }
  if (state.player.backpack.some((entry) => entry.id === itemId)) {
    return true;
  }
  return state.player.backpack.length < MAX_BACKPACK_ITEMS;
}

function addItem(state, itemId) {
  if (!canAddItem(state, itemId)) {
    return false;
  }
  const existing = state.player.backpack.find(
    (entry) => entry.id === itemId,
  );
  if (existing) {
    existing.count += 1;
    return true;
  }
  state.player.backpack.push({ id: itemId, count: 1 });
  return true;
}

function removeItem(state, itemId) {
  const index = state.player.backpack.findIndex(
    (entry) => entry.id === itemId,
  );
  if (index < 0) {
    return false;
  }
  state.player.backpack[index].count -= 1;
  if (state.player.backpack[index].count <= 0) {
    state.player.backpack.splice(index, 1);
  }
  normalizeSelection(state.player);
  return true;
}

function isSeed(itemId) {
  return itemId === "radish_seed" || itemId === "pumpkin_seed";
}

function cropFromSeed(seed) {
  if (seed === "radish_seed") {
    return "radish";
  }
  if (seed === "pumpkin_seed") {
    return "pumpkin";
  }
  return null;
}

function finishWork(state) {
  if (
    !state.tasks.forestDone &&
    state.player.coins >= FOREST_UNLOCK_COINS
  ) {
    state.tasks.forestDone = true;
    state.forestUnlocked = true;
    state.message += `\n任务 1 完成：金币达到 ${FOREST_UNLOCK_COINS}，森林已解锁！`;
    addEffect(
      state,
      "quest",
      state.player.row,
      state.player.col,
      "森林解锁",
    );
    markEvent(state, "quest");
  }
  return state;
}

function fail(state, message, type = "error") {
  state.message = message;
  markEvent(state, type);
  return state;
}

export function getSelectedShopEntry(state) {
  return SHOP_ITEMS[state.shopIndex] ?? SHOP_ITEMS[0];
}

export function getTaskOverview(state) {
  return [
    {
      id: "forest",
      index: 1,
      title: "山谷的第一桶金",
      description: `积攒 ${FOREST_UNLOCK_COINS} 金币，解锁森林`,
      current: Math.min(state.player.coins, FOREST_UNLOCK_COINS),
      target: FOREST_UNLOCK_COINS,
      unit: "金币",
      done: state.tasks.forestDone,
      blocked: false,
    },
    {
      id: "wood",
      index: 2,
      title: "修补木栅栏",
      description: `提交 ${WOOD_TASK_COST} 个木材，换取 ${WOOD_TASK_REWARD} 个萝卜种子`,
      current: Math.min(itemCount(state, "wood"), WOOD_TASK_COST),
      target: WOOD_TASK_COST,
      unit: "木材",
      done: state.tasks.woodDone,
      blocked: !state.tasks.forestDone,
    },
    {
      id: "mine",
      index: 3,
      title: "打开矿洞之门",
      description: `提交 ${MINE_TASK_STONE_COST} 个石头，获得一把剑并开放矿洞`,
      current: Math.min(itemCount(state, "stone"), MINE_TASK_STONE_COST),
      target: MINE_TASK_STONE_COST,
      unit: "石头",
      done: state.tasks.mineDone,
      blocked: !state.tasks.woodDone,
    },
    {
      id: "slime",
      index: 4,
      title: "史莱姆清洁计划",
      description: `提交 ${SLIME_TASK_BALL_COST} 个粘液球，领取 ${SLIME_TASK_REWARD_COINS} 金币`,
      current: Math.min(
        itemCount(state, "slime_ball"),
        SLIME_TASK_BALL_COST,
      ),
      target: SLIME_TASK_BALL_COST,
      unit: "粘液球",
      done: state.tasks.slimeDone,
      blocked: !state.tasks.mineDone,
    },
  ];
}

export function getNextTask(state) {
  return (
    getTaskOverview(state).find((task) => !task.done) ?? {
      id: "complete",
      index: 4,
      title: "山谷焕然一新",
      description: "所有任务都已完成，继续经营你喜爱的小谷吧",
      current: 1,
      target: 1,
      unit: "",
      done: true,
      blocked: false,
    }
  );
}

export function getContextHints(state) {
  if (state.mode !== "map") {
    return [];
  }

  const map = state.maps[state.currentMapId];
  const center = { row: state.player.row, col: state.player.col };
  const hints = [];
  const seen = new Set();
  const pushHint = (key, label, target) => {
    if (target.row < 0) {
      return;
    }
    const id = `${key}:${target.row}:${target.col}`;
    if (!seen.has(id)) {
      seen.add(id);
      hints.push({ key, label, row: target.row, col: target.col });
    }
  };

  if (state.currentMapId === "house") {
    const bed = findAdjacentTile(map, center, "B");
    if (bed.row >= 0) pushHint("K", "睡觉", bed);
    const board = findAdjacentTile(map, center, "U");
    if (board.row >= 0) pushHint("K", "任务牌", board);
    const shop = findAdjacentTile(map, center, "S");
    if (shop.row >= 0) pushHint("K", "商店", shop);
  }

  if (state.currentMapId === "forest") {
    const npc = findAdjacentTile(map, center, "N");
    if (npc.row >= 0) pushHint("K", "森林补给员", npc);
  }

  if (state.currentMapId === "farm") {
    const ripe = findAdjacentFarmLand(state, "ripe");
    if (ripe.row >= 0) pushHint("K", "收获", ripe);
  }

  const item = heldItem(state);
  if (item === "hoe" && state.currentMapId === "farm") {
    const target = findAdjacentFarmLand(state, "untilled");
    if (target.row >= 0) pushHint("J", "开垦", target);
  } else if (isSeed(item) && state.currentMapId === "farm") {
    const target = findAdjacentFarmLand(state, "empty");
    if (target.row >= 0) pushHint("J", "播种", target);
  } else if (item === "axe" && state.currentMapId === "forest") {
    const target = findAdjacentTile(map, center, "T");
    if (target.row >= 0) pushHint("J", "砍树", target);
  } else if (item === "pickaxe" && state.currentMapId === "forest") {
    const target = findAdjacentTile(map, center, "R");
    if (target.row >= 0) pushHint("J", "采石", target);
  } else if (item === "pickaxe" && state.currentMapId === "mine") {
    const target = findAdjacentTile(map, center, "O");
    if (target.row >= 0) pushHint("J", "采矿", target);
  } else if (item === "sword" && state.currentMapId === "mine") {
    const target = findAdjacentMonster(map, center);
    if (target.row >= 0) pushHint("J", "战斗", target);
  }

  return hints;
}

function movePlayer(state, direction) {
  const delta = DIRECTIONS[direction];
  if (!delta) {
    return state;
  }
  state.player.facing = direction;

  const next = {
    row: state.player.row + delta.row,
    col: state.player.col + delta.col,
  };
  const map = state.maps[state.currentMapId];

  if (isSolidTile(map, next)) {
    return fail(state, "前面不能通过。");
  }

  const portal = findPortal(map, next);
  if (portal) {
    if (portal.targetMap === "forest" && !state.forestUnlocked) {
      return fail(state, "森林尚未解锁，请先完成金币任务。");
    }
    if (portal.targetMap === "mine" && !state.mineUnlocked) {
      return fail(state, "矿洞尚未解锁，请先在任务牌提交石头。");
    }

    const targetMap = state.maps[portal.targetMap];
    if (
      isSolidTile(targetMap, {
        row: portal.targetRow,
        col: portal.targetCol,
      })
    ) {
      return fail(state, "传送点落点无效，请检查地图数据。");
    }

    state.currentMapId = portal.targetMap;
    state.player.row = portal.targetRow;
    state.player.col = portal.targetCol;
    state.message = `你来到了${MAP_DEFS[portal.targetMap].name}。`;
    addEffect(
      state,
      "portal",
      portal.targetRow,
      portal.targetCol,
      "",
    );
    markEvent(state, "portal");
    return finishWork(state);
  }

  state.player.row = next.row;
  state.player.col = next.col;
  state.message = "移动成功。";
  markEvent(state, "step");
  return finishWork(state);
}

function openBackpack(state) {
  normalizeSelection(state.player);
  state.mode = "backpack";
  state.message = "选择要拿在手里的物品。";
  markEvent(state, "open");
  return state;
}

function closeModal(state, message) {
  state.mode = "map";
  state.message = message;
  markEvent(state, "close");
  return state;
}

function tillSoil(state, position) {
  const farm = state.maps.farm;
  if (
    !isInsideMap(farm, position) ||
    farm.terrain[position.row][position.col] !== "x"
  ) {
    return false;
  }
  const land = farmLandAt(state, position);
  if (land.state !== "untilled") {
    return false;
  }
  land.state = "empty";
  land.crop = null;
  land.matureDay = 0;
  return true;
}

function plantSeed(state, position, seed) {
  const farm = state.maps.farm;
  if (
    !isSeed(seed) ||
    !isInsideMap(farm, position) ||
    farm.terrain[position.row][position.col] !== "x"
  ) {
    return false;
  }
  const land = farmLandAt(state, position);
  if (land.state !== "empty" || itemCount(state, seed) <= 0) {
    return false;
  }
  if (!removeItem(state, seed)) {
    return false;
  }
  land.state = "growing";
  land.crop = cropFromSeed(seed);
  land.matureDay = state.day + CROP_MATURE_DAYS;
  return true;
}

function harvestCrop(state, position) {
  if (!isMatureCrop(state, position)) {
    return null;
  }
  const land = farmLandAt(state, position);
  const harvested = land.crop;
  if (!addItem(state, harvested)) {
    return null;
  }
  land.state = "empty";
  land.crop = null;
  land.matureDay = 0;
  return harvested;
}

function useHoe(state) {
  const target = findAdjacentFarmLand(state, "untilled");
  if (target.row < 0) {
    return fail(state, "附近没有可以开垦的农场地块。");
  }
  if (state.player.energy < WORK_ENERGY_COST) {
    return fail(state, "体力不足。这个操作需要 2 点体力。");
  }
  if (!tillSoil(state, target)) {
    return fail(state, "开垦失败。");
  }
  state.player.energy -= WORK_ENERGY_COST;
  state.message = "开垦成功，土地已经翻松，可以播种了。";
  addEffect(state, "soil", target.row, target.col);
  markEvent(state, "tool");
  return state;
}

function useSeed(state, seed) {
  const target = findAdjacentFarmLand(state, "empty");
  if (target.row < 0) {
    return fail(state, "附近没有空耕地，请先用锄头开垦。");
  }
  if (!plantSeed(state, target, seed)) {
    return fail(state, "播种失败。");
  }
  state.message = `播种成功。作物将在第 ${state.day + CROP_MATURE_DAYS} 天成熟。`;
  addEffect(state, "plant", target.row, target.col);
  markEvent(state, "plant");
  return state;
}

function gatherResource(state, targetTile, rewardItem) {
  const map = state.maps[state.currentMapId];
  const target = findAdjacentTile(
    map,
    { row: state.player.row, col: state.player.col },
    targetTile,
  );
  if (target.row < 0) {
    return fail(state, "附近没有可以采集的目标。");
  }
  if (!canAddItem(state, rewardItem)) {
    return fail(state, "背包已满，无法采集。");
  }
  if (state.player.energy < WORK_ENERGY_COST) {
    return fail(state, "体力不足。这个操作需要 2 点体力。");
  }
  if (!addItem(state, rewardItem)) {
    return fail(state, "采集失败，物品未能放入背包。");
  }
  map.terrain[target.row][target.col] = ".";
  state.player.energy -= WORK_ENERGY_COST;
  state.message = `采集成功，获得 1 个${itemName(rewardItem)}。`;
  addEffect(state, "gather", target.row, target.col, `+1 ${itemName(rewardItem)}`);
  markEvent(state, "collect");
  return finishWork(state);
}

function createMonsterForTile(tile) {
  if (tile === "G") {
    return {
      kind: "guard",
      name: "洞穴守卫",
      health: 24,
      maxHealth: 24,
      attack: 8,
      heavyAttack: 12,
      defense: 1,
      coinReward: 25,
      chargesAlternate: true,
      charging: false,
    };
  }
  return {
    kind: "slime",
    name: "普通史莱姆",
    health: 12,
    maxHealth: 12,
    attack: 5,
    heavyAttack: 5,
    defense: 0,
    coinReward: 8,
    chargesAlternate: false,
    charging: false,
  };
}

function startMonsterBattle(state, position) {
  if (state.currentMapId !== "mine" || !isInsideMap(state.maps.mine, position)) {
    return fail(state, "附近没有可以战斗的怪物。");
  }
  const tile = state.maps.mine.terrain[position.row][position.col];
  if (tile !== "M" && tile !== "G") {
    return fail(state, "附近没有可以战斗的怪物。");
  }
  if (heldItem(state) !== "sword") {
    return fail(state, "需要手持剑才能进入战斗。");
  }
  if (tile === "M" && !canAddItem(state, "slime_ball")) {
    return fail(state, "背包已满，无法收集史莱姆掉落的粘液球。");
  }

  state.mode = "combat";
  state.battle = {
    row: position.row,
    col: position.col,
    monster: createMonsterForTile(tile),
  };
  state.message = "战斗开始！攻击、防御，或者吃些食物恢复生命。";
  addEffect(state, "battle", position.row, position.col);
  markEvent(state, "battle");
  return state;
}

function useHeldItem(state) {
  const item = heldItem(state);

  if (item === "hoe") {
    if (state.currentMapId !== "farm") {
      return fail(state, "这里没有农场土地。");
    }
    return useHoe(state);
  }

  if (isSeed(item)) {
    if (state.currentMapId !== "farm") {
      return fail(state, "种子只能播在农场。");
    }
    return useSeed(state, item);
  }

  if (item === "axe") {
    if (state.currentMapId !== "forest") {
      return fail(state, "附近没有可以砍的树。");
    }
    return gatherResource(state, "T", "wood");
  }

  if (item === "pickaxe") {
    if (state.currentMapId === "forest") {
      return gatherResource(state, "R", "stone");
    }
    if (state.currentMapId === "mine") {
      return gatherResource(state, "O", "ore");
    }
    return fail(state, "这里没有可以开采的石头或矿石。");
  }

  if (item === "sword") {
    if (state.currentMapId !== "mine") {
      return fail(state, "这里没有可以战斗的怪物。");
    }
    const monster = findAdjacentMonster(state.maps.mine, {
      row: state.player.row,
      col: state.player.col,
    });
    if (monster.row < 0) {
      return fail(state, "附近没有可以战斗的怪物。");
    }
    return startMonsterBattle(state, monster);
  }

  return fail(state, "请先在背包里选择正确的工具或种子。");
}

function sleepInBed(state) {
  state.day += 1;
  state.player.energy = state.player.maxEnergy;
  state.player.health = state.player.maxHealth;
  let matured = 0;
  for (const row of state.maps.farm.farmLayer) {
    for (const land of row) {
      if (
        land?.state === "growing" &&
        state.day >= land.matureDay
      ) {
        land.state = "ripe";
        matured += 1;
      }
    }
  }
  state.message = `睡了一觉，现在是第 ${state.day} 天，体力和生命已恢复。`;
  if (matured > 0) {
    state.message += ` 有 ${matured} 块作物成熟了。`;
  }
  addEffect(state, "sleep", state.player.row, state.player.col, `第 ${state.day} 天`);
  markEvent(state, "sleep");
  return finishWork(state);
}

function interact(state) {
  const map = state.maps[state.currentMapId];
  const center = { row: state.player.row, col: state.player.col };

  if (state.currentMapId === "house") {
    const bed = findAdjacentTile(map, center, "B");
    if (bed.row >= 0) {
      return sleepInBed(state);
    }
    const board = findAdjacentTile(map, center, "U");
    if (board.row >= 0) {
      state.mode = "task";
      state.message = "按 Enter 提交当前任务，按 B 关闭任务牌。";
      markEvent(state, "open");
      return state;
    }
    const shop = findAdjacentTile(map, center, "S");
    if (shop.row >= 0) {
      state.mode = "shop";
      state.shopIndex = 0;
      state.message = "欢迎光临山谷杂货铺。";
      markEvent(state, "open");
      return state;
    }
  }

  if (state.currentMapId === "forest") {
    const npc = findAdjacentTile(map, center, "N");
    if (npc.row >= 0) {
      state.mode = "npc";
      state.message = "森林补给员：给我 5 个萝卜和 5 个南瓜。";
      markEvent(state, "open");
      return state;
    }
  }

  if (state.currentMapId === "farm") {
    const target = findAdjacentFarmLand(state, "ripe");
    if (target.row >= 0) {
      const harvested = harvestCrop(state, target);
      if (harvested) {
        state.message = `收获成功，获得 ${itemName(harvested)}。`;
        addEffect(
          state,
          "harvest",
          target.row,
          target.col,
          `+1 ${itemName(harvested)}`,
        );
        markEvent(state, "harvest");
        return finishWork(state);
      }
      return fail(state, "背包已满，无法收获。");
    }
  }

  return fail(state, "附近没有可以用 K 键互动的目标。");
}

function backpackSelect(state, delta) {
  const count = state.player.backpack.length;
  if (count === 0) {
    return state;
  }
  state.player.selectedSlot =
    (state.player.selectedSlot + delta + count) % count;
  state.message = `当前手持：${itemName(heldItem(state))}`;
  markEvent(state, "select");
  return state;
}

function backpackEat(state) {
  const item = heldItem(state);
  const recipe = FOOD[item];
  if (!recipe) {
    return fail(state, "手中物品不能食用。");
  }
  if (state.player.energy >= state.player.maxEnergy) {
    return fail(state, "体力已经满了。");
  }
  state.player.energy = Math.min(
    state.player.maxEnergy,
    state.player.energy + recipe.energy,
  );
  removeItem(state, item);
  state.message = `食用${itemName(item)}成功，恢复了体力。`;
  addEffect(state, "heal", state.player.row, state.player.col, `体力 +${recipe.energy}`);
  markEvent(state, "heal");
  return state;
}

function shopSelect(state, delta) {
  state.shopIndex =
    (state.shopIndex + delta + SHOP_ITEMS.length) % SHOP_ITEMS.length;
  state.message = `已选择：${itemName(SHOP_ITEMS[state.shopIndex].item)}`;
  markEvent(state, "select");
  return state;
}

function shopBuy(state) {
  const entry = getSelectedShopEntry(state);
  if (entry.buyPrice <= 0) {
    return fail(state, "这个物品不能购买。");
  }
  if (state.player.coins < entry.buyPrice) {
    return fail(state, "金币不足。");
  }
  if (!canAddItem(state, entry.item)) {
    return fail(state, "背包已满。");
  }
  state.player.coins -= entry.buyPrice;
  addItem(state, entry.item);
  state.message = `购买成功：${itemName(entry.item)}，花费 ${entry.buyPrice} 金币。`;
  addEffect(state, "coin", state.player.row, state.player.col, `-${entry.buyPrice}`);
  markEvent(state, "coin");
  return finishWork(state);
}

function shopSell(state) {
  const entry = getSelectedShopEntry(state);
  if (entry.sellPrice <= 0) {
    return fail(state, "这个物品不能出售。");
  }
  if (!removeItem(state, entry.item)) {
    return fail(state, "背包里没有这个物品。");
  }
  state.player.coins += entry.sellPrice;
  state.message = `出售成功：${itemName(entry.item)}，获得 ${entry.sellPrice} 金币。`;
  addEffect(state, "coin", state.player.row, state.player.col, `+${entry.sellPrice}`);
  markEvent(state, "coin");
  return finishWork(state);
}

function submitTask(state) {
  if (!state.tasks.forestDone) {
    return fail(
      state,
      `任务 1 尚未完成：先把金币积累到 ${FOREST_UNLOCK_COINS}。`,
    );
  }

  if (!state.tasks.woodDone) {
    const woodCount = itemCount(state, "wood");
    if (woodCount < WOOD_TASK_COST) {
      return fail(
        state,
        `还需要 ${WOOD_TASK_COST - woodCount} 个木材。去森林用斧头砍树。`,
      );
    }
    const freesSlot = woodCount === WOOD_TASK_COST;
    if (!freesSlot && !canAddItem(state, "radish_seed")) {
      return fail(state, "背包已满，暂时无法领取任务奖励。");
    }
    for (let index = 0; index < WOOD_TASK_COST; index += 1) {
      removeItem(state, "wood");
    }
    for (let index = 0; index < WOOD_TASK_REWARD; index += 1) {
      addItem(state, "radish_seed");
    }
    state.tasks.woodDone = true;
    state.message = `任务 2 完成：获得 ${WOOD_TASK_REWARD} 个萝卜种子！`;
    addEffect(state, "quest", state.player.row, state.player.col, "任务完成");
    markEvent(state, "quest");
    return state;
  }

  if (!state.tasks.mineDone) {
    const stoneCount = itemCount(state, "stone");
    if (stoneCount < MINE_TASK_STONE_COST) {
      return fail(
        state,
        `还需要 ${MINE_TASK_STONE_COST - stoneCount} 个石头才能解锁矿洞。`,
      );
    }
    const freesSlot = stoneCount === MINE_TASK_STONE_COST;
    if (!freesSlot && !canAddItem(state, "sword")) {
      return fail(state, "背包已满，暂时无法领取剑。");
    }
    for (let index = 0; index < MINE_TASK_STONE_COST; index += 1) {
      removeItem(state, "stone");
    }
    addItem(state, "sword");
    const swordIndex = state.player.backpack.findIndex(
      (entry) => entry.id === "sword",
    );
    if (swordIndex >= 0) {
      state.player.selectedSlot = swordIndex;
    }
    state.tasks.mineDone = true;
    state.mineUnlocked = true;
    state.message = "任务 3 完成：矿洞已开放，并获得一把剑！";
    addEffect(state, "quest", state.player.row, state.player.col, "矿洞解锁");
    markEvent(state, "quest");
    return state;
  }

  if (!state.tasks.slimeDone) {
    const slimeBallCount = itemCount(state, "slime_ball");
    if (slimeBallCount < SLIME_TASK_BALL_COST) {
      return fail(
        state,
        `还需要 ${SLIME_TASK_BALL_COST - slimeBallCount} 个粘液球。去矿洞击败史莱姆获取。`,
      );
    }
    for (let index = 0; index < SLIME_TASK_BALL_COST; index += 1) {
      removeItem(state, "slime_ball");
    }
    state.player.coins += SLIME_TASK_REWARD_COINS;
    state.tasks.slimeDone = true;
    state.message = `任务 4 完成：获得 ${SLIME_TASK_REWARD_COINS} 金币！`;
    addEffect(state, "quest", state.player.row, state.player.col, "任务完成");
    markEvent(state, "quest");
    return finishWork(state);
  }

  return fail(state, "任务牌上的任务已经全部完成。", "select");
}

function feedForestNpc(state) {
  const radishCount = itemCount(state, "radish");
  const pumpkinCount = itemCount(state, "pumpkin");
  if (
    radishCount < FOREST_NPC_RADISH_COST ||
    pumpkinCount < FOREST_NPC_PUMPKIN_COST
  ) {
    const missingRadish = Math.max(
      0,
      FOREST_NPC_RADISH_COST - radishCount,
    );
    const missingPumpkin = Math.max(
      0,
      FOREST_NPC_PUMPKIN_COST - pumpkinCount,
    );
    return fail(
      state,
      `还缺：萝卜 ${missingRadish} 个，南瓜 ${missingPumpkin} 个。`,
    );
  }
  for (let index = 0; index < FOREST_NPC_RADISH_COST; index += 1) {
    removeItem(state, "radish");
  }
  for (let index = 0; index < FOREST_NPC_PUMPKIN_COST; index += 1) {
    removeItem(state, "pumpkin");
  }

  state.maps.forest = createMap("forest");
  if (
    state.currentMapId === "forest" &&
    isSolidTile(state.maps.forest, {
      row: state.player.row,
      col: state.player.col,
    })
  ) {
    state.player.row = 5;
    state.player.col = 1;
  }
  state.mode = "map";
  state.message = "森林补给员让树木和石块恢复如初了！";
  addEffect(state, "quest", state.player.row, state.player.col, "森林复苏");
  markEvent(state, "quest");
  return state;
}

function defeatPlayer(state) {
  state.player.health = Math.floor(state.player.maxHealth / 2);
  state.player.energy = Math.floor(state.player.maxEnergy / 2);
  state.currentMapId = "house";
  state.player.row = 8;
  state.player.col = 9;
  state.mode = "map";
  state.battle = null;
  state.message = "战斗失败，已回到小屋并恢复一半生命和体力。";
  addEffect(state, "defeat", 8, 9, "回到小屋");
  markEvent(state, "lose");
  return state;
}

function finishMonsterBattle(state) {
  const { row, col, monster } = state.battle;
  const defeatedTile = state.maps.mine.terrain[row][col];
  state.maps.mine.terrain[row][col] = ".";
  state.player.coins += monster.coinReward;
  let slimeBalls = 0;
  if (defeatedTile === "M" && addItem(state, "slime_ball")) {
    slimeBalls = 1;
  }
  state.mode = "map";
  state.battle = null;
  state.message = `战斗胜利！获得 ${monster.coinReward} 金币`;
  if (slimeBalls > 0) {
    state.message += `和 ${slimeBalls} 个粘液球`;
  }
  state.message += "。";
  addEffect(
    state,
    "victory",
    row,
    col,
    `+${monster.coinReward} 金币`,
  );
  markEvent(state, "win");
  return finishWork(state);
}

function takeMonsterTurn(state, defending) {
  const monster = state.battle.monster;
  let damage = monster.attack;
  if (monster.chargesAlternate) {
    if (!monster.charging) {
      monster.charging = true;
      return 0;
    }
    damage = monster.heavyAttack;
    monster.charging = false;
  }
  if (defending) {
    damage = Math.floor(damage / 2);
  }
  state.player.health -= damage;
  if (state.player.health <= 0) {
    state.player.health = 0;
    defeatPlayer(state);
  }
  return damage;
}

function combatAttack(state) {
  const monster = state.battle.monster;
  const damage = Math.max(0, SWORD_DAMAGE - monster.defense);
  monster.health = Math.max(0, monster.health - damage);
  addEffect(
    state,
    "hit",
    state.battle.row,
    state.battle.col,
    `-${damage}`,
  );

  if (monster.health <= 0) {
    return finishMonsterBattle(state);
  }

  const enemyDamage = takeMonsterTurn(state, false);
  if (state.mode === "map") {
    return state;
  }
  state.message = `剑造成 ${damage} 点伤害，敌方行动造成 ${enemyDamage} 点伤害。`;
  markEvent(state, "hit");
  return state;
}

function combatDefend(state) {
  const enemyDamage = takeMonsterTurn(state, true);
  if (state.mode === "map") {
    return state;
  }
  state.message = `你采取防御姿态，只受到 ${enemyDamage} 点伤害。`;
  addEffect(
    state,
    "guard",
    state.battle.row,
    state.battle.col,
    enemyDamage === 0 ? "蓄势待发" : `-${enemyDamage}`,
  );
  markEvent(state, "defend");
  return state;
}

function combatEat(state) {
  if (state.player.health >= state.player.maxHealth) {
    return fail(state, "生命值已满，不需要食用食物。");
  }
  const food =
    itemCount(state, "radish") > 0
      ? "radish"
      : itemCount(state, "pumpkin") > 0
        ? "pumpkin"
        : null;
  if (!food) {
    return fail(state, "背包里没有萝卜或南瓜。");
  }

  const healthBefore = state.player.health;
  state.player.health = Math.min(
    state.player.maxHealth,
    state.player.health + FOOD[food].health,
  );
  const healthAfterFood = state.player.health;
  removeItem(state, food);
  const enemyDamage = takeMonsterTurn(state, false);
  if (state.mode === "map") {
    return state;
  }
  state.message = `食用${itemName(food)}，恢复 ${healthAfterFood - healthBefore} 点生命；敌方造成 ${enemyDamage} 点伤害。`;
  addEffect(
    state,
    "heal",
    state.battle.row,
    state.battle.col,
    `+${healthAfterFood - healthBefore}`,
  );
  markEvent(state, "heal");
  return state;
}

function combatBlockedExit(state) {
  return fail(state, "战斗结束前不能离开，请继续攻击或防御。");
}

export function reduceGame(currentState, action) {
  if (action.type === "RESTART") {
    return createInitialState();
  }
  if (action.type === "KEY") {
    return dispatchKey(currentState, action.key);
  }

  const state = cloneState(currentState);

  switch (action.type) {
    case "MOVE":
      return state.mode === "map" ? movePlayer(state, action.direction) : state;
    case "OPEN_BACKPACK":
      return state.mode === "map" ? openBackpack(state) : state;
    case "SELECT_ITEM": {
      if (
        action.index < 0 ||
        action.index >= state.player.backpack.length
      ) {
        return state;
      }
      state.player.selectedSlot = action.index;
      state.message = `当前手持：${itemName(heldItem(state))}`;
      markEvent(state, "select");
      return state;
    }
    case "BACKPACK_SELECT":
      return state.mode === "backpack"
        ? backpackSelect(state, action.delta)
        : state;
    case "BACKPACK_EAT":
      return state.mode === "backpack" ? backpackEat(state) : state;
    case "USE_HELD":
      return state.mode === "map" ? useHeldItem(state) : state;
    case "INTERACT":
      return state.mode === "map" ? interact(state) : state;
    case "CLOSE_MODAL": {
      const messages = {
        backpack: "关闭了背包。",
        shop: "离开了商店。",
        task: "离开了任务牌。",
        npc: "离开了森林补给员。",
      };
      if (!messages[state.mode]) {
        return state;
      }
      return closeModal(state, messages[state.mode]);
    }
    case "SHOP_SELECT":
      return state.mode === "shop" ? shopSelect(state, action.delta) : state;
    case "SHOP_BUY":
      return state.mode === "shop" ? shopBuy(state) : state;
    case "SHOP_SELL":
      return state.mode === "shop" ? shopSell(state) : state;
    case "TASK_SUBMIT":
      return state.mode === "task" ? submitTask(state) : state;
    case "NPC_SUBMIT":
      return state.mode === "npc" ? feedForestNpc(state) : state;
    case "COMBAT_ATTACK":
      return state.mode === "combat" ? combatAttack(state) : state;
    case "COMBAT_DEFEND":
      return state.mode === "combat" ? combatDefend(state) : state;
    case "COMBAT_FOOD":
      return state.mode === "combat" ? combatEat(state) : state;
    default:
      return state;
  }
}

export function dispatchKey(state, key) {
  if (state.mode === "map") {
    if (DIRECTIONS[key]) {
      return reduceGame(state, { type: "MOVE", direction: key });
    }
    if (key === "b") {
      return reduceGame(state, { type: "OPEN_BACKPACK" });
    }
    if (key === "j") {
      return reduceGame(state, { type: "USE_HELD" });
    }
    if (key === "k") {
      return reduceGame(state, { type: "INTERACT" });
    }
    return state;
  }

  if (state.mode === "backpack") {
    if (key === "up") {
      return reduceGame(state, { type: "BACKPACK_SELECT", delta: -1 });
    }
    if (key === "down") {
      return reduceGame(state, { type: "BACKPACK_SELECT", delta: 1 });
    }
    if (key === "enter") {
      return reduceGame(state, { type: "BACKPACK_EAT" });
    }
    if (key === "b" || key === "escape") {
      return reduceGame(state, { type: "CLOSE_MODAL" });
    }
    return state;
  }

  if (state.mode === "shop") {
    if (key === "up") {
      return reduceGame(state, { type: "SHOP_SELECT", delta: -1 });
    }
    if (key === "down") {
      return reduceGame(state, { type: "SHOP_SELECT", delta: 1 });
    }
    if (key === "left") {
      return reduceGame(state, { type: "SHOP_BUY" });
    }
    if (key === "right") {
      return reduceGame(state, { type: "SHOP_SELL" });
    }
    if (key === "b" || key === "escape") {
      return reduceGame(state, { type: "CLOSE_MODAL" });
    }
    return state;
  }

  if (state.mode === "task") {
    if (key === "enter") {
      return reduceGame(state, { type: "TASK_SUBMIT" });
    }
    if (key === "b" || key === "escape") {
      return reduceGame(state, { type: "CLOSE_MODAL" });
    }
    return state;
  }

  if (state.mode === "npc") {
    if (key === "enter") {
      return reduceGame(state, { type: "NPC_SUBMIT" });
    }
    if (key === "b" || key === "escape") {
      return reduceGame(state, { type: "CLOSE_MODAL" });
    }
    return state;
  }

  if (state.mode === "combat") {
    if (key === "left" || key === "j" || key === "enter") {
      return reduceGame(state, { type: "COMBAT_ATTACK" });
    }
    if (key === "right") {
      return reduceGame(state, { type: "COMBAT_DEFEND" });
    }
    if (key === "f") {
      return reduceGame(state, { type: "COMBAT_FOOD" });
    }
    if (key === "b" || key === "escape") {
      return combatBlockedExit(cloneState(state));
    }
    return state;
  }

  return state;
}

export function getMonsterIntent(monster) {
  if (!monster) {
    return null;
  }
  if (!monster.chargesAlternate) {
    return {
      kind: "attack",
      label: `普通攻击 ${monster.attack} 点伤害`,
    };
  }
  if (monster.charging) {
    return {
      kind: "heavy",
      label: `重击将至，将造成 ${monster.heavyAttack} 点伤害`,
    };
  }
  return {
    kind: "charge",
    label: "本回合蓄力，不造成伤害",
  };
}

export function getBackpackFoodCount(state) {
  return itemCount(state, "radish") + itemCount(state, "pumpkin");
}
