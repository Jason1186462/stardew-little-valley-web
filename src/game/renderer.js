import { MAP_DEFS } from "./data.js";
import { getContextHints, heldItem } from "./engine.js";

export const VIEW_WIDTH = 1200;
export const VIEW_HEIGHT = 600;
export const TILE_SIZE = 60;

const TAU = Math.PI * 2;

const FARMER_PALETTE = {
  h: "#bd8237",
  H: "#efc86c",
  r: "#3d8d67",
  s: "#efb17c",
  S: "#ffd09a",
  e: "#292531",
  p: "#e9887e",
  b: "#f5e4bc",
  g: "#487c5e",
  G: "#79a975",
  f: "#5b392d",
  n: "#754432",
  N: "#a86849",
  k: "#895739",
  K: "#cb8c50",
};

const FARMER_FRONT = [
  "....hhhhhh....",
  "..hhHHHHHHhh..",
  ".hHHHHHHHHHHh.",
  ".hhhhhrrhhhhh.",
  "..ssSSSSSSss..",
  "..sseSSSSess..",
  "..sseSSSSess..",
  "..ssppSSppss..",
  "...ssssssss...",
  "....SSSSSS....",
  "..bbbbbbbbbb..",
  ".sbbbggggbbbs.",
  ".sgggGGGGgggs.",
  "..gggGGGGggg..",
  "..gggggggggg..",
  "..gggg..gggg..",
  "...fff..fff...",
  "...fff..fff...",
  "..ffff..ffff..",
];

const FARMER_BACK = [
  "....hhhhhh....",
  "..hhHHHHHHhh..",
  ".hHHHHHHHHHHh.",
  ".hhhhhrrhhhhh.",
  "..nnnnnnnnnn..",
  ".nnnnnnnnnnnn.",
  ".nnNNnnnnNNnn.",
  "..nnnnnnnnnn..",
  "...nnnnnnnn...",
  "....SSSSSS....",
  "..bbKKKKKKbb..",
  ".sbbKKKKKKbbs.",
  ".sbbKkkkkKbbs.",
  "..bbKKKKKKbb..",
  "..gggKKKKggg..",
  "..gggg..gggg..",
  "...fff..fff...",
  "...fff..fff...",
  "..ffff..ffff..",
];

const FARMER_SIDE = [
  "....hhhhhh....",
  "..hhHHHHHHhh..",
  ".hHHHHHHHHHHh.",
  ".hhhhhrrhhhhh.",
  "..ssSSSSSss...",
  "..sSeSSSSss...",
  "..sSeSSSSss...",
  "..ssppSSss....",
  "...ssssss.....",
  "....SSSS......",
  "..bbbbbbbb....",
  ".sKbbggggb....",
  ".sKbggGGgg....",
  "..KKggGGgg....",
  "..Kggggggg....",
  "..gggggggg....",
  "...fff.fff....",
  "...fff.fff....",
  "..ffff.ffff...",
];

function hash(row, col, salt = 0) {
  const value = Math.sin(
    (row + 1) * 127.1 + (col + 1) * 311.7 + (salt + 1) * 74.7,
  );
  return value - Math.floor(value);
}

function roundedRect(ctx, x, y, width, height, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, radiusX, radiusY, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawPixelSprite(
  ctx,
  rows,
  palette,
  x,
  y,
  cell,
  flipX = false,
) {
  const width = Math.max(...rows.map((row) => row.length));
  rows.forEach((row, rowIndex) => {
    for (let colIndex = 0; colIndex < row.length; colIndex += 1) {
      const key = row[colIndex];
      if (key === "." || !palette[key]) {
        continue;
      }
      const drawCol = flipX ? width - 1 - colIndex : colIndex;
      ctx.fillStyle = palette[key];
      ctx.fillRect(
        Math.round(x + drawCol * cell),
        Math.round(y + rowIndex * cell),
        cell,
        cell,
      );
    }
  });
}

function drawGround(ctx, mapId, row, col, time) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const h = hash(row, col, mapId.length);

  if (mapId === "house") {
    ctx.fillStyle = h > 0.52 ? "#c9945e" : "#cd9860";
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = "#aa7249";
    for (let plank = 0; plank < 3; plank += 1) {
      const plankY = y + plank * 20;
      ctx.fillRect(x, plankY + 18, TILE_SIZE, 2);
      ctx.fillStyle = "rgba(255,235,190,.13)";
      ctx.fillRect(x, plankY + 1, TILE_SIZE, 1);
      ctx.fillStyle = "#aa7249";
      const seamX = x + ((col * 17 + plank * 23 + row * 7) % 60);
      ctx.fillRect(seamX, plankY, 2, 19);
    }
    if (h > 0.7) {
      ctx.fillStyle = "rgba(98,56,38,.16)";
      ctx.fillRect(x + 8 + h * 22, y + 25, 12, 2);
    }
    return;
  }

  if (mapId === "farm") {
    ctx.fillStyle = h > 0.55 ? "#80ad5b" : "#84b15e";
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = "rgba(58,113,69,.24)";
    if (h > 0.45) {
      ctx.fillRect(x + 10 + h * 22, y + 13, 2, 7);
      ctx.fillRect(x + 14 + h * 22, y + 10, 2, 7);
      ctx.fillRect(x + 18 + h * 22, y + 15, 2, 5);
    }
    if (h < 0.18) {
      ctx.fillStyle = "#f7e6ad";
      ctx.fillRect(x + 44, y + 43, 3, 3);
      ctx.fillStyle = "#f0b55d";
      ctx.fillRect(x + 41, y + 46, 3, 3);
      ctx.fillRect(x + 47, y + 46, 3, 3);
    }
    return;
  }

  if (mapId === "forest") {
    ctx.fillStyle = h > 0.5 ? "#508953" : "#538c55";
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    const sway = Math.sin(time / 1100 + row * 0.8 + col) * 1.2;
    ctx.fillStyle = "rgba(29,86,57,.34)";
    ctx.fillRect(x + 12 + h * 24 + sway, y + 15, 2, 8);
    ctx.fillRect(x + 17 + h * 24 + sway, y + 12, 2, 10);
    ctx.fillRect(x + 22 + h * 24 + sway, y + 16, 2, 6);
    if (h > 0.84) {
      ctx.fillStyle = h > 0.92 ? "#f4d98a" : "#d9b0d2";
      ctx.fillRect(x + 40, y + 39, 4, 4);
      ctx.fillStyle = "#f4eccf";
      ctx.fillRect(x + 42, y + 41, 2, 2);
    }
    return;
  }

  ctx.fillStyle = h > 0.52 ? "#3f475a" : "#454d61";
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = "rgba(24,29,44,.34)";
  ctx.fillRect(x, y + 58, TILE_SIZE, 2);
  if (col % 2 === 0) {
    ctx.fillRect(x + 58, y, 2, TILE_SIZE);
  }
  if (h > 0.68) {
    ctx.fillStyle = "rgba(121,135,166,.25)";
    ctx.fillRect(x + 10 + h * 14, y + 14, 12, 2);
    ctx.fillRect(x + 20 + h * 14, y + 16, 2, 7);
  }
}

