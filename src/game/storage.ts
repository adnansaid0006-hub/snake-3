import { LcdThemeId, MotionMode, PlayerProgress, SpeedPreset } from './types';

const STORAGE_KEY = 'classic_snake_3035_progress_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  unlockedLevel: 1,
  bestScores: {},
  stars: {},
  completedLevels: [],
  totalHighScore: 0,
  theme: 'classic',
  motionMode: 'smooth',
  speedPreset: 'classic',
  muted: false,
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;

    const validThemes: LcdThemeId[] = ['classic', 'amber', 'ice'];
    const validMotions: MotionMode[] = ['smooth', 'pixel'];
    const validSpeeds: SpeedPreset[] = ['relaxed', 'classic', 'turbo'];

    return {
      unlockedLevel:
        typeof parsed.unlockedLevel === 'number' && parsed.unlockedLevel >= 1
          ? Math.min(8, Math.floor(parsed.unlockedLevel))
          : 1,
      bestScores:
        parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
      completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
      totalHighScore:
        typeof parsed.totalHighScore === 'number' && parsed.totalHighScore >= 0
          ? parsed.totalHighScore
          : 0,
      theme: validThemes.includes(parsed.theme as LcdThemeId) ? (parsed.theme as LcdThemeId) : 'classic',
      motionMode: validMotions.includes(parsed.motionMode as MotionMode)
        ? (parsed.motionMode as MotionMode)
        : 'smooth',
      speedPreset: validSpeeds.includes(parsed.speedPreset as SpeedPreset)
        ? (parsed.speedPreset as SpeedPreset)
        : 'classic',
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private mode failures
  }
}
