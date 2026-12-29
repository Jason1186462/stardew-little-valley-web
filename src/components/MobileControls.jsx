import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Backpack,
  Hammer,
  Hand,
} from "lucide-react";

function HoldButton({ direction, className, onKey, children, label }) {
  const timerRef = useRef(null);

  const stop = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = (event) => {
    event.preventDefault();
    stop();
    onKey(direction);
    timerRef.current = window.setInterval(() => onKey(direction), 155);
  };

  useEffect(() => stop, []);

  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  );
}

export function MobileControls({ onKey }) {
  return (
    <section className="mobile-controls" aria-label="触屏操作">
      <div className="mobile-dpad">
        <HoldButton
          direction="up"
          label="向上移动"
          onKey={onKey}
          className="dpad-button dpad-up"
        >
          <ArrowUp size={22} />
        </HoldButton>
        <HoldButton
          direction="left"
          label="向左移动"
          onKey={onKey}
          className="dpad-button dpad-left"
        >
          <ArrowLeft size={22} />
        </HoldButton>
        <span className="dpad-center" aria-hidden="true" />
        <HoldButton
          direction="right"
          label="向右移动"
          onKey={onKey}
          className="dpad-button dpad-right"
        >
          <ArrowRight size={22} />
        </HoldButton>
        <HoldButton
          direction="down"
          label="向下移动"
          onKey={onKey}
          className="dpad-button dpad-down"
        >
          <ArrowDown size={22} />
        </HoldButton>
      </div>

      <div className="mobile-actions">
        <button
          type="button"
          className="mobile-action mobile-action--bag"
          onClick={() => onKey("b")}
        >
          <Backpack size={20} />
          <span>
            <strong>背包</strong>
            <small>B</small>
          </span>
        </button>
        <button
          type="button"
          className="mobile-action mobile-action--tool"
          onClick={() => onKey("j")}
        >
          <Hammer size={20} />
          <span>
            <strong>使用</strong>
            <small>J</small>
          </span>
        </button>
        <button
          type="button"
          className="mobile-action mobile-action--act"
          onClick={() => onKey("k")}
        >
          <Hand size={20} />
          <span>
            <strong>互动</strong>
            <small>K</small>
          </span>
        </button>
      </div>
    </section>
  );
}
