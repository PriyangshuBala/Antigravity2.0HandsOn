// Game physics engine and state updater
import {
  Mario,
  Enemy,
  PowerUp,
  Fireball,
  BlockEvent,
  Particle,
  createParticle,
  createBlockEvent,
  spawnEnemy,
  spawnPowerUp,
  generateId,
} from './entities';
import { gameAudio } from './audio';

const TILE_SIZE = 32;
const GRAVITY = 750; // pixels / sec^2
const TERMINAL_VELOCITY = 400;

export interface Keys {
  left: boolean;
  right: boolean;
  jump: boolean;
  run: boolean;
  shoot: boolean;
}

// Check if a tile is solid
export function isSolid(char: string | undefined): boolean {
  if (!char) return false;
  // 'g' = ground, 'd' = stone, 'b' = brick, '?' = mystery, 'm' = mushroom mystery, 'f' = flower mystery, 'C' = castle block, '[', ']', '|', '\' = pipes, 'x' = spikes
  return ['g', 'd', 'b', '?', 'm', 'f', 'C', '[', ']', '|', '\\', 'x'].includes(char);
}

// Get the tile coordinate for a pixel position
export function toTileCoord(px: number): number {
  return Math.floor(px / TILE_SIZE);
}

// Get tile type at a specific coordinate
export function getTileAt(grid: string[], tx: number, ty: number): string {
  if (ty < 0 || ty >= grid.length || tx < 0 || tx >= grid[0].length) {
    return ' ';
  }
  return grid[ty][tx];
}

// Set tile type at a specific coordinate
export function setTileAt(grid: string[], tx: number, ty: number, char: string): string[] {
  if (ty < 0 || ty >= grid.length || tx < 0 || tx >= grid[0].length) {
    return grid;
  }
  const newGrid = [...grid];
  const row = newGrid[ty];
  newGrid[ty] = row.substring(0, tx) + char + row.substring(tx + 1);
  return newGrid;
}

// AABB collision helper
export function checkAABB(
  ax: number, ay: number, aw: number, ah: number,
  bx: number, by: number, bw: number, bh: number
): boolean {
  return (
    ax < bx + bw &&
    ax + aw > bx &&
    ay < by + bh &&
    ay + ah > by
  );
}

// Check collision with tilemap in a bounding box
export function checkTileCollision(
  grid: string[],
  x: number,
  y: number,
  width: number,
  height: number
): { colliding: boolean; type: string; tx: number; ty: number } | null {
  const startX = toTileCoord(x);
  const endX = toTileCoord(x + width - 0.1);
  const startY = toTileCoord(y);
  const endY = toTileCoord(y + height - 0.1);

  for (let ty = startY; ty <= endY; ty++) {
    for (let tx = startX; tx <= endX; tx++) {
      const tile = getTileAt(grid, tx, ty);
      if (isSolid(tile)) {
        return { colliding: true, type: tile, tx, ty };
      }
    }
  }
  return null;
}

// Update game state for one frame
export function updateGame(
  state: {
    mario: Mario;
    enemies: Enemy[];
    powerUps: PowerUp[];
    fireballs: Fireball[];
    blockEvents: BlockEvent[];
    particles: Particle[];
    grid: string[];
  },
  keys: Keys,
  dt: number
): void {
  // Clamp delta time to avoid tunneling on large frame drops
  const clampedDt = Math.min(dt, 0.1);

  // 1. UPDATE BLOCK EVENTS (Bouncing hit blocks)
  updateBlockEvents(state, clampedDt);

  // 2. UPDATE MARIO
  updateMario(state, keys, clampedDt);

  // 3. UPDATE ENEMIES
  updateEnemies(state, clampedDt);

  // 4. UPDATE POWER-UPS
  updatePowerUps(state, clampedDt);

  // 5. UPDATE FIREBALLS
  updateFireballs(state, clampedDt);

  // 6. UPDATE PARTICLES
  updateParticles(state, clampedDt);
}

