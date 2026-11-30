import { soundEngine } from '../audio';
import {
  CharacterId,
  CoinEntity,
  Firefly,
  GameWorld,
  Lane,
  ObstacleEntity,
  ObstacleKind,
  SceneryTree,
} from './types';

const BEST_SCORE_KEY = 'tample_run_best_score_v1';
const BASE_SPEED = 1.45;
const MAX_SPEED = 2.85;
const GRAVITY = -26;
const JUMP_VELOCITY = 9.4;
const SLIDE_DURATION = 0.62;
const MONSTER_RECOVERY_SECONDS = 7.5;

export function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Ignore storage errors
  }
}

function createInitialTrees(): SceneryTree[] {
  const trees: SceneryTree[] = [];
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const z = (i / steps) * 2.55;
    trees.push({
      side: -1,
      z,
      offset: 0.16 + (i % 3) * 0.12,
      heightScale: 0.85 + ((i * 7) % 5) * 0.1,
      variant: (i % 3) as 0 | 1 | 2,
    });
    trees.push({
      side: 1,
      z: z + 0.08,
      offset: 0.16 + ((i + 1) % 3) * 0.12,
      heightScale: 0.85 + ((i * 5) % 5) * 0.1,
      variant: ((i + 1) % 3) as 0 | 1 | 2,
    });
  }
  return trees;
}

function createFireflies(): Firefly[] {
  const fireflies: Firefly[] = [];
  for (let i = 0; i < 22; i++) {
    fireflies.push({
      xRatio: ((i * 37) % 100) / 100,
      yRatio: 0.12 + (((i * 53) % 70) / 100),
      phase: i * 0.9,
      speed: 0.8 + (i % 4) * 0.35,
      size: 1.5 + (i % 3) * 0.8,
    });
  }
  return fireflies;
}

export function createInitialWorld(): GameWorld {
  return {
    status: 'IDLE',
    runnerId: 'gandhi',
    chaserId: 'godse',
    score: 0,
    bestScore: loadBestScore(),
    coinStreak: 0,
    worldSpeed: BASE_SPEED,
    distance: 0,
    monsterClose: false,
    monsterRecoveryTimer: 0,
    monsterLunge: 0,
    shakeTimer: 0,
    lossReason: null,
    player: {
      targetLane: 0,
      visualLane: 0,
      jumpY: 0,
      jumpVy: 0,
      isJumping: false,
      slideTimer: 0,
      runCycle: 0,
      stumbleFlash: 0,
    },
    entities: [],
    particles: [],
    trees: createInitialTrees(),
    fireflies: createFireflies(),
    spawnTimer: 0.4,
    nextEntityId: 1,
    time: 0,
  };
}

export function setCharacters(world: GameWorld, runnerId: CharacterId, chaserId: CharacterId): void {
  world.runnerId = runnerId;
  world.chaserId = chaserId;
}

export function returnToSelect(world: GameWorld): void {
  world.status = 'IDLE';
  world.monsterClose = false;
  world.monsterLunge = 0;
  world.shakeTimer = 0;
  world.entities = [];
  world.particles = [];
  world.player.targetLane = 0;
  world.player.visualLane = 0;
  world.player.jumpY = 0;
  world.player.jumpVy = 0;
  world.player.isJumping = false;
  world.player.slideTimer = 0;
  soundEngine.stopDialogue();
}

export function startNewRun(world: GameWorld): void {
  world.status = 'PLAYING';
  world.score = 0;
  world.coinStreak = 0;
  world.worldSpeed = BASE_SPEED;
  world.distance = 0;
  world.monsterClose = false;
  world.monsterRecoveryTimer = 0;
  world.monsterLunge = 0;
  world.shakeTimer = 0;
  world.lossReason = null;
  world.player = {
    targetLane: 0,
    visualLane: 0,
    jumpY: 0,
    jumpVy: 0,
    isJumping: false,
    slideTimer: 0,
    runCycle: 0,
    stumbleFlash: 0,
  };
  world.entities = [];
  world.particles = [];
  world.spawnTimer = 0.25;
  soundEngine.stopDialogue();
  soundEngine.playStart();
}

