import React from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Direction, GameState } from '../game/types';

interface KeypadControlsProps {
  gameState: GameState;
  muted: boolean;
  activeDir: Direction | null;
  onDirection: (dir: Direction) => void;
  onTogglePlayPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

export const KeypadControls: React.FC<KeypadControlsProps> = ({
  gameState,
  muted,
  activeDir,
  onDirection,
  onTogglePlayPause,
  onRestart,
  onToggleMute,
}) => {
  const triggerDir = (dir: Direction) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onDirection(dir);
  };

  const isPlaying = gameState === 'PLAYING';
  const playLabel = isPlaying ? 'Pause' : gameState === 'PAUSED' ? 'Resume' : 'Play';

  return (
    <div className="flex flex-col gap-3 pt-2">
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={onTogglePlayPause}
          className="tactile-soft-key h-10 rounded-[10px] border border-white/10 text-[#E6EAEE] flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
          aria-label={playLabel}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span className="whitespace-nowrap">{playLabel}</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="tactile-soft-key h-10 rounded-[10px] border border-white/10 text-[#E6EAEE] flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
          aria-label="Restart level"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="whitespace-nowrap">Restart</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="tactile-soft-key h-10 rounded-[10px] border border-white/10 text-[#E6EAEE] flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wide cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-[#9AA6B2]" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span className="whitespace-nowrap">{muted ? 'Muted' : 'Sound'}</span>
        </button>
      </div>

      <div className="flex items-center justify-center pt-1">
        <div className="grid grid-cols-3 grid-rows-3 gap-2 w-[212px] sm:w-[228px]">
          <div />
          <button
            type="button"
            onPointerDown={triggerDir('UP')}
            data-pressed={activeDir === 'UP' ? 'true' : 'false'}
            className="tactile-key h-[54px] sm:h-[58px] rounded-[14px] border border-white/12 flex flex-col items-center justify-center text-[#F1F5F8] cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
            aria-label="Move up"
          >
            <ChevronUp className="w-6 h-6 -mb-1" />
            <span className="text-[10px] font-mono text-[#A8B4C0] leading-none">2</span>
          </button>
          <div />

          <button
            type="button"
            onPointerDown={triggerDir('LEFT')}
            data-pressed={activeDir === 'LEFT' ? 'true' : 'false'}
            className="tactile-key h-[54px] sm:h-[58px] rounded-[14px] border border-white/12 flex flex-col items-center justify-center text-[#F1F5F8] cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
            aria-label="Move left"
          >
            <ChevronLeft className="w-6 h-6 -mb-1" />
            <span className="text-[10px] font-mono text-[#A8B4C0] leading-none">4</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            className="tactile-soft-key h-[54px] sm:h-[58px] rounded-full border border-white/15 flex items-center justify-center text-[11px] font-semibold tracking-wider text-[#C6D0DA] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
            aria-label="Start or pause"
          >
            <span className="whitespace-nowrap">
              {gameState === 'PLAYING' ? 'PAUSE' : 'OK'}
            </span>
          </button>

          <button
            type="button"
            onPointerDown={triggerDir('RIGHT')}
            data-pressed={activeDir === 'RIGHT' ? 'true' : 'false'}
            className="tactile-key h-[54px] sm:h-[58px] rounded-[14px] border border-white/12 flex flex-col items-center justify-center text-[#F1F5F8] cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
            aria-label="Move right"
          >
            <ChevronRight className="w-6 h-6 -mb-1" />
            <span className="text-[10px] font-mono text-[#A8B4C0] leading-none">6</span>
          </button>

          <div />
          <button
            type="button"
            onPointerDown={triggerDir('DOWN')}
            data-pressed={activeDir === 'DOWN' ? 'true' : 'false'}
            className="tactile-key h-[54px] sm:h-[58px] rounded-[14px] border border-white/12 flex flex-col items-center justify-center text-[#F1F5F8] cursor-pointer select-none touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9BBC0F]"
            aria-label="Move down"
          >
            <ChevronDown className="w-6 h-6 -mb-1" />
            <span className="text-[10px] font-mono text-[#A8B4C0] leading-none">8</span>
          </button>
          <div />
        </div>
      </div>

      <p className="text-center text-[11px] text-[#8B97A4] tracking-wide m-0">
        Arrows / WASD / 2·4·6·8 or swipe screen
      </p>
    </div>
  );
};
