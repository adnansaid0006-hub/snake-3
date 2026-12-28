import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Grid3X3, Play, RotateCcw, Star, Trophy } from 'lucide-react';
import { KeypadControls } from './components/KeypadControls';
import { LevelsPanel } from './components/LevelsPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LCD_THEMES, LEVELS } from './game/levels';
import { SnakeCanvas } from './game/SnakeCanvas';
import { nokiaAudio } from './game/sound';
import { DEFAULT_PROGRESS, loadProgress, saveProgress } from './game/storage';
import {
  Direction,
  GameState,
  HudSnapshot,
  LcdThemeId,
  MotionMode,
  PlayerProgress,
  SpeedPreset,
} from './game/types';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress();
    nokiaAudio.setMuted(loaded.muted);
    return loaded;
  });

  const [levelId, setLevelId] = useState<number>(() => {
    const loaded = loadProgress();
    return Math.min(LEVELS.length, Math.max(1, loaded.unlockedLevel));
  });

  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [runNonce, setRunNonce] = useState(0);
  const [activeDir, setActiveDir] = useState<Direction | null>(null);
  const [mobileLevelsOpen, setMobileLevelsOpen] = useState(false);
  const [hackMode, setHackMode] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    levelScore: 0,
    foodEaten: 0,
    targetFood: LEVELS[0].targetFood,
    bonusCaught: 0,
    bonusRemainingRatio: 0,
    deathReason: null,
    lastEarnedStars: 0,
    speedPct: 100,
  });

  const directionCommandRef = useRef<((dir: Direction) => void) | null>(null);
  const pressTimerRef = useRef<number | null>(null);

  const currentLevel = LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
  const theme = LCD_THEMES[progress.theme];

  const updateProgress = useCallback((updater: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const flashActiveDir = useCallback((dir: Direction) => {
    setActiveDir(dir);
    if (pressTimerRef.current) window.clearTimeout(pressTimerRef.current);
    pressTimerRef.current = window.setTimeout(() => setActiveDir(null), 110);
  }, []);

  const sendDirection = useCallback(
    (dir: Direction) => {
      nokiaAudio.unlock();
      flashActiveDir(dir);
      directionCommandRef.current?.(dir);
    },
    [flashActiveDir]
  );

  const startGame = useCallback(() => {
    nokiaAudio.unlock();
    nokiaAudio.playButton();
    setRunNonce((n) => n + 1);
    setGameState('PLAYING');
  }, []);

  const togglePlayPause = useCallback(() => {
    nokiaAudio.unlock();
    nokiaAudio.playButton();
    setGameState((prev) => {
      if (prev === 'PLAYING') return 'PAUSED';
      if (prev === 'PAUSED') return 'PLAYING';
      setRunNonce((n) => n + 1);
      return 'PLAYING';
    });
  }, []);

  const restartLevel = useCallback(() => {
    nokiaAudio.unlock();
    nokiaAudio.playButton();
    setRunNonce((n) => n + 1);
    setGameState('PLAYING');
  }, []);

  const selectLevel = useCallback((id: number) => {
    nokiaAudio.unlock();
    nokiaAudio.playButton();
    setLevelId(id);
    setRunNonce((n) => n + 1);
    setGameState('PLAYING');
    setMobileLevelsOpen(false);
  }, []);

  const goToNextLevel = useCallback(() => {
    nokiaAudio.unlock();
    nokiaAudio.playButton();
    if (levelId < LEVELS.length) {
      setLevelId((id) => id + 1);
    } else {
      setLevelId(1);
    }
    setRunNonce((n) => n + 1);
    setGameState('PLAYING');
  }, [levelId]);

  const handleToggleMute = useCallback(() => {
    updateProgress((prev) => {
      const nextMuted = !prev.muted;
      nokiaAudio.setMuted(nextMuted);
      if (!nextMuted) {
        nokiaAudio.unlock();
        nokiaAudio.playButton();
      }
      return { ...prev, muted: nextMuted };
    });
  }, [updateProgress]);

  const handleChangeTheme = useCallback(
    (nextTheme: LcdThemeId) => {
      nokiaAudio.playButton();
      updateProgress((prev) => ({ ...prev, theme: nextTheme }));
    },
    [updateProgress]
  );

  const handleChangeMotion = useCallback(
    (motionMode: MotionMode) => {
      nokiaAudio.playButton();
      updateProgress((prev) => ({ ...prev, motionMode }));
    },
    [updateProgress]
  );

  const handleChangeSpeed = useCallback(
    (speedPreset: SpeedPreset) => {
      nokiaAudio.playButton();
      updateProgress((prev) => ({ ...prev, speedPreset }));
    },
    [updateProgress]
  );

  const handleActivateHackMode = useCallback(() => {
    nokiaAudio.unlock();
    nokiaAudio.playBonusEat();
    setHackMode(true);
  }, []);

  const handleDisableHackMode = useCallback(() => {
    nokiaAudio.playButton();
    setHackMode(false);
  }, []);

  const handleResetProgress = useCallback(() => {
    nokiaAudio.playButton();
    const reset: PlayerProgress = {
      ...DEFAULT_PROGRESS,
      theme: progress.theme,
      motionMode: progress.motionMode,
      speedPreset: progress.speedPreset,
      muted: progress.muted,
    };
    saveProgress(reset);
    setProgress(reset);
    setHackMode(false);
    setLevelId(1);
    setRunNonce((n) => n + 1);
    setGameState('TITLE');
  }, [progress.theme, progress.motionMode, progress.speedPreset, progress.muted]);

  const handleLevelComplete = useCallback(
    (finalLevelScore: number, _bonusCaught: number, stars: number) => {
      updateProgress((prev) => {
        const prevBest = prev.bestScores[levelId] || 0;
        const bestScores = {
          ...prev.bestScores,
          [levelId]: Math.max(prevBest, finalLevelScore),
        };
        const prevStars = prev.stars[levelId] || 0;
        const nextStars = {
          ...prev.stars,
          [levelId]: Math.max(prevStars, stars),
        };
        const completedSet = new Set(prev.completedLevels);
        completedSet.add(levelId);
        const totalHighScore = Object.values(bestScores).reduce((a, b) => a + b, 0);
        const unlockedLevel = Math.min(LEVELS.length, Math.max(prev.unlockedLevel, levelId + 1));

        return {
          ...prev,
          bestScores,
          stars: nextStars,
          completedLevels: Array.from(completedSet),
          totalHighScore,
          unlockedLevel,
        };
      });

      setHud((prev) => ({
        ...prev,
        score: finalLevelScore,
        levelScore: finalLevelScore,
        lastEarnedStars: stars,
      }));

      setGameState(levelId === LEVELS.length ? 'ALL_CLEARED' : 'LEVEL_COMPLETE');
    },
    [levelId, updateProgress]
  );

  const handleGameOver = useCallback(
    (finalLevelScore: number, reason: 'wall' | 'self') => {
      updateProgress((prev) => {
        const prevBest = prev.bestScores[levelId] || 0;
        if (finalLevelScore <= prevBest) return prev;
        const bestScores = { ...prev.bestScores, [levelId]: finalLevelScore };
        const totalHighScore = Object.values(bestScores).reduce((a, b) => a + b, 0);
        return { ...prev, bestScores, totalHighScore };
      });

      setHud((prev) => ({
        ...prev,
        score: finalLevelScore,
        levelScore: finalLevelScore,
        deathReason: reason,
      }));

      setGameState('GAME_OVER');
    },
    [levelId, updateProgress]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const keyMap: Record<string, Direction> = {
        ArrowUp: 'UP',
        KeyW: 'UP',
        Digit2: 'UP',
        Numpad2: 'UP',
        ArrowDown: 'DOWN',
        KeyS: 'DOWN',
        Digit8: 'DOWN',
        Numpad8: 'DOWN',
        ArrowLeft: 'LEFT',
        KeyA: 'LEFT',
        Digit4: 'LEFT',
        Numpad4: 'LEFT',
        ArrowRight: 'RIGHT',
        KeyD: 'RIGHT',
        Digit6: 'RIGHT',
        Numpad6: 'RIGHT',
      };

      const mappedDir = keyMap[e.code];
      if (mappedDir) {
        e.preventDefault();
        sendDirection(mappedDir);
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'LEVEL_COMPLETE') {
          goToNextLevel();
        } else if (gameState === 'GAME_OVER' || gameState === 'ALL_CLEARED') {
          restartLevel();
        } else {
          togglePlayPause();
        }
        return;
      }

      if (e.code === 'Enter') {
        e.preventDefault();
        if (gameState === 'LEVEL_COMPLETE') {
          goToNextLevel();
        } else if (gameState === 'TITLE' || gameState === 'GAME_OVER' || gameState === 'ALL_CLEARED') {
          startGame();
        } else if (gameState === 'PAUSED') {
          setGameState('PLAYING');
        }
        return;
      }

      if (e.code === 'KeyR') {
        e.preventDefault();
        restartLevel();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, sendDirection, togglePlayPause, startGame, restartLevel, goToNextLevel]);

  const progressRatio = Math.min(1, hud.foodEaten / Math.max(1, currentLevel.targetFood));
  const bestForLevel = progress.bestScores[levelId] || 0;

  return (
    <div className="studio-backdrop min-h-[100dvh] w-full flex flex-col justify-center items-center px-3 py-3 sm:px-6 sm:py-5">
      <div className="w-full max-w-[1060px] grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_minmax(320px,1fr)] gap-5 lg:gap-7 items-center">
        <main className="nokia-shell w-full max-w-[560px] mx-auto rounded-[28px] p-4 sm:p-5 border border-white/12 flex flex-col gap-3">
          <div className="flex items-center justify-between px-1 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex flex-col gap-1 shrink-0" aria-hidden="true">
                <div className="flex gap-1">
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                </div>
                <div className="flex gap-1">
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                  <span className="w-1 h-1 rounded-full bg-black/60" />
                </div>
              </div>
              <h1 className="text-base sm:text-lg font-bold tracking-[0.12em] text-[#D8E0E8] m-0 whitespace-nowrap">
                SNAKE <span className="text-[#9AA8B5] font-medium">1.3</span>
              </h1>
            </div>

            <div className="flex items-center gap-2 shrink-0 lg:hidden">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => setMobileLevelsOpen(true)}
                className="h-8 px-3 rounded-lg bg-[#232A32] border border-white/12 text-xs font-semibold text-[#E6EAEE] flex items-center gap-1.5 cursor-pointer"
                aria-label="Open levels menu"
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                <span>Levels</span>
              </button>
            </div>
          </div>

          <div className="lcd-bezel rounded-[16px] p-2.5 sm:p-3 border border-black/40">
            <div
              className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-t-[6px] border-b font-mono tabular-nums text-[11px] sm:text-xs font-bold"
              style={{
                backgroundColor: theme.bgDark,
                borderColor: theme.inkSoft,
                color: theme.ink,
              }}
            >
              <span className="whitespace-nowrap">
                LVL {currentLevel.id} · {currentLevel.name}
              </span>
              <div className="flex items-center gap-2.5 shrink-0">
                {hackMode && (
                  <span
                    className="px-1.5 py-0.5 rounded-[3px] text-[10px] leading-none"
                    style={{ backgroundColor: theme.ink, color: theme.bg }}
                  >
                    AUTO
                  </span>
                )}
                <span>
                  {hud.foodEaten}/{currentLevel.targetFood}
                </span>
                <span>{String(hud.score).padStart(4, '0')}</span>
              </div>
            </div>

            <div className="relative w-full aspect-[10/7] rounded-b-[6px] overflow-hidden">
              <SnakeCanvas
                level={currentLevel}
                gameState={gameState}
                themeId={progress.theme}
                motionMode={progress.motionMode}
                speedPreset={progress.speedPreset}
                hackMode={hackMode}
                runNonce={runNonce}
                directionCommandRef={directionCommandRef}
                onHudChange={setHud}
                onLevelComplete={handleLevelComplete}
                onGameOver={handleGameOver}
                onFirstSwipeStart={startGame}
              />

              {gameState === 'TITLE' && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                  style={{ backgroundColor: `${theme.bg}CC`, color: theme.ink }}
                >
                  <div className="font-mono text-[11px] font-bold tracking-[0.2em] opacity-85 mb-1">
                    LEVEL {currentLevel.id} OF {LEVELS.length}
                  </div>
                  <div
                    className="text-2xl sm:text-4xl font-bold tracking-wider leading-none mb-1"
                    style={{ fontFamily: 'Silkscreen, monospace' }}
                  >
                    SNAKE 1.3
                  </div>
                  <div className="text-xs sm:text-sm font-semibold opacity-90 mb-4">
                    {currentLevel.name} · {currentLevel.subtitle}
                  </div>
                  <button
                    type="button"
                    onClick={startGame}
                    className="px-6 py-2.5 rounded-[8px] font-mono text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
                    style={{
                      backgroundColor: theme.ink,
                      color: theme.bg,
                    }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>PLAY LEVEL {currentLevel.id}</span>
                  </button>
                </div>
              )}

              {gameState === 'PAUSED' && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                  style={{ backgroundColor: `${theme.bg}D9`, color: theme.ink }}
                >
                  <div
                    className="text-xl sm:text-3xl font-bold tracking-wider mb-3"
                    style={{ fontFamily: 'Silkscreen, monospace' }}
                  >
                    PAUSED
                  </div>
                  <button
                    type="button"
                    onClick={() => setGameState('PLAYING')}
                    className="px-5 py-2 rounded-[8px] font-mono text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer"
                    style={{ backgroundColor: theme.ink, color: theme.bg }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>RESUME</span>
                  </button>
                </div>
              )}

              {gameState === 'LEVEL_COMPLETE' && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                  style={{ backgroundColor: `${theme.bg}E6`, color: theme.ink }}
                >
                  <div className="flex items-center gap-1 mb-1.5">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className="w-5 h-5 sm:w-6 sm:h-6"
                        style={{
                          fill: n <= hud.lastEarnedStars ? theme.ink : 'transparent',
                          color: theme.ink,
                        }}
                      />
                    ))}
                  </div>
                  <div
                    className="text-lg sm:text-2xl font-bold tracking-wide leading-tight mb-1"
                    style={{ fontFamily: 'Silkscreen, monospace' }}
                  >
                    LEVEL {currentLevel.id} CLEAR
                  </div>
                  <div className="font-mono text-xs font-bold opacity-90 mb-4 tabular-nums">
                    Score {hud.levelScore} · Level {currentLevel.id + 1} Unlocked
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={goToNextLevel}
                      className="px-5 py-2 rounded-[8px] font-mono text-xs sm:text-sm font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
                      style={{ backgroundColor: theme.ink, color: theme.bg }}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>NEXT LEVEL</span>
                    </button>
                    <button
                      type="button"
                      onClick={restartLevel}
                      className="px-3.5 py-2 rounded-[8px] font-mono text-xs font-bold border-2 cursor-pointer"
                      style={{ borderColor: theme.ink, color: theme.ink }}
                    >
                      REPLAY
                    </button>
                  </div>
                </div>
              )}

              {gameState === 'GAME_OVER' && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                  style={{ backgroundColor: `${theme.bg}E6`, color: theme.ink }}
                >
                  <div
                    className="text-xl sm:text-3xl font-bold tracking-wide leading-tight mb-1"
                    style={{ fontFamily: 'Silkscreen, monospace' }}
                  >
                    GAME OVER
                  </div>
                  <div className="font-mono text-xs font-bold opacity-90 mb-4 tabular-nums">
                    {hud.deathReason === 'wall' ? 'Hit wall' : 'Bit tail'} · Score {hud.levelScore} · Best {bestForLevel}
                  </div>
                  <button
                    type="button"
                    onClick={restartLevel}
                    className="px-5 py-2 rounded-[8px] font-mono text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer"
                    style={{ backgroundColor: theme.ink, color: theme.bg }}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>TRY AGAIN</span>
                  </button>
                </div>
              )}

              {gameState === 'ALL_CLEARED' && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center"
                  style={{ backgroundColor: `${theme.bg}EB`, color: theme.ink }}
                >
                  <Trophy className="w-7 h-7 sm:w-8 sm:h-8 mb-1.5" />
                  <div
                    className="text-lg sm:text-2xl font-bold tracking-wide mb-1"
                    style={{ fontFamily: 'Silkscreen, monospace' }}
                  >
                    ALL 8 CLEARED
                  </div>
                  <div className="font-mono text-xs font-bold opacity-90 mb-4 tabular-nums">
                    Total High Score {progress.totalHighScore}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={restartLevel}
                      className="px-4 py-2 rounded-[8px] font-mono text-xs font-bold cursor-pointer"
                      style={{ backgroundColor: theme.ink, color: theme.bg }}
                    >
                      REPLAY LVL 8
                    </button>
                    <button
                      type="button"
                      onClick={() => selectLevel(1)}
                      className="px-4 py-2 rounded-[8px] font-mono text-xs font-bold border-2 cursor-pointer"
                      style={{ borderColor: theme.ink, color: theme.ink }}
                    >
                      LEVEL 1
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-2 h-1.5 w-full rounded-full bg-black/45 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${Math.round(progressRatio * 100)}%`,
                  backgroundColor: theme.bg,
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-1 text-[11px] sm:text-xs font-mono tabular-nums text-[#9BA7B4]">
            <span>
              Best {bestForLevel}
              <span className="mx-1.5" aria-hidden="true">·</span>
              {currentLevel.wrapEdges ? 'Wrap Edges' : 'Solid Border'}
            </span>
            <span>
              Unlocked {progress.unlockedLevel}/{LEVELS.length}
            </span>
          </div>

          <KeypadControls
            gameState={gameState}
            muted={progress.muted}
            activeDir={activeDir}
            onDirection={sendDirection}
            onTogglePlayPause={togglePlayPause}
            onRestart={restartLevel}
            onToggleMute={handleToggleMute}
          />
        </main>

        <aside className="hidden lg:block h-[710px] max-h-[92dvh]">
          <LevelsPanel
            currentLevelId={levelId}
            progress={progress}
            hackMode={hackMode}
            onActivateHackMode={handleActivateHackMode}
            onDisableHackMode={handleDisableHackMode}
            onSelectLevel={selectLevel}
            onChangeTheme={handleChangeTheme}
            onChangeMotion={handleChangeMotion}
            onChangeSpeed={handleChangeSpeed}
            onResetProgress={handleResetProgress}
          />
        </aside>
      </div>

      {mobileLevelsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 lg:hidden"
          onClick={() => setMobileLevelsOpen(false)}
        >
          <div
            className="w-full max-w-[460px] max-h-[90dvh] h-[85dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            <LevelsPanel
              currentLevelId={levelId}
              progress={progress}
              hackMode={hackMode}
              onActivateHackMode={handleActivateHackMode}
              onDisableHackMode={handleDisableHackMode}
              onSelectLevel={selectLevel}
              onChangeTheme={handleChangeTheme}
              onChangeMotion={handleChangeMotion}
              onChangeSpeed={handleChangeSpeed}
              onResetProgress={handleResetProgress}
              onClose={() => setMobileLevelsOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
