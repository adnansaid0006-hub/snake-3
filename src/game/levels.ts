import { LcdTheme, LcdThemeId, LevelDef, Point, SpeedPreset } from './types';

export const GRID_COLS = 20;
export const GRID_ROWS = 14;

export const LCD_THEMES: Record<LcdThemeId, LcdTheme> = {
  classic: {
    id: 'classic',
    label: 'Classic Green',
    bg: '#9BBC0F',
    bgDark: '#8BAC0F',
    grid: 'rgba(15, 56, 15, 0.085)',
    ink: '#0F380F',
    inkSoft: 'rgba(15, 56, 15, 0.32)',
    wall: '#1B4314',
    wallHighlight: '#3A6B22',
    accent: '#2B5B18',
  },
  amber: {
    id: 'amber',
    label: 'Amber Night',
    bg: '#E8A838',
    bgDark: '#D89626',
    grid: 'rgba(58, 30, 6, 0.09)',
    ink: '#2E1703',
    inkSoft: 'rgba(46, 23, 3, 0.32)',
    wall: '#3D1E04',
    wallHighlight: '#6E3B0C',
    accent: '#4F2807',
  },
  ice: {
    id: 'ice',
    label: 'Arctic Blue',
    bg: '#9FC5CF',
    bgDark: '#8AB5C0',
    grid: 'rgba(12, 42, 54, 0.085)',
    ink: '#0B2B38',
    inkSoft: 'rgba(11, 43, 56, 0.3)',
    wall: '#133C4D',
    wallHighlight: '#2B6278',
    accent: '#184A5E',
  },
};

export const SPEED_MULTIPLIERS: Record<SpeedPreset, { label: string; factor: number }> = {
  relaxed: { label: 'Easy', factor: 1.24 },
  classic: { label: 'Classic', factor: 1.0 },
  turbo: { label: 'Fast', factor: 0.78 },
};

