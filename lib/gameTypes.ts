// Shared types for the game state machine.

export type GameStatus = "idle" | "playing" | "dead";

export interface BirdState {
  y: number;       // centre y of the bird
  vy: number;      // vertical velocity (positive = downward)
  rot: number;     // current rotation in degrees
}

export interface PipePair {
  id: number;
  x: number;       // left edge of the pipe
  gapTop: number;  // y where the gap begins (top pipe bottom edge)
  scored: boolean; // has the player already earned a point for this pair?
}

export interface GameState {
  status: GameStatus;
  bird: BirdState;
  pipes: PipePair[];
  score: number;
  bestScore: number;
  frameId: number; // rAF handle – not serialised, just carried in ref
}
