// Entity interfaces and factory functions for the Mario game engine.

export interface Mario {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  state: 'small' | 'big' | 'fire' | 'dead';
  facing: 'left' | 'right';
  onGround: boolean;
  invulnerableTimer: number; // in seconds
  jumpTimer: number; // to control variable jump height
  score: number;
  coins: number;
  lives: number;
  level: number;
  isWinning: boolean;
  victoryTimer: number; // timer for castle entrance animation
}

export interface Enemy {
  id: string;
  type: 'goomba' | 'koopa';
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  state: 'walking' | 'shell_static' | 'shell_moving' | 'squished' | 'dead_falling';
  facing: 'left' | 'right';
  onGround: boolean;
  deadTimer: number; // time spent in squished or dead_falling state
}

export interface PowerUp {
  id: string;
  type: 'mushroom' | 'flower';
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  onGround: boolean;
  spawnProgress: number; // 0 to 1 for popping out of blocks
  isSpawning: boolean;
  collected?: boolean;
}

export interface Fireball {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  onGround: boolean;
}

export interface BlockEvent {
  id: string;
  tileX: number;
  tileY: number;
  originalTile: string; // 'b', '?', 'm', 'f'
  offsetY: number;
  vy: number;
  state: 'bouncing' | 'spent';
}

export interface Particle {
  id: string;
  type: 'brick_shard' | 'coin_sparkle' | 'score_text' | 'smoke_puff';
  x: number;
  y: number;
  vx: number;
  vy: number;
  color?: string;
  text?: string;
  life: number; // in seconds
  maxLife: number; // in seconds
  angle?: number;
  spinSpeed?: number;
}

// Helper to generate unique IDs
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

// Factory functions
export function createMario(level: number, lives: number = 3, score: number = 0, coins: number = 0): Mario {
  return {
    x: 64, // Start at tile X = 2 (2 * 32)
    y: 350, // Start near ground
    width: 20,
    height: 28, // Small Mario height
    vx: 0,
    vy: 0,
    state: 'small',
    facing: 'right',
    onGround: false,
    invulnerableTimer: 0,
    jumpTimer: 0,
    score,
    coins,
    lives,
    level,
    isWinning: false,
    victoryTimer: 0,
  };
}

export function spawnEnemy(type: 'goomba' | 'koopa', x: number, y: number): Enemy {
  return {
    id: generateId(),
    type,
    x,
    y,
    width: 24,
    height: type === 'goomba' ? 24 : 32, // Koopas are slightly taller
    vx: -40, // Walks left initially (pixels/sec)
    vy: 0,
    state: 'walking',
    facing: 'left',
    onGround: false,
    deadTimer: 0,
  };
}

export function spawnPowerUp(type: 'mushroom' | 'flower', x: number, y: number): PowerUp {
  return {
    id: generateId(),
    type,
    x,
    y,
    width: 24,
    height: 24,
    vx: type === 'mushroom' ? 60 : 0, // Mushroom moves, flower is static
    vy: -30, // Initial pop out upward velocity
    onGround: false,
    spawnProgress: 0,
    isSpawning: true,
  };
}

export function spawnFireball(x: number, y: number, direction: number): Fireball {
  return {
    id: generateId(),
    x,
    y,
    width: 10,
    height: 10,
    vx: direction * 250, // fast horizontal speed
    vy: 100, // starts bouncing downwards
    onGround: false,
  };
}

export function createBlockEvent(tileX: number, tileY: number, originalTile: string): BlockEvent {
  return {
    id: generateId(),
    tileX,
    tileY,
    originalTile,
    offsetY: 0,
    vy: -150, // Initial bump velocity upwards (pixels/sec)
    state: 'bouncing',
  };
}

export function createParticle(
  type: Particle['type'],
  x: number,
  y: number,
  options?: Partial<Omit<Particle, 'id' | 'type' | 'x' | 'y'>>
): Particle {
  return {
    id: generateId(),
    type,
    x,
    y,
    vx: options?.vx ?? (Math.random() - 0.5) * 100,
    vy: options?.vy ?? -100 - Math.random() * 100,
    color: options?.color,
    text: options?.text,
    life: options?.maxLife ?? 0.5,
    maxLife: options?.maxLife ?? 0.5,
    angle: options?.angle ?? 0,
    spinSpeed: options?.spinSpeed ?? (Math.random() - 0.5) * 10,
  };
}
