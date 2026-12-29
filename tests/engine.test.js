import test from "node:test";
import assert from "node:assert/strict";
import {
  FOREST_UNLOCK_COINS,
  WOOD_TASK_REWARD,
  createInitialState,
} from "../src/game/data.js";
import {
  dispatchKey,
  getContextHints,
  itemCount,
  reduceGame,
} from "../src/game/engine.js";

function withPlayer(state, changes) {
  return {
    ...state,
    player: {
      ...state.player,
      ...changes,
    },
  };
}

function withBackpack(state, backpack) {
  return {
    ...state,
    player: {
      ...state.player,
      backpack,
    },
  };
}

test("初始化完整复刻原版开局数据", () => {
  const state = createInitialState();

  assert.equal(state.day, 1);
  assert.equal(state.currentMapId, "house");
  assert.equal(state.mode, "map");
  assert.equal(state.forestUnlocked, false);
  assert.equal(state.mineUnlocked, false);
  assert.deepEqual(state.player, {
    row: 8,
    col: 9,
    facing: "down",
    energy: 30,
    maxEnergy: 30,
    health: 40,
    maxHealth: 40,
    coins: 80,
    selectedSlot: 0,
    backpack: [
      { id: "hoe", count: 1 },
      { id: "pickaxe", count: 1 },
      { id: "axe", count: 1 },
      { id: "radish_seed", count: 4 },
    ],
  });
  assert.deepEqual(
    Object.values(state.tasks),
    [false, false, false, false],
  );
});

test("从房门进入农场，未解锁的森林入口会阻挡移动", () => {
  let state = dispatchKey(createInitialState(), "down");
  assert.equal(state.currentMapId, "farm");
  assert.equal(state.player.row, 6);
  assert.equal(state.player.col, 1);
  assert.equal(state.message, "你来到了农场。");

  state = withPlayer(state, { row: 5, col: 17 });
  const locked = dispatchKey(state, "right");
  assert.equal(locked.currentMapId, "farm");
  assert.equal(locked.player.row, 5);
  assert.equal(locked.player.col, 17);
  assert.match(locked.message, /森林尚未解锁/);

  const unlocked = {
    ...state,
    forestUnlocked: true,
  };
  const forest = dispatchKey(unlocked, "right");
  assert.equal(forest.currentMapId, "forest");
  assert.equal(forest.player.row, 5);
  assert.equal(forest.player.col, 1);
});

test("锄头开垦、播种、睡觉成熟与收获形成闭环", () => {
  let state = createInitialState();
  state = {
    ...state,
    currentMapId: "farm",
    player: { ...state.player, row: 1, col: 3 },
  };

  assert.deepEqual(getContextHints(state)[0], {
    key: "J",
    label: "开垦",
    row: 2,
    col: 3,
  });

  state = reduceGame(state, { type: "USE_HELD" });
  assert.equal(state.maps.farm.farmLayer[2][3].state, "empty");
  assert.equal(state.player.energy, 28);

  state = reduceGame(state, { type: "SELECT_ITEM", index: 3 });
  state = reduceGame(state, { type: "USE_HELD" });
  assert.equal(state.maps.farm.farmLayer[2][3].state, "growing");
  assert.equal(state.maps.farm.farmLayer[2][3].crop, "radish");
  assert.equal(state.maps.farm.farmLayer[2][3].matureDay, 3);
  assert.equal(itemCount(state, "radish_seed"), 3);

  state = {
    ...state,
    currentMapId: "house",
    player: { ...state.player, row: 1, col: 3, energy: 4 },
  };
  state = reduceGame(state, { type: "INTERACT" });
  assert.equal(state.day, 2);
  assert.equal(state.player.energy, 30);
  assert.equal(state.maps.farm.farmLayer[2][3].state, "growing");

  state = reduceGame(state, { type: "INTERACT" });
  assert.equal(state.day, 3);
  assert.equal(state.maps.farm.farmLayer[2][3].state, "ripe");
  assert.match(state.message, /1 块作物成熟/);

  state = {
    ...state,
    currentMapId: "farm",
    player: { ...state.player, row: 1, col: 3 },
  };
  state = reduceGame(state, { type: "INTERACT" });
  assert.equal(state.maps.farm.farmLayer[2][3].state, "empty");
  assert.equal(itemCount(state, "radish"), 1);
  assert.equal(state.message, "收获成功，获得 萝卜。");
});