function updateBlockEvents(
  state: { blockEvents: BlockEvent[]; grid: string[]; particles: Particle[] },
  dt: number
): void {
  state.blockEvents.forEach((event) => {
    if (event.state === 'bouncing') {
      event.offsetY += event.vy * dt;
      event.vy += 800 * dt; // Gravity pull on the block bump

      if (event.offsetY >= 0) {
        event.offsetY = 0;
        event.vy = 0;
        event.state = 'spent';
        
        // Finalize block replacement on the grid once bounce finishes
        const currentTile = getTileAt(state.grid, event.tileX, event.tileY);
        // If it was a mystery block or power-up block, turn it into spent stone block 'd'
        if (['?', 'm', 'f'].includes(event.originalTile)) {
          state.grid = setTileAt(state.grid, event.tileX, event.tileY, 'd');
        }
      }
    }
  });

  // Remove spent block events
  state.blockEvents = state.blockEvents.filter(e => e.state !== 'spent');
}

function updateMario(
  state: {
    mario: Mario;
    grid: string[];
    blockEvents: BlockEvent[];
    particles: Particle[];
    powerUps: PowerUp[];
  },
  keys: Keys,
  dt: number
): void {
  const mario = state.mario;

  // Handle invulnerable timer countdown
  if (mario.invulnerableTimer > 0) {
    mario.invulnerableTimer -= dt;
  }

  // Handle dead state
  if (mario.state === 'dead') {
    mario.vy += GRAVITY * dt;
    mario.y += mario.vy * dt;
    return;
  }

  // Handle victory state (walking into the castle)
  if (mario.isWinning) {
    mario.victoryTimer += dt;
    mario.vx = 60; // slow walk
    mario.x += mario.vx * dt;
    
    // Apply gravity in case they were in air
    if (!mario.onGround) {
      mario.vy += GRAVITY * dt;
      mario.y += mario.vy * dt;
      
      const colV = checkTileCollision(state.grid, mario.x, mario.y, mario.width, mario.height);
      if (colV) {
        if (mario.vy > 0) {
          mario.y = colV.ty * TILE_SIZE - mario.height;
          mario.vy = 0;
          mario.onGround = true;
        }
      }
    }
    return;
  }

  // 1. Horizontal movement physics
  const speedLimit = keys.run ? 220 : 130;
  const accel = keys.run ? 450 : 300;
  const friction = 350;

  if (keys.left) {
    mario.vx -= accel * dt;
    mario.facing = 'left';
  } else if (keys.right) {
    mario.vx += accel * dt;
    mario.facing = 'right';
  } else {
    // Apply friction
    if (mario.vx > 0) {
      mario.vx = Math.max(0, mario.vx - friction * dt);
    } else if (mario.vx < 0) {
      mario.vx = Math.min(0, mario.vx + friction * dt);
    }
  }

  // Clamp velocity
  mario.vx = Math.max(-speedLimit, Math.min(speedLimit, mario.vx));

  // 2. Vertical movement / Jump physics
  if (keys.jump) {
    if (mario.onGround) {
      mario.vy = -340; // Initial jump impulse
      mario.onGround = false;
      mario.jumpTimer = 0.22; // Allows variable height for up to 0.22s
      gameAudio.playJump();
    } else if (mario.jumpTimer > 0) {
      // Continue applying upward velocity while jump is held
      mario.vy = -340;
      mario.jumpTimer -= dt;
    }
  } else {
    mario.jumpTimer = 0; // Cut off variable jump boost
  }

  // Gravity
  mario.vy = Math.min(TERMINAL_VELOCITY, mario.vy + GRAVITY * dt);

  // 3. Move and Resolve Collisions
  // Move horizontally first
  mario.x += mario.vx * dt;
  let colH = checkTileCollision(state.grid, mario.x, mario.y, mario.width, mario.height);
  if (colH) {
    if (colH.type === 'x') {
      // Touch spikes horizontally
      damageMario(mario);
    }
    if (mario.vx > 0) {
      mario.x = colH.tx * TILE_SIZE - mario.width;
    } else if (mario.vx < 0) {
      mario.x = (colH.tx + 1) * TILE_SIZE;
    }
    mario.vx = 0;
  }

  // Move vertically
  mario.onGround = false;
  mario.y += mario.vy * dt;
  let colV = checkTileCollision(state.grid, mario.x, mario.y, mario.width, mario.height);
  if (colV) {
    if (colV.type === 'x' && mario.vy > 0) {
      // Land on spikes
      damageMario(mario);
    }

    if (mario.vy > 0) {
      // Land on ground
      mario.y = colV.ty * TILE_SIZE - mario.height;
      mario.vy = 0;
      mario.onGround = true;
    } else if (mario.vy < 0) {
      // Hit ceiling / block from below
      mario.y = (colV.ty + 1) * TILE_SIZE;
      mario.vy = 0;
      handleBlockHit(state, colV.tx, colV.ty);
    }
  }

  // 4. Check Pit/Out of Bounds Death
  if (mario.y > state.grid.length * TILE_SIZE) {
    mario.state = 'dead';
    mario.vy = -350; // Death bounce
    mario.lives--;
    gameAudio.playGameOver();
  }

  // 5. Check Lava Death
  // Check center point tile
  const feetTx = toTileCoord(mario.x + mario.width / 2);
  const feetTy = toTileCoord(mario.y + mario.height - 4);
  if (getTileAt(state.grid, feetTx, feetTy) === 'l') {
    mario.state = 'dead';
    mario.vy = -350;
    mario.lives--;
    gameAudio.playGameOver();
  }
}