function drawHouseRug(ctx, time) {
  const x = 7.15 * TILE_SIZE;
  const y = 6.05 * TILE_SIZE;
  const width = 3.7 * TILE_SIZE;
  const height = 2.25 * TILE_SIZE;
  ctx.save();
  ctx.globalAlpha = 0.98;
  roundedRect(ctx, x + 5, y + 7, width, height, 15, "rgba(55,31,28,.24)");
  roundedRect(ctx, x, y, width, height, 15, "#8d4e42");
  roundedRect(ctx, x + 7, y + 7, width - 14, height - 14, 11, "#d7a05e");
  roundedRect(ctx, x + 16, y + 16, width - 32, height - 32, 8, "#a95e4e");
  ctx.strokeStyle = "#f0c876";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 25, y + 25, width - 50, height - 50);
  const pulse = 0.72 + Math.sin(time / 650) * 0.08;
  ctx.globalAlpha = pulse;
  for (let index = -1; index <= 1; index += 1) {
    ctx.fillStyle = "#f1d084";
    ctx.fillRect(x + width / 2 - 8 + index * 34, y + height / 2 - 14, 16, 3);
    ctx.fillRect(x + width / 2 - 3 + index * 34, y + height / 2 - 9, 6, 18);
    ctx.fillRect(x + width / 2 - 8 + index * 34, y + height / 2 + 11, 16, 3);
  }
  ctx.restore();
}

function drawBoundaryTile(ctx, mapId, row, col, time) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  const h = hash(row, col, mapId.length + 9);

  if (mapId === "house") {
    if (row === 0) {
      ctx.fillStyle = "#4b2e28";
      ctx.fillRect(x, y, 60, 60);
      ctx.fillStyle = "#714b38";
      ctx.fillRect(x + 4, y + 5, 52, 50);
      ctx.fillStyle = "#dcc294";
      ctx.fillRect(x + 8, y + 9, 44, 42);
      ctx.fillStyle = "rgba(121,75,49,.26)";
      ctx.fillRect(x + 11, y + 13, 38, 2);
      ctx.fillRect(x + 11, y + 38, 38, 2);
      ctx.fillStyle = "#5c3a2e";
      ctx.fillRect(x, y, 5, 60);
      ctx.fillRect(x + 55, y, 5, 60);
      if (col % 4 === 2) {
        ctx.fillStyle = "#3b6f68";
        ctx.fillRect(x + 14, y + 14, 32, 27);
        ctx.fillStyle = "#8dc7ba";
        ctx.fillRect(x + 17, y + 17, 26, 21);
        const gleam = Math.sin(time / 1500 + col) * 7;
        ctx.fillStyle = "rgba(255,255,255,.36)";
        ctx.fillRect(x + 21 + gleam, y + 19, 3, 16);
        ctx.fillStyle = "#5a3a2c";
        ctx.fillRect(x + 29, y + 14, 2, 27);
        ctx.fillRect(x + 14, y + 27, 32, 2);
      }
    } else if (row === 9) {
      ctx.fillStyle = "#3b2927";
      ctx.fillRect(x, y, 60, 60);
      ctx.fillStyle = "#563a31";
      ctx.fillRect(x, y, 60, 8);
      ctx.fillStyle = "rgba(230,182,102,.18)";
      ctx.fillRect(x, y + 9, 60, 2);
    } else {
      ctx.fillStyle = "#4a2d28";
      ctx.fillRect(x, y, 60, 60);
      ctx.fillStyle = "#6b4637";
      ctx.fillRect(x + 3, y, 54, 60);
      ctx.fillStyle = "#ab754b";
      ctx.fillRect(col === 0 ? x + 50 : x + 4, y, 6, 60);
      ctx.fillStyle = "#d2a266";
      ctx.fillRect(col === 0 ? x + 51 : x + 5, y, 2, 60);
      ctx.fillStyle = "rgba(42,25,24,.28)";
      ctx.fillRect(x, y + 29, 60, 2);
      if (h > 0.62) {
        ctx.fillStyle = "rgba(236,190,118,.16)";
        ctx.fillRect(x + 15, y + 11, 26, 2);
      }
    }
    return;
  }

  if (mapId === "farm") {
    ctx.fillStyle = "#234f3a";
    ctx.fillRect(x, y, 60, 60);
    const blobs = [
      [4, 12, 24, 22, "#2f6b48"],
      [28, 6, 28, 24, "#3c7c50"],
      [10, 32, 25, 25, "#39764d"],
      [32, 30, 25, 26, "#2b6546"],
    ];
    blobs.forEach(([bx, by, bw, bh, color], index) => {
      const bob = Math.sin(time / 1300 + col + index) * 1.2;
      roundedRect(ctx, x + bx, y + by + bob, bw, bh, 10, color);
    });
    ctx.fillStyle = "rgba(134,194,105,.52)";
    ctx.fillRect(x + 12 + h * 20, y + 16, 6, 3);
    ctx.fillRect(x + 38, y + 38, 5, 3);
    if (h > 0.74) {
      ctx.fillStyle = "#f5df8d";
      ctx.fillRect(x + 34, y + 17, 4, 4);
      ctx.fillStyle = "#f1a76c";
      ctx.fillRect(x + 38, y + 21, 4, 4);
    }
    return;
  }

  if (mapId === "forest") {
    ctx.fillStyle = "#173f34";
    ctx.fillRect(x, y, 60, 60);
    const canopy = [
      [0, 8, 28, 30, "#235b42"],
      [24, 0, 36, 32, "#2b6a49"],
      [6, 31, 30, 29, "#2a6547"],
      [31, 30, 29, 30, "#1e533d"],
    ];
    canopy.forEach(([bx, by, bw, bh, color], index) => {
      const sway = Math.sin(time / 1200 + row * 0.5 + col + index) * 1.5;
      roundedRect(ctx, x + bx, y + by + sway, bw, bh, 12, color);
    });
    ctx.fillStyle = "rgba(116,174,100,.45)";
    ctx.fillRect(x + 12 + h * 14, y + 16, 8, 4);
    ctx.fillRect(x + 40, y + 33, 6, 4);
    if (h > 0.8) {
      ctx.fillStyle = "#e8d589";
      ctx.fillRect(x + 41, y + 10, 3, 3);
      ctx.fillRect(x + 45, y + 14, 3, 3);
    }
    return;
  }

  ctx.fillStyle = "#24293a";
  ctx.fillRect(x, y, 60, 60);
  ctx.fillStyle = h > 0.5 ? "#323a50" : "#2d3449";
  ctx.beginPath();
  ctx.moveTo(x + 0, y + 48);
  ctx.lineTo(x + 10, y + 12 + h * 8);
  ctx.lineTo(x + 26, y + 4);
  ctx.lineTo(x + 43, y + 15);
  ctx.lineTo(x + 60, y + 8);
  ctx.lineTo(x + 60, y + 60);
  ctx.lineTo(x + 0, y + 60);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(131,150,183,.2)";
  ctx.fillRect(x + 8 + h * 20, y + 22, 18, 3);
  ctx.fillStyle = "rgba(18,22,36,.36)";
  ctx.fillRect(x + 36, y + 29, 3, 18);
  ctx.fillRect(x + 38, y + 38, 8, 3);
  return;
}

