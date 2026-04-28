// Canonical game dimensions and physics constants.
// Everything that drives game behaviour lives here so it's easy to tune.

export const CANVAS_W = 380;
export const CANVAS_H = 580;

// Ground
export const GROUND_H = 80; // height of the green ground strip at the bottom
export const GROUND_Y = CANVAS_H - GROUND_H; // y-coord of the top of the ground

// Bird geometry
export const BIRD_W = 40;
export const BIRD_H = 30;
export const BIRD_X = 70; // fixed horizontal position of the bird

// Physics (units: pixels / frame at 60 fps)
export const GRAVITY = 0.5;          // added to vy each frame
export const FLAP_VELOCITY = -9;     // applied to vy on spacebar press
export const MAX_FALL_SPEED = 12;    // terminal velocity downward
export const MAX_RISE_SPEED = -12;   // cap on upward velocity (shouldn't be needed but safe)

// Bird rotation mapped from velocity
export const ROT_UP_DEG = -30;       // rotation (degrees) when rising fast
export const ROT_DOWN_DEG = 90;      // rotation (degrees) when falling fast
export const ROT_SPEED = 0.15;       // lerp factor toward target rotation per frame (0‥1)

// Pipes
export const PIPE_W = 52;
export const PIPE_GAP = 150;        // vertical gap between top and bottom pipe
export const PIPE_SPEED = 3;        // pixels/frame pipes move left
export const PIPE_SPAWN_INTERVAL = 1600; // ms between new pipe pairs

// Collision margin (shrink hitbox slightly for fairness)
export const COLLISION_MARGIN = 4;

// Score area – live score centred at top
export const SCORE_FONT = "22px 'Press Start 2P', monospace";
export const SCORE_Y = 52; // y baseline of the score number
