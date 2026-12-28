import { GRID_COLS, GRID_ROWS } from './levels';
import { Direction, Point } from './types';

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

const ALL_DIRS: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

function key(x: number, y: number): string {
  return `${x},${y}`;
}

function stepPos(p: Point, d: Direction, wrapEdges: boolean): Point | null {
  let nx = p.x + DIR_DELTA[d].x;
  let ny = p.y + DIR_DELTA[d].y;
  if (wrapEdges) {
    nx = (nx + GRID_COLS) % GRID_COLS;
    ny = (ny + GRID_ROWS) % GRID_ROWS;
    return { x: nx, y: ny };
  }
  if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) return null;
  return { x: nx, y: ny };
}

function findPath(
  start: Point,
  goal: Point,
  blocked: Set<string>,
  wrapEdges: boolean
): Direction[] | null {
  const startKey = key(start.x, start.y);
  const goalKey = key(goal.x, goal.y);
  if (startKey === goalKey) return [];

  const queue: Point[] = [start];
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, { prevKey: string; dir: Direction }>();

  let idx = 0;
  while (idx < queue.length) {
    const curr = queue[idx++];
    const currKey = key(curr.x, curr.y);

    for (const d of ALL_DIRS) {
      const next = stepPos(curr, d, wrapEdges);
      if (!next) continue;
      const nKey = key(next.x, next.y);
      if (visited.has(nKey)) continue;
      if (blocked.has(nKey) && nKey !== goalKey) continue;

      visited.add(nKey);
      parent.set(nKey, { prevKey: currKey, dir: d });

      if (nKey === goalKey) {
        const path: Direction[] = [];
        let trace = goalKey;
        while (trace !== startKey) {
          const entry = parent.get(trace)!;
          path.push(entry.dir);
          trace = entry.prevKey;
        }
        path.reverse();
        return path;
      }

      queue.push(next);
    }
  }

  return null;
}

function floodCount(start: Point, blocked: Set<string>, wrapEdges: boolean): number {
  const startKey = key(start.x, start.y);
  const queue: Point[] = [start];
  const visited = new Set<string>([startKey]);

  let idx = 0;
  while (idx < queue.length) {
    const curr = queue[idx++];
    for (const d of ALL_DIRS) {
      const next = stepPos(curr, d, wrapEdges);
      if (!next) continue;
      const nKey = key(next.x, next.y);
      if (visited.has(nKey) || blocked.has(nKey)) continue;
      visited.add(nKey);
      queue.push(next);
    }
  }
  return visited.size;
}

function simulateSnakeAlongPath(
  snake: Point[],
  path: Direction[],
  wrapEdges: boolean,
  growAtEnd: boolean
): Point[] {
  const sim = snake.map((p) => ({ x: p.x, y: p.y }));
  for (let i = 0; i < path.length; i++) {
    const next = stepPos(sim[0], path[i], wrapEdges);
    if (!next) return sim;
    sim.unshift(next);
    if (!(growAtEnd && i === path.length - 1)) {
      sim.pop();
    }
  }
  return sim;
}

function isSafeAfterMove(simSnake: Point[], wallsSet: Set<string>, wrapEdges: boolean): boolean {
  const head = simSnake[0];
  const tail = simSnake[simSnake.length - 1];
  const blocked = new Set<string>(wallsSet);
  for (let i = 1; i < simSnake.length - 1; i++) {
    blocked.add(key(simSnake[i].x, simSnake[i].y));
  }
  // Safe if head can still reach its own tail tip
  if (findPath(head, tail, blocked, wrapEdges) !== null) {
    return true;
  }
  // Fallback: safe if ample open breathing room remains
  const openArea = floodCount(head, blocked, wrapEdges);
  return openArea >= Math.max(simSnake.length + 10, 28);
}

export function getAutoPlayDirection(
  snake: Point[],
  currentDir: Direction,
  food: Point | null,
  bonus: Point | null,
  wallsSet: Set<string>,
  wrapEdges: boolean
): Direction {
  const head = snake[0];
  const tail = snake[snake.length - 1];

  const baseBlocked = new Set<string>(wallsSet);
  // All body segments except current tail tip (tail vacates if not growing)
  for (let i = 0; i < snake.length - 1; i++) {
    baseBlocked.add(key(snake[i].x, snake[i].y));
  }

  // Strictly safe immediate single-step candidates (avoid hitting wall or body right now)
  const candidates = ALL_DIRS.filter((d) => {
    if (d === OPPOSITE[currentDir]) return false;
    const next = stepPos(head, d, wrapEdges);
    if (!next) return false;
    const nKey = key(next.x, next.y);
    if (wallsSet.has(nKey)) return false;
    const isEating =
      (food !== null && next.x === food.x && next.y === food.y) ||
      (bonus !== null && next.x === bonus.x && next.y === bonus.y);
    const bodyLimit = isEating ? snake.length : snake.length - 1;
    for (let i = 0; i < bodyLimit; i++) {
      if (snake[i].x === next.x && snake[i].y === next.y) return false;
    }
    return true;
  });

  if (candidates.length === 0) return currentDir;
  if (candidates.length === 1) return candidates[0];

  // Try targets in priority order: bonus bug if reachable safely, then normal food
  const targets: Point[] = [];
  if (bonus) targets.push(bonus);
  if (food) targets.push(food);

  for (const target of targets) {
    const path = findPath(head, target, baseBlocked, wrapEdges);
    if (path && path.length > 0 && candidates.includes(path[0])) {
      const simSnake = simulateSnakeAlongPath(snake, path, wrapEdges, true);
      if (isSafeAfterMove(simSnake, wallsSet, wrapEdges)) {
        return path[0];
      }
    }
  }

  // If no safe direct eat path exists right now, score every candidate move by tail access & open space
  let bestDir = candidates[0];
  let bestScore = -Infinity;

  for (const d of candidates) {
    const next = stepPos(head, d, wrapEdges)!;
    const isEating =
      (food !== null && next.x === food.x && next.y === food.y) ||
      (bonus !== null && next.x === bonus.x && next.y === bonus.y);
    const simSnake = simulateSnakeAlongPath(snake, [d], wrapEdges, isEating);
    const simTail = simSnake[simSnake.length - 1];
    const simBlocked = new Set<string>(wallsSet);
    for (let i = 1; i < simSnake.length - 1; i++) {
      simBlocked.add(key(simSnake[i].x, simSnake[i].y));
    }

    const canReachTail = findPath(next, simTail, simBlocked, wrapEdges) !== null;
    const space = floodCount(next, simBlocked, wrapEdges);

    let foodDist = 0;
    const refTarget = food ?? tail;
    let dx = Math.abs(next.x - refTarget.x);
    let dy = Math.abs(next.y - refTarget.y);
    if (wrapEdges) {
      dx = Math.min(dx, GRID_COLS - dx);
      dy = Math.min(dy, GRID_ROWS - dy);
    }
    foodDist = dx + dy;

    const score =
      (canReachTail ? 1000 : 0) +
      space * 6 -
      foodDist * 0.4 +
      (d === currentDir ? 0.25 : 0);

    if (score > bestScore) {
      bestScore = score;
      bestDir = d;
    }
  }

  return bestDir;
}