export function moveLane(world: GameWorld, delta: -1 | 1): void {
  if (world.status !== 'PLAYING') return;
  const next = Math.max(-1, Math.min(1, world.player.targetLane + delta)) as Lane;
  world.player.targetLane = next;
}

export function triggerJump(world: GameWorld): void {
  if (world.status !== 'PLAYING') return;
  if (!world.player.isJumping) {
    world.player.isJumping = true;
    world.player.jumpVy = JUMP_VELOCITY;
    world.player.slideTimer = 0;
    soundEngine.playJump();
  }
}

export function triggerSlide(world: GameWorld): void {
  if (world.status !== 'PLAYING') return;
  if (world.player.isJumping) {
    // Fast drop into slide
    world.player.jumpVy = Math.min(world.player.jumpVy, -14);
  }
  world.player.slideTimer = SLIDE_DURATION;
  soundEngine.playSlide();
}

function addCoinBurst(world: GameWorld, lane: number, jumpY: number, width: number, height: number): void {
  const groundY = height * 0.80;
  const laneSpacing = Math.min(width * 0.22, 130);
  const px = width * 0.5 + lane * laneSpacing;
  const py = groundY - 38 - jumpY * 45;

  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
    const speed = 55 + Math.random() * 95;
    world.particles.push({
      x: px,
      y: py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      radius: 2.5 + Math.random() * 2.5,
      alpha: 1,
      decay: 2.2 + Math.random() * 0.8,
      color: i % 3 === 0 ? '#FEF08A' : '#FBBF24',
    });
  }
}

function addDustBurst(world: GameWorld, lane: number, width: number, height: number, color: string): void {
  const groundY = height * 0.80;
  const laneSpacing = Math.min(width * 0.22, 130);
  const px = width * 0.5 + lane * laneSpacing;
  const py = groundY - 12;

  for (let i = 0; i < 14; i++) {
    const angle = Math.PI + (Math.random() - 0.5) * Math.PI;
    const speed = 70 + Math.random() * 140;
    world.particles.push({
      x: px,
      y: py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      radius: 3 + Math.random() * 3.5,
      alpha: 1,
      decay: 1.7 + Math.random() * 0.7,
      color,
    });
  }
}

