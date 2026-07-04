'use client';

import React, { useRef, useEffect, useState } from 'react';
import {
  Mario,
  Enemy,
  PowerUp,
  Fireball,
  BlockEvent,
  Particle,
  createMario,
  spawnEnemy,
  spawnFireball,
  createParticle,
} from '../game/entities';
import {
  updateGame,
  checkTileCollision,
  isSolid,
  toTileCoord,
  getTileAt,
  setTileAt,
  Keys,
  damageMario,
} from '../game/physics';
import { LEVELS, Level } from '../game/levels';
import { gameAudio } from '../game/audio';

const TILE_SIZE = 32;
const CANVAS_WIDTH = 768;
const CANVAS_HEIGHT = 480;

interface MarioGameProps {
  levelIndex: number;
  onStatsChange: (stats: { score: number; coins: number; lives: number; level: number }) => void;
  onLevelSelect: (index: number) => void;
  volume: number;
  muted: boolean;
  gameSpeed: number;
  playerSkin: string; // 'classic' | 'neon' | 'fire'
}

export default function MarioGame({
  levelIndex,
  onStatsChange,
  onLevelSelect,
  volume,
  muted,
  gameSpeed,
  playerSkin,
}: MarioGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Game Screen state
  const [screen, setScreen] = useState<'start' | 'level_select' | 'playing' | 'game_over' | 'victory_all'>('start');
  const [gameState, setGameState] = useState<{
    mario: Mario;
    enemies: Enemy[];
    powerUps: PowerUp[];
    fireballs: Fireball[];
    blockEvents: BlockEvent[];
    particles: Particle[];
    grid: string[];
  } | null>(null);

  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(3);

  // Keep track of keys in a ref to avoid React state lag in the game loop
  const keysRef = useRef<Keys>({
    left: false,
    right: false,
    jump: false,
    run: false,
    shoot: false,
  });

  // Track shoot cooldowns
  const canShootRef = useRef<boolean>(true);

  // Sync audio settings
  useEffect(() => {
    gameAudio.setVolume(volume);
    gameAudio.setMuted(muted);
  }, [volume, muted]);

  // Handle Level Loading
  const loadLevel = (idx: number, preserveStats: boolean = false) => {
    const levelData = LEVELS[idx];
    if (!levelData) return;

    // Parse the grid and spawn enemies
    const parsedGrid: string[] = [];
    const spawnedEnemies: Enemy[] = [];

    levelData.grid.forEach((row, ty) => {
      let parsedRow = '';
      for (let tx = 0; tx < row.length; tx++) {
        const char = row[tx];
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;

        if (char === 'E') {
          // Goomba spawn
          spawnedEnemies.push(spawnEnemy('goomba', px, py));
          parsedRow += ' ';
        } else if (char === 'K') {
          // Koopa spawn
          spawnedEnemies.push(spawnEnemy('koopa', px, py));
          parsedRow += ' ';
        } else {
          parsedRow += char;
        }
      }
      parsedGrid.push(parsedRow);
    });

    const initialMario = createMario(
      levelData.id,
      preserveStats ? lives : 3,
      preserveStats ? score : 0,
      preserveStats ? coins : 0
    );

    setGameState({
      mario: initialMario,
      enemies: spawnedEnemies,
      powerUps: [],
      fireballs: [],
      blockEvents: [],
      particles: [],
      grid: parsedGrid,
    });

    if (preserveStats) {
      onStatsChange({
        score,
        coins,
        lives,
        level: levelData.id,
      });
    } else {
      setScore(0);
      setCoins(0);
      setLives(3);
      onStatsChange({
        score: 0,
        coins: 0,
        lives: 3,
        level: levelData.id,
      });
    }

    setScreen('playing');
    gameAudio.stopBgm();
    gameAudio.startBgm();
  };

  // Keyboard Event Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const keys = keysRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.jump = true;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.run = true;
      
      // Fireball shooting (one shot per press)
      if ((e.code === 'KeyX' || e.code === 'KeyF') && canShootRef.current) {
        keys.shoot = true;
        canShootRef.current = false;
        if (gameState && gameState.mario.state === 'fire' && gameState.fireballs.length < 2) {
          const m = gameState.mario;
          const dir = m.facing === 'left' ? -1 : 1;
          const fx = m.x + (dir === 1 ? m.width : -10);
          const fy = m.y + m.height / 2 - 5;
          gameState.fireballs.push(spawnFireball(fx, fy, dir));
          gameAudio.playFireball();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const keys = keysRef.current;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') keys.jump = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.run = false;
      if (e.code === 'KeyX' || e.code === 'KeyF') {
        keys.shoot = false;
        canShootRef.current = true;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  // Main Game Loop Effect
  useEffect(() => {
    if (screen !== 'playing' || !gameState) return;

    let lastTime = performance.now();
    let animationFrameId: number;
    let tickCount = 0;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = (time: number) => {
      // Calculate delta time
      const dt = ((time - lastTime) / 1000) * gameSpeed;
      lastTime = time;
      tickCount++;

      // 1. UPDATE PHYSICS & ENTITIES
      updateGame(gameState, keysRef.current, dt);

      // Keep stats synced in local states & parent dashboard
      if (gameState.mario.score !== score) {
        setScore(gameState.mario.score);
      }
      if (gameState.mario.coins !== coins) {
        setCoins(gameState.mario.coins);
      }
      if (gameState.mario.lives !== lives) {
        setLives(gameState.mario.lives);
      }

      onStatsChange({
        score: gameState.mario.score,
        coins: gameState.mario.coins,
        lives: gameState.mario.lives,
        level: LEVELS[levelIndex].id,
      });

      // 2. CHECK VICTORY / DEATH STATES
      if (gameState.mario.state === 'dead' && gameState.mario.y > CANVAS_HEIGHT + 100) {
        // Respawn or Game Over
        if (gameState.mario.lives > 0) {
          loadLevel(levelIndex, true);
        } else {
          setScreen('game_over');
          gameAudio.playGameOver();
        }
        return;
      }

      // Check flagpole / victory trigger
      if (!gameState.mario.isWinning) {
        const mario = gameState.mario;
        const startX = toTileCoord(mario.x);
        const endX = toTileCoord(mario.x + mario.width);
        const startY = toTileCoord(mario.y);
        const endY = toTileCoord(mario.y + mario.height);

        for (let ty = startY; ty <= endY; ty++) {
          for (let tx = startX; tx <= endX; tx++) {
            const tile = getTileAt(gameState.grid, tx, ty);
            if (tile === 'H' || tile === 'F' || tile === 'D') {
              // Trigger Victory!
              mario.isWinning = true;
              mario.victoryTimer = 0;
              gameAudio.playVictory();
              // Spawn victory text particle
              gameState.particles.push(
                createParticle('score_text', mario.x, mario.y - 20, {
                  vx: 0,
                  vy: -40,
                  text: 'STAGE CLEAR!',
                  color: '#10b981',
                  maxLife: 2.0,
                })
              );
            }
          }
        }
      }

      // Check level transition after victory walk
      if (gameState.mario.isWinning && gameState.mario.victoryTimer > 2.2) {
        // Go to next level
        if (levelIndex + 1 < LEVELS.length) {
          onLevelSelect(levelIndex + 1);
        } else {
          setScreen('victory_all');
        }
        return;
      }

      // 3. CAMERA SCROLLING
      const levelWidth = gameState.grid[0].length * TILE_SIZE;
      let cameraX = gameState.mario.x - CANVAS_WIDTH / 2;
      cameraX = Math.max(0, Math.min(levelWidth - CANVAS_WIDTH, cameraX));

      // 4. RENDER GRAPHICS
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Render Parallax Background
      drawBackground(ctx, LEVELS[levelIndex].theme, cameraX, tickCount);

      // Render Tilemap
      drawTiles(ctx, gameState.grid, gameState.blockEvents, cameraX, LEVELS[levelIndex].theme);

      // Render Power-ups
      gameState.powerUps.forEach((p) => drawPowerUp(ctx, p, cameraX, tickCount));

      // Render Enemies
      gameState.enemies.forEach((e) => drawEnemy(ctx, e, cameraX, tickCount));

      // Render Fireballs
      gameState.fireballs.forEach((f) => drawFireball(ctx, f, cameraX));

      // Render Particles
      gameState.particles.forEach((p) => drawParticle(ctx, p, cameraX));

      // Render Mario
      drawMario(ctx, gameState.mario, cameraX, tickCount, playerSkin);

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [screen, gameState, levelIndex, gameSpeed, playerSkin]);

  // Clean BGM on unmount
  useEffect(() => {
    return () => {
      gameAudio.stopBgm();
    };
  }, []);

  // RENDER SEVERAL VECTOR ASSETS FOR THE RETRO-NEON STYLE

  // Draw procedural background based on theme
  const drawBackground = (ctx: CanvasRenderingContext2D, theme: string, cameraX: number, tick: number) => {
    const time = tick * 0.002;
    if (theme === 'overworld') {
      // Sky blue gradient
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, '#7dd3fc');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw clouds with parallax
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      const cloudLayer1 = -(cameraX * 0.15) % (CANVAS_WIDTH + 200);
      const cloudLayer2 = -(cameraX * 0.3) % (CANVAS_WIDTH + 300);

      // Layer 1 clouds (distant)
      for (let i = 0; i < 3; i++) {
        const cx = cloudLayer1 + i * 350;
        drawCloud(ctx, cx, 80 + Math.sin(time + i) * 10, 50);
      }
      // Layer 2 clouds (closer)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let i = 0; i < 2; i++) {
        const cx = cloudLayer2 + i * 550;
        drawCloud(ctx, cx, 140 + Math.cos(time - i) * 15, 75);
      }

      // Distant rolling hills (parallax)
      ctx.fillStyle = '#86efac'; // soft green
      ctx.beginPath();
      let hillOffset1 = -(cameraX * 0.25);
      for (let x = 0; x <= CANVAS_WIDTH; x += 10) {
        const hillY = 380 + Math.sin((x + hillOffset1) * 0.005) * 35;
        if (x === 0) ctx.moveTo(x, hillY);
        else ctx.lineTo(x, hillY);
      }
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.lineTo(0, CANVAS_HEIGHT);
      ctx.fill();

      ctx.fillStyle = '#4ade80'; // closer darker green
      ctx.beginPath();
      let hillOffset2 = -(cameraX * 0.5);
      for (let x = 0; x <= CANVAS_WIDTH; x += 10) {
        const hillY = 410 + Math.sin((x + hillOffset2) * 0.008) * 20;
        if (x === 0) ctx.moveTo(x, hillY);
        else ctx.lineTo(x, hillY);
      }
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.lineTo(0, CANVAS_HEIGHT);
      ctx.fill();

    } else if (theme === 'underground') {
      // Dark slate/indigo gradient
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e293b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Rocks in background (parallax)
      ctx.fillStyle = '#334155';
      const rockOffset = -(cameraX * 0.4) % 160;
      for (let x = rockOffset - 64; x < CANVAS_WIDTH + 64; x += 160) {
        ctx.beginPath();
        ctx.moveTo(x, 400);
        ctx.lineTo(x + 40, 280);
        ctx.lineTo(x + 80, 250);
        ctx.lineTo(x + 120, 320);
        ctx.lineTo(x + 160, 400);
        ctx.closePath();
        ctx.fill();
      }
    } else if (theme === 'sky') {
      // Deep midnight space gradient
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(1, '#111827');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw shiny stars (parallax)
      ctx.fillStyle = '#ffffff';
      const starOffset = -(cameraX * 0.1);
      for (let i = 0; i < 40; i++) {
        const sx = ((i * 123 + starOffset) % (CANVAS_WIDTH + 100)) - 50;
        const sy = (i * 97) % 300;
        const size = ((i % 3) + 1) * 0.6;
        const pulse = Math.abs(Math.sin(tick * 0.05 + i)) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
        ctx.fillRect(sx, sy, size, size);
      }

      // Distant clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      const cloudLayer1 = -(cameraX * 0.2) % (CANVAS_WIDTH + 200);
      for (let i = 0; i < 3; i++) {
        const cx = cloudLayer1 + i * 350;
        drawCloud(ctx, cx, 180 + Math.sin(time + i) * 10, 60);
      }
    } else if (theme === 'castle') {
      // Dark red/orange magma cavern
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, '#1a0505');
      grad.addColorStop(1, '#2d0606');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Pillars in the background (parallax)
      ctx.fillStyle = '#1e0808';
      const colOffset = -(cameraX * 0.3) % 180;
      for (let x = colOffset - 40; x < CANVAS_WIDTH + 40; x += 180) {
        ctx.fillRect(x, 0, 30, CANVAS_HEIGHT);
        // Pillar brick lines
        ctx.strokeStyle = '#2d1010';
        ctx.lineWidth = 2;
        for (let y = 20; y < CANVAS_HEIGHT; y += 40) {
          ctx.strokeRect(x, y, 30, 20);
        }
      }
    }
  };

  // Helper to draw cloud shapes
  const drawCloud = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.arc(x + r * 0.6, y - r * 0.3, r * 0.8, 0, Math.PI * 2);
    ctx.arc(x - r * 0.6, y - r * 0.3, r * 0.8, 0, Math.PI * 2);
    ctx.arc(x + r * 1.1, y, r * 0.7, 0, Math.PI * 2);
    ctx.arc(x - r * 1.1, y, r * 0.7, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  };

  // Draw tile map grid
  const drawTiles = (
    ctx: CanvasRenderingContext2D,
    grid: string[],
    blockEvents: BlockEvent[],
    cameraX: number,
    theme: string
  ) => {
    const startX = Math.max(0, Math.floor(cameraX / TILE_SIZE));
    const endX = Math.min(grid[0].length - 1, Math.floor((cameraX + CANVAS_WIDTH) / TILE_SIZE) + 1);

    for (let ty = 0; ty < grid.length; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const char = getTileAt(grid, tx, ty);
        if (char === ' ') continue;

        let py = ty * TILE_SIZE;
        const px = tx * TILE_SIZE - cameraX;

        // Apply bouncing block offset if active
        const bEvent = blockEvents.find(e => e.tileX === tx && e.tileY === ty);
        if (bEvent) {
          py += bEvent.offsetY;
        }

        // Render based on tile character
        switch (char) {
          case 'g': // Ground
            drawGroundTile(ctx, px, py, theme);
            break;
          case 'd': // Indestructible Block
            drawIndestructibleTile(ctx, px, py, theme);
            break;
          case 'b': // Brick Block
            drawBrickTile(ctx, px, py, theme);
            break;
          case '?': // Mystery block
            drawMysteryTile(ctx, px, py, true, tickRef.current);
            break;
          case 'm': // Mystery Mushroom block (looks like mystery block)
          case 'f': // Mystery Flower block
            drawMysteryTile(ctx, px, py, true, tickRef.current);
            break;
          case 'c': // Floating Coin
            drawCoinTile(ctx, px, py, tickRef.current);
            break;
          case '[': // Pipe Top Left
            drawPipeTile(ctx, px, py, 'top-left');
            break;
          case ']': // Pipe Top Right
            drawPipeTile(ctx, px, py, 'top-right');
            break;
          case '|': // Pipe Body Left
            drawPipeTile(ctx, px, py, 'body-left');
            break;
          case '\\': // Pipe Body Right
            drawPipeTile(ctx, px, py, 'body-right');
            break;
          case 'H': // Flagpole
            drawFlagpole(ctx, px, py);
            break;
          case 'F': // Flag
            drawFlag(ctx, px, py);
            break;
          case 'C': // Castle Block
            drawCastleBlock(ctx, px, py);
            break;
          case 'D': // Castle Door
            drawCastleDoor(ctx, px, py);
            break;
          case 'x': // Spikes
            drawSpikes(ctx, px, py);
            break;
          case 'l': // Lava
            drawLava(ctx, px, py, tickRef.current);
            break;
        }
      }
    }
  };

  // TICK REFERENCE FOR ANIMATION SYNC
  const tickRef = useRef(0);
  useEffect(() => {
    const interval = setInterval(() => {
      tickRef.current++;
    }, 16);
    return () => clearInterval(interval);
  }, []);

  // TILE RENDER FUNCTIONS

  const drawGroundTile = (ctx: CanvasRenderingContext2D, x: number, y: number, theme: string) => {
    ctx.lineWidth = 1;
    if (theme === 'overworld') {
      // Grass top, soil body
      ctx.fillStyle = '#854d0e'; // dark brown
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      
      ctx.fillStyle = '#22c55e'; // green grass
      ctx.fillRect(x, y, TILE_SIZE, 8);

      // Grass border highlight
      ctx.fillStyle = '#15803d'; // darker green
      ctx.fillRect(x, y + 6, TILE_SIZE, 2);

      // Soil texture details
      ctx.fillStyle = '#713f12';
      ctx.fillRect(x + 4, y + 14, 6, 6);
      ctx.fillRect(x + 18, y + 22, 6, 6);
    } else if (theme === 'underground') {
      // Indigo stone ground
      ctx.fillStyle = '#1e1b4b'; // dark indigo
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#312e81';
      ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      ctx.fillStyle = '#312e81';
      ctx.fillRect(x + 6, y + 6, TILE_SIZE - 12, TILE_SIZE - 12);
    } else if (theme === 'sky') {
      // Soft clouds ground
      ctx.fillStyle = '#f8fafc'; // cloud white
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#e2e8f0'; // shaded cloud
      ctx.fillRect(x, y + TILE_SIZE - 10, TILE_SIZE, 10);
      ctx.strokeStyle = '#94a3b8';
      ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
    } else if (theme === 'castle') {
      // Red castle ground blocks
      ctx.fillStyle = '#18181b'; // dark zinc
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#3f3f46';
      ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
      
      // Neon brick highlight
      ctx.fillStyle = '#991b1b'; // dark red
      ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
    }
  };

  const drawIndestructibleTile = (ctx: CanvasRenderingContext2D, x: number, y: number, theme: string) => {
    ctx.fillStyle = '#64748b'; // slate grey
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    
    // Borders
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    // Inner details (screws/rivets)
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 4, y + 4, 4, 4);
    ctx.fillRect(x + TILE_SIZE - 8, y + 4, 4, 4);
    ctx.fillRect(x + 4, y + TILE_SIZE - 8, 4, 4);
    ctx.fillRect(x + TILE_SIZE - 8, y + TILE_SIZE - 8, 4, 4);
  };

  const drawBrickTile = (ctx: CanvasRenderingContext2D, x: number, y: number, theme: string) => {
    ctx.fillStyle = theme === 'underground' ? '#311042' : '#b45309'; // reddish brown
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Brick mortar lines
    ctx.strokeStyle = theme === 'underground' ? '#180026' : '#78350f';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);

    // Horizontal split lines
    ctx.beginPath();
    ctx.moveTo(x, y + 16);
    ctx.lineTo(x + TILE_SIZE, y + 16);
    
    // Vertical joints
    ctx.moveTo(x + 16, y);
    ctx.lineTo(x + 16, y + 16);
    ctx.moveTo(x + 8, y + 16);
    ctx.lineTo(x + 8, y + 32);
    ctx.moveTo(x + 24, y + 16);
    ctx.lineTo(x + 24, y + 32);
    
    ctx.stroke();
  };

  const drawMysteryTile = (ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean, tick: number) => {
    if (active) {
      // Glow pulse
      const pulse = Math.abs(Math.sin(tick * 0.1));
      
      const grad = ctx.createRadialGradient(x + 16, y + 16, 2, x + 16, y + 16, 24);
      grad.addColorStop(0, '#fef08a'); // gold center
      grad.addColorStop(1, '#ca8a04'); // orange outer
      
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

      // Question mark "?" text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.fillText('?', x + 16, y + 16);
      ctx.shadowBlur = 0; // reset
    } else {
      // Spent mystery block looks like plain stone block
      drawIndestructibleTile(ctx, x, y, 'overworld');
    }
  };

  const drawCoinTile = (ctx: CanvasRenderingContext2D, x: number, y: number, tick: number) => {
    const scale = Math.abs(Math.sin(tick * 0.12));
    ctx.save();
    ctx.translate(x + 16, y + 16);
    ctx.scale(scale, 1);
    
    // Draw gold coin
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    
    // Inner loop
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    
    ctx.restore();
  };

  const drawPipeTile = (ctx: CanvasRenderingContext2D, x: number, y: number, part: string) => {
    // Linear reflection gradient
    const grad = ctx.createLinearGradient(x, 0, x + TILE_SIZE, 0);
    grad.addColorStop(0, '#15803d');
    grad.addColorStop(0.3, '#4ade80'); // highlight
    grad.addColorStop(0.7, '#166534');
    grad.addColorStop(1, '#14532d');

    ctx.fillStyle = grad;

    if (part === 'top-left') {
      // Left side of the pipe lip (pipe is 2 tiles wide, i.e., 64px width)
      // The pipe lip is slightly wider than the pipe body
      ctx.fillRect(x - 4, y, TILE_SIZE + 4, TILE_SIZE);
      ctx.strokeStyle = '#14532d';
      ctx.strokeRect(x - 4, y, TILE_SIZE + 4, TILE_SIZE);
    } else if (part === 'top-right') {
      ctx.fillRect(x, y, TILE_SIZE + 4, TILE_SIZE);
      ctx.strokeStyle = '#14532d';
      ctx.strokeRect(x, y, TILE_SIZE + 4, TILE_SIZE);
    } else if (part === 'body-left') {
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#14532d';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + TILE_SIZE);
      ctx.stroke();
    } else if (part === 'body-right') {
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = '#14532d';
      ctx.beginPath();
      ctx.moveTo(x + TILE_SIZE, y);
      ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE);
      ctx.stroke();
    }
  };

  const drawFlagpole = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    // Flag pole is centered in the tile
    ctx.fillStyle = '#94a3b8'; // metal grey
    ctx.fillRect(x + 14, y, 4, TILE_SIZE);
    
    // Joint screws
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 13, y + 4, 6, 2);
    ctx.fillRect(x + 13, y + 16, 6, 2);

    // Ball on top (check if this is the top of flagpole)
    // We can assume the top block has flagpole above air. Let's just draw the ball if flagpole is not continuous.
  };

  const drawFlag = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    // Draw green/white flag on pole
    ctx.fillStyle = '#22c55e'; // green flag
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 4);
    ctx.lineTo(x + 40, y + 12);
    ctx.lineTo(x + 16, y + 20);
    ctx.closePath();
    ctx.fill();

    // Flag logo (white skull or star)
    ctx.beginPath();
    ctx.arc(x + 22, y + 12, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  };

  const drawCastleBlock = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.fillStyle = '#52525b'; // stone grey
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);

    // Embattlements top shadow
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
  };

  const drawCastleDoor = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    // Door arch
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(x + 16, y + 16, 12, Math.PI, 0);
    ctx.lineTo(x + 28, y + TILE_SIZE);
    ctx.lineTo(x + 4, y + TILE_SIZE);
    ctx.closePath();
    ctx.fill();

    // Golden light outline inside
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  const drawSpikes = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.fillStyle = '#94a3b8'; // steel
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 8, y + TILE_SIZE);
      ctx.lineTo(x + i * 8 + 4, y + 8);
      ctx.lineTo(x + i * 8 + 8, y + TILE_SIZE);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Red tip
      ctx.beginPath();
      ctx.moveTo(x + i * 8 + 2, y + 12);
      ctx.lineTo(x + i * 8 + 4, y + 8);
      ctx.lineTo(x + i * 8 + 6, y + 12);
      ctx.closePath();
      ctx.fillStyle = '#ef4444';
      ctx.fill();
      ctx.fillStyle = '#94a3b8'; // restore
    }
  };

  const drawLava = (ctx: CanvasRenderingContext2D, x: number, y: number, tick: number) => {
    // Wavy lava top
    ctx.fillStyle = '#ea580c'; // orange
    ctx.fillRect(x, y + 8, TILE_SIZE, TILE_SIZE - 8);

    // Glowing wave tops
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    for (let dx = 0; dx <= TILE_SIZE; dx += 8) {
      const dy = y + 8 + Math.sin(tick * 0.1 + (x + dx) * 0.15) * 4;
      if (dx === 0) ctx.moveTo(x + dx, dy);
      else ctx.lineTo(x + dx, dy);
    }
    ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE);
    ctx.lineTo(x, y + TILE_SIZE);
    ctx.closePath();
    ctx.fill();

    // Floating bubble sparkles
    ctx.fillStyle = '#fef08a'; // yellow
    const bubbleX = (x * 123 + tick) % TILE_SIZE;
    const bubbleY = y + 12 + ((x * 47) % (TILE_SIZE - 16));
    ctx.beginPath();
    ctx.arc(x + bubbleX, bubbleY, 2, 0, Math.PI * 2);
    ctx.fill();
  };

  // ENTITY DRAW FUNCTIONS

  const drawMario = (
    ctx: CanvasRenderingContext2D,
    mario: Mario,
    cameraX: number,
    tick: number,
    skin: string
  ) => {
    // Flashing effect for invulnerable Mario
    if (mario.invulnerableTimer > 0 && Math.floor(tick / 4) % 2 === 0) {
      return;
    }

    const rx = mario.x - cameraX;
    const ry = mario.y;

    // Draw bounding box (debug / alignment)
    // ctx.strokeStyle = 'red';
    // ctx.strokeRect(rx, ry, mario.width, mario.height);

    ctx.save();

    // Flip horizontally depending on facing direction
    if (mario.facing === 'left') {
      ctx.translate(rx + mario.width / 2, ry + mario.height / 2);
      ctx.scale(-1, 1);
      ctx.translate(-(rx + mario.width / 2), -(ry + mario.height / 2));
    }

    // Set colors based on Mario's state and skin setting
    let hatColor = '#ef4444'; // classic red
    let overallColor = '#2563eb'; // blue overalls
    let shirtColor = '#ef4444'; // red shirt

    if (mario.state === 'fire' || skin === 'fire') {
      hatColor = '#ffffff'; // white
      shirtColor = '#ffffff'; // white
      overallColor = '#dc2626'; // red overalls
    } else if (skin === 'neon') {
      hatColor = '#f43f5e'; // hot pink neon
      shirtColor = '#10b981'; // emerald neon
      overallColor = '#06b6d4'; // cyan overalls
    }

    if (mario.state === 'dead') {
      // Render upside down dead Mario
      ctx.translate(rx + mario.width / 2, ry + mario.height / 2);
      ctx.rotate(Math.PI);
      ctx.translate(-(rx + mario.width / 2), -(ry + mario.height / 2));
    }

    // Draw Mario vector shapes
    const mw = mario.width;
    const mh = mario.height;
    
    // Head / Face
    ctx.fillStyle = '#fed7aa'; // skin tone
    ctx.beginPath();
    ctx.arc(rx + mw / 2, ry + mh * 0.28, mh * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#000000';
    if (mario.state === 'dead') {
      // X eyes
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // Left eye X
      ctx.moveTo(rx + mw * 0.35, ry + mh * 0.24);
      ctx.lineTo(rx + mw * 0.45, ry + mh * 0.32);
      ctx.moveTo(rx + mw * 0.45, ry + mh * 0.24);
      ctx.lineTo(rx + mw * 0.35, ry + mh * 0.32);
      // Right eye X
      ctx.moveTo(rx + mw * 0.55, ry + mh * 0.24);
      ctx.lineTo(rx + mw * 0.65, ry + mh * 0.32);
      ctx.moveTo(rx + mw * 0.65, ry + mh * 0.24);
      ctx.lineTo(rx + mw * 0.55, ry + mh * 0.32);
      ctx.stroke();
    } else {
      ctx.fillRect(rx + mw * 0.62, ry + mh * 0.22, 2.5, 4);
    }

    // Nose
    if (mario.state !== 'dead') {
      ctx.fillStyle = '#fdba74';
      ctx.beginPath();
      ctx.arc(rx + mw * 0.72, ry + mh * 0.28, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cap / Hat
    ctx.fillStyle = hatColor;
    ctx.beginPath();
    ctx.arc(rx + mw / 2, ry + mh * 0.16, mh * 0.16, Math.PI, 0); // Cap dome
    ctx.lineTo(rx + mw * 0.9, ry + mh * 0.18); // Visor
    ctx.lineTo(rx + mw * 0.2, ry + mh * 0.18);
    ctx.closePath();
    ctx.fill();

    // Mustache
    if (mario.state !== 'dead') {
      ctx.fillStyle = '#78350f'; // brown mustache
      ctx.fillRect(rx + mw * 0.55, ry + mh * 0.32, 6, 2.5);
    }

    // Hair/Ears
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(rx + mw * 0.25, ry + mh * 0.3, 3, 0, Math.PI * 2); // hair side
    ctx.fill();

    // Body (Shirt & Overalls)
    // Overalls body shape
    ctx.fillStyle = overallColor;
    ctx.fillRect(rx + mw * 0.2, ry + mh * 0.44, mw * 0.6, mh * 0.38);

    // Overalls straps
    ctx.fillRect(rx + mw * 0.3, ry + mh * 0.38, 2.5, mh * 0.1);
    ctx.fillRect(rx + mw * 0.55, ry + mh * 0.38, 2.5, mh * 0.1);

    // Shirt sleeves/neck
    ctx.fillStyle = shirtColor;
    ctx.fillRect(rx + mw * 0.1, ry + mh * 0.44, mw * 0.1, mh * 0.25); // Left arm
    ctx.fillRect(rx + mw * 0.8, ry + mh * 0.44, mw * 0.1, mh * 0.25); // Right arm
    ctx.fillRect(rx + mw * 0.3, ry + mh * 0.38, mw * 0.4, mh * 0.08);

    // Hands
    ctx.fillStyle = '#fed7aa'; // skin tone
    ctx.beginPath();
    ctx.arc(rx + mw * 0.12, ry + mh * 0.7, 3, 0, Math.PI * 2);
    ctx.arc(rx + mw * 0.88, ry + mh * 0.7, 3, 0, Math.PI * 2);
    ctx.fill();

    // Feet / Shoes
    ctx.fillStyle = '#78350f'; // brown shoes
    const walkSwing = (mario.vx !== 0 && mario.onGround) ? Math.sin(tick * 0.25) * 4 : 0;
    
    // Left shoe
    ctx.fillRect(rx + mw * 0.15, ry + mh * 0.82 + walkSwing, mw * 0.3, mh * 0.18);
    // Right shoe
    ctx.fillRect(rx + mw * 0.55, ry + mh * 0.82 - walkSwing, mw * 0.3, mh * 0.18);

    ctx.restore();
  };

  const drawEnemy = (ctx: CanvasRenderingContext2D, enemy: Enemy, cameraX: number, tick: number) => {
    const rx = enemy.x - cameraX;
    const ry = enemy.y;

    if (enemy.type === 'goomba') {
      if (enemy.state === 'squished') {
        // Squished flat goomba
        ctx.fillStyle = '#9a3412'; // dark orange-brown
        ctx.fillRect(rx, ry + 16, enemy.width, 8);
        ctx.fillStyle = '#fdbb74'; // tan eyes line
        ctx.fillRect(rx + 4, ry + 16, enemy.width - 8, 2);
        return;
      }

      ctx.save();
      // Walking goomba wobbles feet
      const walkTick = Math.floor(tick / 8) % 2;

      // Cap / Dome
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.arc(rx + 12, ry + 10, 10, Math.PI, 0); // Cap dome
      ctx.lineTo(rx + 24, ry + 14); // Lip right
      ctx.lineTo(rx, ry + 14); // Lip left
      ctx.closePath();
      ctx.fill();

      // Stem / Face
      ctx.fillStyle = '#fed7aa'; // tan skin
      ctx.fillRect(rx + 5, ry + 13, 14, 8);

      // Angry Eyes / Eyebrows
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // Left brow
      ctx.moveTo(rx + 6, ry + 14);
      ctx.lineTo(rx + 11, ry + 17);
      // Right brow
      ctx.moveTo(rx + 18, ry + 14);
      ctx.lineTo(rx + 13, ry + 17);
      ctx.stroke();

      ctx.fillStyle = '#000000';
      ctx.fillRect(rx + 8, ry + 17, 1.5, 3);
      ctx.fillRect(rx + 14, ry + 17, 1.5, 3);

      // Black Shoes
      ctx.fillStyle = '#1e293b';
      if (walkTick === 0) {
        ctx.fillRect(rx + 2, ry + 20, 7, 4); // Left foot down
        ctx.fillRect(rx + 15, ry + 18, 7, 4); // Right foot raised
      } else {
        ctx.fillRect(rx + 2, ry + 18, 7, 4);
        ctx.fillRect(rx + 15, ry + 20, 7, 4);
      }

      ctx.restore();

    } else if (enemy.type === 'koopa') {
      ctx.save();

      if (enemy.facing === 'right') {
        ctx.translate(rx + enemy.width / 2, ry + enemy.height / 2);
        ctx.scale(-1, 1);
        ctx.translate(-(rx + enemy.width / 2), -(ry + enemy.height / 2));
      }

      if (enemy.state === 'walking') {
        // Yellow head
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(rx + 18, ry + 10, 6, 0, Math.PI * 2);
        ctx.fill();
        // Nose/Beak
        ctx.beginPath();
        ctx.arc(rx + 21, ry + 12, 3, 0, Math.PI * 2);
        ctx.fill();
        // Eye
        ctx.fillStyle = '#000000';
        ctx.fillRect(rx + 18, ry + 7, 1.5, 3);

        // Yellow neck
        ctx.fillStyle = '#facc15';
        ctx.fillRect(rx + 13, ry + 12, 4, 8);

        // Green Shell
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(rx + 10, ry + 22, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Feet wiggling
        const walkSwing = Math.sin(tick * 0.25) * 4;
        ctx.fillStyle = '#facc15'; // yellow feet
        ctx.fillRect(rx + 4, ry + 28 + walkSwing, 5, 4);
        ctx.fillRect(rx + 11, ry + 28 - walkSwing, 5, 4);

      } else {
        // Tucked Shell state (shell_static or shell_moving)
        const spinAngle = enemy.state === 'shell_moving' ? tick * 0.15 : 0;
        
        ctx.translate(rx + 12, ry + 12);
        ctx.rotate(spinAngle);

        ctx.fillStyle = '#22c55e'; // green shell
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        
        // Shell rim details
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  };

  const drawPowerUp = (ctx: CanvasRenderingContext2D, pUp: PowerUp, cameraX: number, tick: number) => {
    const rx = pUp.x - cameraX;
    const ry = pUp.y;

    if (pUp.type === 'mushroom') {
      // Red cap with white spots
      ctx.fillStyle = '#ef4444'; // red cap
      ctx.beginPath();
      ctx.arc(rx + 12, ry + 10, 10, Math.PI, 0);
      ctx.lineTo(rx + 22, ry + 14);
      ctx.lineTo(rx + 2, ry + 14);
      ctx.closePath();
      ctx.fill();

      // White spots
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rx + 12, ry + 6, 3, 0, Math.PI * 2); // Center spot
      ctx.arc(rx + 6, ry + 11, 2, 0, Math.PI * 2); // Left spot
      ctx.arc(rx + 18, ry + 11, 2, 0, Math.PI * 2); // Right spot
      ctx.fill();

      // Stem / body
      ctx.fillStyle = '#fed7aa'; // tan
      ctx.fillRect(rx + 6, ry + 14, 12, 10);
      
      // Eyes on stem
      ctx.fillStyle = '#000000';
      ctx.fillRect(rx + 9, ry + 16, 1.5, 3);
      ctx.fillRect(rx + 13, ry + 16, 1.5, 3);

    } else if (pUp.type === 'flower') {
      // Fire Flower flashing colors
      const flashTick = Math.floor(tick / 5) % 4;
      const petals = ['#f43f5e', '#fbbf24', '#38bdf8', '#a855f7']; // multi-colored petals
      
      // Petals
      ctx.fillStyle = petals[flashTick];
      ctx.beginPath();
      ctx.arc(rx + 12, ry + 10, 9, 0, Math.PI * 2);
      ctx.fill();

      // Inner face
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(rx + 12, ry + 10, 6, 0, Math.PI * 2);
      ctx.fill();

      // Black eyes
      ctx.fillStyle = '#000000';
      ctx.fillRect(rx + 10, ry + 8, 1, 3);
      ctx.fillRect(rx + 13, ry + 8, 1, 3);

      // Green stem / leaves
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(rx + 11, ry + 18, 2, 6);
      ctx.beginPath();
      ctx.arc(rx + 8, ry + 20, 3, 0, Math.PI * 2);
      ctx.arc(rx + 16, ry + 20, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const drawFireball = (ctx: CanvasRenderingContext2D, ball: Fireball, cameraX: number) => {
    const rx = ball.x - cameraX;
    const ry = ball.y;

    // Glowing fire gradient
    const grad = ctx.createRadialGradient(rx + 5, ry + 5, 1, rx + 5, ry + 5, 5);
    grad.addColorStop(0, '#fef08a'); // yellow center
    grad.addColorStop(0.5, '#f97316'); // orange outer
    grad.addColorStop(1, '#ef4444'); // red ring
    
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rx + 5, ry + 5, 5, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawParticle = (ctx: CanvasRenderingContext2D, part: Particle, cameraX: number) => {
    const rx = part.x - cameraX;
    const ry = part.y;
    const opacity = part.life / part.maxLife;

    ctx.save();
    ctx.globalAlpha = opacity;

    if (part.type === 'brick_shard') {
      ctx.translate(rx, ry);
      if (part.angle !== undefined) {
        ctx.rotate(part.angle);
      }
      ctx.fillStyle = part.color ?? '#b45309';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1;
      ctx.strokeRect(-4, -4, 8, 8);

    } else if (part.type === 'coin_sparkle') {
      // Rising golden coin star
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();

    } else if (part.type === 'score_text') {
      ctx.fillStyle = part.color ?? '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 3;
      ctx.textAlign = 'center';
      ctx.fillText(part.text ?? '', rx, ry);

    } else if (part.type === 'smoke_puff') {
      ctx.fillStyle = '#cbd5e1'; // grey slate light
      ctx.beginPath();
      ctx.arc(rx, ry, 4 * (2 - opacity), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  return (
    <div className="relative w-full max-w-[768px] mx-auto bg-black rounded-xl overflow-hidden border border-zinc-800 shadow-2xl">
      {/* CANVAS ELEMENT */}
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="block bg-zinc-950 select-none cursor-pointer"
        onClick={() => {
          gameAudio.resume();
          if (screen === 'start') {
            setScreen('level_select');
          }
        }}
      />

      {/* OVERLAY: START SCREEN */}
      {screen === 'start' && (
        <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center text-center p-6 backdrop-blur-sm animate-fade-in">
          <div className="mb-2 text-red-500 font-extrabold tracking-widest text-lg drop-shadow-md">
            NEON RETRO GAME ENGINE
          </div>
          <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-red-500 via-yellow-400 to-green-500 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(239,68,68,0.3)] mb-6 tracking-tight">
            SUPER BROWSER MARIO
          </h1>
          <p className="text-zinc-400 text-sm max-w-md mb-8 leading-relaxed">
            Experience 15 handcrafted levels of platforming action directly in your browser. Built with procedural canvas rendering, custom AABB physics, and synth chip sound.
          </p>
          <button
            onClick={() => {
              gameAudio.resume();
              setScreen('level_select');
            }}
            className="px-8 py-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold rounded-xl transition duration-300 transform hover:scale-105 shadow-[0_4px_20px_rgba(239,68,68,0.4)] flex items-center gap-2 text-lg"
          >
            START ADVENTURE
          </button>
        </div>
      )}

      {/* OVERLAY: LEVEL SELECT SCREEN */}
      {screen === 'level_select' && (
        <div className="absolute inset-0 bg-zinc-950/95 overflow-y-auto p-8 flex flex-col animate-fade-in">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-black text-white tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-yellow-400 rounded-full animate-ping" />
              SELECT WORLD LEVEL
            </h2>
            <button
              onClick={() => setScreen('start')}
              className="px-4 py-2 bg-zinc-800 text-zinc-300 font-semibold text-xs rounded-lg hover:bg-zinc-700 transition"
            >
              BACK TO START
            </button>
          </div>
          
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-4 my-auto">
            {LEVELS.map((level, idx) => {
              const difficultyColors = {
                Easy: 'border-green-500/30 text-green-400 bg-green-500/5 hover:bg-green-500/10',
                Medium: 'border-yellow-500/30 text-yellow-400 bg-yellow-500/5 hover:bg-yellow-500/10',
                Hard: 'border-red-500/30 text-red-400 bg-red-500/5 hover:bg-red-500/10',
                Expert: 'border-purple-500/30 text-purple-400 bg-purple-500/5 hover:bg-purple-500/10',
              };
              
              return (
                <button
                  key={level.id}
                  onClick={() => loadLevel(idx, false)}
                  className={`flex flex-col items-center justify-center p-4 border rounded-xl transition-all duration-300 hover:scale-105 shadow-lg ${difficultyColors[level.difficulty]}`}
                >
                  <div className="text-2xl font-extrabold mb-1">{level.id}</div>
                  <div className="text-[10px] uppercase font-bold tracking-wider opacity-90 truncate max-w-full">
                    {level.title}
                  </div>
                  <div className="text-[8px] opacity-75 font-semibold mt-1">
                    {level.difficulty}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* OVERLAY: GAME OVER SCREEN */}
      {screen === 'game_over' && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-center p-6 backdrop-blur-sm animate-fade-in">
          <div className="text-red-500 text-8xl font-black mb-4 drop-shadow-[0_0_15px_rgba(239,68,68,0.6)] animate-pulse">
            GAME OVER
          </div>
          <p className="text-zinc-400 mb-8 max-w-sm">
            You've run out of lives on World {LEVELS[levelIndex].id}! Better luck next run.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => loadLevel(levelIndex, false)}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition transform hover:scale-105 shadow-[0_4px_15px_rgba(220,38,38,0.4)]"
            >
              TRY AGAIN
            </button>
            <button
              onClick={() => setScreen('level_select')}
              className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-lg transition"
            >
              LEVEL SELECT
            </button>
          </div>
        </div>
      )}

      {/* OVERLAY: VICTORY ALL SCREEN */}
      {screen === 'victory_all' && (
        <div className="absolute inset-0 bg-gradient-to-br from-green-950 via-zinc-950 to-emerald-950 flex flex-col items-center justify-center text-center p-6 animate-fade-in">
          <div className="text-yellow-400 text-7xl font-black mb-4 drop-shadow-[0_0_20px_rgba(250,204,21,0.6)] animate-bounce">
            CONGRATULATIONS!
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">YOU COMPLETED ALL 15 LEVELS!</h2>
          <p className="text-zinc-400 mb-8 max-w-md">
            You are the ultimate browser retro platforming champion! You finished the game with a final score of <span className="text-yellow-400 font-bold">{score}</span>.
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => {
                setScore(0);
                setCoins(0);
                setLives(3);
                onLevelSelect(0);
                loadLevel(0, false);
              }}
              className="px-8 py-3 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-xl transition duration-300 transform hover:scale-105 shadow-lg"
            >
              PLAY AGAIN
            </button>
            <button
              onClick={() => setScreen('start')}
              className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-bold rounded-xl transition duration-300"
            >
              MAIN MENU
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