test("商店交易保持原价，达到 150 金币会自动解锁森林", () => {
  let state = createInitialState();
  state = withBackpack(state, [
    ...state.player.backpack,
    { id: "radish", count: 4 },
  ]);
  state = {
    ...state,
    mode: "shop",
    shopIndex: 0,
    player: { ...state.player, coins: 148 },
  };

  state = reduceGame(state, { type: "SHOP_BUY" });
  assert.equal(state.player.coins, 140);
  assert.equal(itemCount(state, "radish_seed"), 5);

  state = withPlayer(state, {
    selectedSlot: 3,
    coins: 148,
  });
  state = {
    ...state,
    mode: "shop",
    shopIndex: 2,
  };
  state = reduceGame(state, { type: "SHOP_SELL" });
  assert.equal(state.player.coins, 168);
  assert.equal(itemCount(state, "radish"), 3);
  assert.equal(state.tasks.forestDone, true);
  assert.equal(state.forestUnlocked, true);
  assert.match(state.message, new RegExp(`金币达到 ${FOREST_UNLOCK_COINS}`));
});

test("任务牌按顺序兑换木材、石头、剑与粘液球奖励", () => {
  let state = createInitialState();
  state = {
    ...state,
    mode: "task",
    tasks: { ...state.tasks, forestDone: true },
    forestUnlocked: true,
  };
  state = withBackpack(state, [
    ...state.player.backpack,
    { id: "wood", count: 4 },
  ]);
  state = reduceGame(state, { type: "TASK_SUBMIT" });
  assert.equal(state.tasks.woodDone, true);
  assert.equal(itemCount(state, "wood"), 1);
  assert.equal(itemCount(state, "radish_seed"), 4 + WOOD_TASK_REWARD);

  state = withBackpack(state, [
    ...state.player.backpack,
    { id: "stone", count: 6 },
  ]);
  state = reduceGame(state, { type: "TASK_SUBMIT" });
  assert.equal(state.tasks.mineDone, true);
  assert.equal(state.mineUnlocked, true);
  assert.equal(itemCount(state, "stone"), 1);
  assert.equal(itemCount(state, "sword"), 1);
  assert.equal(
    state.player.backpack[state.player.selectedSlot].id,
    "sword",
  );

  state = withBackpack(state, [
    ...state.player.backpack,
    { id: "slime_ball", count: 4 },
  ]);
  const coinsBefore = state.player.coins;
  state = reduceGame(state, { type: "TASK_SUBMIT" });
  assert.equal(state.tasks.slimeDone, true);
  assert.equal(itemCount(state, "slime_ball"), 1);
  assert.equal(state.player.coins, coinsBefore + 30);
});

test("森林补给员先校验缺少数量，再扣除物资并恢复森林", () => {
  let state = createInitialState();
  state = {
    ...state,
    currentMapId: "forest",
    mode: "npc",
    forestUnlocked: true,
    player: { ...state.player, row: 7, col: 8 },
  };
  state = withBackpack(state, [
    ...state.player.backpack,
    { id: "radish", count: 2 },
    { id: "pumpkin", count: 1 },
  ]);

  const declined = reduceGame(state, { type: "NPC_SUBMIT" });
  assert.equal(declined.mode, "npc");
  assert.equal(declined.message, "还缺：萝卜 3 个，南瓜 4 个。");
  assert.equal(itemCount(declined, "radish"), 2);
  assert.equal(itemCount(declined, "pumpkin"), 1);

  state = withPlayer(state, {
    backpack: state.player.backpack.map((entry) =>
      entry.id === "radish" || entry.id === "pumpkin"
        ? { ...entry, count: 5 }
        : entry,
    ),
  });
  state.maps.forest.terrain[1][3] = ".";
  const fed = reduceGame(state, { type: "NPC_SUBMIT" });
  assert.equal(fed.mode, "map");
  assert.equal(itemCount(fed, "radish"), 0);
  assert.equal(itemCount(fed, "pumpkin"), 0);
  assert.equal(fed.maps.forest.terrain[1][3], "T");
  assert.equal(fed.message, "森林补给员让树木和石块恢复如初了！");
});

