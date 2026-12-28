import React, { useEffect, useRef } from 'react';
import { getAutoPlayDirection } from './autoPilot';
import { buildWallSet, GRID_COLS, GRID_ROWS, LCD_THEMES, SPEED_MULTIPLIERS } from './levels';
import { nokiaAudio } from './sound';
import {
  BonusBug,
  Direction,
  GameState,
  HudSnapshot,
  LcdTheme,
  LcdThemeId,
  LevelDef,
  MotionMode,
  Particle,
  Point,
  SpeedPreset,
} from './types';

interface SnakeCanvasProps {
  level: LevelDef;
  gameState: GameState;
  themeId: LcdThemeId;
  motionMode: MotionMode;
  speedPreset: SpeedPreset;
  hackMode: boolean;
  runNonce: number;
  directionCommandRef: React.MutableRefObject<((dir: Direction) => void) | null>;
  onHudChange: (snapshot: HudSnapshot) => void;
  onLevelComplete: (finalLevelScore: number, bonusCaught: number, stars: number) => void;
  onGameOver: (finalLevelScore: number, reason: 'wall' | 'self') => void;
  onFirstSwipeStart?: () => void;
}

const OPPOSITE: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

const DIR_DELTA: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

function pointKey(p: Point): string {
  return `${p.x},${p.y}`;
}

function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function clonePoints(pts: Point[]): Point[] {
  return pts.map((p) => ({ x: p.x, y: p.y }));
}