function spawnPattern(world: GameWorld): void {
  const lanes: Lane[] = [-1, 0, 1];
  const patternRoll = Math.random();

  // Helper to add a coin line in a lane
  const addCoinLine = (lane: Lane, count: number, startZ: number, spacing: number, arcOverLog = false) => {
    for (let i = 0; i < count; i++) {
      const z = startZ + i * spacing;
      let yOffset = 0;
      if (arcOverLog) {
        const mid = (count - 1) / 2;
        const norm = 1 - Math.abs(i - mid) / Math.max(1, mid);
        yOffset = norm * 1.15;
      }
      const coin: CoinEntity = {
        id: world.nextEntityId++,
        kind: 'COIN',
        lane,
        z,
        yOffset,
        collected: false,
      };
      world.entities.push(coin);
    }
  };

  const addObstacle = (kind: ObstacleKind, lane: Lane, z: number) => {
    const obs: ObstacleEntity = {
      id: world.nextEntityId++,
      kind,
      lane,
      z,
      hit: false,
    };
    world.entities.push(obs);
  };

  const baseZ = 2.45;

  if (patternRoll < 0.25) {
    // Pure coin run with slight curve
    const lane = lanes[Math.floor(Math.random() * 3)];
    addCoinLine(lane, 5, baseZ, 0.14, false);
  } else if (patternRoll < 0.50) {
    // Single jumpable log with a coin arc above it + side coins
    const logLane = lanes[Math.floor(Math.random() * 3)];
    addObstacle('LOG', logLane, baseZ);
    addCoinLine(logLane, 3, baseZ - 0.12, 0.12, true);
    const altLane = lanes.filter((l) => l !== logLane)[Math.floor(Math.random() * 2)];
    addCoinLine(altLane, 3, baseZ + 0.15, 0.14, false);
  } else if (patternRoll < 0.73) {
    // Hanging vine arch to slide under, plus optional boulder in another lane (always leaving >= 1 open lane)
    const vineLane = lanes[Math.floor(Math.random() * 3)];
    addObstacle('VINE_ARCH', vineLane, baseZ);
    addCoinLine(vineLane, 3, baseZ - 0.1, 0.13, false);

    if (Math.random() < 0.55) {
      const otherLanes = lanes.filter((l) => l !== vineLane);
      const boulderLane = otherLanes[Math.floor(Math.random() * otherLanes.length)];
      addObstacle('BOULDER', boulderLane, baseZ);
    }
  } else {
    // One or two boulders blocking lanes, with a clear coin-marked safe lane
    const safeLane = lanes[Math.floor(Math.random() * 3)];
    const blockedLanes = lanes.filter((l) => l !== safeLane);
    const blockCount = world.score > 10 && Math.random() < 0.65 ? 2 : 1;

    for (let i = 0; i < blockCount; i++) {
      const kind: ObstacleKind = Math.random() < 0.65 ? 'BOULDER' : 'LOG';
      addObstacle(kind, blockedLanes[i], baseZ);
    }
    addCoinLine(safeLane, 4, baseZ - 0.08, 0.14, false);
  }
}

function catchPlayer(world: GameWorld, width: number, height: number): void {
  world.status = 'GAME_OVER';
  world.lossReason = 'CAUGHT';
  world.monsterClose = true;
  world.monsterLunge = 1;
  world.shakeTimer = 0.4;
  if (world.score > world.bestScore) {
    world.bestScore = world.score;
    saveBestScore(world.bestScore);
  }
  addDustBurst(world, world.player.visualLane, width, height, '#d6d3d1');
  const isGodse = world.chaserId === 'godse';
  soundEngine.playCaught(isGodse);
  if (world.runnerId === 'gandhi' && isGodse) {
    soundEngine.speakGandhiDialogue(380);
  }
}

