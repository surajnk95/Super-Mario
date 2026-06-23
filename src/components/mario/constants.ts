// Mario Game - Constants and physics tuning

export const TILE = 32; // pixel size of one tile

export const VIEW_W = 800; // logical viewport width (canvas internal resolution)
export const VIEW_H = 480; // logical viewport height (15 tiles tall)

export const GRAVITY = 1500; // px/s^2
export const MAX_FALL = 600; // max fall speed

export const MOVE_ACCEL = 700; // ground acceleration
export const AIR_ACCEL = 500;
export const FRICTION = 900; // ground deceleration
export const AIR_FRICTION = 200;

export const MAX_WALK = 130; // walk speed
export const MAX_RUN = 200; // run speed

export const JUMP_VEL = -430; // initial jump velocity (small)
export const JUMP_VEL_RUN = -470; // jump velocity when running
export const JUMP_HOLD_GRAVITY = 600; // reduced gravity when holding jump
export const JUMP_CUTOFF = 0.45; // velocity multiplier when releasing jump early

export const COYOTE_TIME = 0.1; // seconds
export const JUMP_BUFFER = 0.12; // seconds

export const ENEMY_SPEED = 45; // goomba speed
export const KOOPA_SPEED = 55;
export const ENEMY_GRAVITY = 1400;

export const MUSHROOM_SPEED = 70;
export const MUSHROOM_GRAVITY = 1400;

export const INVINCIBLE_TIME = 1.8; // after taking damage
export const STAR_TIME = 8; // star power duration

export const STARTING_LIVES = 3;
export const LEVEL_TIME = 300; // seconds

export const SCORE_COIN = 200;
export const SCORE_GOOMBA = 100;
export const SCORE_KOOPA = 100;
export const SCORE_MUSHROOM = 1000;
export const SCORE_POWERUP = 1000;
export const SCORE_1UP_COIN = 0; // 1up doesn't give score, gives life
export const SCORE_TIME_BONUS = 50; // per remaining second at level complete

export const COINS_PER_LIFE = 100;