function drawFarmPlotBase(ctx, row, col, land, time, state) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  if (!land) {
    return;
  }

  if (land.state === "untilled") {
    ctx.save();
    roundedRect(ctx, x + 3, y + 4, 54, 53, 11, "rgba(42,75,42,.28)");
    roundedRect(ctx, x + 2, y + 2, 54, 52, 10, "#9d7651");
    roundedRect(ctx, x + 6, y + 6, 46, 44, 8, "#b38a5d");
    ctx.fillStyle = "rgba(104,75,48,.42)";
    ctx.fillRect(x + 12, y + 15, 10, 2);
    ctx.fillRect(x + 34, y + 36, 12, 2);
    const sway = Math.sin(time / 900 + row + col) * 1.3;
    ctx.fillStyle = "#547f47";
    ctx.fillRect(x + 17 + sway, y + 28, 2, 10);
    ctx.fillRect(x + 13 + sway, y + 25, 2, 8);
    ctx.fillRect(x + 21 + sway, y + 23, 2, 9);
    ctx.fillStyle = "#788675";
    ctx.fillRect(x + 36, y + 14, 7, 5);
    ctx.fillRect(x + 41, y + 31, 5, 4);
    ctx.restore();
    return;
  }

  ctx.save();
  roundedRect(ctx, x + 3, y + 4, 54, 53, 9, "rgba(37,62,39,.3)");
  roundedRect(ctx, x + 2, y + 2, 55, 53, 9, "#704734");
  roundedRect(ctx, x + 6, y + 6, 47, 45, 6, "#80523b");
  for (let furrow = 0; furrow < 4; furrow += 1) {
    const furrowY = y + 13 + furrow * 10;
    ctx.fillStyle = "rgba(54,31,30,.42)";
    ctx.fillRect(x + 10, furrowY, 39, 3);
    ctx.fillStyle = "rgba(210,154,101,.25)";
    ctx.fillRect(x + 12, furrowY - 2, 34, 2);
  }
  ctx.restore();
}

function drawTree(ctx, cx, bottom, time, seed) {
  const sway = Math.sin(time / 900 + seed) * 2;
  ctx.save();
  ellipse(ctx, cx + 4, bottom - 1, 26, 8, "rgba(23,55,39,.28)");
  ctx.fillStyle = "#65442f";
  ctx.fillRect(cx - 7, bottom - 36, 14, 36);
  ctx.fillStyle = "#8d603c";
  ctx.fillRect(cx - 3, bottom - 34, 4, 31);
  ctx.fillStyle = "#4e3329";
  ctx.fillRect(cx - 12, bottom - 8, 10, 6);
  ctx.fillRect(cx + 3, bottom - 8, 10, 6);
  ctx.translate(sway, 0);

  roundedRect(ctx, cx - 31, bottom - 76, 62, 53, 18, "#194d3b");
  roundedRect(ctx, cx - 35, bottom - 64, 38, 38, 15, "#246146");
  roundedRect(ctx, cx - 4, bottom - 80, 38, 48, 16, "#2c704e");
  roundedRect(ctx, cx - 27, bottom - 87, 39, 39, 15, "#347b55");
  roundedRect(ctx, cx - 10, bottom - 96, 37, 37, 14, "#3f8a5e");
  ctx.fillStyle = "#62a66c";
  ctx.fillRect(cx - 21, bottom - 82, 12, 4);
  ctx.fillRect(cx - 6, bottom - 91, 12, 4);
  ctx.fillRect(cx + 12, bottom - 72, 9, 4);
  ctx.fillStyle = "rgba(15,65,49,.45)";
  ctx.fillRect(cx - 26, bottom - 48, 15, 4);
  ctx.fillRect(cx + 7, bottom - 43, 17, 4);
  if (seed > 0.55) {
    ctx.fillStyle = "#e7c66e";
    ctx.fillRect(cx - 22, bottom - 63, 4, 4);
    ctx.fillRect(cx + 17, bottom - 83, 4, 4);
  }
  ctx.restore();
}

