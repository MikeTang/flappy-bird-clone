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

// ─── start / idle screen ────────────────────────────────────────────────────
// Rendered over the static game world. Matches the "PRESS SPACE TO START" hint
// from the mockup's in-game controls area.

function drawIdleScreen(ctx: CanvasRenderingContext2D, bestScore: number) {
  // Semi-transparent dark overlay — just the centre panel area, not full screen
  const panelW = 280;
  const panelH = 160;
  const panelX = CANVAS_W / 2 - panelW / 2;
  const panelY = CANVAS_H / 2 - panelH / 2 - 30;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 16);
  ctx.fill();

  // Bird emoji / title line
  ctx.font = "bold 14px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#4ade80";
  ctx.shadowColor = "rgba(74,222,128,0.5)";
  ctx.shadowBlur = 10;
  ctx.fillText("🐦 FLAPPY BIRD", CANVAS_W / 2, panelY + 36);
  ctx.shadowBlur = 0;

  // Divider
  ctx.strokeStyle = "rgba(74,222,128,0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(panelX + 20, panelY + 50);
  ctx.lineTo(panelX + panelW - 20, panelY + 50);
  ctx.stroke();

  // "PRESS SPACE TO START"
  ctx.font = "9px 'Press Start 2P', monospace";
  ctx.fillStyle = "#f8fafc";
  ctx.fillText("PRESS SPACE TO START", CANVAS_W / 2, panelY + 78);

  // "TAP TO PLAY" for mobile
  ctx.font = "7px 'Press Start 2P', monospace";
  ctx.fillStyle = "rgba(148,163,184,0.8)";
  ctx.fillText("OR TAP THE SCREEN", CANVAS_W / 2, panelY + 100);

  // Best score (if any)
  if (bestScore > 0) {
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("BEST:", CANVAS_W / 2 - 28, panelY + 136);
    ctx.fillStyle = "#fde047";
    ctx.fillText(String(bestScore), CANVAS_W / 2 + 30, panelY + 136);
  }

  ctx.restore();
}

// ─── game-over overlay ───────────────────────────────────────────────────────
// Matches the design-mockup "SCREEN 2: Game Over" panel — dark night background
// with stars, a centred panel showing score + best score, medal, and restart btn.

const STARS: { x: number; y: number; r: number; a: number }[] = [
  { x: 40,  y: 30,  r: 1,   a: 0.7 },
  { x: 150, y: 60,  r: 1.5, a: 0.9 },
  { x: 300, y: 90,  r: 1,   a: 0.6 },
  { x: 200, y: 20,  r: 1,   a: 0.8 },
  { x: 60,  y: 130, r: 1.5, a: 0.7 },
  { x: 340, y: 50,  r: 1,   a: 0.5 },
  { x: 280, y: 160, r: 1,   a: 0.9 },
  { x: 120, y: 180, r: 1.5, a: 0.6 },
  { x: 50,  y: 500, r: 1,   a: 0.5 },
  { x: 330, y: 520, r: 1,   a: 0.7 },
  { x: 200, y: 460, r: 1.5, a: 0.6 },
];