function handleBlockHit(
  state: {
    mario: Mario;
    grid: string[];
    blockEvents: BlockEvent[];
    particles: Particle[];
    powerUps: PowerUp[];
  },
  tx: number,
  ty: number
): void {
  const tile = getTileAt(state.grid, tx, ty);
  if (!isSolid(tile)) return;

  // Check if this block is already bouncing to avoid double-triggers
  const isAlreadyBouncing = state.blockEvents.some(e => e.tileX === tx && e.tileY === ty);
  if (isAlreadyBouncing) return;

  if (tile === 'b') {
    // Breakable Brick
    if (state.mario.state === 'small') {
      // Just bounce it
      state.blockEvents.push(createBlockEvent(tx, ty, 'b'));
      gameAudio.playBlockBump();
    } else {
      // Break it!
      state.grid = setTileAt(state.grid, tx, ty, ' ');
      gameAudio.playStomp(); // break sound (use stomp sound)
      
      // Spawn 4 brick shards
      const px = tx * TILE_SIZE + 16;
      const py = ty * TILE_SIZE + 16;
      state.particles.push(createParticle('brick_shard', px, py, { vx: -80, vy: -200, maxLife: 0.8 }));
      state.particles.push(createParticle('brick_shard', px, py, { vx: 80, vy: -200, maxLife: 0.8 }));
      state.particles.push(createParticle('brick_shard', px, py, { vx: -40, vy: -120, maxLife: 0.8 }));
      state.particles.push(createParticle('brick_shard', px, py, { vx: 40, vy: -120, maxLife: 0.8 }));
      
      // Score +50
      state.mario.score += 50;
    }
  } else if (tile === '?') {
    // Mystery Coin Block
    state.blockEvents.push(createBlockEvent(tx, ty, '?'));
    gameAudio.playCoin();
    state.mario.coins++;
    state.mario.score += 200;
    
    // Spawn floating coin particle
    const cx = tx * TILE_SIZE + 8;
    const cy = ty * TILE_SIZE - 16;
    state.particles.push(createParticle('coin_sparkle', cx, cy, { vx: 0, vy: -180, maxLife: 0.45 }));
    state.particles.push(createParticle('score_text', cx, cy - 10, { vx: 0, vy: -30, text: '+200', maxLife: 0.8 }));
  } else if (tile === 'm' || tile === 'f') {
    // Power-up Block (Mushroom or Fire Flower)
    // Decide based on Mario state: if small -> mushroom. If big/fire -> flower.
    const spawnType = state.mario.state === 'small' ? 'mushroom' : 'flower';
    state.blockEvents.push(createBlockEvent(tx, ty, tile));
    gameAudio.playPowerup();
    
    // Spawn Power-up Entity
    const px = tx * TILE_SIZE + 4;
    const py = ty * TILE_SIZE; // Will rise out of block
    const pUp = spawnPowerUp(spawnType, px, py);
    state.powerUps.push(pUp);
  }
}

