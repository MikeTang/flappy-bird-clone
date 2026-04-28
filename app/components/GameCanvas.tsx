"use client";

/**
 * GameCanvas
 * ----------
 * Renders the Flappy Bird game on an HTML canvas.
 *
 * Responsibilities:
 *  - requestAnimationFrame game loop
 *  - Spacebar (and tap/click) → flap
 *  - Spawning pipes on a timer
 *  - Delegating physics to lib/gamePhysics.ts
 *  - Delegating rendering to lib/gameRenderer.ts
 *  - Exposing current score + status to parent via onScoreChange / onStatusChange
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { renderFrame } from "@/lib/gameRenderer";
import { tick, spawnPipe, checkCollision } from "@/lib/gamePhysics";
import {
  CANVAS_W,
  CANVAS_H,
  BIRD_X,
  BIRD_H,
  BIRD_W,
  GROUND_Y,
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

  // Pipe spawn timer
  const lastSpawnRef = useRef<number>(0);

  // Expose status to parent for overlay rendering
  const [status, setStatus] = useState<GameStatus>("idle");

  // ── Flap ──────────────────────────────────────────────────────────────────
  const flap = useCallback(() => {
    const s = stateRef.current;

    if (s.status === "idle") {
      // First input starts the game
      stateRef.current = {
        ...s,
        status: "playing",
        bird: { ...s.bird, vy: -9 },
      };
      flapRef.current = false; // initial flap already applied inline above
      setStatus("playing");
      onStatusChange("playing", 0);
      return;
    }

    if (s.status === "playing") {
      flapRef.current = true;
    }

    if (s.status === "dead") {
      // Restart
      stateRef.current = initialState(s.bestScore);
      stateRef.current.status = "idle";
      flapRef.current = false;
      setStatus("idle");
    }
  }, [onStatusChange]);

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
        setStatus("dead");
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
