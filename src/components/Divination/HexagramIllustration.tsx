import React from 'react';
import type { HexagramForce } from '../../features/divination/types';

const HEXAGRAM_FORCE_LABELS = ['天', '地', '雷', '风', '水', '火', '山', '泽'] as const;

const getHexagramForces = (title: string): HexagramForce[] =>
  HEXAGRAM_FORCE_LABELS.filter((label) => title.includes(label));

const HexagramForceGlyph: React.FC<{ force: HexagramForce }> = ({ force }) => {
  switch (force) {
    case '天':
      return (
        <div className="flex flex-col gap-1.5">
          <div className="h-[3px] w-10 bg-white" />
          <div className="h-[3px] w-8 bg-white" />
          <div className="h-[3px] w-10 bg-white" />
        </div>
      );
    case '地':
      return (
        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-3 w-3 border-2 border-white" />
          <div className="h-3 w-3 border-2 border-white" />
          <div className="h-3 w-3 border-2 border-white" />
          <div className="h-3 w-3 border-2 border-white" />
        </div>
      );
    case '雷':
      return <div className="h-10 w-10 rotate-[-18deg] border-b-[4px] border-l-[4px] border-white" />;
    case '风':
      return (
        <div className="flex flex-col gap-2">
          <div className="h-[3px] w-10 rounded-full bg-white" />
          <div className="h-[3px] w-7 rounded-full bg-white/85" />
          <div className="h-[3px] w-9 rounded-full bg-white/70" />
        </div>
      );
    case '水':
      return (
        <div className="flex flex-col gap-2">
          <div className="h-[3px] w-10 rounded-full bg-white/90" />
          <div className="h-[3px] w-10 translate-x-2 rounded-full bg-white/75" />
          <div className="h-[3px] w-10 rounded-full bg-white/90" />
        </div>
      );
    case '火':
      return <div className="h-10 w-8 rounded-[30%] border-[3px] border-white rotate-45" />;
    case '山':
      return (
        <div className="flex items-end gap-1">
          <div className="h-0 w-0 border-b-[18px] border-l-[10px] border-r-[10px] border-b-white border-l-transparent border-r-transparent" />
          <div className="h-0 w-0 border-b-[26px] border-l-[12px] border-r-[12px] border-b-white border-l-transparent border-r-transparent" />
          <div className="h-0 w-0 border-b-[16px] border-l-[9px] border-r-[9px] border-b-white border-l-transparent border-r-transparent" />
        </div>
      );
    case '泽':
      return (
        <div className="relative h-10 w-12">
          <div className="absolute bottom-0 left-0 h-6 w-12 rounded-b-full border-b-[3px] border-white" />
          <div className="absolute bottom-2 left-2 h-5 w-8 rounded-b-full border-b-[3px] border-white/80" />
        </div>
      );
  }
};

const HexagramLine: React.FC<{ yang: boolean; moving: boolean }> = ({ yang, moving }) => {
  const lineClassName = moving ? 'bg-comic-accent shadow-[0_0_12px_rgba(255,106,0,0.85)]' : 'bg-white';

  if (yang) {
    return <div className={`h-3 w-full border border-black/20 ${lineClassName}`} />;
  }

  return (
    <div className="flex w-full items-center gap-3">
      <div className={`h-3 flex-1 border border-black/20 ${lineClassName}`} />
      <div className={`h-3 flex-1 border border-black/20 ${lineClassName}`} />
    </div>
  );
};

export const HexagramIllustration: React.FC<{
  title: string;
  subtitle: string;
  lines: Array<{ lineNumber: number; originalBinary: 0 | 1; changedBinary: 0 | 1; isMoving: boolean }>;
  useChanged?: boolean;
}> = ({ title, subtitle, lines, useChanged = false }) => {
  const orderedLines = [...lines].sort((left, right) => right.lineNumber - left.lineNumber);
  const forces = getHexagramForces(title);

  return (
    <div className="relative overflow-hidden comic-panel border-4 border-comic-accent bg-black/90 p-4 shadow-[8px_8px_0px_rgba(0,0,0,0.55)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,106,0,0.24),transparent_38%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(0,0,0,0.5))]" />
      <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-black italic text-comic-accent">{title}</div>
            <div className="text-[11px] font-black uppercase tracking-[0.14em] text-white/70">{subtitle}</div>
          </div>
          <div className="border-[3px] border-black bg-comic-accent px-2 py-1 text-[10px] font-black italic uppercase tracking-[0.14em] text-black">
            {useChanged ? '变卦' : '主卦'}
          </div>
        </div>
        {forces.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {forces.slice(0, 2).map((force) => (
              <div
                key={`${title}-${force}`}
                className="flex h-14 min-w-[64px] items-center justify-center border-[3px] border-white/25 bg-black/30 px-3"
              >
                <HexagramForceGlyph force={force} />
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-col gap-3">
          {orderedLines.map((line) => (
            <HexagramLine
              key={`${title}-${line.lineNumber}`}
              yang={useChanged ? line.changedBinary === 1 : line.originalBinary === 1}
              moving={line.isMoving}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