export function damageMario(mario: Mario): void {
  if (mario.invulnerableTimer > 0 || mario.state === 'dead' || mario.isWinning) return;

  if (mario.state === 'fire') {
    mario.state = 'big';
    mario.invulnerableTimer = 2.0;
    gameAudio.playStomp(); // powerdown sound
  } else if (mario.state === 'big') {
    mario.state = 'small';
    mario.height = 28; // shrink height
    mario.invulnerableTimer = 2.0;
    gameAudio.playStomp();
  } else if (mario.state === 'small') {
    mario.state = 'dead';
    mario.vy = -350; // Death bounce
    mario.lives--;
    gameAudio.playGameOver();
  }
}

function updateEnemies(
  state: {
    enemies: Enemy[];
    grid: string[];
    mario: Mario;
    particles: Particle[];
  },
  dt: number
): void {
  const mario = state.mario;

  state.enemies.forEach((enemy) => {
    // 1. Dead/squished behavior
    if (enemy.state === 'squished') {
      enemy.deadTimer -= dt;
      return;
    }
    if (enemy.state === 'dead_falling') {
      enemy.vy += GRAVITY * dt;
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
      return;
    }

    // 2. Shell or Walking Physics
    const speed = enemy.state === 'shell_moving' ? 240 : 40;
    enemy.vx = (enemy.facing === 'left' ? -1 : 1) * speed;

    // Apply gravity
    enemy.vy = Math.min(TERMINAL_VELOCITY, enemy.vy + GRAVITY * dt);

    // Move horizontally
    enemy.x += enemy.vx * dt;
    let colH = checkTileCollision(state.grid, enemy.x, enemy.y, enemy.width, enemy.height);
    if (colH) {
      if (enemy.facing === 'left') {
        enemy.x = (colH.tx + 1) * TILE_SIZE;
        enemy.facing = 'right';
      } else {
        enemy.x = colH.tx * TILE_SIZE - enemy.width;
        enemy.facing = 'left';
      }
    }

    // Move vertically
    enemy.onGround = false;
    enemy.y += enemy.vy * dt;
    let colV = checkTileCollision(state.grid, enemy.x, enemy.y, enemy.width, enemy.height);
    if (colV) {
      if (enemy.vy > 0) {
        enemy.y = colV.ty * TILE_SIZE - enemy.height;
        enemy.vy = 0;
        enemy.onGround = true;
      }
    }

    // 3. COLLISION WITH MARIO
    if (mario.state !== 'dead' && !mario.isWinning) {
      const isColliding = checkAABB(
        mario.x, mario.y, mario.width, mario.height,
        enemy.x, enemy.y, enemy.width, enemy.height
      );

      if (isColliding) {
        // Check if Mario stomps on it
        const isStomp = (mario.vy > 0) && (mario.y + mario.height - mario.vy * dt <= enemy.y + 8);

        if (isStomp) {
          mario.vy = -240; // stomp bounce
          mario.onGround = false;
          
          if (enemy.type === 'goomba') {
            enemy.state = 'squished';
            enemy.deadTimer = 0.4;
            mario.score += 100;
            state.particles.push(createParticle('score_text', enemy.x, enemy.y, { vx: 0, vy: -30, text: '+100', maxLife: 0.8 }));
            gameAudio.playStomp();
          } else if (enemy.type === 'koopa') {
            if (enemy.state === 'walking') {
              // Convert to static shell
              enemy.state = 'shell_static';
              enemy.height = 24; // smaller height
              enemy.y += 8; // align to ground
              mario.score += 100;
              state.particles.push(createParticle('score_text', enemy.x, enemy.y, { vx: 0, vy: -30, text: '+100', maxLife: 0.8 }));
              gameAudio.playStomp();
            } else if (enemy.state === 'shell_static') {
              // Kick it!
              enemy.state = 'shell_moving';
              enemy.facing = mario.x < enemy.x ? 'right' : 'left';
              gameAudio.playStomp();
            } else if (enemy.state === 'shell_moving') {
              // Stop it!
              enemy.state = 'shell_static';
              gameAudio.playStomp();
            }
          }
        } else {
          // Mario got hit
          if (enemy.state === 'shell_static') {
            // Kick the static shell
            enemy.state = 'shell_moving';
            enemy.facing = mario.x < enemy.x ? 'right' : 'left';
            // Offset a bit to prevent double-hitting immediately
            enemy.x += enemy.facing === 'right' ? 8 : -8;
            gameAudio.playStomp();
          } else if (enemy.state === 'shell_moving') {
            // Spinning shell hurts Mario if it's moving fast
            damageMario(mario);
          } else {
            // Normal walking enemy hurts Mario
            damageMario(mario);
          }
        }
      }
    }

    // 4. SHELL HITTING OTHER ENEMIES
    if (enemy.state === 'shell_moving') {
      state.enemies.forEach((other) => {
        if (other.id !== enemy.id && other.state !== 'squished' && other.state !== 'dead_falling') {
          const hitsOther = checkAABB(
            enemy.x, enemy.y, enemy.width, enemy.height,
            other.x, other.y, other.width, other.height
          );
          if (hitsOther) {
            // Flip other enemy upside down and kill
            other.state = 'dead_falling';
            other.vy = -180;
            other.vx = enemy.vx * 0.4; // flies in similar direction
            mario.score += 100;
            state.particles.push(createParticle('score_text', other.x, other.y, { vx: 0, vy: -30, text: '+100', maxLife: 0.8 }));
            gameAudio.playStomp();
          }
        }
      });
    }
  });

  // Filter out enemies that linger too long squished or fall off screen
  state.enemies = state.enemies.filter((enemy) => {
    if (enemy.state === 'squished' && enemy.deadTimer <= 0) return false;
    if (enemy.state === 'dead_falling' && enemy.y > 600) return false;
    return true;
  });
}