function drawRock(ctx, cx, bottom, time, seed, withOre = false) {
  ctx.save();
  ellipse(ctx, cx + 3, bottom - 1, 24, 7, "rgba(19,43,36,.28)");
  ctx.fillStyle = withOre ? "#566170" : "#66716f";
  ctx.beginPath();
  ctx.moveTo(cx - 24, bottom - 7);
  ctx.lineTo(cx - 20, bottom - 31);
  ctx.lineTo(cx - 8, bottom - 44);
  ctx.lineTo(cx + 10, bottom - 42);
  ctx.lineTo(cx + 24, bottom - 25);
  ctx.lineTo(cx + 21, bottom - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = withOre ? "#758091" : "#87918d";
  ctx.beginPath();
  ctx.moveTo(cx - 19, bottom - 30);
  ctx.lineTo(cx - 8, bottom - 40);
  ctx.lineTo(cx + 8, bottom - 38);
  ctx.lineTo(cx + 1, bottom - 24);
  ctx.lineTo(cx - 14, bottom - 19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(35,45,55,.45)";
  ctx.fillRect(cx + 6, bottom - 29, 13, 3);
  ctx.fillRect(cx + 15, bottom - 25, 3, 13);
  ctx.fillStyle = "rgba(229,236,220,.34)";
  ctx.fillRect(cx - 13, bottom - 36, 9, 3);

  if (withOre) {
    const glow = 9 + Math.sin(time / 330 + seed * 5) * 4;
    ctx.shadowColor = "#66e0d7";
    ctx.shadowBlur = glow;
    ctx.fillStyle = "#50c7c4";
    ctx.fillRect(cx - 12, bottom - 31, 7, 17);
    ctx.fillStyle = "#8de7dc";
    ctx.fillRect(cx - 10, bottom - 34, 4, 11);
    ctx.fillStyle = "#46aeb8";
    ctx.fillRect(cx + 7, bottom - 27, 6, 13);
    ctx.fillStyle = "#a2f1e7";
    ctx.fillRect(cx + 9, bottom - 29, 3, 8);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawSlimeSprite(ctx, cx, bottom, time, seed = 0) {
  const bounce = Math.abs(Math.sin(time / 480 + seed)) * 4;
  const squash = 1 + Math.sin(time / 480 + seed) * 0.045;
  ctx.save();
  ellipse(ctx, cx, bottom - 2, 22 - bounce * 0.4, 6, "rgba(13,39,38,.34)");
  ctx.translate(cx, bottom - bounce);
  ctx.scale(1 / squash, squash);
  roundedRect(ctx, -25, -34, 50, 34, 17, "#214f48");
  roundedRect(ctx, -21, -31, 42, 29, 14, "#57b778");
  roundedRect(ctx, -17, -29, 34, 12, 8, "#7ed88e");
  ctx.fillStyle = "rgba(222,255,199,.58)";
  ctx.fillRect(-12, -26, 9, 4);
  ctx.fillStyle = "#fff8df";
  ctx.fillRect(-12, -17, 7, 8);
  ctx.fillRect(7, -17, 7, 8);
  ctx.fillStyle = "#17372f";
  ctx.fillRect(-8, -15, 3, 5);
  ctx.fillRect(8, -15, 3, 5);
  ctx.fillRect(-3, -8, 8, 2);
  ctx.restore();
}

function drawGuardSprite(ctx, cx, bottom, time, charging = false) {
  const pulse = 0.5 + Math.sin(time / 360) * 0.5;
  const float = Math.sin(time / 800) * 1.8;
  ctx.save();
  ellipse(ctx, cx, bottom - 1, 27, 8, "rgba(10,18,31,.42)");
  if (charging) {
    ctx.shadowColor = "#ff6d5f";
    ctx.shadowBlur = 16 + pulse * 10;
  }
  ctx.translate(0, float);
  ctx.fillStyle = "#201f32";
  ctx.beginPath();
  ctx.moveTo(cx - 22, bottom - 11);
  ctx.lineTo(cx - 27, bottom - 43);
  ctx.lineTo(cx - 16, bottom - 61);
  ctx.lineTo(cx - 10, bottom - 46);
  ctx.lineTo(cx + 10, bottom - 46);
  ctx.lineTo(cx + 16, bottom - 61);
  ctx.lineTo(cx + 27, bottom - 43);
  ctx.lineTo(cx + 22, bottom - 11);
  ctx.closePath();
  ctx.fill();
  roundedRect(ctx, cx - 22, bottom - 47, 44, 33, 11, "#3e405c");
  roundedRect(ctx, cx - 17, bottom - 43, 34, 12, 7, "#636489");
  ctx.fillStyle = "#1a1b2c";
  ctx.fillRect(cx - 15, bottom - 29, 30, 10);
  ctx.shadowColor = "#ff685e";
  ctx.shadowBlur = charging ? 18 : 8;
  ctx.fillStyle = "#ff7568";
  ctx.fillRect(cx - 11, bottom - 26, 7, 4);
  ctx.fillRect(cx + 4, bottom - 26, 7, 4);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#27273e";
  ctx.fillRect(cx - 13, bottom - 12, 10, 11);
  ctx.fillRect(cx + 3, bottom - 12, 10, 11);
  ctx.fillStyle = "#8b8cb1";
  ctx.fillRect(cx - 20, bottom - 45, 7, 3);
  ctx.restore();
}

function drawNpcSprite(ctx, cx, bottom, time, hasQuest = true) {
  const bob = Math.sin(time / 700) * 1.1;
  ctx.save();
  ellipse(ctx, cx, bottom - 1, 21, 7, "rgba(20,49,34,.3)");
  ctx.translate(0, bob);
  ctx.fillStyle = "#5f3e2d";
  ctx.fillRect(cx - 8, bottom - 18, 6, 17);
  ctx.fillRect(cx + 3, bottom - 18, 6, 17);
  roundedRect(ctx, cx - 18, bottom - 43, 36, 31, 10, "#315f47");
  roundedRect(ctx, cx - 15, bottom - 40, 30, 12, 7, "#4f8663");
  ctx.fillStyle = "#e7b28a";
  ctx.fillRect(cx - 11, bottom - 55, 22, 18);
  ctx.fillStyle = "#774535";
  ctx.fillRect(cx - 12, bottom - 55, 4, 13);
  ctx.fillRect(cx + 8, bottom - 55, 4, 13);
  ctx.fillStyle = "#283039";
  ctx.fillRect(cx - 6, bottom - 48, 3, 3);
  ctx.fillRect(cx + 4, bottom - 48, 3, 3);
  ctx.fillStyle = "#d28e78";
  ctx.fillRect(cx - 2, bottom - 42, 5, 2);
  roundedRect(ctx, cx - 19, bottom - 64, 38, 8, 4, "#8b5c35");
  roundedRect(ctx, cx - 13, bottom - 71, 26, 13, 6, "#d3a454");
  ctx.fillStyle = "#f0c975";
  ctx.fillRect(cx - 8, bottom - 68, 15, 3);
  ctx.fillStyle = "#bc7841";
  ctx.fillRect(cx + 14, bottom - 34, 12, 17);
  ctx.fillStyle = "#e7ba67";
  ctx.fillRect(cx + 12, bottom - 39, 16, 7);
  if (hasQuest) {
    const bubbleY = bottom - 91 + Math.sin(time / 520) * 2;
    roundedRect(ctx, cx + 10, bubbleY, 24, 20, 7, "#fff5d6");
    ctx.strokeStyle = "#385446";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#e0a13d";
    ctx.fillRect(cx + 20, bubbleY + 4, 4, 8);
    ctx.fillRect(cx + 20, bubbleY + 14, 4, 3);
  }
  ctx.restore();
}

function drawBed(ctx, cx, bottom, time) {
  ctx.save();
  ellipse(ctx, cx + 3, bottom - 2, 27, 8, "rgba(55,34,29,.28)");
  roundedRect(ctx, cx - 25, bottom - 66, 50, 62, 8, "#5e3c31");
  roundedRect(ctx, cx - 21, bottom - 63, 42, 19, 7, "#f6e4bd");
  roundedRect(ctx, cx - 17, bottom - 60, 15, 12, 5, "#fff5dd");
  roundedRect(ctx, cx + 2, bottom - 60, 15, 12, 5, "#fff5dd");
  roundedRect(ctx, cx - 22, bottom - 44, 44, 36, 8, "#c85e51");
  roundedRect(ctx, cx - 18, bottom - 40, 36, 9, 5, "#e27a62");
  ctx.fillStyle = "#f0c36f";
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      ctx.fillRect(cx - 15 + col * 11, bottom - 25 + row * 8, 5, 4);
    }
  }
  const zAlpha = 0.35 + Math.sin(time / 700) * 0.15;
  ctx.globalAlpha = zAlpha;
  ctx.fillStyle = "#fff1bc";
  ctx.font = "700 12px ui-monospace, monospace";
  ctx.fillText("z", cx + 16, bottom - 60);
  ctx.font = "700 9px ui-monospace, monospace";
  ctx.fillText("z", cx + 25, bottom - 70);
  ctx.restore();
}

function drawShopStall(ctx, cx, bottom, time) {
  ctx.save();
  ellipse(ctx, cx + 2, bottom - 2, 28, 8, "rgba(47,31,26,.26)");
  ctx.fillStyle = "#744b34";
  ctx.fillRect(cx - 25, bottom - 27, 6, 25);
  ctx.fillRect(cx + 19, bottom - 27, 6, 25);
  roundedRect(ctx, cx - 28, bottom - 33, 56, 19, 5, "#98623f");
  roundedRect(ctx, cx - 25, bottom - 35, 50, 8, 4, "#d29a58");
  ctx.fillStyle = "#6f923e";
  for (let stripe = 0; stripe < 5; stripe += 1) {
    ctx.fillStyle = stripe % 2 === 0 ? "#4b8e68" : "#f2dfac";
    ctx.fillRect(cx - 27 + stripe * 11, bottom - 60, 11, 14);
  }
  roundedRect(ctx, cx - 29, bottom - 61, 58, 6, 3, "#2f654f");
  for (let stripe = 0; stripe < 5; stripe += 1) {
    ctx.fillStyle = stripe % 2 === 0 ? "#4b8e68" : "#f2dfac";
    ctx.beginPath();
    ctx.arc(cx - 21.5 + stripe * 11, bottom - 47, 5.5, 0, Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = "#d3624b";
  ctx.fillRect(cx - 17, bottom - 40, 8, 8);
  ctx.fillStyle = "#efb94d";
  ctx.fillRect(cx - 4, bottom - 41, 9, 9);
  ctx.fillStyle = "#e6d39c";
  ctx.fillRect(cx + 10, bottom - 39, 7, 7);
  const glint = 0.55 + Math.sin(time / 500) * 0.25;
  ctx.globalAlpha = glint;
  ctx.fillStyle = "#ffe59a";
  ctx.fillRect(cx - 3, bottom - 58, 3, 3);
  ctx.restore();
}

function drawTaskBoard(ctx, cx, bottom) {
  ctx.save();
  ellipse(ctx, cx + 2, bottom - 1, 25, 7, "rgba(49,32,27,.25)");
  ctx.fillStyle = "#5c3e30";
  ctx.fillRect(cx - 20, bottom - 28, 5, 27);
  ctx.fillRect(cx + 15, bottom - 28, 5, 27);
  roundedRect(ctx, cx - 26, bottom - 69, 52, 46, 6, "#6c4532");
  roundedRect(ctx, cx - 22, bottom - 65, 44, 37, 4, "#d8b06e");
  ctx.fillStyle = "#f9edc9";
  ctx.fillRect(cx - 17, bottom - 60, 14, 16);
  ctx.fillRect(cx + 2, bottom - 62, 15, 13);
  ctx.fillRect(cx - 11, bottom - 41, 25, 10);
  ctx.fillStyle = "#bd684c";
  ctx.fillRect(cx - 5, bottom - 56, 4, 4);
  ctx.fillRect(cx + 10, bottom - 44, 4, 4);
  ctx.fillStyle = "#6b7864";
  ctx.fillRect(cx - 13, bottom - 54, 7, 2);
  ctx.fillRect(cx - 13, bottom - 50, 8, 2);
  ctx.fillRect(cx + 5, bottom - 56, 8, 2);
  ctx.restore();
}

function drawPadlock(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = "#f5d985";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 5, 6, Math.PI, 0);
  ctx.stroke();
  roundedRect(ctx, cx - 8, cy - 4, 16, 13, 3, "#f2cc72");
  ctx.fillStyle = "#5c4431";
  ctx.fillRect(cx - 1, cy, 2, 5);
  ctx.restore();
}

function drawPortalProp(ctx, mapId, tile, row, col, time, state) {
  const cx = col * TILE_SIZE + TILE_SIZE / 2;
  const y = row * TILE_SIZE;
  const unlocked =
    tile === "E" && mapId === "forest" ? state.mineUnlocked : true;
  const pulse = 0.5 + Math.sin(time / 500 + row) * 0.5;

  if (tile === "F" && mapId === "house") {
    ctx.fillStyle = "#4b2f28";
    ctx.fillRect(cx - 27, y - 8, 54, 68);
    ctx.fillStyle = "#7d5238";
    ctx.fillRect(cx - 23, y - 5, 46, 65);
    ctx.fillStyle = "#f2c981";
    ctx.fillRect(cx - 17, y - 1, 34, 61);
    ctx.fillStyle = "#ffdda0";
    ctx.globalAlpha = 0.48 + pulse * 0.2;
    ctx.fillRect(cx - 13, y + 4, 26, 43);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#6c4734";
    ctx.fillRect(cx - 4, y + 4, 2, 41);
    ctx.fillRect(cx - 16, y + 24, 32, 2);
    roundedRect(ctx, cx - 23, y + 36, 46, 23, 7, "#365f4a");
    roundedRect(ctx, cx - 19, y + 39, 38, 16, 5, "#4d8062");
    ctx.fillStyle = "#f1d480";
    ctx.beginPath();
    ctx.moveTo(cx, y + 42);
    ctx.lineTo(cx + 7, y + 50);
    ctx.lineTo(cx + 3, y + 50);
    ctx.lineTo(cx + 3, y + 53);
    ctx.lineTo(cx - 3, y + 53);
    ctx.lineTo(cx - 3, y + 50);
    ctx.lineTo(cx - 7, y + 50);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if ((tile === "H" && mapId === "farm") || (tile === "W" && mapId === "forest")) {
    ctx.save();
    ctx.fillStyle = "#234d38";
    ctx.fillRect(cx - 30, y, 60, 60);
    const isLeft = tile === "H";
    const innerX = isLeft ? cx - 11 : cx - 25;
    roundedRect(ctx, innerX, y - 3, 36, 62, 11, "#4c342b");
    roundedRect(ctx, innerX + 5, y + 2, 26, 55, 8, "#f1c77c");
    ctx.fillStyle = "#ffdda0";
    ctx.globalAlpha = 0.35 + pulse * 0.2;
    ctx.fillRect(innerX + 8, y + 7, 20, 43);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#5a3a2e";
    ctx.fillRect(isLeft ? cx + 7 : cx - 30, y + 15, 10, 45);
    ctx.fillStyle = "#e9bd6b";
    ctx.beginPath();
    if (isLeft) {
      ctx.moveTo(cx + 12, y + 30);
      ctx.lineTo(cx + 4, y + 37);
      ctx.lineTo(cx + 12, y + 44);
    } else {
      ctx.moveTo(cx - 12, y + 30);
      ctx.lineTo(cx - 4, y + 37);
      ctx.lineTo(cx - 12, y + 44);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (tile === "W" && mapId === "farm") {
    ctx.save();
    ctx.fillStyle = "#234d38";
    ctx.fillRect(cx - 30, y, 60, 60);
    roundedRect(ctx, cx - 25, y + 1, 46, 59, 11, "#52382c");
    roundedRect(ctx, cx - 20, y + 6, 36, 52, 8, "#f0c779");
    ctx.fillStyle = "#ffdda0";
    ctx.globalAlpha = 0.34 + pulse * 0.18;
    ctx.fillRect(cx - 16, y + 10, 28, 43);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#eabd68";
    ctx.beginPath();
    ctx.moveTo(cx - 5, y + 27);
    ctx.lineTo(cx + 5, y + 36);
    ctx.lineTo(cx - 5, y + 45);
    ctx.closePath();
    ctx.fill();
    if (!state.forestUnlocked) {
      roundedRect(ctx, cx - 16, y - 12, 32, 29, 10, "rgba(22,42,34,.9)");
      drawPadlock(ctx, cx, y + 2);
    }
    ctx.restore();
    return;
  }

  if (tile === "E" && mapId === "forest") {
    ctx.save();
    ellipse(ctx, cx, y + 51, 25, 8, "rgba(22,37,30,.32)");
    ctx.fillStyle = "#66716c";
    ctx.beginPath();
    ctx.moveTo(cx - 27, y + 50);
    ctx.lineTo(cx - 27, y + 23);
    ctx.quadraticCurveTo(cx - 24, y - 5, cx, y - 12);
    ctx.quadraticCurveTo(cx + 24, y - 5, cx + 27, y + 23);
    ctx.lineTo(cx + 27, y + 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = unlocked ? "#162d31" : "#243137";
    ctx.beginPath();
    ctx.moveTo(cx - 18, y + 49);
    ctx.lineTo(cx - 18, y + 25);
    ctx.quadraticCurveTo(cx - 13, y + 5, cx, y + 1);
    ctx.quadraticCurveTo(cx + 13, y + 5, cx + 18, y + 25);
    ctx.lineTo(cx + 18, y + 49);
    ctx.closePath();
    ctx.fill();
    if (unlocked) {
      ctx.globalAlpha = 0.45 + pulse * 0.28;
      ctx.fillStyle = "#6ad4ca";
      ctx.fillRect(cx - 10, y + 18, 4, 22);
      ctx.fillRect(cx + 7, y + 26, 4, 17);
      ctx.globalAlpha = 1;
    } else {
      roundedRect(ctx, cx - 15, y - 1, 30, 27, 9, "rgba(21,37,36,.94)");
      drawPadlock(ctx, cx, y + 11);
    }
    ctx.restore();
    return;
  }

  if (tile === "E" && mapId === "mine") {
    ctx.save();
    ctx.fillStyle = "#222839";
    ctx.fillRect(cx - 30, y, 60, 60);
    ctx.fillStyle = "#5d3e30";
    ctx.fillRect(cx - 28, y + 4, 11, 54);
    ctx.fillRect(cx - 5, y + 4, 11, 54);
    ctx.fillStyle = "#f3cc80";
    ctx.globalAlpha = 0.22 + pulse * 0.12;
    ctx.fillRect(cx + 8, y + 8, 20, 46);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#7d5339";
    ctx.fillRect(cx - 29, y + 5, 11, 5);
    ctx.fillRect(cx - 5, y + 5, 11, 5);
    ctx.restore();
  }
}

function drawRadish(ctx, cx, bottom, ripe, stage, time) {
  const sway = Math.sin(time / 700 + cx) * 1.6;
  ctx.save();
  ctx.translate(cx + sway, bottom);
  if (!ripe) {
    const height = 10 + stage * 5;
    ctx.fillStyle = "#286b46";
    ctx.fillRect(-2, -height, 4, height);
    ctx.fillRect(-10, -height + 5, 3, 10);
    ctx.fillRect(8, -height + 4, 3, 11);
    ctx.fillStyle = "#77bf69";
    ctx.fillRect(-11, -height + 5, 9, 6);
    ctx.fillRect(3, -height + 3, 10, 7);
    ctx.fillRect(-7, -height - 1, 7, 8);
    ctx.fillRect(2, -height - 3, 7, 9);
    ctx.fillStyle = "#a9df82";
    ctx.fillRect(-5, -height - 1, 4, 5);
    ctx.fillRect(5, -height - 2, 3, 5);
    if (stage > 0) {
      ctx.fillStyle = "#d96962";
      ctx.fillRect(-4, -5, 8, 5);
      ctx.fillStyle = "#f29a86";
      ctx.fillRect(-2, -5, 4, 3);
    }
  } else {
    ellipse(ctx, 1, -2, 14, 4, "rgba(49,31,27,.24)");
    roundedRect(ctx, -10, -19, 20, 19, 8, "#c9505b");
    roundedRect(ctx, -7, -18, 13, 8, 5, "#ed7b7b");
    ctx.fillStyle = "#f3b08d";
    ctx.fillRect(-5, -14, 4, 5);
    ctx.fillStyle = "#3e8051";
    ctx.fillRect(-2, -31, 4, 14);
    ctx.fillRect(-11, -28, 8, 7);
    ctx.fillRect(3, -30, 10, 7);
    ctx.fillRect(-8, -35, 6, 10);
    ctx.fillRect(2, -35, 7, 10);
    ctx.fillStyle = "#83bd69";
    ctx.fillRect(-5, -32, 4, 6);
    ctx.fillRect(5, -32, 4, 6);
  }
  ctx.restore();
}

function drawPumpkin(ctx, cx, bottom, ripe, stage, time) {
  const sway = Math.sin(time / 760 + cx) * 1.4;
  ctx.save();
  ctx.translate(cx + sway, bottom);
  if (!ripe) {
    const height = 9 + stage * 5;
    ctx.fillStyle = "#286b46";
    ctx.fillRect(-2, -height, 4, height);
    ctx.fillRect(-11, -height + 5, 3, 10);
    ctx.fillRect(8, -height + 4, 3, 10);
    ctx.fillStyle = "#78bf69";
    ctx.fillRect(-12, -height + 5, 9, 6);
    ctx.fillRect(4, -height + 3, 10, 7);
    ctx.fillRect(-6, -height - 1, 8, 8);
    ctx.fillRect(1, -height - 3, 8, 9);
    ctx.fillStyle = "#afe284";
    ctx.fillRect(-4, -height - 1, 4, 5);
    ctx.fillRect(5, -height - 2, 3, 5);
    if (stage > 0) {
      ctx.fillStyle = "#db7a34";
      ctx.fillRect(-5, -6, 11, 6);
      ctx.fillStyle = "#f4ad53";
      ctx.fillRect(-2, -5, 5, 3);
    }
  } else {
    ellipse(ctx, 1, -2, 18, 5, "rgba(59,37,24,.25)");
    roundedRect(ctx, -16, -20, 32, 20, 10, "#cb642f");
    roundedRect(ctx, -12, -21, 24, 15, 8, "#ec8739");
    ctx.fillStyle = "#b75129";
    ctx.fillRect(-5, -19, 3, 17);
    ctx.fillRect(4, -19, 3, 17);
    ctx.fillStyle = "#f4b055";
    ctx.fillRect(-9, -17, 4, 6);
    ctx.fillStyle = "#4a7c42";
    ctx.fillRect(-2, -27, 5, 8);
    ctx.fillRect(3, -26, 8, 5);
    ctx.fillStyle = "#7dab60";
    ctx.fillRect(6, -27, 5, 4);
  }
  ctx.restore();
}

function drawCrop(ctx, map, row, col, time) {
  const land = map.farmLayer[row][col];
  if (!land || (land.state !== "growing" && land.state !== "ripe")) {
    return;
  }
  const cx = col * TILE_SIZE + TILE_SIZE / 2;
  const bottom = row * TILE_SIZE + 51;
  if (land.crop === "radish") {
    const stage = Math.max(0, Math.min(1, land.matureDay - 1));
    drawRadish(ctx, cx, bottom, land.state === "ripe", stage, time);
  } else if (land.crop === "pumpkin") {
    const stage = Math.max(0, Math.min(1, land.matureDay - 1));
    drawPumpkin(ctx, cx, bottom, land.state === "ripe", stage, time);
  }
}

function drawHeldTool(ctx, cx, bottom, facing, itemId, time) {
  if (!itemId || itemId === "radish_seed" || itemId === "pumpkin_seed") {
    if (itemId === "radish_seed" || itemId === "pumpkin_seed") {
      ctx.save();
      ctx.translate(cx + (facing === "left" ? -23 : 22), bottom - 19);
      roundedRect(ctx, -6, -3, 12, 12, 4, "#7d543a");
      ctx.fillStyle = itemId === "radish_seed" ? "#d96558" : "#e79742";
      ctx.fillRect(-2, -5, 4, 4);
      ctx.restore();
    }
    return;
  }
  const side = facing === "left" ? -1 : 1;
  const swing = Math.sin(time / 280) * 1.5;
  ctx.save();
  ctx.translate(cx + side * 22, bottom - 21);
  ctx.rotate(side * (0.18 + swing * 0.02));
  if (itemId === "sword") {
    ctx.fillStyle = "#d6e9e3";
    ctx.fillRect(-2, -25, 4, 27);
    ctx.fillStyle = "#7cbec5";
    ctx.fillRect(-1, -22, 2, 20);
    ctx.fillStyle = "#d9a449";
    ctx.fillRect(-6, 0, 12, 3);
    ctx.fillStyle = "#6b4435";
    ctx.fillRect(-2, 3, 4, 6);
  } else {
    ctx.strokeStyle = "#8a603c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -22);
    ctx.stroke();
    if (itemId === "hoe") {
      ctx.fillStyle = "#84909a";
      ctx.fillRect(-7, -24, 11, 4);
      ctx.fillRect(-9, -22, 4, 7);
    } else if (itemId === "pickaxe") {
      ctx.fillStyle = "#8b99a3";
      ctx.fillRect(-10, -25, 20, 4);
      ctx.fillRect(-12, -22, 4, 6);
      ctx.fillRect(8, -22, 4, 6);
    } else if (itemId === "axe") {
      ctx.fillStyle = "#adb5b2";
      ctx.fillRect(1, -25, 9, 9);
      ctx.fillStyle = "#d7ded9";
      ctx.fillRect(7, -23, 4, 5);
    }
  }
  ctx.restore();
}

function drawFarmer(ctx, cx, bottom, facing, time, walking, itemId) {
  const steps = [
    FARMER_FRONT,
    FARMER_FRONT,
    FARMER_BACK,
    FARMER_BACK,
    FARMER_SIDE,
    FARMER_SIDE,
    FARMER_SIDE,
    FARMER_SIDE,
  ];
  let frameIndex = 0;
  let flip = false;
  if (facing === "up") {
    frameIndex = walking ? 2 + (Math.floor(time / 110) % 2) : 2;
  } else if (facing === "down") {
    frameIndex = walking ? Math.floor(time / 110) % 2 : 0;
  } else if (facing === "left") {
    frameIndex = walking ? 4 + (Math.floor(time / 110) % 2) : 4;
  } else {
    frameIndex = walking ? 6 + (Math.floor(time / 110) % 2) : 6;
    flip = true;
  }

  const bob = walking ? -Math.abs(Math.sin(time / 90)) * 2 : Math.sin(time / 650) * 0.45;
  ctx.save();
  ellipse(ctx, cx, bottom - 1, 18, 6, "rgba(24,43,32,.3)");
  drawPixelSprite(
    ctx,
    steps[frameIndex],
    FARMER_PALETTE,
    cx - 21,
    bottom - 57 + bob,
    3,
    flip,
  );
  ctx.restore();
  drawHeldTool(ctx, cx, bottom + bob, facing, itemId, time);
}

function drawFarmObjectBase(ctx, map, row, col, time) {
  const land = map.farmLayer[row][col];
  drawFarmPlotBase(ctx, row, col, land, time, {});
}

function tileValue(map, row, col) {
  return map.terrain[row]?.[col] ?? "#";
}

function buildObjects(ctx, state, map, time) {
  const mapId = state.currentMapId;
  const objects = [];
  const add = (row, col, yOffset, draw) => {
    objects.push({
      y: (row + 1) * TILE_SIZE + yOffset,
      draw,
    });
  };

  for (let row = 0; row < map.terrain.length; row += 1) {
    for (let col = 0; col < map.terrain[row].length; col += 1) {
      const tile = map.terrain[row][col];
      const cx = col * TILE_SIZE + TILE_SIZE / 2;
      const bottom = row * TILE_SIZE + 55;
      const seed = hash(row, col, 22);

      if (mapId === "house") {
        if (tile === "B") {
          add(row, col, 0, () => drawBed(ctx, cx, bottom, time));
        } else if (tile === "S") {
          add(row, col, 0, () => drawShopStall(ctx, cx, bottom, time));
        } else if (tile === "U") {
          add(row, col, 0, () => drawTaskBoard(ctx, cx, bottom));
        } else if (tile === "F") {
          add(row, col, 1, () =>
            drawPortalProp(ctx, mapId, tile, row, col, time, state),
          );
        }
      } else if (mapId === "farm") {
        if (tile === "H" || tile === "W") {
          add(row, col, 1, () =>
            drawPortalProp(ctx, mapId, tile, row, col, time, state),
          );
        } else if (tile === "x") {
          const land = map.farmLayer[row][col];
          if (land?.state === "growing" || land?.state === "ripe") {
            add(row, col, -1, () => drawCrop(ctx, map, row, col, time));
          }
        }
      } else if (mapId === "forest") {
        if (tile === "T") {
          add(row, col, 2, () => drawTree(ctx, cx, bottom, time, seed));
        } else if (tile === "R") {
          add(row, col, 0, () => drawRock(ctx, cx, bottom, time, seed, false));
        } else if (tile === "N") {
          add(row, col, 0, () => drawNpcSprite(ctx, cx, bottom, time, true));
        } else if (tile === "W" || tile === "E") {
          add(row, col, 1, () =>
            drawPortalProp(ctx, mapId, tile, row, col, time, state),
          );
        }
      } else if (mapId === "mine") {
        if (tile === "O") {
          add(row, col, 0, () => drawRock(ctx, cx, bottom, time, seed, true));
        } else if (tile === "M") {
          add(row, col, 0, () =>
            drawSlimeSprite(ctx, cx, bottom, time, seed * 4),
          );
        } else if (tile === "G") {
          add(row, col, 0, () =>
            drawGuardSprite(
              ctx,
              cx,
              bottom,
              time,
              Boolean(state.battle?.monster.charging),
            ),
          );
        } else if (tile === "E") {
          add(row, col, 1, () =>
            drawPortalProp(ctx, mapId, tile, row, col, time, state),
          );
        }
      }
    }
  }
  return objects;
}

function drawHintMarkers(ctx, state, time) {
  const hints = getContextHints(state);
  hints.forEach((hint) => {
    const x = hint.col * TILE_SIZE;
    const y = hint.row * TILE_SIZE;
    const pulse = 0.68 + Math.sin(time / 260 + hint.row + hint.col) * 0.24;
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#ffe08b";
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
    ctx.globalAlpha = 1;
    roundedRect(ctx, x + 38, y + 5, 18, 19, 6, "rgba(22,45,36,.92)");
    ctx.strokeStyle = "#f4d481";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#fff4cb";
    ctx.font = "800 11px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hint.key, x + 47, y + 15);
    ctx.restore();
  });
}

function drawEffects(ctx, state, time) {
  for (const effect of state.effects) {
    const age = time - effect.createdAt;
    if (age < 0 || age > 1700) {
      continue;
    }
    const progress = age / 1700;
    const cx = effect.col * TILE_SIZE + TILE_SIZE / 2;
    const cy = effect.row * TILE_SIZE + TILE_SIZE / 2;

    if (effect.type === "portal") {
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.7;
      ctx.strokeStyle = "#ffe3a0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, 12 + progress * 28, 6 + progress * 12, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (
      effect.type === "soil" ||
      effect.type === "plant" ||
      effect.type === "gather" ||
      effect.type === "harvest" ||
      effect.type === "coin" ||
      effect.type === "heal" ||
      effect.type === "hit" ||
      effect.type === "guard" ||
      effect.type === "battle" ||
      effect.type === "victory" ||
      effect.type === "defeat"
    ) {
      const particleColor =
        effect.type === "hit" || effect.type === "battle" || effect.type === "defeat"
          ? "#ff8a72"
          : effect.type === "heal" || effect.type === "victory"
            ? "#fff0a2"
            : effect.type === "coin"
              ? "#ffd45e"
              : effect.type === "plant" || effect.type === "harvest"
                ? "#bfe685"
                : "#e6bd83";
      ctx.save();
      for (let index = 0; index < 8; index += 1) {
        const angle = (index / 8) * TAU + progress * 1.2;
        const radius = 10 + progress * (26 + (index % 3) * 7);
        ctx.globalAlpha = (1 - progress) * 0.92;
        ctx.fillStyle = particleColor;
        const size = index % 2 === 0 ? 4 : 3;
        ctx.fillRect(
          cx + Math.cos(angle) * radius - size / 2,
          cy + Math.sin(angle) * radius * 0.65 - progress * 22,
          size,
          size,
        );
      }
      ctx.restore();
    }

    if (!effect.text) {
      continue;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress * 1.15);
    const lift = progress * 37;
    const isBig =
      effect.type === "quest" ||
      effect.type === "victory" ||
      effect.type === "defeat" ||
      effect.type === "sleep";
    const textY = cy - 14 - lift;
    ctx.font = `${isBig ? 800 : 700} ${isBig ? 18 : 14}px "Noto Sans SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(37,46,35,.78)";
    ctx.strokeText(effect.text, cx, textY);
    ctx.fillStyle =
      effect.type === "hit" || effect.type === "battle" || effect.type === "defeat"
        ? "#ffd2c4"
        : effect.type === "heal" || effect.type === "victory"
          ? "#fff3aa"
          : "#fff8d6";
    ctx.fillText(effect.text, cx, textY);
    ctx.restore();
  }
}

function drawAmbient(ctx, mapId, time) {
  ctx.save();
  if (mapId === "house") {
    for (let index = 0; index < 16; index += 1) {
      const x = ((hash(index, 4, 2) * VIEW_WIDTH + time / 180) % VIEW_WIDTH);
      const y = 40 + hash(index, 5, 3) * 500 + Math.sin(time / 1800 + index) * 8;
      ctx.globalAlpha = 0.15 + hash(index, 6, 1) * 0.2;
      ctx.fillStyle = "#fff1b8";
      ctx.fillRect(x, y, 3, 3);
    }
  } else if (mapId === "farm") {
    for (let index = 0; index < 14; index += 1) {
      const x = (hash(index, 8, 4) * VIEW_WIDTH + time / 95) % VIEW_WIDTH;
      const y =
        70 +
        hash(index, 9, 5) * 470 +
        Math.sin(time / 780 + index * 1.8) * 13;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = index % 3 === 0 ? "#fff0b1" : "#f2c9c4";
      ctx.fillRect(x, y, 4, 3);
    }
  } else if (mapId === "forest") {
    ctx.globalCompositeOperation = "screen";
    for (let index = 0; index < 22; index += 1) {
      const baseX = hash(index, 14, 6) * VIEW_WIDTH;
      const baseY = 70 + hash(index, 15, 7) * 480;
      const x = baseX + Math.sin(time / 1500 + index * 2.2) * 18;
      const y = baseY + Math.cos(time / 1200 + index * 1.3) * 12;
      const blink = 0.2 + Math.max(0, Math.sin(time / 370 + index * 2.7)) * 0.78;
      ctx.globalAlpha = blink * 0.86;
      ctx.shadowColor = "#d8f28a";
      ctx.shadowBlur = 9;
      ctx.fillStyle = "#efffa3";
      ctx.fillRect(x, y, 4, 4);
    }
  } else {
    ctx.globalCompositeOperation = "screen";
    for (let index = 0; index < 18; index += 1) {
      const x = hash(index, 17, 8) * VIEW_WIDTH;
      const y = 65 + hash(index, 18, 9) * 480;
      const blink = 0.12 + Math.max(0, Math.sin(time / 460 + index * 1.9)) * 0.38;
      ctx.globalAlpha = blink;
      ctx.fillStyle = index % 3 === 0 ? "#75e3da" : "#9a8df3";
      ctx.fillRect(x, y, 3, 3);
    }
  }
  ctx.restore();

  if (mapId === "mine") {
    const vignette = ctx.createRadialGradient(
      VIEW_WIDTH / 2,
      VIEW_HEIGHT / 2,
      170,
      VIEW_WIDTH / 2,
      VIEW_HEIGHT / 2,
      720,
    );
    vignette.addColorStop(0, "rgba(9,14,26,0)");
    vignette.addColorStop(1, "rgba(9,14,26,.56)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}

export function renderScene(
  ctx,
  state,
  time,
  {
    fromRow = state.player.row,
    fromCol = state.player.col,
    toRow = state.player.row,
    toCol = state.player.col,
    progress = 1,
    mapFade = 0,
  } = {},
) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.imageSmoothingEnabled = false;
  const mapId = state.currentMapId;
  const map = state.maps[mapId];
  const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, progress)), 3);
  const renderRow = fromRow + (toRow - fromRow) * eased;
  const renderCol = fromCol + (toCol - fromCol) * eased;

  for (let row = 0; row < map.terrain.length; row += 1) {
    for (let col = 0; col < map.terrain[row].length; col += 1) {
      drawGround(ctx, mapId, row, col, time);
    }
  }

  if (mapId === "house") {
    drawHouseRug(ctx, time);
  }

  if (mapId === "farm") {
    for (let row = 0; row < map.terrain.length; row += 1) {
      for (let col = 0; col < map.terrain[row].length; col += 1) {
        if (map.terrain[row][col] === "x") {
          drawFarmObjectBase(ctx, map, row, col, time);
        }
      }
    }
  }

  for (let row = 0; row < map.terrain.length; row += 1) {
    for (let col = 0; col < map.terrain[row].length; col += 1) {
      if (map.terrain[row][col] === "#") {
        drawBoundaryTile(ctx, mapId, row, col, time);
      }
    }
  }

  const objects = buildObjects(ctx, state, map, time);
  const playerBottom = (renderRow + 1) * TILE_SIZE - 3;
  objects.push({
    y: playerBottom,
    draw: () =>
      drawFarmer(
        ctx,
        renderCol * TILE_SIZE + TILE_SIZE / 2,
        playerBottom,
        state.player.facing,
        time,
        progress < 1 && Math.abs(toRow - fromRow) + Math.abs(toCol - fromCol) > 0,
        heldItem(state),
      ),
  });
  objects.sort((left, right) => left.y - right.y);
  objects.forEach((object) => object.draw());

  drawHintMarkers(ctx, state, time);
  drawEffects(ctx, state, time);
  drawAmbient(ctx, mapId, time);

  if (mapFade > 0.01) {
    ctx.fillStyle = `rgba(15, 30, 23, ${Math.min(0.92, mapFade)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
  ctx.restore();
}

export function drawPortrait(ctx, kind, time, width = 240, height = 190) {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  const palettes = {
    npc: ["#244f3d", "#4d7c55", "#d7b260"],
    slime: ["#193d3e", "#285e55", "#69c77a"],
    guard: ["#22253c", "#343958", "#ff7869"],
  };
  const colors = palettes[kind] ?? palettes.npc;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 24);
  ctx.fill();

  for (let index = 0; index < 12; index += 1) {
    const x = hash(index, 4, kind.length) * width;
    const y = hash(index, 8, kind.length + 2) * height;
    ctx.globalAlpha = 0.2 + Math.sin(time / 600 + index) * 0.1;
    ctx.fillStyle = colors[2];
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.globalAlpha = 1;

  ctx.translate(width / 2, height - 22);
  if (kind === "slime") {
    ctx.scale(2.65, 2.65);
    drawSlimeSprite(ctx, 0, 0, time, 0.8);
  } else if (kind === "guard") {
    ctx.scale(2.35, 2.35);
    drawGuardSprite(ctx, 0, 0, time, false);
  } else {
    ctx.scale(2.45, 2.45);
    drawNpcSprite(ctx, 0, 0, time, false);
  }
  ctx.restore();
}

export function getMapName(mapId) {
  return MAP_DEFS[mapId]?.name ?? "未知";
}
