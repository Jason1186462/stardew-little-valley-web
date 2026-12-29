import { useEffect, useRef } from "react";
import {
  VIEW_HEIGHT,
  VIEW_WIDTH,
  renderScene,
} from "../game/renderer.js";

export function WorldCanvas({ game }) {
  const canvasRef = useRef(null);
  const motionRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return undefined;
    }
    const context = canvas.getContext("2d");
    const now = Date.now();
    const previousMotion = motionRef.current;
    let motion;

    if (!previousMotion?.snapshot) {
      motion = {
        snapshot: {
          mapId: game.currentMapId,
          row: game.player.row,
          col: game.player.col,
        },
        fromRow: game.player.row,
        fromCol: game.player.col,
        toRow: game.player.row,
        toCol: game.player.col,
        start: now - 180,
        fadeStart: now - 500,
      };
    } else {
      const previous = previousMotion.snapshot;
      if (previous.mapId !== game.currentMapId) {
        motion = {
          snapshot: {
            mapId: game.currentMapId,
            row: game.player.row,
            col: game.player.col,
          },
          fromRow: game.player.row,
          fromCol: game.player.col,
          toRow: game.player.row,
          toCol: game.player.col,
          start: now - 180,
          fadeStart: now,
        };
      } else if (
        previous.row !== game.player.row ||
        previous.col !== game.player.col
      ) {
        motion = {
          snapshot: {
            mapId: game.currentMapId,
            row: game.player.row,
            col: game.player.col,
          },
          fromRow: previous.row,
          fromCol: previous.col,
          toRow: game.player.row,
          toCol: game.player.col,
          start: now,
          fadeStart: previousMotion.fadeStart,
        };
      } else {
        motion = {
          ...previousMotion,
          snapshot: {
            mapId: game.currentMapId,
            row: game.player.row,
            col: game.player.col,
          },
        };
      }
    }
    motionRef.current = motion;

    let frameId;
    const draw = () => {
      const time = Date.now();
      const progress = Math.min(1, (time - motion.start) / 150);
      const fadeProgress = Math.min(1, (time - motion.fadeStart) / 360);
      renderScene(context, game, time, {
        fromRow: motion.fromRow,
        fromCol: motion.fromCol,
        toRow: motion.toRow,
        toCol: motion.toCol,
        progress,
        mapFade: fadeProgress < 1 ? (1 - fadeProgress) * 0.86 : 0,
      });
      frameId = window.requestAnimationFrame(draw);
    };
    frameId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(frameId);
  }, [game]);

  return (
    <canvas
      ref={canvasRef}
      className="world-canvas"
      width={VIEW_WIDTH}
      height={VIEW_HEIGHT}
      aria-label="星露小谷游戏画面"
    />
  );
}
