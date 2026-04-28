"use client";

/**
 * Root page — renders the Flappy Bird game with the pixel-art UI from the
 * design mockup (game screen bordered green/red, Press Start 2P font, dark bg).
 *
 * Best score is persisted via Vercel Blob storage (lib/storage.ts) so it
 * survives page reloads.
 */

import { useCallback, useEffect, useState } from "react";
import GameCanvas from "./components/GameCanvas";
import { loadData, saveData } from "@/lib/storage";
import type { GameStatus } from "@/lib/gameTypes";

const BEST_SCORE_KEY = "flappy-best-score";

export default function Home() {
  const [bestScore, setBestScore] = useState(0);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<GameStatus>("idle");
  const [storageReady, setStorageReady] = useState(false);

  // Load persisted best score on mount
  useEffect(() => {
    loadData<number>(BEST_SCORE_KEY)
      .then((v) => {
        if (typeof v === "number") setBestScore(v);
      })
      .catch(() => {
        // Non-critical — just start with 0
      })
      .finally(() => setStorageReady(true));
  }, []);

  const handleScoreChange = useCallback((s: number) => {
    setScore(s);
  }, []);

  const handleStatusChange = useCallback(
    (st: GameStatus, finalScore: number) => {
      setStatus(st);
      if (st === "dead") {
        setBestScore((prev) => {
          const next = Math.max(prev, finalScore);
          // Persist asynchronously — fire and forget
          saveData(BEST_SCORE_KEY, next).catch(() => {});
          return next;
        });
      }
    },
    []
  );

  const borderColor =
    status === "dead"
      ? "#f87171"
      : "#4ade80";
  const glowColor =
    status === "dead"
      ? "rgba(248,113,113,0.3), 0 0 80px rgba(248,113,113,0.1)"
      : "rgba(74,222,128,0.3), 0 0 80px rgba(74,222,128,0.1)";

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#1a1a2e",
        fontFamily: "'Press Start 2P', monospace",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "32px",
        padding: "24px",
      }}
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div style={{ textAlign: "center" }}>
        <h1
          style={{
            color: "#4ade80",
            fontSize: "18px",
            letterSpacing: "0.15em",
            textShadow: "0 0 20px rgba(74,222,128,0.5)",
          }}
        >
          🐦 FLAPPY BIRD
        </h1>
        <p
          style={{
            color: "#64748b",
            fontSize: "11px",
            marginTop: "8px",
            fontFamily: "monospace",
            letterSpacing: "0.15em",
          }}
        >
          BROWSER CLONE
        </p>
      </div>

      {/* ── Game area ───────────────────────────────────────────────────── */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
        {/* Status label above canvas */}
        <span
          style={{
            color: status === "dead" ? "#f87171" : "#4ade80",
            fontSize: "11px",
            letterSpacing: "0.2em",
          }}
        >
          {status === "idle" && "PRESS SPACE TO START"}
          {status === "playing" && "PLAYING"}
          {status === "dead" && "GAME OVER"}
        </span>

        {/* Canvas wrapper — border + glow from mockup */}
        <div
          style={{
            borderRadius: "16px",
            overflow: "hidden",
            border: `4px solid ${borderColor}`,
            boxShadow: `0 0 40px ${glowColor}`,
            transition: "border-color 0.3s, box-shadow 0.3s",
          }}
        >
          {storageReady && (
            <GameCanvas
              bestScore={bestScore}
              onScoreChange={handleScoreChange}
              onStatusChange={handleStatusChange}
            />
          )}
        </div>

        {/* Score row below canvas */}
        <div
          style={{
            display: "flex",
            gap: "32px",
            color: "#f8fafc",
            fontSize: "12px",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div style={{ color: "#94a3b8", fontSize: "8px", letterSpacing: "0.1em", marginBottom: "4px" }}>
              SCORE
            </div>
            <div>{score}</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ color: "#94a3b8", fontSize: "8px", letterSpacing: "0.1em", marginBottom: "4px" }}>
              BEST
            </div>
            <div style={{ color: "#fde047" }}>{bestScore}</div>
          </div>
        </div>
      </div>

      {/* ── Controls hint ───────────────────────────────────────────────── */}
      <p
        style={{
          color: "#334155",
          fontSize: "9px",
          letterSpacing: "0.1em",
          textAlign: "center",
        }}
      >
        SPACE / TAP TO FLAP
      </p>
    </main>
  );
}
