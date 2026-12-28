import React, { useState } from 'react';
import { Lock, Star, Trash2, X } from 'lucide-react';
import { LCD_THEMES, LEVELS, SPEED_MULTIPLIERS } from '../game/levels';
import { LcdThemeId, MotionMode, PlayerProgress, SpeedPreset } from '../game/types';
import { LevelMiniMap } from './LevelMiniMap';
import { PWAInstallButton } from './PWAInstallButton';

const HACK_CODE = 'snake1.3.hack01';
const REVEAL_CODE = 'adnansaid';

interface LevelsPanelProps {
  currentLevelId: number;
  progress: PlayerProgress;
  hackMode: boolean;
  onActivateHackMode: () => void;
  onDisableHackMode: () => void;
  onSelectLevel: (levelId: number) => void;
  onChangeTheme: (theme: LcdThemeId) => void;
  onChangeMotion: (motion: MotionMode) => void;
  onChangeSpeed: (speed: SpeedPreset) => void;
  onResetProgress: () => void;
  onClose?: () => void;
}

export const LevelsPanel: React.FC<LevelsPanelProps> = ({
  currentLevelId,
  progress,
  hackMode,
  onActivateHackMode,
  onDisableHackMode,
  onSelectLevel,
  onChangeTheme,
  onChangeMotion,
  onChangeSpeed,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<'idle' | 'ok' | 'revealed' | 'error'>('idle');
  const [copied, setCopied] = useState(false);
  const theme = LCD_THEMES[progress.theme];
  const totalStars = Object.values(progress.stars).reduce((acc, s) => acc + s, 0);

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = codeInput.trim();
    if (cleaned === HACK_CODE) {
      setCodeFeedback('ok');
      setCodeInput('');
      setCopied(false);
      onActivateHackMode();
    } else if (cleaned === REVEAL_CODE) {
      setCodeFeedback('revealed');
      setCodeInput('');
      setCopied(false);
    } else {
      setCodeFeedback('error');
    }
  };

  const handleCopyCode = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(HACK_CODE).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col h-full bg-[#191F26] border border-white/10 rounded-[18px] p-5 text-[#E6EAEE]">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/8">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#F1F5F8] m-0">
            Levels & Settings
          </h2>
          <div className="flex items-center gap-2 text-xs text-[#9AA6B2] font-mono tabular-nums mt-1">
            <span>Unlocked {progress.unlockedLevel}/{LEVELS.length}</span>
            <span aria-hidden="true">·</span>
            <span>Stars {totalStars}/{LEVELS.length * 3}</span>
            <span aria-hidden="true">·</span>
            <span>Best {progress.totalHighScore}</span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-white/10 flex items-center justify-center text-[#C2CCD6] hover:bg-white/6 cursor-pointer"
            aria-label="Close levels panel"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 py-3.5 overflow-y-auto flex-1">
        {LEVELS.map((lvl) => {
          const locked = lvl.id > progress.unlockedLevel;
          const active = lvl.id === currentLevelId;
          const completed = progress.completedLevels.includes(lvl.id);
          const stars = progress.stars[lvl.id] || 0;
          const best = progress.bestScores[lvl.id] || 0;

          return (
            <button
              key={lvl.id}
              type="button"
              disabled={locked}
              onClick={() => onSelectLevel(lvl.id)}
              className={`group text-left rounded-[12px] p-2.5 border transition-all flex flex-col gap-2 ${
                locked
                  ? 'border-white/5 bg-[#151A20] opacity-65 cursor-not-allowed'
                  : active
                    ? 'border-[#9BBC0F] bg-[#222B20] cursor-pointer'
                    : 'border-white/8 bg-[#1E252D] hover:border-white/25 cursor-pointer'
              }`}
              aria-label={locked ? `Level ${lvl.id} locked` : `Play level ${lvl.id}: ${lvl.name}`}
            >
              <div className="relative">
                <LevelMiniMap level={lvl} theme={theme} locked={locked} />
                {locked && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Lock className="w-4 h-4 text-[#8C99A6]" />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-[#F1F5F8] truncate">
                    {lvl.id}. {lvl.name}
                  </span>
                  {completed && (
                    <span className="flex items-center gap-0.5 shrink-0" aria-label={`${stars} stars`}>
                      {[1, 2, 3].map((n) => (
                        <Star
                          key={n}
                          className={`w-2.5 h-2.5 ${
                            n <= stars ? 'fill-[#E8C547] text-[#E8C547]' : 'text-[#4B5663]'
                          }`}
                        />
                      ))}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#8F9BA8]">
                  <span>{locked ? 'Locked' : `${lvl.targetFood} food`}</span>
                  {best > 0 && <span>{best}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="pt-3.5 border-t border-white/8 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#A8B4C0] whitespace-nowrap">Screen</span>
          <div className="flex items-center gap-1 bg-[#12161B] p-1 rounded-lg border border-white/6">
            {(Object.keys(LCD_THEMES) as LcdThemeId[]).map((tId) => {
              const t = LCD_THEMES[tId];
              const isSelected = progress.theme === tId;
              return (
                <button
                  key={tId}
                  type="button"
                  onClick={() => onChangeTheme(tId)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#2A333D] text-[#F1F5F8]'
                      : 'text-[#8B97A4] hover:text-[#D5DEE7]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] border border-black/30 shrink-0"
                    style={{ backgroundColor: t.bg }}
                  />
                  <span>{tId === 'classic' ? 'Green' : tId === 'amber' ? 'Amber' : 'Blue'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#A8B4C0] whitespace-nowrap">Motion</span>
          <div className="flex items-center gap-1 bg-[#12161B] p-1 rounded-lg border border-white/6">
            {(['smooth', 'pixel'] as MotionMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeMotion(mode)}
                className={`px-3 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  progress.motionMode === mode
                    ? 'bg-[#2A333D] text-[#F1F5F8]'
                    : 'text-[#8B97A4] hover:text-[#D5DEE7]'
                }`}
              >
                {mode === 'smooth' ? 'Smooth Glide' : 'Classic Pixel'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#A8B4C0] whitespace-nowrap">Speed</span>
          <div className="flex items-center gap-1 bg-[#12161B] p-1 rounded-lg border border-white/6">
            {(Object.keys(SPEED_MULTIPLIERS) as SpeedPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChangeSpeed(preset)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  progress.speedPreset === preset
                    ? 'bg-[#2A333D] text-[#F1F5F8]'
                    : 'text-[#8B97A4] hover:text-[#D5DEE7]'
                }`}
              >
                {SPEED_MULTIPLIERS[preset].label}
              </button>
            ))}
          </div>
        </div>

        {/* Hack Code (Snake) Section */}
        <div className="pt-2 border-t border-white/8">
          <label
            htmlFor="snake-hack-code-input"
            className="block text-xs font-bold text-[#C2E336] tracking-wide mb-1"
          >
            Hack Code (Snake)
          </label>
          {hackMode ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#9BBC0F]/50 bg-[#1E2A16] px-3 py-2">
              <span className="text-xs font-mono font-bold text-[#C2E336]">
                Hack Mode: ON · Auto-Playing
              </span>
              <button
                type="button"
                onClick={() => {
                  onDisableHackMode();
                  setCodeFeedback('idle');
                }}
                className="px-2.5 py-1 rounded-md bg-[#2D3A24] hover:bg-[#3A4A2E] text-[11px] font-semibold text-[#E6F0DE] cursor-pointer whitespace-nowrap"
              >
                Turn Off
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitCode} className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#9AA6B2] leading-snug">
                Type hack code below to auto-play and clear levels:
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  id="snake-hack-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    if (codeFeedback === 'error') setCodeFeedback('idle');
                  }}
                  placeholder="Enter hack code"
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#12161B] border border-white/15 text-xs font-mono text-[#F1F5F8] placeholder:text-[#6E7A87] focus:outline-none focus:border-[#9BBC0F]"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg bg-[#9BBC0F] hover:bg-[#ADD018] text-[11px] font-bold text-[#0F260A] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Activate
                </button>
              </div>
              {codeFeedback === 'revealed' && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#9BBC0F]/40 bg-[#1B2615] px-2.5 py-1.5 mt-0.5">
                  <span className="text-[11px] font-mono text-[#C2E336] select-all">
                    Code: <strong>{HACK_CODE}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-2 py-0.5 rounded bg-[#2D3A24] hover:bg-[#3A4A2E] text-[10px] font-semibold text-[#E6F0DE] cursor-pointer whitespace-nowrap"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
              {codeFeedback === 'error' && (
                <span className="text-[11px] text-[#E57373] font-mono">
                  Invalid code
                </span>
              )}
            </form>
          )}
        </div>

        <div className="pt-0.5 flex items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs text-[#8B97A4] hover:text-[#D5DEE7] flex items-center gap-1.5 cursor-pointer py-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset saved progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#E2B75B]">Lock levels again?</span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded-md bg-[#B9382C] text-white font-medium cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-md bg-[#2A333D] text-[#D5DEE7] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
};