function drawGameOverScreen(
  ctx: CanvasRenderingContext2D,
  score: number,
  bestScore: number
) {
  // ── Dark night overlay (full canvas) ───────────────────────────────────
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  bgGrad.addColorStop(0,   "#1a1a2e");
  bgGrad.addColorStop(0.5, "#16213e");
  bgGrad.addColorStop(1,   "#0f3460");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // ── Stars ──────────────────────────────────────────────────────────────
  for (const s of STARS) {
    ctx.save();
    ctx.globalAlpha = s.a;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ── Ground line ────────────────────────────────────────────────────────
  const dirtGrad = ctx.createLinearGradient(0, CANVAS_H - 55, 0, CANVAS_H);
  dirtGrad.addColorStop(0, "#3d2c12");
  dirtGrad.addColorStop(1, "#2a1d0a");
  ctx.fillStyle = dirtGrad;
  ctx.fillRect(0, CANVAS_H - 55, CANVAS_W, 55);
  ctx.strokeStyle = "#7c5a2a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H - 55);
  ctx.lineTo(CANVAS_W, CANVAS_H - 55);
  ctx.stroke();

  // ── Crashed bird (rotated 90°, faded) ──────────────────────────────────
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.translate(CANVAS_W / 2, CANVAS_H - 80);
  ctx.rotate(Math.PI / 2);
  const bodyGrad = ctx.createRadialGradient(-BIRD_W * 0.1, -BIRD_H * 0.1, 2, 0, 0, BIRD_W * 0.7);
  bodyGrad.addColorStop(0, "#ffe066");
  bodyGrad.addColorStop(1, "#f9a825");
  ctx.beginPath();
  ctx.ellipse(0, 0, BIRD_W / 2, BIRD_H / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = "#e65100";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // ── "YOU HIT A PIPE!" banner (top) ─────────────────────────────────────
  const bannerW = 200;
  const bannerH = 30;
  const bannerX = CANVAS_W / 2 - bannerW / 2;
  ctx.fillStyle = "rgba(127,29,29,0.6)";
  ctx.beginPath();
  ctx.roundRect(bannerX, 18, bannerW, bannerH, 8);
  ctx.fill();
  ctx.strokeStyle = "#b91c1c";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bannerX, 18, bannerW, bannerH, 8);
  ctx.stroke();
  ctx.font = "8px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#fca5a5";
  ctx.fillText("YOU HIT A PIPE!", CANVAS_W / 2, 38);

  // ── Score panel ────────────────────────────────────────────────────────
  const panelW = 300;
  const panelH = 230;
  const panelX = CANVAS_W / 2 - panelW / 2;
  const panelY = CANVAS_H / 2 - panelH / 2;

  // Panel background
  ctx.save();
  const panelGrad = ctx.createLinearGradient(panelX, panelY, panelX + panelW, panelY + panelH);
  panelGrad.addColorStop(0, "#1e293b");
  panelGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = panelGrad;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 16);
  ctx.fill();
  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 16);
  ctx.stroke();
  ctx.restore();

  // "GAME OVER" title
  ctx.font = "16px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.shadowColor = "rgba(248,113,113,0.6)";
  ctx.shadowBlur = 15;
  ctx.fillStyle = "#f87171";
  ctx.fillText("GAME OVER", CANVAS_W / 2, panelY + 36);
  ctx.shadowBlur = 0;

  // Medal (gold circle with emoji)
  const medalCX = CANVAS_W / 2;
  const medalCY = panelY + 72;
  const medalR = 24;
  const medalGrad = ctx.createRadialGradient(medalCX - 6, medalCY - 6, 2, medalCX, medalCY, medalR);
  medalGrad.addColorStop(0, "#fde047");
  medalGrad.addColorStop(1, "#f59e0b");
  ctx.beginPath();
  ctx.arc(medalCX, medalCY, medalR, 0, Math.PI * 2);
  ctx.fillStyle = medalGrad;
  ctx.fill();
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.shadowColor = "rgba(251,191,36,0.5)";
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(medalCX, medalCY, medalR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.font = "22px serif";
  ctx.textAlign = "center";
  ctx.fillText("🥇", medalCX, medalCY + 8);

  // Score box (slate bg, score + best rows)
  const boxX = panelX + 16;
  const boxY = panelY + 106;
  const boxW = panelW - 32;
  const boxH = 78;
  ctx.fillStyle = "rgba(30,41,59,0.9)";
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(51,65,85,0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.stroke();

  // Score row
  const row1Y = boxY + 30;
  ctx.font = "7px 'Press Start 2P', monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("SCORE", boxX + 16, row1Y);
  ctx.font = "14px 'Press Start 2P', monospace";
  ctx.textAlign = "right";
  ctx.fillStyle = "#f8fafc";
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 2;
  ctx.fillText(String(score), boxX + boxW - 16, row1Y);
  ctx.shadowBlur = 0;

  // Divider
  ctx.strokeStyle = "rgba(248,113,113,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(boxX + 16, boxY + 39);
  ctx.lineTo(boxX + boxW - 16, boxY + 39);
  ctx.stroke();

  // Best score row
  const row2Y = boxY + 62;
  ctx.font = "7px 'Press Start 2P', monospace";
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("BEST", boxX + 16, row2Y);
  ctx.font = "14px 'Press Start 2P', monospace";
  ctx.textAlign = "right";
  ctx.fillStyle = "#fde047"; // yellow for best score — matches mockup
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 2;
  ctx.fillText("⭐ " + String(bestScore), boxX + boxW - 16, row2Y);
  ctx.shadowBlur = 0;

  // "▶ PLAY AGAIN" button (drawn as canvas rect + text)
  const btnW = 170;
  const btnH = 38;
  const btnX = CANVAS_W / 2 - btnW / 2;
  const btnY = panelY + panelH - 54;

  // Button shadow layer
  ctx.fillStyle = "#15803d";
  ctx.beginPath();
  ctx.roundRect(btnX, btnY + 4, btnW, btnH, 10);
  ctx.fill();

  // Button face
  const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
  btnGrad.addColorStop(0, "#4ade80");
  btnGrad.addColorStop(1, "#22c55e");
  ctx.fillStyle = btnGrad;
  ctx.shadowColor = "rgba(74,222,128,0.3)";
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 10);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.font = "11px 'Press Start 2P', monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#14532d";
  ctx.fillText("▶ PLAY AGAIN", CANVAS_W / 2, btnY + 24);

  // "TAP SPACE TO RESTART" hint
  ctx.font = "7px 'Press Start 2P', monospace";
  ctx.fillStyle = "rgba(71,85,105,0.9)";
  ctx.fillText("TAP SPACE TO RESTART", CANVAS_W / 2, btnY + btnH + 18);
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

  // ── Score (in-game HUD) ───────────────────────────────────────────────────
  if (state.status === "playing") {
    drawScore(ctx, state.score);
  }

  // ── State overlays ────────────────────────────────────────────────────────
  if (state.status === "idle") {
    drawIdleScreen(ctx, state.bestScore);
  } else if (state.status === "dead") {
    drawGameOverScreen(ctx, state.score, state.bestScore);
  }
}
