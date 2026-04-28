// Pure canvas-2D renderer. No React dependencies — just receives state and draws.
// Colours and layout match the design-mockup.html spec.

import {
  CANVAS_W,
  CANVAS_H,
  GROUND_H,
  GROUND_Y,
  BIRD_W,
  BIRD_H,
  BIRD_X,
  PIPE_W,
  PIPE_GAP,
  SCORE_FONT,
  SCORE_Y,
} from "./gameConstants";
import type { GameState } from "./gameTypes";

// ─── helpers ────────────────────────────────────────────────────────────────

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
) {
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = "#ffffff";

  // Base body
  ctx.beginPath();
  ctx.ellipse(x, y, 35 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Left bump
  ctx.beginPath();
  ctx.arc(x - 10 * scale, y - 7 * scale, 14 * scale, 0, Math.PI * 2);
  ctx.fill();

  // Right bump
  ctx.beginPath();
  ctx.arc(x + 8 * scale, y - 6 * scale, 10 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPipe(
  ctx: CanvasRenderingContext2D,
  x: number,
  topHeight: number,       // height of the top pipe body (from canvas top)
  bottomY: number,         // y where the bottom pipe body starts
  bottomHeight: number     // height of the bottom pipe body
) {
  const capW = PIPE_W + 10;
  const capH = 24;
  const capOffset = (capW - PIPE_W) / 2; // = 5

  // ── top pipe ──────────────────────────────────────────────────────────────
  // body (green gradient vertical bar)
  const bodyGrad = ctx.createLinearGradient(x, 0, x + PIPE_W, 0);
  bodyGrad.addColorStop(0, "#3a9c2e");
  bodyGrad.addColorStop(0.3, "#5dba45");
  bodyGrad.addColorStop(0.5, "#7dc453");
  bodyGrad.addColorStop(0.7, "#5dba45");
  bodyGrad.addColorStop(1, "#3a9c2e");
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x, 0, PIPE_W, topHeight);

  // left/right border lines
  ctx.strokeStyle = "#2d7a23";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, topHeight);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + PIPE_W, 0);
  ctx.lineTo(x + PIPE_W, topHeight);
  ctx.stroke();

  // cap (wider, darker)
  const capGrad = ctx.createLinearGradient(x - capOffset, 0, x - capOffset + capW, 0);
  capGrad.addColorStop(0, "#2d7a23");
  capGrad.addColorStop(0.3, "#5dba45");
  capGrad.addColorStop(0.5, "#7dc453");
  capGrad.addColorStop(0.7, "#5dba45");
  capGrad.addColorStop(1, "#2d7a23");
  ctx.fillStyle = capGrad;
  ctx.strokeStyle = "#1e5a18";
  ctx.lineWidth = 3;
  // draw cap as rounded rect at the bottom of the top pipe
  const capY = topHeight - capH + 2; // +2: slight overlap like mockup
  ctx.beginPath();
  ctx.roundRect(x - capOffset, capY, capW, capH, 4);
  ctx.fill();
  ctx.stroke();

  // ── bottom pipe ───────────────────────────────────────────────────────────
  // cap first (sits on top of body)
  ctx.fillStyle = capGrad;
  ctx.strokeStyle = "#1e5a18";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - capOffset, bottomY, capW, capH, 4);
  ctx.fill();
  ctx.stroke();

  // body
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x, bottomY + capH - 2, PIPE_W, bottomHeight - capH + 2);

  // border lines
  ctx.strokeStyle = "#2d7a23";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, bottomY + capH);
  ctx.lineTo(x, bottomY + bottomHeight);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + PIPE_W, bottomY + capH);
  ctx.lineTo(x + PIPE_W, bottomY + bottomHeight);
  ctx.stroke();
}

