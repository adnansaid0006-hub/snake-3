export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameState =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER'
  | 'ALL_CLEARED';

export type LcdThemeId = 'classic' | 'amber' | 'ice';
export type MotionMode = 'smooth' | 'pixel';
export type SpeedPreset = 'relaxed' | 'classic' | 'turbo';

export interface Point {
  x: number;
  y: number;
}

export interface LcdTheme {
  id: LcdThemeId;
  label: string;
  bg: string;
  bgDark: string;
  grid: string;
  ink: string;
  inkSoft: string;
  wall: string;
  wallHighlight: string;
  accent: string;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  wrapEdges: boolean;
  targetFood: number;
  baseTickMs: number;
  minTickMs: number;
  start: Point[];
  startDir: Direction;
  walls: Point[];
}

export interface BonusBug {
  pos: Point;
  remainingMs: number;
  totalMs: number;
  kind: 'beetle' | 'frog' | 'ladybug';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface PlayerProgress {
  unlockedLevel: number;
  bestScores: Record<number, number>;
  stars: Record<number, number>;
  completedLevels: number[];
  totalHighScore: number;
  theme: LcdThemeId;
  motionMode: MotionMode;
  speedPreset: SpeedPreset;
  muted: boolean;
}

export interface HudSnapshot {
  score: number;
  levelScore: number;
  foodEaten: number;
  targetFood: number;
  bonusCaught: number;
  bonusRemainingRatio: number;
  deathReason: 'wall' | 'self' | null;
  lastEarnedStars: number;
  speedPct: number;
}