test("史莱姆战斗遵循攻击、防御、掉落、金币与回血规则", () => {
  let state = createInitialState();
  state = {
    ...state,
    currentMapId: "mine",
    mineUnlocked: true,
    player: {
      ...state.player,
      row: 2,
      col: 9,
      selectedSlot: 0,
      backpack: [{ id: "sword", count: 1 }],
    },
  };
  state = reduceGame(state, { type: "USE_HELD" });
  assert.equal(state.mode, "combat");
  assert.equal(state.battle.monster.name, "普通史莱姆");
  assert.equal(state.battle.monster.health, 12);

  state = reduceGame(state, { type: "COMBAT_ATTACK" });
  assert.equal(state.battle.monster.health, 6);
  assert.equal(state.player.health, 35);
  assert.match(state.message, /剑造成 6 点伤害.*5 点伤害/);

  state = reduceGame(state, { type: "COMBAT_DEFEND" });
  assert.equal(state.player.health, 33);

  state.battle.monster.health = 6;
  state = reduceGame(state, { type: "COMBAT_ATTACK" });
  assert.equal(state.mode, "map");
  assert.equal(state.maps.mine.terrain[3][9], ".");
  assert.equal(state.player.coins, 88);
  assert.equal(itemCount(state, "slime_ball"), 1);
  assert.match(state.message, /战斗胜利/);
});

test("洞穴守卫交替蓄力与重击，防御会把伤害减半", () => {
  let state = createInitialState();
  state = {
    ...state,
    currentMapId: "mine",
    mineUnlocked: true,
    player: {
      ...state.player,
      row: 6,
      col: 9,
      selectedSlot: 0,
      backpack: [{ id: "sword", count: 1 }],
    },
  };
  state = reduceGame(state, { type: "USE_HELD" });
  assert.equal(state.battle.monster.name, "洞穴守卫");
  assert.equal(state.battle.monster.health, 24);

  state = reduceGame(state, { type: "COMBAT_ATTACK" });
  assert.equal(state.battle.monster.health, 19);
  assert.equal(state.battle.monster.charging, true);
  assert.equal(state.player.health, 40);

  state = reduceGame(state, { type: "COMBAT_DEFEND" });
  assert.equal(state.battle.monster.charging, false);
  assert.equal(state.player.health, 34);

  state = reduceGame(state, { type: "COMBAT_DEFEND" });
  assert.equal(state.battle.monster.charging, true);
  assert.equal(state.player.health, 34);
});

test("战斗失败会回到小屋并恢复一半生命和体力", () => {
  let state = createInitialState();
  state = {
    ...state,
    currentMapId: "mine",
    mineUnlocked: true,
    player: {
      ...state.player,
      row: 2,
      col: 9,
      health: 5,
      energy: 12,
      backpack: [{ id: "sword", count: 1 }],
    },
  };
  state = reduceGame(state, { type: "USE_HELD" });
  state = reduceGame(state, { type: "COMBAT_ATTACK" });
  assert.equal(state.mode, "map");
  assert.equal(state.currentMapId, "house");
  assert.equal(state.player.row, 8);
  assert.equal(state.player.col, 9);
  assert.equal(state.player.health, 20);
  assert.equal(state.player.energy, 15);
  assert.equal(state.battle, null);
});
