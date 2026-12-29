import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Check,
  CircleAlert,
  ClipboardList,
  Coins,
  CornerDownLeft,
  Heart,
  HeartPulse,
  Info,
  LockKeyhole,
  MessageCircle,
  RotateCcw,
  Shield,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Swords,
  Utensils,
  X,
} from "lucide-react";
import {
  FOREST_NPC_PUMPKIN_COST,
  FOREST_NPC_RADISH_COST,
  ITEMS,
  SHOP_ITEMS,
  SWORD_DAMAGE,
  itemName,
} from "../game/data.js";
import {
  getBackpackFoodCount,
  getMonsterIntent,
  getSelectedShopEntry,
  getTaskOverview,
  heldItem,
  itemCount,
} from "../game/engine.js";
import { drawPortrait } from "../game/renderer.js";
import { ItemGlyph } from "./ItemGlyph.jsx";

function ModalShell({
  title,
  subtitle,
  icon,
  theme = "",
  onClose,
  children,
  footer,
  wide = false,
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && onClose) {
          onClose();
        }
      }}
    >
      <section
        className={`modal-card modal-card--${theme || "parchment"} ${
          wide ? "modal-card--wide" : ""
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="modal-card__header">
          <span className="modal-card__icon">{icon}</span>
          <span className="modal-card__heading">
            <small>{subtitle}</small>
            <h2>{title}</h2>
          </span>
          {onClose && (
            <button
              type="button"
              className="modal-close"
              aria-label="关闭"
              onClick={onClose}
            >
              <X size={20} />
            </button>
          )}
        </header>
        <div className="modal-card__body">{children}</div>
        {footer && <footer className="modal-card__footer">{footer}</footer>}
      </section>
    </div>
  );
}

function PortraitCanvas({ kind }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const context = canvas.getContext("2d");
    let frameId;
    const draw = () => {
      drawPortrait(context, kind, Date.now(), canvas.width, canvas.height);
      frameId = window.requestAnimationFrame(draw);
    };
    frameId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frameId);
  }, [kind]);

  return (
    <canvas
      ref={canvasRef}
      className="portrait-canvas"
      width="240"
      height="190"
      aria-label={kind === "npc" ? "森林补给员" : kind === "guard" ? "洞穴守卫" : "史莱姆"}
    />
  );
}

function BackpackModal({ game, dispatch }) {
  const selectedId = heldItem(game);
  const selected = ITEMS[selectedId];
  const onClose = () => dispatch({ type: "CLOSE_MODAL" });

  return (
    <ModalShell
      title="旅行背包"
      subtitle="整理今天的行囊"
      icon={<Backpack size={24} />}
      onClose={onClose}
      wide
      footer={
        <div className="modal-key-row">
          <span><ArrowUp size={14} /><ArrowDown size={14} /> 切换</span>
          <span><CornerDownLeft size={14} /> 食用</span>
          <span><kbd>B</kbd> 关闭</span>
        </div>
      }
    >
      <div className="backpack-layout">
        <div className="backpack-grid" role="listbox" aria-label="背包物品">
          {Array.from({ length: 10 }, (_, index) => {
            const entry = game.player.backpack[index];
            const active = index === game.player.selectedSlot;
            return (
              <button
                key={index}
                type="button"
                className={`backpack-slot ${active ? "is-selected" : ""} ${
                  entry ? "is-filled" : "is-empty"
                }`}
                disabled={!entry}
                onClick={() =>
                  entry && dispatch({ type: "SELECT_ITEM", index })
                }
                aria-label={
                  entry
                    ? `${itemName(entry.id)}，${entry.count} 个`
                    : "空背包栏位"
                }
                aria-pressed={active}
              >
                <span className="backpack-slot__index">{index + 1}</span>
                {entry && (
                  <>
                    <ItemGlyph itemId={entry.id} size={42} />
                    <span className="backpack-slot__name">
                      {ITEMS[entry.id].shortName}
                    </span>
                    <span className="backpack-slot__count">×{entry.count}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>

        <aside className="backpack-detail">
          {selected ? (
            <>
              <div
                className="backpack-detail__art"
                style={{ "--item-tone": selected.tone }}
              >
                <ItemGlyph itemId={selected.id} size={82} />
              </div>
              <span className="item-kicker">
                {selected.category === "tool"
                  ? "随身工具"
                  : selected.category === "seed"
                    ? "田间种子"
                    : selected.category === "food"
                      ? "山谷食物"
                      : selected.category === "weapon"
                        ? "探险武器"
                        : "采集材料"}
              </span>
              <h3>{selected.name}</h3>
              <p>{selected.description}</p>
              <div className="backpack-detail__meta">
                <span>持有数量</span>
                <strong>×{game.player.backpack[game.player.selectedSlot]?.count ?? 0}</strong>
              </div>
              {selected.category === "food" && (
                <button
                  type="button"
                  className="button button--primary button--full"
                  onClick={() => dispatch({ type: "BACKPACK_EAT" })}
                >
                  <Utensils size={17} />
                  食用并恢复体力
                  <kbd>Enter</kbd>
                </button>
              )}
            </>
          ) : (
            <div className="empty-message">
              <Backpack size={32} />
              <p>背包空空的，先去山谷里看看吧。</p>
            </div>
          )}
        </aside>
      </div>
      <p className="modal-message">
        <MessageCircle size={15} />
        {game.message}
      </p>
    </ModalShell>
  );
}

function ShopModal({ game, dispatch }) {
  const selected = getSelectedShopEntry(game);
  const selectedDefinition = ITEMS[selected.item];
  const owned = itemCount(game, selected.item);
  const onClose = () => dispatch({ type: "CLOSE_MODAL" });

  const selectIndex = (index) => {
    const delta =
      (index - game.shopIndex + SHOP_ITEMS.length) % SHOP_ITEMS.length;
    if (delta !== 0) {
      dispatch({ type: "SHOP_SELECT", delta });
    }
  };

  return (
    <ModalShell
      title="山谷杂货铺"
      subtitle="把收成换成闪亮金币"
      icon={<ShoppingBasket size={24} />}
      onClose={onClose}
      wide
      footer={
        <div className="modal-key-row">
          <span><ArrowUp size={14} /><ArrowDown size={14} /> 选择</span>
          <span><ArrowLeft size={14} /> 购买</span>
          <span><ArrowRight size={14} /> 出售</span>
          <span><kbd>B</kbd> 离开</span>
        </div>
      }
    >
      <div className="shop-layout">
        <div className="shop-list" role="listbox" aria-label="商店物品">
          {SHOP_ITEMS.map((entry, index) => {
            const definition = ITEMS[entry.item];
            const active = index === game.shopIndex;
            return (
              <button
                key={entry.item}
                type="button"
                className={`shop-row ${active ? "is-selected" : ""}`}
                onClick={() => selectIndex(index)}
                role="option"
                aria-selected={active}
              >
                <span className="shop-row__icon">
                  <ItemGlyph itemId={entry.item} size={34} />
                </span>
                <span className="shop-row__name">
                  <strong>{definition.name}</strong>
                  <small>持有 {itemCount(game, entry.item)}</small>
                </span>
                <span className="shop-row__price">
                  {entry.buyPrice > 0 ? (
                    <>
                      <Coins size={13} /> {entry.buyPrice}
                    </>
                  ) : (
                    <small>可出售</small>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <aside className="shop-detail">
          <div
            className="shop-detail__art"
            style={{ "--item-tone": selectedDefinition.tone }}
          >
            <ItemGlyph itemId={selected.item} size={88} />
          </div>
          <h3>{selectedDefinition.name}</h3>
          <p>{selectedDefinition.description}</p>
          <div className="shop-prices">
            <span>
              <small>买入价</small>
              <strong>{selected.buyPrice > 0 ? `${selected.buyPrice} 金币` : "仅出售"}</strong>
            </span>
            <span>
              <small>卖出价</small>
              <strong>{selected.sellPrice > 0 ? `${selected.sellPrice} 金币` : "仅购买"}</strong>
            </span>
            <span>
              <small>背包持有</small>
              <strong>{owned} 个</strong>
            </span>
          </div>
          <div className="shop-actions">
            <button
              type="button"
              className="button button--primary"
              disabled={selected.buyPrice <= 0}
              onClick={() => dispatch({ type: "SHOP_BUY" })}
            >
              <ArrowLeft size={16} />
              购买
            </button>
            <button
              type="button"
              className="button button--gold"
              disabled={selected.sellPrice <= 0 || owned <= 0}
              onClick={() => dispatch({ type: "SHOP_SELL" })}
            >
              出售
              <ArrowRight size={16} />
            </button>
          </div>
          <p className="shop-wallet">
            <Coins size={15} />
            钱袋：<strong>{game.player.coins}</strong> 金币
          </p>
        </aside>
      </div>
      <p className="modal-message">
        <MessageCircle size={15} />
        {game.message}
      </p>
    </ModalShell>
  );
}

function TaskBoardModal({ game, dispatch }) {
  const tasks = getTaskOverview(game);
  const next = tasks.find((task) => !task.done);
  const onClose = () => dispatch({ type: "CLOSE_MODAL" });

  return (
    <ModalShell
      title="山谷任务牌"
      subtitle="每一份劳作都有回音"
      icon={<ClipboardList size={24} />}
      onClose={onClose}
      wide
      footer={
        <div className="modal-key-row">
          <span><CornerDownLeft size={14} /> 提交任务</span>
          <span><kbd>B</kbd> 离开</span>
        </div>
      }
    >
      <div className="task-board">
        {tasks.map((task) => {
          const percent = Math.min(100, (task.current / task.target) * 100);
          const actionable = !task.done && !task.blocked;
          return (
            <article
              key={task.id}
              className={`task-ticket ${task.done ? "is-done" : ""} ${
                actionable ? "is-active" : ""
              }`}
            >
              <span className="task-ticket__number">
                {task.done ? <Check size={17} strokeWidth={3} /> : task.index}
              </span>
              <div className="task-ticket__copy">
                <div className="task-ticket__title">
                  <h3>{task.title}</h3>
                  <span>
                    {task.done
                      ? "已完成"
                      : task.blocked
                        ? "尚未开放"
                        : task.current >= task.target
                          ? "可以提交"
                          : "进行中"}
                  </span>
                </div>
                <p>{task.description}</p>
                <div className="task-ticket__progress">
                  <span className="quest-progress__track">
                    <span
                      className="quest-progress__fill"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <strong>
                    {task.current}/{task.target} {task.unit}
                  </strong>
                </div>
              </div>
              {task.blocked && <LockKeyhole size={18} className="task-lock" />}
            </article>
          );
        })}
      </div>
      <div className="task-submit-row">
        <p className="modal-message">
          <MessageCircle size={15} />
          {game.message}
        </p>
        <button
          type="button"
          className="button button--primary"
          onClick={() => dispatch({ type: "TASK_SUBMIT" })}
        >
          <CornerDownLeft size={16} />
          {next ? `提交任务 ${next.index}` : "全部完成"}
        </button>
      </div>
    </ModalShell>
  );
}

function NpcModal({ game, dispatch }) {
  const radish = itemCount(game, "radish");
  const pumpkin = itemCount(game, "pumpkin");
  const ready =
    radish >= FOREST_NPC_RADISH_COST &&
    pumpkin >= FOREST_NPC_PUMPKIN_COST;
  const onClose = () => dispatch({ type: "CLOSE_MODAL" });

  return (
    <ModalShell
      title="森林补给员"
      subtitle="老树与石头的守护人"
      icon={<MessageCircle size={24} />}
      theme="forest"
      onClose={onClose}
      wide
      footer={
        <div className="modal-key-row">
          <span><CornerDownLeft size={14} /> 提交补给</span>
          <span><kbd>B</kbd> 离开</span>
        </div>
      }
    >
      <div className="npc-layout">
        <div className="npc-portrait-wrap">
          <PortraitCanvas kind="npc" />
          <span className="npc-nameplate">森林补给员</span>
        </div>
        <div className="npc-dialogue">
          <div className="dialogue-bubble">
            <p>
              “给我 {FOREST_NPC_RADISH_COST} 个萝卜和{" "}
              {FOREST_NPC_PUMPKIN_COST} 个南瓜，我会让森林里的树木和石块恢复如初。”
            </p>
          </div>
          <div className="npc-requirements">
            <div className={`npc-requirement ${radish >= FOREST_NPC_RADISH_COST ? "is-ready" : ""}`}>
              <span className="npc-requirement__icon">
                <ItemGlyph itemId="radish" size={38} />
              </span>
              <span>
                <small>清脆萝卜</small>
                <strong>{radish} / {FOREST_NPC_RADISH_COST}</strong>
              </span>
              {radish >= FOREST_NPC_RADISH_COST ? <Check size={18} /> : <Sprout size={18} />}
            </div>
            <div className={`npc-requirement ${pumpkin >= FOREST_NPC_PUMPKIN_COST ? "is-ready" : ""}`}>
              <span className="npc-requirement__icon">
                <ItemGlyph itemId="pumpkin" size={38} />
              </span>
              <span>
                <small>金黄南瓜</small>
                <strong>{pumpkin} / {FOREST_NPC_PUMPKIN_COST}</strong>
              </span>
              {pumpkin >= FOREST_NPC_PUMPKIN_COST ? <Check size={18} /> : <Sprout size={18} />}
            </div>
          </div>
          <button
            type="button"
            className="button button--primary button--full"
            onClick={() => dispatch({ type: "NPC_SUBMIT" })}
          >
            <Sparkles size={17} />
            {ready ? "交付补给，让森林复苏" : "查看还缺少什么"}
            <kbd>Enter</kbd>
          </button>
          <p className="modal-message">
            <MessageCircle size={15} />
            {game.message}
          </p>
        </div>
      </div>
    </ModalShell>
  );
}

function CombatModal({ game, dispatch }) {
  const monster = game.battle.monster;
  const intent = getMonsterIntent(monster);
  const monsterPercent = (monster.health / monster.maxHealth) * 100;
  const healthPercent =
    (game.player.health / game.player.maxHealth) * 100;
  const foodCount = getBackpackFoodCount(game);

  return (
    <ModalShell
      title="矿洞遭遇战"
      subtitle={monster.kind === "guard" ? "深处的守卫醒来了" : "一只史莱姆蹦了出来"}
      icon={<Swords size={24} />}
      theme="combat"
      wide
    >
      <div className="combat-layout">
        <div className="combat-enemy">
          <PortraitCanvas kind={monster.kind} />
          <span className="combat-side-label">{monster.name}</span>
          <div className="combat-bar combat-bar--enemy">
            <span className="combat-bar__track">
              <span
                className="combat-bar__fill"
                style={{ width: `${monsterPercent}%` }}
              />
            </span>
            <strong>
              {monster.health} / {monster.maxHealth}
              <small>生命</small>
            </strong>
          </div>
          <div className={`intent-card intent-card--${intent.kind}`}>
            <Info size={16} />
            <span>
              <small>敌方动向</small>
              <strong>{intent.label}</strong>
            </span>
          </div>
        </div>

        <div className="combat-vs" aria-hidden="true">
          <span />
          <Swords size={25} />
          <span />
        </div>

        <div className="combat-player">
          <div className="combat-hero">
            <span className="combat-hero__halo" />
            <span className="combat-hero__badge">
              <Swords size={45} />
            </span>
          </div>
          <span className="combat-side-label">山谷农夫</span>
          <div className="combat-bar combat-bar--player">
            <span className="combat-bar__track">
              <span
                className="combat-bar__fill"
                style={{ width: `${healthPercent}%` }}
              />
            </span>
            <strong>
              {game.player.health} / {game.player.maxHealth}
              <small>生命</small>
            </strong>
          </div>
          <div className="combat-food-count">
            <HeartPulse size={15} />
            可用食物 <strong>{foodCount}</strong> 个
          </div>
        </div>
      </div>

      <div className="combat-controls">
        <button
          type="button"
          className="combat-action combat-action--attack"
          onClick={() => dispatch({ type: "COMBAT_ATTACK" })}
        >
          <Swords size={21} />
          <span>
            <strong>挥剑攻击</strong>
            <small>造成 {Math.max(0, SWORD_DAMAGE - monster.defense)} 点伤害</small>
          </span>
          <kbd>A / J / Enter</kbd>
        </button>
        <button
          type="button"
          className="combat-action combat-action--defend"
          onClick={() => dispatch({ type: "COMBAT_DEFEND" })}
        >
          <Shield size={21} />
          <span>
            <strong>举盾防御</strong>
            <small>本回合所受伤害减半</small>
          </span>
          <kbd>D</kbd>
        </button>
        <button
          type="button"
          className="combat-action combat-action--food"
          disabled={foodCount <= 0}
          onClick={() => dispatch({ type: "COMBAT_FOOD" })}
        >
          <Utensils size={21} />
          <span>
            <strong>食用恢复</strong>
            <small>优先消耗萝卜，再消耗南瓜</small>
          </span>
          <kbd>F</kbd>
        </button>
      </div>
      <p className="combat-message">
        <MessageCircle size={15} />
        {game.message}
      </p>
    </ModalShell>
  );
}

export function GameModals({ game, dispatch }) {
  if (game.mode === "backpack") {
    return <BackpackModal game={game} dispatch={dispatch} />;
  }
  if (game.mode === "shop") {
    return <ShopModal game={game} dispatch={dispatch} />;
  }
  if (game.mode === "task") {
    return <TaskBoardModal game={game} dispatch={dispatch} />;
  }
  if (game.mode === "npc") {
    return <NpcModal game={game} dispatch={dispatch} />;
  }
  if (game.mode === "combat") {
    return <CombatModal game={game} dispatch={dispatch} />;
  }
  return null;
}

export function HelpModal({ onClose }) {
  return (
    <ModalShell
      title="山谷生存手册"
      subtitle="几件很快就能学会的小事"
      icon={<Info size={24} />}
      theme="forest"
      onClose={onClose}
      wide
      footer={
        <div className="modal-key-row">
          <span><kbd>Esc</kbd> 关闭</span>
        </div>
      }
    >
      <div className="help-layout">
        <section className="help-controls">
          <h3>探索与操作</h3>
          <div className="key-grid">
            <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>
            <p>或方向键移动，走到门口可切换地图</p>
            <span><kbd>K</kbd></span>
            <p>靠近床、商店、任务牌、熟作物或 NPC 时互动</p>
            <span><kbd>J</kbd></span>
            <p>使用手持工具；持剑靠近怪物时进入战斗</p>
            <span><kbd>B</kbd></span>
            <p>打开背包，选择工具或种子</p>
            <span><kbd>F</kbd></span>
            <p>战斗中食用萝卜或南瓜恢复生命</p>
            <span><kbd>Enter</kbd></span>
            <p>确认任务、NPC 补给、战斗攻击或食用食物</p>
          </div>
        </section>
        <section className="help-steps">
          <h3>推荐的第一天</h3>
          <ol>
            <li><strong>出门：</strong>从屋内下方门口走到农场。</li>
            <li><strong>开垦：</strong>选锄头，站在土地边按 J。</li>
            <li><strong>播种：</strong>切到萝卜种子，对着空耕地按 J。</li>
            <li><strong>休息：</strong>回家靠近床按 K，作物两天后成熟。</li>
            <li><strong>出发：</strong>出售收成或材料，攒够 150 金币解锁森林。</li>
          </ol>
          <div className="help-note">
            <Sparkles size={17} />
            <p>进度会自动保存在当前浏览器；右上角可以随时重新开始。</p>
          </div>
        </section>
      </div>
    </ModalShell>
  );
}

export function RestartConfirmModal({ onCancel, onConfirm }) {
  return (
    <ModalShell
      title="重新开始山谷生活？"
      subtitle="当前进度将被清除"
      icon={<CircleAlert size={24} />}
      onClose={onCancel}
    >
      <div className="restart-confirm">
        <p>
          这会清空背包、金币、任务与已经开垦的农田，并回到第 1 天的小屋。
        </p>
        <div className="restart-confirm__actions">
          <button type="button" className="button button--ghost" onClick={onCancel}>
            保留进度
          </button>
          <button type="button" className="button button--danger" onClick={onConfirm}>
            <RotateCcw size={16} />
            重新开始
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
