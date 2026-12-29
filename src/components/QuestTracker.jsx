import { Check, ChevronRight, ClipboardList, Sparkles } from "lucide-react";
import { getNextTask, getTaskOverview } from "../game/engine.js";

export function QuestTracker({ game }) {
  const tasks = getTaskOverview(game);
  const next = getNextTask(game);
  const percent = next.target
    ? Math.min(100, (next.current / next.target) * 100)
    : 100;

  return (
    <aside className="quest-tracker" aria-label="当前任务">
      <div className="quest-tracker__heading">
        <span className="quest-tracker__icon">
          <ClipboardList size={18} />
        </span>
        <span>
          <small>山谷手记</small>
          <strong>当前目标</strong>
        </span>
        <span className="quest-tracker__count">{tasks.filter((task) => task.done).length}/4</span>
      </div>

      <div className="quest-tracker__dots" aria-hidden="true">
        {tasks.map((task) => (
          <span
            key={task.id}
            className={`quest-dot ${task.done ? "is-done" : ""} ${
              task.id === next.id && !next.done ? "is-current" : ""
            }`}
          >
            {task.done ? <Check size={11} strokeWidth={3} /> : task.index}
          </span>
        ))}
      </div>

      <div className="quest-tracker__body">
        <h2>
          {next.id === "complete" ? (
            <>
              <Sparkles size={16} /> {next.title}
            </>
          ) : (
            next.title
          )}
        </h2>
        <p>{next.description}</p>
        {next.id !== "complete" && (
          <>
            <div className="quest-progress">
              <span className="quest-progress__label">
                {next.current}/{next.target} {next.unit}
              </span>
              <span className="quest-progress__track">
                <span
                  className="quest-progress__fill"
                  style={{ width: `${percent}%` }}
                />
              </span>
            </div>
            {next.id === "forest" && (
              <span className="quest-tracker__tip">
                小屋里的商店可以出售作物
              </span>
            )}
            {next.id === "wood" && (
              <span className="quest-tracker__tip">
                带上斧头去森林，靠近树木按 J
              </span>
            )}
            {next.id === "mine" && (
              <span className="quest-tracker__tip">
                带上镐子去森林，靠近石块按 J
              </span>
            )}
            {next.id === "slime" && (
              <span className="quest-tracker__tip">
                在矿洞手持剑，靠近史莱姆按 J
              </span>
            )}
          </>
        )}
        <span className="quest-tracker__signal" aria-hidden="true">
          <ChevronRight size={15} />
          回到小屋里的任务牌提交
        </span>
      </div>
    </aside>
  );
}