function spawnFreeCell(
  snake: Point[],
  wallsSet: Set<string>,
  exclude: Point[] = []
): Point | null {
  const occupied = new Set<string>(wallsSet);
  for (const s of snake) occupied.add(pointKey(s));
  for (const e of exclude) occupied.add(pointKey(e));

  const free: Point[] = [];
  for (let y = 0; y < GRID_ROWS; y++) {
    for (let x = 0; x < GRID_COLS; x++) {
      if (!occupied.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function getDemoDirection(
  head: Point,
  currentDir: Direction,
  food: Point | null,
  snake: Point[],
  wallsSet: Set<string>,
  wrapEdges: boolean
): Direction {
  const candidates: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'].filter(
    (d) => d !== OPPOSITE[currentDir]
  ) as Direction[];

  const bodySet = new Set(snake.slice(0, -1).map(pointKey));
  const safe = candidates.filter((d) => {
    let nx = head.x + DIR_DELTA[d].x;
    let ny = head.y + DIR_DELTA[d].y;
    if (wrapEdges) {
      nx = (nx + GRID_COLS) % GRID_COLS;
      ny = (ny + GRID_ROWS) % GRID_ROWS;
    } else if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) {
      return false;
    }
    const key = `${nx},${ny}`;
    return !wallsSet.has(key) && !bodySet.has(key);
  });

  if (safe.length === 0) return currentDir;
  if (!food) return safe[Math.floor(Math.random() * safe.length)];

  let bestDir = safe[0];
  let bestScore = Infinity;
  for (const d of safe) {
    let nx = head.x + DIR_DELTA[d].x;
    let ny = head.y + DIR_DELTA[d].y;
    if (wrapEdges) {
      nx = (nx + GRID_COLS) % GRID_COLS;
      ny = (ny + GRID_ROWS) % GRID_ROWS;
    }
    let dx = Math.abs(nx - food.x);
    let dy = Math.abs(ny - food.y);
    if (wrapEdges) {
      dx = Math.min(dx, GRID_COLS - dx);
      dy = Math.min(dy, GRID_ROWS - dy);
    }
    const dist = dx + dy + (d === currentDir ? -0.15 : 0);
    if (dist < bestScore) {
      bestScore = dist;
      bestDir = d;
    }
  }
  return bestDir;
}

function drawWallTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  theme: LcdTheme
): void {
  const pad = Math.max(0.8, cell * 0.05);
  const px = x * cell + pad;
  const py = y * cell + pad;
  const size = cell - pad * 2;

  ctx.fillStyle = theme.wall;
  ctx.fillRect(px, py, size, size);

  ctx.fillStyle = theme.bg;
  const hBar = Math.max(1.2, cell * 0.075);
  ctx.fillRect(px + size * 0.08, py + size * 0.46, size * 0.84, hBar);
  ctx.fillRect(px + size * 0.46, py + size * 0.08, hBar, size * 0.36);
  ctx.fillRect(px + size * 0.16, py + size * 0.56, hBar, size * 0.36);
  ctx.fillRect(px + size * 0.74, py + size * 0.56, hBar, size * 0.36);

  ctx.fillStyle = theme.wallHighlight;
  ctx.fillRect(px + size * 0.08, py + size * 0.08, size * 0.25, hBar * 0.8);
}

function drawFood(
  ctx: CanvasRenderingContext2D,
  food: Point,
  cell: number,
  theme: LcdTheme,
  timeMs: number
): void {
  const cx = (food.x + 0.5) * cell;
  const cy = (food.y + 0.5) * cell;
  const pulse = 1 + Math.sin(timeMs * 0.008) * 0.09;
  const r = cell * 0.18 * pulse;

  ctx.fillStyle = theme.ink;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 1.15, r * 0.75, 0, Math.PI * 2);
  ctx.arc(cx, cy + r * 1.15, r * 0.75, 0, Math.PI * 2);
  ctx.arc(cx - r * 1.15, cy, r * 0.75, 0, Math.PI * 2);
  ctx.arc(cx + r * 1.15, cy, r * 0.75, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = theme.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

function drawBonusBug(
  ctx: CanvasRenderingContext2D,
  bug: BonusBug,
  cell: number,
  theme: LcdTheme,
  timeMs: number
): void {
  const cx = (bug.pos.x + 0.5) * cell;
  const cy = (bug.pos.y + 0.5) * cell;
  const ratio = bug.remainingMs / bug.totalMs;

  if (ratio < 0.28 && Math.floor(timeMs / 100) % 2 === 0) {
    return;
  }

  const wobble = Math.sin(timeMs * 0.015) * (cell * 0.04);
  const legSpread = cell * 0.34 + Math.sin(timeMs * 0.025) * (cell * 0.05);

  ctx.save();
  ctx.translate(cx, cy + wobble * 0.4);
  ctx.strokeStyle = theme.ink;
  ctx.fillStyle = theme.ink;
  ctx.lineWidth = Math.max(1.5, cell * 0.08);
  ctx.lineCap = 'round';

  for (const sy of [-0.18, 0.02, 0.2]) {
    ctx.beginPath();
    ctx.moveTo(-cell * 0.14, sy * cell);
    ctx.lineTo(-legSpread, (sy - 0.05) * cell);
    ctx.moveTo(cell * 0.14, sy * cell);
    ctx.lineTo(legSpread, (sy - 0.05) * cell);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(0, cell * 0.03, cell * 0.23, cell * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, -cell * 0.23, cell * 0.12, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = theme.bg;
  ctx.lineWidth = Math.max(1.2, cell * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, -cell * 0.12);
  ctx.lineTo(0, cell * 0.26);
  ctx.stroke();

  ctx.fillStyle = theme.bg;
  ctx.beginPath();
  ctx.arc(-cell * 0.09, cell * 0.06, cell * 0.045, 0, Math.PI * 2);
  ctx.arc(cell * 0.09, cell * 0.06, cell * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function interpWrapped(prev: number, curr: number, alpha: number, max: number): number {
  let diff = curr - prev;
  if (diff > max / 2) diff -= max;
  if (diff < -max / 2) diff += max;
  let val = prev + diff * alpha;
  if (val < 0) val += max;
  if (val >= max) val -= max;
  return val;
}

function getWrappedPositions(x: number, y: number, wrapEdges: boolean): Point[] {
  const positions: Point[] = [{ x, y }];
  if (!wrapEdges) return positions;
  const nearLeft = x < 0.7;
  const nearRight = x > GRID_COLS - 1.7;
  const nearTop = y < 0.7;
  const nearBottom = y > GRID_ROWS - 1.7;

  if (nearLeft) positions.push({ x: x + GRID_COLS, y });
  if (nearRight) positions.push({ x: x - GRID_COLS, y });
  if (nearTop) positions.push({ x, y: y + GRID_ROWS });
  if (nearBottom) positions.push({ x, y: y - GRID_ROWS });
  return positions;
}

function drawSnakeSegment(
  ctx: CanvasRenderingContext2D,
  gridX: number,
  gridY: number,
  cell: number,
  theme: LcdTheme,
  index: number,
  total: number,
  hasFullBelly: boolean
): void {
  const cx = (gridX + 0.5) * cell;
  const cy = (gridY + 0.5) * cell;
  const t = total > 1 ? index / (total - 1) : 0;
  const sizeFactor = hasFullBelly ? 0.43 : 0.39 - t * 0.09;
  const r = cell * sizeFactor;

  ctx.fillStyle = theme.ink;
  ctx.beginPath();
  ctx.roundRect(cx - r, cy - r, r * 2, r * 2, r * 0.55);
  ctx.fill();

  if (index > 0 && index < total - 1 && (index % 2 === 1 || hasFullBelly)) {
    const inner = r * (hasFullBelly ? 0.42 : 0.3);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(cx - inner * 0.5, cy - inner * 0.5, inner, inner);
  }
}

function drawSnakeHead(
  ctx: CanvasRenderingContext2D,
  gridX: number,
  gridY: number,
  dir: Direction,
  cell: number,
  theme: LcdTheme,
  mouthOpen: boolean,
  timeMs: number,
  crashed: boolean
): void {
  const cx = (gridX + 0.5) * cell;
  const cy = (gridY + 0.5) * cell;
  const angleMap: Record<Direction, number> = {
    RIGHT: 0,
    DOWN: Math.PI / 2,
    LEFT: Math.PI,
    UP: -Math.PI / 2,
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleMap[dir]);

  const hw = cell * 0.44;
  const hh = cell * 0.4;

  if (!crashed && (mouthOpen || Math.floor(timeMs / 900) % 4 === 0)) {
    const flick = Math.sin(timeMs * 0.03) * (cell * 0.05);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = Math.max(1.2, cell * 0.055);
    ctx.beginPath();
    ctx.moveTo(hw * 0.85, 0);
    ctx.lineTo(hw * 1.48 + flick, 0);
    ctx.moveTo(hw * 1.48 + flick, 0);
    ctx.lineTo(hw * 1.7 + flick, -cell * 0.1);
    ctx.moveTo(hw * 1.48 + flick, 0);
    ctx.lineTo(hw * 1.7 + flick, cell * 0.1);
    ctx.stroke();
  }

  ctx.fillStyle = theme.ink;
  ctx.beginPath();
  ctx.roundRect(-hw * 0.92, -hh, hw * 1.92, hh * 2, cell * 0.24);
  ctx.fill();

  if (mouthOpen && !crashed) {
    ctx.fillStyle = theme.bg;
    ctx.beginPath();
    ctx.moveTo(hw * 0.35, 0);
    ctx.lineTo(hw * 1.15, -hh * 0.58);
    ctx.lineTo(hw * 1.15, hh * 0.58);
    ctx.closePath();
    ctx.fill();
  }

  const eyeX = cell * 0.06;
  const eyeY = cell * 0.19;
  ctx.fillStyle = theme.bg;
  if (crashed) {
    ctx.strokeStyle = theme.bg;
    ctx.lineWidth = Math.max(1.4, cell * 0.065);
    for (const sy of [-eyeY, eyeY]) {
      ctx.beginPath();
      ctx.moveTo(eyeX - cell * 0.08, sy - cell * 0.08);
      ctx.lineTo(eyeX + cell * 0.08, sy + cell * 0.08);
      ctx.moveTo(eyeX + cell * 0.08, sy - cell * 0.08);
      ctx.lineTo(eyeX - cell * 0.08, sy + cell * 0.08);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(eyeX, -eyeY, cell * 0.085, 0, Math.PI * 2);
    ctx.arc(eyeX, eyeY, cell * 0.085, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export const SnakeCanvas: React.FC<SnakeCanvasProps> = ({
  level,
  gameState,
  themeId,
  motionMode,
  speedPreset,
  hackMode,
  runNonce,
  directionCommandRef,
  onHudChange,
  onLevelComplete,
  onGameOver,
  onFirstSwipeStart,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    level,
    gameState,
    themeId,
    motionMode,
    speedPreset,
    hackMode,
    onHudChange,
    onLevelComplete,
    onGameOver,
    onFirstSwipeStart,
  });
  propsRef.current = {
    level,
    gameState,
    themeId,
    motionMode,
    speedPreset,
    hackMode,
    onHudChange,
    onLevelComplete,
    onGameOver,
    onFirstSwipeStart,
  };

  const simRef = useRef({
    snake: clonePoints(level.start),
    prevSnake: clonePoints(level.start),
    dir: level.startDir as Direction,
    inputQueue: [] as Direction[],
    wallsSet: buildWallSet(level.walls),
    food: null as Point | null,
    bonus: null as BonusBug | null,
    foodEaten: 0,
    levelScore: 0,
    bonusCaught: 0,
    bellyIndices: new Set<number>(),
    particles: [] as Particle[],
    shakeMs: 0,
    flashMs: 0,
    accumulator: 0,
    lastFrameTime: 0,
    deathReason: null as 'wall' | 'self' | null,
    lastHudEmit: 0,
    demoAccum: 0,
    crashed: false,
  });

  useEffect(() => {
    const s = simRef.current;
    s.snake = clonePoints(level.start);
    s.prevSnake = clonePoints(level.start);
    s.dir = level.startDir;
    s.inputQueue = [];
    s.wallsSet = buildWallSet(level.walls);
    s.foodEaten = 0;
    s.levelScore = 0;
    s.bonusCaught = 0;
    s.bellyIndices.clear();
    s.particles = [];
    s.shakeMs = 0;
    s.flashMs = 0;
    s.accumulator = 0;
    s.demoAccum = 0;
    s.deathReason = null;
    s.crashed = false;
    s.bonus = null;
    s.food = spawnFreeCell(s.snake, s.wallsSet);

    onHudChange({
      score: 0,
      levelScore: 0,
      foodEaten: 0,
      targetFood: level.targetFood,
      bonusCaught: 0,
      bonusRemainingRatio: 0,
      deathReason: null,
      lastEarnedStars: 0,
      speedPct: 100,
    });
  }, [level, runNonce, onHudChange]);

  useEffect(() => {
    const queueDirection = (nextDir: Direction) => {
      const s = simRef.current;
      const state = propsRef.current.gameState;
      if (state === 'TITLE') {
        propsRef.current.onFirstSwipeStart?.();
        return;
      }
      if (state !== 'PLAYING') return;

      const lastPlanned =
        s.inputQueue.length > 0 ? s.inputQueue[s.inputQueue.length - 1] : s.dir;
      if (nextDir === lastPlanned || nextDir === OPPOSITE[lastPlanned]) return;
      if (s.inputQueue.length < 2) {
        s.inputQueue.push(nextDir);
        nokiaAudio.playTurn();
      }
    };

    directionCommandRef.current = queueDirection;
    return () => {
      directionCommandRef.current = null;
    };
  }, [directionCommandRef]);

  const touchRef = useRef<{ active: boolean; x: number; y: number; pointerId: number }>({
    active: false,
    x: 0,
    y: 0,
    pointerId: -1,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    touchRef.current = {
      active: true,
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = touchRef.current;
    if (!t.active || t.pointerId !== e.pointerId) return;
    const dx = e.clientX - t.x;
    const dy = e.clientY - t.y;
    if (Math.hypot(dx, dy) < 18) return;

    const dir: Direction =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP';
    directionCommandRef.current?.(dir);
    t.x = e.clientX;
    t.y = e.clientY;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touchRef.current.pointerId === e.pointerId) {
      touchRef.current.active = false;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, Math.floor(rect.width));
      const h = Math.max(140, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    const emitParticles = (gx: number, gy: number, count: number, speed = 2.6) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const mag = speed * (0.5 + Math.random() * 0.7);
        s.particles.push({
          x: gx + 0.5,
          y: gy + 0.5,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag,
          life: 0,
          maxLife: 280 + Math.random() * 140,
          size: 0.1 + Math.random() * 0.08,
        });
      }
    };

    const getTickIntervalMs = (lvl: LevelDef, foodEaten: number, preset: SpeedPreset): number => {
      const progress = Math.min(1, foodEaten / Math.max(1, lvl.targetFood));
      const base = lvl.baseTickMs - (lvl.baseTickMs - lvl.minTickMs) * progress;
      return Math.max(68, base * SPEED_MULTIPLIERS[preset].factor);
    };

    const stepSimulation = (isDemo: boolean) => {
      const s = simRef.current;
      const lvl = propsRef.current.level;

      s.prevSnake = clonePoints(s.snake);

      if (isDemo) {
        s.dir = getDemoDirection(
          s.snake[0],
          s.dir,
          s.food,
          s.snake,
          s.wallsSet,
          lvl.wrapEdges
        );
      } else if (propsRef.current.hackMode) {
        s.inputQueue.length = 0;
        s.dir = getAutoPlayDirection(
          s.snake,
          s.dir,
          s.food,
          s.bonus ? s.bonus.pos : null,
          s.wallsSet,
          lvl.wrapEdges
        );
      } else if (s.inputQueue.length > 0) {
        const next = s.inputQueue.shift()!;
        if (next !== OPPOSITE[s.dir]) {
          s.dir = next;
        }
      }

      const head = s.snake[0];
      const delta = DIR_DELTA[s.dir];
      let nx = head.x + delta.x;
      let ny = head.y + delta.y;

      if (lvl.wrapEdges) {
        nx = (nx + GRID_COLS) % GRID_COLS;
        ny = (ny + GRID_ROWS) % GRID_ROWS;
      } else if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) {
        if (isDemo) {
          s.snake = clonePoints(lvl.start);
          s.prevSnake = clonePoints(lvl.start);
          s.dir = lvl.startDir;
          s.food = spawnFreeCell(s.snake, s.wallsSet);
          return;
        }
        s.crashed = true;
        s.deathReason = 'wall';
        s.shakeMs = 260;
        s.flashMs = 180;
        nokiaAudio.playCrash();
        propsRef.current.onGameOver(s.levelScore, 'wall');
        return;
      }

      const nextHead: Point = { x: nx, y: ny };

      if (s.wallsSet.has(pointKey(nextHead))) {
        if (isDemo) {
          s.snake = clonePoints(lvl.start);
          s.prevSnake = clonePoints(lvl.start);
          s.dir = lvl.startDir;
          s.food = spawnFreeCell(s.snake, s.wallsSet);
          return;
        }
        s.crashed = true;
        s.deathReason = 'wall';
        s.shakeMs = 260;
        s.flashMs = 180;
        nokiaAudio.playCrash();
        propsRef.current.onGameOver(s.levelScore, 'wall');
        return;
      }

      const eatingFood = s.food !== null && pointsEqual(nextHead, s.food);
      const eatingBonus = s.bonus !== null && pointsEqual(nextHead, s.bonus.pos);
      const willGrow = eatingFood || (eatingBonus && !isDemo);

      const bodyToCheck = willGrow ? s.snake : s.snake.slice(0, -1);
      if (bodyToCheck.some((seg) => pointsEqual(seg, nextHead))) {
        if (isDemo) {
          s.snake = clonePoints(lvl.start);
          s.prevSnake = clonePoints(lvl.start);
          s.dir = lvl.startDir;
          s.food = spawnFreeCell(s.snake, s.wallsSet);
          return;
        }
        s.crashed = true;
        s.deathReason = 'self';
        s.shakeMs = 260;
        s.flashMs = 180;
        nokiaAudio.playCrash();
        propsRef.current.onGameOver(s.levelScore, 'self');
        return;
      }

      s.snake.unshift(nextHead);
      const nextBellies = new Set<number>();
      for (const idx of s.bellyIndices) {
        if (idx + 1 < s.snake.length - 1) nextBellies.add(idx + 1);
      }
      s.bellyIndices = nextBellies;

      if (!willGrow) {
        s.snake.pop();
      } else {
        s.bellyIndices.add(1);
        if (s.prevSnake.length < s.snake.length) {
          s.prevSnake.push({ ...s.prevSnake[s.prevSnake.length - 1] });
        }
      }

      if (isDemo) {
        if (eatingFood) {
          if (s.snake.length > 9) {
            s.snake.pop();
            s.prevSnake.pop();
          }
          s.food = spawnFreeCell(s.snake, s.wallsSet);
        }
        return;
      }

      if (eatingFood) {
        s.foodEaten += 1;
        const speedBonus = propsRef.current.speedPreset === 'turbo' ? 15 : propsRef.current.speedPreset === 'classic' ? 10 : 8;
        s.levelScore += speedBonus;
        s.flashMs = 65;
        emitParticles(nextHead.x, nextHead.y, 7, 2.5);
        nokiaAudio.playEat();

        if (s.foodEaten >= lvl.targetFood) {
          const stars = s.bonusCaught >= 1 ? 3 : 2;
          nokiaAudio.playLevelComplete();
          emitParticles(nextHead.x, nextHead.y, 14, 3.8);
          propsRef.current.onHudChange({
            score: s.levelScore,
            levelScore: s.levelScore,
            foodEaten: s.foodEaten,
            targetFood: lvl.targetFood,
            bonusCaught: s.bonusCaught,
            bonusRemainingRatio: 0,
            deathReason: null,
            lastEarnedStars: stars,
            speedPct: 100,
          });
          propsRef.current.onLevelComplete(s.levelScore, s.bonusCaught, stars);
          return;
        }

        s.food = spawnFreeCell(
          s.snake,
          s.wallsSet,
          s.bonus ? [s.bonus.pos] : []
        );

        if (s.foodEaten % 4 === 0 && !s.bonus) {
          const bugPos = spawnFreeCell(s.snake, s.wallsSet, s.food ? [s.food] : []);
          if (bugPos) {
            const kinds: BonusBug['kind'][] = ['beetle', 'frog', 'ladybug'];
            s.bonus = {
              pos: bugPos,
              totalMs: 6500,
              remainingMs: 6500,
              kind: kinds[Math.floor(Math.random() * kinds.length)],
            };
            nokiaAudio.playBonusSpawn();
          }
        }
      }

      if (eatingBonus && s.bonus) {
        const timeRatio = s.bonus.remainingMs / s.bonus.totalMs;
        const bonusPts = 30 + Math.round(timeRatio * 50);
        s.levelScore += bonusPts;
        s.bonusCaught += 1;
        s.bonus = null;
        s.flashMs = 110;
        emitParticles(nextHead.x, nextHead.y, 11, 3.4);
        nokiaAudio.playBonusEat();
      }
    };

    const renderFrame = (timeMs: number, dt: number) => {
      const s = simRef.current;
      const { level: lvl, gameState: state, themeId: tId, motionMode: mMode, speedPreset: sp } =
        propsRef.current;
      const theme = LCD_THEMES[tId];

      const tickMs = state === 'TITLE' ? 195 : getTickIntervalMs(lvl, s.foodEaten, sp);

      if (state === 'PLAYING') {
        s.accumulator += dt;
        while (s.accumulator >= tickMs && propsRef.current.gameState === 'PLAYING' && !s.crashed) {
          s.accumulator -= tickMs;
          stepSimulation(false);
        }

        if (s.bonus && !s.crashed) {
          s.bonus.remainingMs -= dt;
          if (s.bonus.remainingMs <= 0) {
            s.bonus = null;
          }
        }

        if (timeMs - s.lastHudEmit > 60) {
          s.lastHudEmit = timeMs;
          const baseRef = lvl.baseTickMs;
          propsRef.current.onHudChange({
            score: s.levelScore,
            levelScore: s.levelScore,
            foodEaten: s.foodEaten,
            targetFood: lvl.targetFood,
            bonusCaught: s.bonusCaught,
            bonusRemainingRatio: s.bonus ? Math.max(0, s.bonus.remainingMs / s.bonus.totalMs) : 0,
            deathReason: s.deathReason,
            lastEarnedStars: 0,
            speedPct: Math.round((baseRef / tickMs) * 100),
          });
        }
      } else if (state === 'TITLE') {
        s.demoAccum += dt;
        while (s.demoAccum >= tickMs) {
          s.demoAccum -= tickMs;
          stepSimulation(true);
        }
      }

      if (s.shakeMs > 0) s.shakeMs = Math.max(0, s.shakeMs - dt);
      if (s.flashMs > 0) s.flashMs = Math.max(0, s.flashMs - dt);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          s.particles.splice(i, 1);
          continue;
        }
        p.x += (p.vx * dt) / 1000;
        p.y += (p.vy * dt) / 1000;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, width, height);

      if (s.shakeMs > 0) {
        const intensity = (s.shakeMs / 260) * 5;
        ctx.translate(
          (Math.random() - 0.5) * intensity * 2,
          (Math.random() - 0.5) * intensity * 2
        );
      }

      const cell = Math.min(width / GRID_COLS, height / GRID_ROWS);
      const boardW = cell * GRID_COLS;
      const boardH = cell * GRID_ROWS;
      const offsetX = (width - boardW) / 2;
      const offsetY = (height - boardH) / 2;

      ctx.translate(offsetX, offsetY);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, boardW, boardH);
      ctx.clip();

      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      for (let c = 1; c < GRID_COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(c * cell, 0);
        ctx.lineTo(c * cell, boardH);
        ctx.stroke();
      }
      for (let r = 1; r < GRID_ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(0, r * cell);
        ctx.lineTo(boardW, r * cell);
        ctx.stroke();
      }

      if (!lvl.wrapEdges) {
        ctx.strokeStyle = theme.inkSoft;
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, boardW - 2, boardH - 2);
      }

      for (const w of lvl.walls) {
        drawWallTile(ctx, w.x, w.y, cell, theme);
      }

      if (s.food) {
        drawFood(ctx, s.food, cell, theme, timeMs);
      }

      if (s.bonus && state !== 'TITLE') {
        drawBonusBug(ctx, s.bonus, cell, theme, timeMs);
      }

      const rawAlpha =
        state === 'TITLE'
          ? s.demoAccum / tickMs
          : state === 'PLAYING'
            ? s.accumulator / tickMs
            : 1;
      const alpha = mMode === 'smooth' ? Math.max(0, Math.min(1, rawAlpha)) : 1;

      const headNow = s.snake[0];
      let nearTarget = false;
      if (s.food) {
        const d = Math.hypot(headNow.x - s.food.x, headNow.y - s.food.y);
        if (d < 1.8) nearTarget = true;
      }
      if (s.bonus) {
        const d = Math.hypot(headNow.x - s.bonus.pos.x, headNow.y - s.bonus.pos.y);
        if (d < 1.8) nearTarget = true;
      }

      for (let i = s.snake.length - 1; i >= 1; i--) {
        const curr = s.snake[i];
        const prev = s.prevSnake[i] || curr;
        const gx = interpWrapped(prev.x, curr.x, alpha, GRID_COLS);
        const gy = interpWrapped(prev.y, curr.y, alpha, GRID_ROWS);
        const copies = getWrappedPositions(gx, gy, lvl.wrapEdges);
        for (const p of copies) {
          drawSnakeSegment(
            ctx,
            p.x,
            p.y,
            cell,
            theme,
            i,
            s.snake.length,
            s.bellyIndices.has(i)
          );
        }
      }

      if (s.snake.length > 0) {
        const curr = s.snake[0];
        const prev = s.prevSnake[0] || curr;
        const gx = interpWrapped(prev.x, curr.x, alpha, GRID_COLS);
        const gy = interpWrapped(prev.y, curr.y, alpha, GRID_ROWS);
        const copies = getWrappedPositions(gx, gy, lvl.wrapEdges);
        for (const p of copies) {
          drawSnakeHead(ctx, p.x, p.y, s.dir, cell, theme, nearTarget, timeMs, s.crashed);
        }
      }

      ctx.fillStyle = theme.ink;
      for (const p of s.particles) {
        const progress = p.life / p.maxLife;
        ctx.globalAlpha = Math.max(0, 1 - progress);
        const ps = p.size * cell * (1 - progress * 0.45);
        ctx.fillRect(p.x * cell - ps / 2, p.y * cell - ps / 2, ps, ps);
      }
      ctx.globalAlpha = 1;

      if (s.flashMs > 0) {
        ctx.fillStyle = s.crashed
          ? `rgba(15, 56, 15, ${(s.flashMs / 180) * 0.25})`
          : `rgba(255, 255, 255, ${(s.flashMs / 110) * 0.16})`;
        ctx.fillRect(0, 0, boardW, boardH);
      }

      ctx.restore();

      if (s.bonus && state === 'PLAYING') {
        const ratio = Math.max(0, s.bonus.remainingMs / s.bonus.totalMs);
        ctx.fillStyle = theme.inkSoft;
        ctx.fillRect(0, 0, boardW, 3.5);
        ctx.fillStyle = theme.ink;
        ctx.fillRect(0, 0, boardW * ratio, 3.5);
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const s = simRef.current;
      if (s.lastFrameTime === 0) s.lastFrameTime = now;
      const dt = Math.min(64, Math.max(0, now - s.lastFrameTime));
      s.lastFrameTime = now;

      renderFrame(now, dt);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="relative w-full h-full select-none touch-none overflow-hidden rounded-[6px]"
      aria-label="Snake game board — swipe or use arrow keys to steer"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="lcd-glass-sheen absolute inset-0" />
    </div>
  );
};