export function stepWorld(world: GameWorld, rawDt: number, viewportWidth: number, viewportHeight: number): void {
  const dt = Math.min(rawDt, 0.05);
  world.time += dt;

  // Ambient fireflies drift even in IDLE
  for (const fly of world.fireflies) {
    fly.phase += dt * fly.speed;
  }

  // Update particles
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 240 * dt;
    p.alpha -= p.decay * dt;
    if (p.alpha <= 0) {
      world.particles.splice(i, 1);
    }
  }

  if (world.shakeTimer > 0) {
    world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  }

  // Gentle idle animation on title screen
  if (world.status === 'IDLE') {
    world.player.runCycle += dt * 7;
    for (const tree of world.trees) {
      tree.z -= 0.45 * dt;
      if (tree.z < -0.15) {
        tree.z += 2.65;
      }
    }
    return;
  }

  if (world.status === 'GAME_OVER') {
    world.monsterLunge = Math.min(1, world.monsterLunge + dt * 3);
    return;
  }

  // Active gameplay update
  const targetSpeed = Math.min(MAX_SPEED, BASE_SPEED + world.score * 0.022 + world.distance * 0.008);
  world.worldSpeed += (targetSpeed - world.worldSpeed) * Math.min(1, dt * 2.5);
  world.distance += world.worldSpeed * dt;

  // Smooth lane interpolation
  const laneDiff = world.player.targetLane - world.player.visualLane;
  world.player.visualLane += laneDiff * Math.min(1, dt * 16);

  // Run cycle
  world.player.runCycle += dt * (8.5 + world.worldSpeed * 2.2);

  // Jump physics
  if (world.player.isJumping) {
    world.player.jumpY += world.player.jumpVy * dt;
    world.player.jumpVy += GRAVITY * dt;
    if (world.player.jumpY <= 0) {
      world.player.jumpY = 0;
      world.player.jumpVy = 0;
      world.player.isJumping = false;
    }
  }

  // Slide timer
  if (world.player.slideTimer > 0) {
    world.player.slideTimer = Math.max(0, world.player.slideTimer - dt);
  }

  if (world.player.stumbleFlash > 0) {
    world.player.stumbleFlash = Math.max(0, world.player.stumbleFlash - dt);
  }

  // Monster recovery when running cleanly
  if (world.monsterClose) {
    world.monsterRecoveryTimer -= dt;
    world.monsterLunge = Math.min(0.65, world.monsterLunge + dt * 2.5);
    if (world.monsterRecoveryTimer <= 0) {
      world.monsterClose = false;
    }
  } else {
    world.monsterLunge = Math.max(0, world.monsterLunge - dt * 1.8);
  }

  // Move roadside trees
  for (const tree of world.trees) {
    tree.z -= world.worldSpeed * dt;
    if (tree.z < -0.18) {
      tree.z += 2.68;
    }
  }

  // Spawn new coins & obstacles
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnPattern(world);
    const interval = Math.max(0.58, 1.18 - (world.worldSpeed - BASE_SPEED) * 0.34);
    world.spawnTimer = interval + Math.random() * 0.2;
  }

  // Move entities & check collisions
  for (let i = world.entities.length - 1; i >= 0; i--) {
    const entity = world.entities[i];
    entity.z -= world.worldSpeed * dt;

    if (entity.kind === 'COIN') {
      if (!entity.collected && entity.z < 0.16 && entity.z > -0.12) {
        const laneDist = Math.abs(entity.lane - world.player.visualLane);
        const heightDist = Math.abs(entity.yOffset - world.player.jumpY);
        if (laneDist < 0.56 && heightDist < 0.95) {
          entity.collected = true;
          world.score += 1;
          world.coinStreak += 1;
          if (world.score > world.bestScore) {
            world.bestScore = world.score;
            saveBestScore(world.bestScore);
          }
          soundEngine.playCoin(world.coinStreak);
          addCoinBurst(world, entity.lane, world.player.jumpY, viewportWidth, viewportHeight);
        }
      }
    } else {
      // Obstacle collision near player plane
      if (!entity.hit && entity.z < 0.11 && entity.z > -0.09) {
        const laneDist = Math.abs(entity.lane - world.player.visualLane);
        if (laneDist < 0.44) {
          let avoided = false;
          if (entity.kind === 'LOG' && world.player.jumpY > 0.52) {
            avoided = true;
          } else if (entity.kind === 'VINE_ARCH' && world.player.slideTimer > 0 && world.player.jumpY < 0.25) {
            avoided = true;
          }

          if (!avoided) {
            entity.hit = true;
            if (entity.kind === 'BOULDER' || world.monsterClose) {
              // Caught by the monster!
              catchPlayer(world, viewportWidth, viewportHeight);
              return;
            } else {
              // Stumble! Monster surges right behind the player
              world.monsterClose = true;
              world.monsterRecoveryTimer = MONSTER_RECOVERY_SECONDS;
              world.player.stumbleFlash = 0.9;
              world.coinStreak = 0;
              world.shakeTimer = 0.24;
              addDustBurst(world, world.player.visualLane, viewportWidth, viewportHeight, '#A16207');
              soundEngine.playStumble();
            }
          }
        }
      }
    }

    if (entity.z < -0.25 || (entity.kind === 'COIN' && entity.collected)) {
      world.entities.splice(i, 1);
    }
  }
}
