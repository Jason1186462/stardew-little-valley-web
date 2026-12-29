import {
  CalendarDays,
  CircleHelp,
  Coins,
  Heart,
  MapPin,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { MAP_DEFS } from "../game/data.js";

function StatusMeter({ icon, label, value, max, tone }) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className={`status-meter status-meter--${tone}`} title={`${label} ${value}/${max}`}>
      <span className="status-meter__icon">{icon}</span>
      <span className="status-meter__copy">
        <span className="status-meter__label">{label}</span>
        <span className="status-meter__value">
          {value}
          <small>/{max}</small>
        </span>
      </span>
      <span className="status-meter__track" aria-hidden="true">
        <span
          className="status-meter__fill"
          style={{ width: `${percent}%` }}
        />
      </span>
    </div>
  );
}

export function TopHud({
  game,
  soundEnabled,
  onToggleSound,
  onOpenHelp,
  onRequestRestart,
}) {
  const map = MAP_DEFS[game.currentMapId];
  const lowEnergy = game.player.energy <= 6;

  return (
    <header className="top-hud">
      <div className="hud-brand" aria-label="星露小谷">
        <img
          src={`${import.meta.env.BASE_URL}valley-mark.svg`}
          alt=""
          className="hud-brand__mark"
        />
        <span className="hud-brand__copy">
          <strong>星露小谷</strong>
          <small>山谷物语</small>
        </span>
      </div>

      <div className="hud-day" aria-label={`第 ${game.day} 天，${map.name}`}>
        <span className="hud-day__item">
          <CalendarDays size={16} strokeWidth={2.2} />
          第 {game.day} 天
        </span>
        <span className="hud-day__divider" aria-hidden="true" />
        <span className="hud-day__item hud-day__place">
          <MapPin size={16} strokeWidth={2.2} />
          {map.name}
          <small>{map.subtitle}</small>
        </span>
      </div>

      <div className="hud-stats">
        <div className="coin-counter" title={`金币 ${game.player.coins}`}>
          <span className="coin-counter__icon">
            <Coins size={18} strokeWidth={2.3} />
          </span>
          <span>
            <small>金币</small>
            <strong>{game.player.coins}</strong>
          </span>
        </div>
        <div className="hud-meters">
          <StatusMeter
            icon={<Zap size={16} fill="currentColor" />}
            label="体力"
            value={game.player.energy}
            max={game.player.maxEnergy}
            tone={lowEnergy ? "warning" : "energy"}
          />
          <StatusMeter
            icon={<Heart size={15} fill="currentColor" />}
            label="生命"
            value={game.player.health}
            max={game.player.maxHealth}
            tone="health"
          />
        </div>
      </div>

      <div className="hud-tools" role="toolbar" aria-label="游戏设置">
        <button
          type="button"
          className="icon-button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? "关闭音效" : "开启音效"}
          title={soundEnabled ? "关闭音效" : "开启音效"}
        >
          {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onOpenHelp}
          aria-label="操作说明"
          title="操作说明"
        >
          <CircleHelp size={18} />
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onRequestRestart}
          aria-label="重新开始"
          title="重新开始"
        >
          <RotateCcw size={17} />
        </button>
      </div>
    </header>
  );
}