function dedupe(points: Point[]): Point[] {
  const seen = new Set<string>();
  const out: Point[] = [];
  for (const p of points) {
    if (p.x < 0 || p.x >= GRID_COLS || p.y < 0 || p.y >= GRID_ROWS) continue;
    const key = `${p.x},${p.y}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

function hLine(x1: number, x2: number, y: number): Point[] {
  const pts: Point[] = [];
  for (let x = x1; x <= x2; x++) pts.push({ x, y });
  return pts;
}

function vLine(x: number, y1: number, y2: number): Point[] {
  const pts: Point[] = [];
  for (let y = y1; y <= y2; y++) pts.push({ x, y });
  return pts;
}

function borderWalls(): Point[] {
  return dedupe([
    ...hLine(0, GRID_COLS - 1, 0),
    ...hLine(0, GRID_COLS - 1, GRID_ROWS - 1),
    ...vLine(0, 0, GRID_ROWS - 1),
    ...vLine(GRID_COLS - 1, 0, GRID_ROWS - 1),
  ]);
}

function cornerBrackets(lenX = 4, lenY = 3): Point[] {
  return dedupe([
    ...hLine(0, lenX - 1, 0),
    ...vLine(0, 0, lenY - 1),
    ...hLine(GRID_COLS - lenX, GRID_COLS - 1, 0),
    ...vLine(GRID_COLS - 1, 0, lenY - 1),
    ...hLine(0, lenX - 1, GRID_ROWS - 1),
    ...vLine(0, GRID_ROWS - lenY, GRID_ROWS - 1),
    ...hLine(GRID_COLS - lenX, GRID_COLS - 1, GRID_ROWS - 1),
    ...vLine(GRID_COLS - 1, GRID_ROWS - lenY, GRID_ROWS - 1),
  ]);
}

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: 'Open Meadow',
    subtitle: 'Wrap edges · No walls',
    wrapEdges: true,
    targetFood: 8,
    baseTickMs: 172,
    minTickMs: 132,
    start: [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ],
    startDir: 'RIGHT',
    walls: [],
  },
  {
    id: 2,
    name: 'The Box',
    subtitle: 'Solid border · No wrap',
    wrapEdges: false,
    targetFood: 10,
    baseTickMs: 162,
    minTickMs: 122,
    start: [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ],
    startDir: 'RIGHT',
    walls: borderWalls(),
  },
  {
    id: 3,
    name: 'Tunnel',
    subtitle: 'Wrap gates · Side walls',
    wrapEdges: true,
    targetFood: 12,
    baseTickMs: 152,
    minTickMs: 112,
    start: [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ],
    startDir: 'RIGHT',
    walls: dedupe([
      ...cornerBrackets(4, 3),
      ...hLine(5, 14, 4),
      ...hLine(5, 14, 9),
    ]),
  },
  {
    id: 4,
    name: 'The Mill',
    subtitle: 'Pinwheel blades · Wrap edges',
    wrapEdges: true,
    targetFood: 14,
    baseTickMs: 146,
    minTickMs: 106,
    start: [
      { x: 5, y: 12 },
      { x: 4, y: 12 },
      { x: 3, y: 12 },
      { x: 2, y: 12 },
    ],
    startDir: 'RIGHT',
    walls: dedupe([
      ...vLine(5, 2, 7),
      ...hLine(11, 17, 3),
      ...hLine(2, 8, 10),
      ...vLine(14, 6, 11),
    ]),
  },
  {
    id: 5,
    name: 'Rails',
    subtitle: 'Twin tracks · Solid ends',
    wrapEdges: true,
    targetFood: 15,
    baseTickMs: 140,
    minTickMs: 100,
    start: [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ],
    startDir: 'RIGHT',
    walls: dedupe([
      ...hLine(0, 19, 0),
      ...hLine(0, 19, 13),
      ...hLine(3, 8, 4),
      ...hLine(11, 16, 4),
      ...hLine(3, 8, 9),
      ...hLine(11, 16, 9),
    ]),
  },
  {
    id: 6,
    name: 'Apartment',
    subtitle: 'Inner chamber · Wrap gates',
    wrapEdges: true,
    targetFood: 16,
    baseTickMs: 134,
    minTickMs: 96,
    start: [
      { x: 6, y: 11 },
      { x: 5, y: 11 },
      { x: 4, y: 11 },
      { x: 3, y: 11 },
    ],
    startDir: 'RIGHT',
    walls: dedupe([
      ...cornerBrackets(5, 3),
      ...hLine(5, 14, 3),
      ...hLine(5, 8, 8),
      ...hLine(11, 14, 8),
      ...vLine(5, 4, 8),
      ...vLine(14, 4, 8),
    ]),
  },
  {
    id: 7,
    name: 'Crossroad',
    subtitle: 'Central cross · Four quadrants',
    wrapEdges: true,
    targetFood: 18,
    baseTickMs: 128,
    minTickMs: 90,
    start: [
      { x: 5, y: 2 },
      { x: 4, y: 2 },
      { x: 3, y: 2 },
      { x: 2, y: 2 },
    ],
    startDir: 'RIGHT',
    walls: dedupe([
      ...hLine(9, 10, 0),
      ...hLine(9, 10, 13),
      ...vLine(0, 6, 7),
      ...vLine(19, 6, 7),
      ...hLine(6, 13, 6),
      ...hLine(6, 13, 7),
      ...vLine(9, 3, 10),
      ...vLine(10, 3, 10),
    ]),
  },
  {
    id: 8,
    name: 'Grand Citadel',
    subtitle: 'Master fortress · High speed',
    wrapEdges: true,
    targetFood: 20,
    baseTickMs: 120,
    minTickMs: 82,
    start: [
      { x: 6, y: 7 },
      { x: 5, y: 7 },
      { x: 4, y: 7 },
      { x: 3, y: 7 },
    ],
    startDir: 'RIGHT',
    walls: dedupe([
      ...cornerBrackets(4, 3),
      ...hLine(7, 12, 0),
      ...hLine(7, 12, 13),
      ...vLine(4, 4, 5),
      ...vLine(4, 8, 9),
      ...vLine(15, 4, 5),
      ...vLine(15, 8, 9),
      ...hLine(7, 12, 4),
      ...hLine(7, 12, 9),
    ]),
  },
];

export function buildWallSet(walls: Point[]): Set<string> {
  const set = new Set<string>();
  for (const w of walls) set.add(`${w.x},${w.y}`);
  return set;
}
