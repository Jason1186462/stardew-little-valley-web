import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { STORAGE_KEY, createInitialState } from "./game/data.js";
import {
  getContextHints,
  heldItem,
  reduceGame,
} from "./game/engine.js";
import { playSfx, setAmbient, unlockAudio } from "./game/sound.js";
import { GameModals, HelpModal, RestartConfirmModal } from "./components/GameModals.jsx";
import { Hotbar } from "./components/Hotbar.jsx";
import { MobileControls } from "./components/MobileControls.jsx";
import { QuestTracker } from "./components/QuestTracker.jsx";
import { TopHud } from "./components/TopHud.jsx";
import { WorldCanvas } from "./components/WorldCanvas.jsx";

const SOUND_STORAGE_KEY = "stardew-little-valley-sound";
const DIRECTIONS = new Set(["up", "down", "left", "right"]);

const KEY_MAP = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  KeyB: "b",
  KeyJ: "j",
  KeyK: "k",
  KeyF: "f",
  Enter: "enter",
  Escape: "escape",
  KeyQ: "escape",
};

function loadSavedGame() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (
        saved?.version === 1 &&
        saved.maps?.house &&
        saved.maps?.farm &&
        saved.maps?.forest &&
        saved.maps?.mine &&
        saved.player?.backpack
      ) {
        return {
          ...saved,
          effects: [],
          nextEffectId: 1,
          lastEvent: { id: 0, type: "none" },
        };
      }
    }
  } catch {
    // A blocked or malformed save should never prevent the game from opening.
  }
  return createInitialState();
}

function loadSoundPreference() {
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export default function App() {
  const [game, dispatch] = useReducer(reduceGame, undefined, loadSavedGame);
  const [soundEnabled, setSoundEnabled] = useState(loadSoundPreference);
  const [utility, setUtility] = useState({ help: false, restart: false });
  const gameRef = useRef(game);
  const soundRef = useRef(soundEnabled);
  gameRef.current = game;
  soundRef.current = soundEnabled;

  useEffect(() => {
    try {
      const persisted = {
        ...game,
        effects: [],
        nextEffectId: 1,
        lastEvent: { id: 0, type: "none" },
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Playing still works when storage is unavailable.
    }
  }, [game]);

  useEffect(() => {
    setAmbient(soundEnabled, game.currentMapId);
  }, [soundEnabled, game.currentMapId]);

  useEffect(() => {
    if (game.lastEvent.id > 0) {
      playSfx(soundEnabled, game.lastEvent.type);
    }
  }, [game.lastEvent.id, game.lastEvent.type, soundEnabled]);

  const performKey = useCallback((key, { fromRepeat = false } = {}) => {
    const current = gameRef.current;
    if (
      fromRepeat &&
      !(current.mode === "map" && DIRECTIONS.has(key))
    ) {
      return;
    }
    unlockAudio(soundRef.current);
    dispatch({ type: "KEY", key });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const key = KEY_MAP[event.code];
      if (!key) {
        return;
      }

      if (utility.help || utility.restart) {
        if (key === "escape") {
          event.preventDefault();
          setUtility({ help: false, restart: false });
        }
        return;
      }

      if (
        DIRECTIONS.has(key) ||
        key === "enter" ||
        key === "escape"
      ) {
        event.preventDefault();
      }
      performKey(key, { fromRepeat: event.repeat });
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [performKey, utility.help, utility.restart]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Preference persistence is optional.
    }
    if (next) {
      unlockAudio(true);
    }
  };

  const selectHotbarItem = (index) => {
    if (gameRef.current.mode !== "map") {
      return;
    }
    unlockAudio(soundRef.current);
    dispatch({ type: "SELECT_ITEM", index });
  };

  const confirmRestart = () => {
    dispatch({ type: "RESTART" });
    setUtility({ help: false, restart: false });
  };

  const hints = getContextHints(game);
  const messageLines = game.message.split("\n").filter(Boolean);
  const selectedId = heldItem(game);

  return (
    <main
      className="app-shell"
      onPointerDown={() => unlockAudio(soundEnabled)}
    >
      <div className="ambient-backdrop" aria-hidden="true">
        <span className="ambient-leaf ambient-leaf--one" />
        <span className="ambient-leaf ambient-leaf--two" />
        <span className="ambient-leaf ambient-leaf--three" />
      </div>

      <div className="game-frame">
        <TopHud
          game={game}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onOpenHelp={() => setUtility({ help: true, restart: false })}
          onRequestRestart={() => setUtility({ help: false, restart: true })}
        />

        <div className="play-layout">
          <section className="world-stage" aria-label="星露小谷游戏区域">
            <div className="canvas-layer">
              <WorldCanvas game={game} />
              <div className="canvas-vignette" aria-hidden="true" />
            </div>

            {game.mode === "map" && hints.length > 0 && (
              <div className="context-hints" aria-label="可用互动">
                {hints.map((hint) => (
                  <span
                    key={`${hint.key}-${hint.row}-${hint.col}`}
                    className="context-hint"
                  >
                    <kbd>{hint.key}</kbd>
                    {hint.label}
                  </span>
                ))}
              </div>
            )}

            <div
              key={game.lastEvent.id}
              className={`status-toast ${
                game.lastEvent.type === "error" ? "is-error" : ""
              }`}
              role="status"
              aria-live="polite"
            >
              <MessageCircle size={17} aria-hidden="true" />
              <span>
                {messageLines.map((line, index) => (
                  <span key={`${line}-${index}`}>{line}</span>
                ))}
              </span>
            </div>
          </section>

          <QuestTracker game={game} />
        </div>

        <footer className="control-dock">
          <Hotbar
            game={game}
            selectedId={selectedId}
            onSelect={selectHotbarItem}
          />
        </footer>

        {game.mode === "map" && <MobileControls onKey={performKey} />}

        <GameModals game={game} dispatch={dispatch} />
        {utility.help && (
          <HelpModal onClose={() => setUtility({ help: false, restart: false })} />
        )}
        {utility.restart && (
          <RestartConfirmModal
            onCancel={() => setUtility({ help: false, restart: false })}
            onConfirm={confirmRestart}
          />
        )}
      </div>
    </main>
  );
}
