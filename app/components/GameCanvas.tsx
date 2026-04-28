"use client";

/**
 * GameCanvas
 * ----------
 * Renders the Flappy Bird game on an HTML canvas.
 *
 * Responsibilities:
 *  - requestAnimationFrame game loop
 *  - Spacebar (and tap/click) → flap
 *  - Spawning pipes at a fixed interval with random gap positions
 *  - Delegating physics (gravity, velocity, collision) to lib/gamePhysics.ts
 *  - Delegating rendering to lib/gameRenderer.ts
 *  - Exposing current score + status to parent via onScoreChange / onStatusChange
 *
 * Score/state overlays (start screen, in-game HUD, game-over panel) are drawn
 * directly on the canvas by gameRenderer.ts, matching the design mockup.
 * The parent page owns best-score persistence via lib/storage.ts.
 */

import { useCallback, useEffect, useRef } from "react";
import { renderFrame } from "@/lib/gameRenderer";
import { tick, spawnPipe, resetPipeId } from "@/lib/gamePhysics";
import {
  CANVAS_W,
  CANVAS_H,
  PIPE_SPAWN_INTERVAL,
} from "@/lib/gameConstants";
import type { GameState, GameStatus } from "@/lib/gameTypes";

// Static cloud positions (don't change between reloads)
const CLOUDS = [
  { x: 75,  y: 71,  scale: 1 },
  { x: 255, y: 118, scale: 0.72 },
  { x: 190, y: 49,  scale: 0.86 },
];

function initialState(bestScore: number): GameState {
  return {
    status: "idle",
    bird: {
      y: CANVAS_H / 2 - 40,
      vy: 0,
      rot: 0,
    },
    pipes: [],
    score: 0,
    bestScore,
    frameId: -1,
  };
}

interface Props {
  bestScore: number;
  onScoreChange: (score: number) => void;
  onStatusChange: (status: GameStatus, score: number) => void;
}

export default function GameCanvas({ bestScore, onScoreChange, onStatusChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // We store the full mutable game state in a ref so the rAF loop always reads
  // the latest value without stale-closure issues.
  const stateRef = useRef<GameState>(initialState(bestScore));

  // Whether the next frame should process a flap
  const flapRef = useRef(false);

  // Timestamp of the last pipe spawn (0 = not yet spawned in this game)
  const lastSpawnRef = useRef<number>(0);

  // Keep stateRef.bestScore in sync with the prop (e.g. after storage loads).
  // Only update when the game is idle (no risk of mid-game state clobbering).
  useEffect(() => {
    const s = stateRef.current;
    if (s.status === "idle") {
      stateRef.current = { ...s, bestScore };
    } else {
      // Always keep bestScore as the running maximum, even mid-game.
      stateRef.current = {
        ...s,
        bestScore: Math.max(s.bestScore, bestScore),
      };
    }
  }, [bestScore]);

  // ── Flap ──────────────────────────────────────────────────────────────────
  const flap = useCallback(() => {
    const s = stateRef.current;

    if (s.status === "idle") {
      // First input starts the game — spawn the first pipe pair immediately so
      // there's no empty sky during the first 1.6 s.
      resetPipeId();
      stateRef.current = {
        ...s,
        status: "playing",
        bird: { ...s.bird, vy: -9 },
        pipes: [spawnPipe()],
      };
      // Mark spawn time as 0 so the loop initialises it on the next frame.
      lastSpawnRef.current = 0;
      flapRef.current = false; // initial flap already applied inline above
      onStatusChange("playing", 0);
      return;
    }

    if (s.status === "playing") {
      flapRef.current = true;
    }

    if (s.status === "dead") {
      // Restart — reset pipe id counter so keys start fresh
      resetPipeId();
      stateRef.current = { ...initialState(s.bestScore), status: "idle" };
      lastSpawnRef.current = 0;
      flapRef.current = false;
      onStatusChange("idle", 0);
      onScoreChange(0);
    }
  }, [onStatusChange, onScoreChange]);

  // ── Input listeners ──────────────────────────────────────────────────────
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [flap]);

  // ── Game loop ────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    function loop(timestamp: number) {
      animId = requestAnimationFrame(loop);

      let s = stateRef.current;

      // ── Pipe spawning (only while playing) ──────────────────────────────
      if (s.status === "playing") {
        // Initialise spawn timer on the first playing frame
        if (lastSpawnRef.current === 0) lastSpawnRef.current = timestamp;

        if (timestamp - lastSpawnRef.current >= PIPE_SPAWN_INTERVAL) {
          lastSpawnRef.current = timestamp;
          s = { ...s, pipes: [...s.pipes, spawnPipe()] };
        }
      } else {
        lastSpawnRef.current = 0;
      }

      // ── Physics tick ────────────────────────────────────────────────────
      const shouldFlap = flapRef.current;
      flapRef.current = false;

      const next = tick(s, shouldFlap);

      // Notify parent of score changes
      if (next.score !== s.score) {
        onScoreChange(next.score);
      }

      // Notify parent when status changes to dead
      if (next.status === "dead" && s.status !== "dead") {
        onStatusChange("dead", next.score);
      }

      stateRef.current = next;

      // ── Render ──────────────────────────────────────────────────────────
      renderFrame(ctx!, next, CLOUDS);
    }

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [onScoreChange, onStatusChange]);

  // ── Click / tap ──────────────────────────────────────────────────────────
  const handleCanvasClick = () => flap();

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      onClick={handleCanvasClick}
      style={{ cursor: "pointer", display: "block" }}
      aria-label="Flappy Bird game canvas"
    />
  );
}
