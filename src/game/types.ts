export type GameStatus = 'IDLE' | 'PLAYING' | 'GAME_OVER';

export type Lane = -1 | 0 | 1;

export type ObstacleKind = 'LOG' | 'VINE_ARCH' | 'BOULDER';

export type CharacterId =
  | 'gandhi'
  | 'modi'
  | 'rahul'
  | 'yogi'
  | 'amit'
  | 'mamata'
  | 'dhoni'
  | 'kohli'
  | 'godse';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  accentHex: string;
  badgeText: string;
}

export const CHARACTER_ROSTER: CharacterProfile[] = [
  { id: 'gandhi', name: 'Mahatma Gandhi', accentHex: '#f8fafc', badgeText: 'MG' },
  { id: 'modi', name: 'Modi Ji', accentHex: '#f97316', badgeText: 'NM' },
  { id: 'rahul', name: 'Rahul Gandhi', accentHex: '#e2e8f0', badgeText: 'RG' },
  { id: 'yogi', name: 'Yogi Ji', accentHex: '#ea580c', badgeText: 'YA' },
  { id: 'amit', name: 'Amit Shah', accentHex: '#94a3b8', badgeText: 'AS' },
  { id: 'mamata', name: 'Mamata Didi', accentHex: '#2563eb', badgeText: 'MB' },
  { id: 'dhoni', name: 'MS Dhoni', accentHex: '#1d4ed8', badgeText: '07' },
  { id: 'kohli', name: 'Virat Kohli', accentHex: '#1e40af', badgeText: '18' },
  { id: 'godse', name: 'Nathuram Godse', accentHex: '#78716c', badgeText: 'NG' },
];

export function getCharacterName(id: CharacterId): string {
  return CHARACTER_ROSTER.find((c) => c.id === id)?.name ?? 'Runner';
}

export interface CoinEntity {
  id: number;
  kind: 'COIN';
  lane: Lane;
  z: number;
  yOffset: number;
  collected: boolean;
}

export interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  lane: Lane;
  z: number;
  hit: boolean;
}

export type TrackEntity = CoinEntity | ObstacleEntity;

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
}

export interface SceneryTree {
  side: -1 | 1;
  z: number;
  offset: number;
  heightScale: number;
  variant: 0 | 1 | 2;
}

export interface Firefly {
  xRatio: number;
  yRatio: number;
  phase: number;
  speed: number;
  size: number;
}

export interface PlayerState {
  targetLane: Lane;
  visualLane: number;
  jumpY: number;
  jumpVy: number;
  isJumping: boolean;
  slideTimer: number;
  runCycle: number;
  stumbleFlash: number;
}

export interface GameWorld {
  status: GameStatus;
  runnerId: CharacterId;
  chaserId: CharacterId;
  score: number;
  bestScore: number;
  coinStreak: number;
  worldSpeed: number;
  distance: number;
  monsterClose: boolean;
  monsterRecoveryTimer: number;
  monsterLunge: number;
  shakeTimer: number;
  lossReason: 'CAUGHT' | null;
  player: PlayerState;
  entities: TrackEntity[];
  particles: Particle[];
  trees: SceneryTree[];
  fireflies: Firefly[];
  spawnTimer: number;
  nextEntityId: number;
  time: number;
}

export interface GameHudSnapshot {
  status: GameStatus;
  runnerId: CharacterId;
  chaserId: CharacterId;
  score: number;
  bestScore: number;
  monsterClose: boolean;
}
