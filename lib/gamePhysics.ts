// Pure physics + game-logic update. Returns the next GameState given the current one.
// Mutates nothing — returns a new object each tick (cheap shallow copy of top-level).

import {
  GRAVITY,
  FLAP_VELOCITY,
  MAX_FALL_SPEED,
  MAX_RISE_SPEED,
  PIPE_SPEED,
  PIPE_W,
  PIPE_GAP,
  GROUND_Y,
  BIRD_X,
  BIRD_W,
  BIRD_H,
  CANVAS_W,
  COLLISION_MARGIN,
  ROT_UP_DEG,
  ROT_DOWN_DEG,
  ROT_SPEED,
} from "./gameConstants";
import type { BirdState, GameState, PipePair } from "./gameTypes";

// ── Rotation helpers ─────────────────────────────────────────────────────────

/**
 * Map bird vertical velocity to a target rotation in degrees.
 * vy < 0 → nose up (negative degrees); vy > 0 → nose down (up to 90°).
 */
function targetRotation(vy: number): number {
  const maxSpeed = MAX_FALL_SPEED;
  const t = Math.max(-1, Math.min(1, vy / maxSpeed)); // -1 … +1
  // Lerp from ROT_UP_DEG to ROT_DOWN_DEG
  return ROT_UP_DEG + (ROT_DOWN_DEG - ROT_UP_DEG) * ((t + 1) / 2);
}

/**
 * Lerp the current rotation toward the target at ROT_SPEED per frame.
 * During a flap we snap immediately to nose-up for a snappier feel.
 */
function updateRotation(current: number, target: number, snap: boolean): number {
  if (snap) return Math.max(ROT_UP_DEG, target); // snap nose-up on flap
  return current + (target - current) * ROT_SPEED;
}

// ── Bird step ────────────────────────────────────────────────────────────────

export function stepBird(bird: BirdState, flap: boolean): BirdState {
  let vy = bird.vy;
  let snap = false;

  if (flap) {
    vy = FLAP_VELOCITY;
    snap = true;
  } else {
    vy = vy + GRAVITY;
  }

  // Clamp velocity
  vy = Math.max(MAX_RISE_SPEED, Math.min(MAX_FALL_SPEED, vy));

  const y = bird.y + vy;

  const target = targetRotation(vy);
  const rot = updateRotation(bird.rot, target, snap);

  return { y, vy, rot };
}

// ── Pipe step ────────────────────────────────────────────────────────────────

export function stepPipes(pipes: PipePair[]): PipePair[] {
  return pipes
    .map((p) => ({ ...p, x: p.x - PIPE_SPEED }))
    // Remove pipes that have scrolled fully off the left edge
    .filter((p) => p.x + PIPE_W > -20);
}

// ── Spawn a new pipe pair ─────────────────────────────────────────────────────

let _pipeId = 0;

/** Reset the pipe-id counter — call this when a new game starts. */
export function resetPipeId(): void {
  _pipeId = 0;
}

export function spawnPipe(): PipePair {
  // gapTop: the y-coord where the gap starts. Keep it away from top/bottom edges
  // so the player always has a reachable gap.
  const minGapTop = 60;
  const maxGapTop = GROUND_Y - PIPE_GAP - 60;
  const gapTop = minGapTop + Math.random() * (maxGapTop - minGapTop);
  return { id: ++_pipeId, x: CANVAS_W + 10, gapTop, scored: false };
}

// ── Collision detection ──────────────────────────────────────────────────────

/**
 * Returns true when the bird's (shrunk) hitbox overlaps a pipe, the ground,
 * or the ceiling.  COLLISION_MARGIN trims the hitbox on all sides to give the
 * player a small but fair grace area.
 */
export function checkCollision(bird: BirdState, pipes: PipePair[]): boolean {
  const bLeft   = BIRD_X      + COLLISION_MARGIN;
  const bRight  = BIRD_X + BIRD_W - COLLISION_MARGIN;
  const bTop    = bird.y - BIRD_H / 2 + COLLISION_MARGIN;
  const bBottom = bird.y + BIRD_H / 2 - COLLISION_MARGIN;

  // Ground / ceiling
  if (bBottom >= GROUND_Y) return true;
  if (bTop    <= 0)        return true;

  // Pipes — only check pairs whose x-range overlaps the bird horizontally
  for (const pipe of pipes) {
    const pLeft  = pipe.x;
    const pRight = pipe.x + PIPE_W;

    if (bRight < pLeft || bLeft > pRight) continue;

    const gapBottom = pipe.gapTop + PIPE_GAP;

    // Inside gap → no collision; above gap top or below gap bottom → hit
    if (bTop < pipe.gapTop || bBottom > gapBottom) return true;
  }

  return false;
}

// ── Score ticks ──────────────────────────────────────────────────────────────

/**
 * Award one point for each pipe pair whose right edge has passed the bird's
 * left edge.  Marks the pipe so it's only counted once.
 */
export function updateScore(
  pipes: PipePair[],
  birdX: number
): { pipes: PipePair[]; delta: number } {
  let delta = 0;
  const updated = pipes.map((p) => {
    if (!p.scored && p.x + PIPE_W < birdX) {
      delta++;
      return { ...p, scored: true };
    }
    return p;
  });
  return { pipes: updated, delta };
}

// ── Full game tick ────────────────────────────────────────────────────────────

/**
 * Advance one frame. Returns new GameState.
 * `flap` should be true only on the frame where the key was pressed.
 */
export function tick(state: GameState, flap: boolean): GameState {
  if (state.status !== "playing") return state;

  const bird = stepBird(state.bird, flap);
  let pipes = stepPipes(state.pipes);
  const { pipes: scored, delta } = updateScore(pipes, BIRD_X);
  pipes = scored;
  const score = state.score + delta;

  const dead = checkCollision(bird, pipes);

  return {
    ...state,
    bird,
    pipes,
    score,
    status: dead ? "dead" : "playing",
  };
}