function updatePowerUps(
  state: { powerUps: PowerUp[]; grid: string[]; mario: Mario; particles: Particle[] },
  dt: number
): void {
  const mario = state.mario;

  state.powerUps.forEach((pUp) => {
    if (pUp.isSpawning) {
      pUp.spawnProgress += 2.0 * dt; // Pop out animation takes 0.5s
      pUp.y -= 48 * dt; // Rise up
      if (pUp.spawnProgress >= 1.0) {
        pUp.isSpawning = false;
      }
      return;
    }

    // Normal movement physics for Mushroom
    if (pUp.type === 'mushroom') {
      // Gravity
      pUp.vy = Math.min(TERMINAL_VELOCITY, pUp.vy + GRAVITY * dt);

      // Move horizontally
      pUp.vx = (pUp.vx > 0 ? 1 : -1) * 60;
      pUp.x += pUp.vx * dt;
      let colH = checkTileCollision(state.grid, pUp.x, pUp.y, pUp.width, pUp.height);
      if (colH) {
        pUp.vx = -pUp.vx;
        if (pUp.vx > 0) {
          pUp.x = (colH.tx + 1) * TILE_SIZE;
        } else {
          pUp.x = colH.tx * TILE_SIZE - pUp.width;
        }
      }

      // Move vertically
      pUp.onGround = false;
      pUp.y += pUp.vy * dt;
      let colV = checkTileCollision(state.grid, pUp.x, pUp.y, pUp.width, pUp.height);
      if (colV) {
        if (pUp.vy > 0) {
          pUp.y = colV.ty * TILE_SIZE - pUp.height;
          pUp.vy = 0;
          pUp.onGround = true;
        }
      }
    }

    // Check Mario overlap
    const overlapsMario = checkAABB(
      mario.x, mario.y, mario.width, mario.height,
      pUp.x, pUp.y, pUp.width, pUp.height
    );

    if (overlapsMario && mario.state !== 'dead') {
      pUp.collected = true;
      mario.score += 1000;
      gameAudio.playPowerup();
      state.particles.push(createParticle('score_text', pUp.x, pUp.y, { vx: 0, vy: -35, text: '+1000', color: '#fbbf24', maxLife: 0.9 }));

      if (pUp.type === 'mushroom') {
        if (mario.state === 'small') {
          mario.state = 'big';
          mario.y -= 16; // Shift up to avoid falling into block
          mario.height = 44; // Big Mario size
        }
      } else if (pUp.type === 'flower') {
        mario.state = 'fire';
        if (mario.height === 28) {
          mario.y -= 16;
          mario.height = 44;
        }
      }
    }
  });

  state.powerUps = state.powerUps.filter(p => !p.collected && p.y < 600);
}

