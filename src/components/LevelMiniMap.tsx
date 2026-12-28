import React from 'react';
import { GRID_COLS, GRID_ROWS } from '../game/levels';
import { LcdTheme, LevelDef } from '../game/types';

interface LevelMiniMapProps {
  level: LevelDef;
  theme: LcdTheme;
  locked: boolean;
}

export const LevelMiniMap: React.FC<LevelMiniMapProps> = ({ level, theme, locked }) => {
  return (
    <svg
      viewBox={`0 0 ${GRID_COLS} ${GRID_ROWS}`}
      className="w-full aspect-[10/7] rounded-[3px] block shrink-0"
      style={{
        backgroundColor: locked ? '#1F262E' : theme.bg,
        opacity: locked ? 0.55 : 1,
      }}
      aria-hidden="true"
    >
      {level.walls.map((w) => (
        <rect
          key={`${w.x}-${w.y}`}
          x={w.x + 0.08}
          y={w.y + 0.08}
          width={0.84}
          height={0.84}
          fill={locked ? '#485463' : theme.wall}
          rx={0.1}
        />
      ))}
      {!locked &&
        level.start.map((s, idx) => (
          <rect
            key={`s-${idx}`}
            x={s.x + 0.14}
            y={s.y + 0.14}
            width={0.72}
            height={0.72}
            fill={theme.ink}
            opacity={idx === 0 ? 1 : 0.72}
            rx={0.2}
          />
        ))}
    </svg>
  );
};