function drawBird(
  ctx: CanvasRenderingContext2D,
  centreY: number,
  rotDeg: number
) {
  const cx = BIRD_X + BIRD_W / 2;
  const cy = centreY;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotDeg * Math.PI) / 180);

  // ── body ──────────────────────────────────────────────────────────────────
  const bodyGrad = ctx.createRadialGradient(
    -BIRD_W * 0.1, -BIRD_H * 0.1, 2,
    0, 0, BIRD_W * 0.7
  );
  bodyGrad.addColorStop(0, "#ffe066");
  bodyGrad.addColorStop(1, "#f9a825");

  ctx.beginPath();
  // Approximate the asymmetric bird body oval from the mockup
  ctx.ellipse(0, 0, BIRD_W / 2, BIRD_H / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = "#e65100";
  ctx.lineWidth = 2;
  ctx.stroke();

  // ── wing ──────────────────────────────────────────────────────────────────
  const wingGrad = ctx.createRadialGradient(-2, 4, 1, -2, 4, 10);
  wingGrad.addColorStop(0, "#ffe066");
  wingGrad.addColorStop(1, "#f9a825");
  ctx.save();
  ctx.translate(-6, 5);
  ctx.rotate(0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = wingGrad;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.strokeStyle = "#e65100";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // ── eye white ─────────────────────────────────────────────────────────────
  ctx.beginPath();
  ctx.arc(8, -5, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#333333";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ── pupil ─────────────────────────────────────────────────────────────────
  ctx.beginPath();
  ctx.arc(9.5, -4, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = "#111111";
  ctx.fill();

  // ── beak ──────────────────────────────────────────────────────────────────
  ctx.beginPath();
  ctx.moveTo(BIRD_W / 2 - 2, 0);
  ctx.lineTo(BIRD_W / 2 + 10, 2);
  ctx.lineTo(BIRD_W / 2 - 2, 6);
  ctx.closePath();
  ctx.fillStyle = "#ff7043";
  ctx.fill();
  ctx.strokeStyle = "#e64a19";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

function drawScore(
  ctx: CanvasRenderingContext2D,
  score: number
) {
  const text = String(score);
  ctx.font = SCORE_FONT;
  ctx.textAlign = "center";

  // Badge background
  const metrics = ctx.measureText(text);
  const badgeW = metrics.width + 40;
  const badgeH = 36;
  const badgeX = CANVAS_W / 2 - badgeW / 2;
  const badgeY = SCORE_Y - 26;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 12);
  ctx.fill();

  // Shadow text
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillText(text, CANVAS_W / 2 + 2, SCORE_Y + 2);

  // Main text
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, CANVAS_W / 2, SCORE_Y);
}

// ─── main render function ────────────────────────────────────────────────────

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  cloudOffsets: { x: number; y: number; scale: number }[]
) {
  // ── Sky ───────────────────────────────────────────────────────────────────
  const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  skyGrad.addColorStop(0, "#87CEEB");
  skyGrad.addColorStop(0.6, "#b8e4f9");
  // Grass-coloured strip near ground (matches the mockup)
  skyGrad.addColorStop(0.85, "#c8f0a0");
  skyGrad.addColorStop(0.85, "#5a8c3e");
  skyGrad.addColorStop(1, "#5a8c3e");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // ── Clouds ────────────────────────────────────────────────────────────────
  for (const c of cloudOffsets) {
    drawCloud(ctx, c.x, c.y, c.scale);
  }

  // ── Pipes ─────────────────────────────────────────────────────────────────
  for (const pipe of state.pipes) {
    const topHeight = pipe.gapTop;
    const bottomY = pipe.gapTop + PIPE_GAP;
    const bottomHeight = GROUND_Y - bottomY;
    if (bottomHeight > 0) {
      drawPipe(ctx, pipe.x, topHeight, bottomY, bottomHeight);
    }
  }

  // ── Ground ────────────────────────────────────────────────────────────────
  // Main ground fill
  const groundGrad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_H);
  groundGrad.addColorStop(0, "#5a8c3e");
  groundGrad.addColorStop(1, "#3d6b27");
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, GROUND_Y, CANVAS_W, GROUND_H);

  // Top border line
  ctx.strokeStyle = "#7dc453";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(CANVAS_W, GROUND_Y);
  ctx.stroke();

  // Stripe pattern (repeating dashes)
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = "#7dc453";
  for (let sx = 0; sx < CANVAS_W; sx += 60) {
    ctx.fillRect(sx, GROUND_Y + 10, 30, 8);
  }
  ctx.restore();

  // ── Bird ──────────────────────────────────────────────────────────────────
  drawBird(ctx, state.bird.y, state.bird.rot);

  // ── Score ─────────────────────────────────────────────────────────────────
  if (state.status === "playing" || state.status === "dead") {
    drawScore(ctx, state.score);
  }
}