function updateFireballs(
  state: { fireballs: Fireball[]; grid: string[]; enemies: Enemy[]; particles: Particle[]; mario: Mario },
  dt: number
): void {
  state.fireballs.forEach((ball) => {
    // Gravity
    ball.vy += GRAVITY * 1.2 * dt;

    // Horizontal movement
    ball.x += ball.vx * dt;
    let colH = checkTileCollision(state.grid, ball.x, ball.y, ball.width, ball.height);
    if (colH) {
      // Explode fireball on wall hit
      explodeFireball(state, ball);
      return;
    }

    // Vertical movement
    ball.y += ball.vy * dt;
    let colV = checkTileCollision(state.grid, ball.x, ball.y, ball.width, ball.height);
    if (colV) {
      if (ball.vy > 0) {
        ball.y = colV.ty * TILE_SIZE - ball.height;
        ball.vy = -180; // bounce up
      } else {
        explodeFireball(state, ball);
        return;
      }
    }

    // Check hit against enemies
    state.enemies.forEach((enemy) => {
      if (enemy.state !== 'squished' && enemy.state !== 'dead_falling') {
        const hitsEnemy = checkAABB(
          ball.x, ball.y, ball.width, ball.height,
          enemy.x, enemy.y, enemy.width, enemy.height
        );
        if (hitsEnemy) {
          // Enemy dies, flying off screen
          enemy.state = 'dead_falling';
          enemy.vy = -180;
          enemy.vx = ball.vx * 0.3; // Flies with partial speed
          state.mario.score += 100;
          state.particles.push(createParticle('score_text', enemy.x, enemy.y, { vx: 0, vy: -30, text: '+100', maxLife: 0.8 }));
          
          gameAudio.playStomp(); // play stomping noise for hit
          explodeFireball(state, ball);
        }
      }
    });
  });

  state.fireballs = state.fireballs.filter(f => f.y < 600 && f.x > 0);
}

function explodeFireball(
  state: { fireballs: Fireball[]; particles: Particle[] },
  ball: Fireball
): void {
  // Remove fireball
  ball.x = -9999; // trigger filter removal
  
  // Spawn smoke particles
  for (let i = 0; i < 4; i++) {
    state.particles.push(
      createParticle('smoke_puff', ball.x + 5, ball.y + 5, {
        vx: (Math.random() - 0.5) * 40,
        vy: (Math.random() - 0.5) * 40,
        maxLife: 0.25,
      })
    );
  }
}

function updateParticles(state: { particles: Particle[] }, dt: number): void {
  state.particles.forEach((part) => {
    part.life -= dt;

    if (part.type === 'brick_shard') {
      part.vy += GRAVITY * dt;
      part.x += part.vx * dt;
      part.y += part.vy * dt;
      if (part.angle !== undefined && part.spinSpeed !== undefined) {
        part.angle += part.spinSpeed * dt;
      }
    } else {
      // Just float
      part.x += part.vx * dt;
      part.y += part.vy * dt;
    }
  });

  state.particles = state.particles.filter(p => p.life > 0);
}
