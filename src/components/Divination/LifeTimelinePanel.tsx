import React from 'react';
import { useMobile } from '../../hooks/useMobile';
import type { LifeTimelineEntry, LifeTimelineStatus } from '../../features/divination/types';
import { LIFE_TIMELINE_PAD_COPY } from '../../features/divination/lifePath';

const clampNumber = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const LifeTimelineGlyph: React.FC<{ stageKey?: string }> = ({ stageKey }) => {
  const sharedProps = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  const renderSketch = () => {
    switch (stageKey) {
      case '0-10':
        return (
          <>
            <circle cx="78" cy="48" r="12" {...sharedProps} />
            <path d="M68 54 Q60 56 51 60" {...sharedProps} />
            <path d="M51 60 Q40 65 32 71" {...sharedProps} />
            <path d="M67 59 L78 74" {...sharedProps} />
            <path d="M55 63 L64 78" {...sharedProps} />
            <path d="M46 66 L40 82" {...sharedProps} />
            <path d="M34 72 L28 85" {...sharedProps} />
            <path d="M20 92 H96" {...sharedProps} />
          </>
        );
      case '11-20':
        return (
          <>
            <circle cx="52" cy="28" r="10" {...sharedProps} />
            <path d="M52 38 L52 74" {...sharedProps} />
            <path d="M52 47 L34 58" {...sharedProps} />
            <path d="M52 47 L68 42" {...sharedProps} />
            <path d="M52 74 L38 95" {...sharedProps} />
            <path d="M52 74 L68 95" {...sharedProps} />
            <path d="M24 98 H96" {...sharedProps} />
          </>
        );
      case '21-30':
        return (
          <>
            <circle cx="56" cy="24" r="10" {...sharedProps} />
            <path d="M56 34 L60 72" {...sharedProps} />
            <path d="M59 46 L38 56" {...sharedProps} />
            <path d="M60 46 L76 38" {...sharedProps} />
            <path d="M60 72 L44 96" {...sharedProps} />
            <path d="M60 72 L78 90" {...sharedProps} />
            <path d="M24 98 H96" {...sharedProps} />
          </>
        );
      case '31-40':
        return (
          <>
            <circle cx="60" cy="22" r="10" {...sharedProps} />
            <path d="M60 32 L60 72" {...sharedProps} />
            <path d="M60 44 L40 52" {...sharedProps} />
            <path d="M60 44 L80 52" {...sharedProps} />
            <path d="M60 72 L48 98" {...sharedProps} />
            <path d="M60 72 L74 98" {...sharedProps} />
            <path d="M24 100 H96" {...sharedProps} />
          </>
        );
      case '41-50':
        return (
          <>
            <circle cx="62" cy="22" r="10" {...sharedProps} />
            <path d="M62 32 L64 74" {...sharedProps} />
            <path d="M63 45 L44 48" {...sharedProps} />
            <path d="M63 45 L82 58" {...sharedProps} />
            <path d="M64 74 L52 100" {...sharedProps} />
            <path d="M64 74 L82 92" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      case '51-60':
        return (
          <>
            <circle cx="60" cy="24" r="10" {...sharedProps} />
            <path d="M60 34 L60 74" {...sharedProps} />
            <path d="M60 46 L42 54" {...sharedProps} />
            <path d="M60 46 L76 50" {...sharedProps} />
            <path d="M60 74 L50 100" {...sharedProps} />
            <path d="M60 74 L72 98" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      case '61-70':
        return (
          <>
            <circle cx="58" cy="26" r="10" {...sharedProps} />
            <path d="M58 36 Q54 52 58 74" {...sharedProps} />
            <path d="M57 48 L42 58" {...sharedProps} />
            <path d="M57 48 L72 54" {...sharedProps} />
            <path d="M58 74 L48 100" {...sharedProps} />
            <path d="M58 74 L68 98" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      case '71-80':
        return (
          <>
            <circle cx="52" cy="28" r="9" {...sharedProps} />
            <path d="M53 36 Q44 48 47 74" {...sharedProps} />
            <path d="M47 50 L34 60" {...sharedProps} />
            <path d="M47 52 L58 58" {...sharedProps} />
            <path d="M47 74 L38 100" {...sharedProps} />
            <path d="M47 74 L58 96" {...sharedProps} />
            <path d="M66 54 L72 102" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
      default:
        return (
          <>
            <circle cx="60" cy="26" r="10" {...sharedProps} />
            <path d="M60 36 L60 76" {...sharedProps} />
            <path d="M60 46 L42 54" {...sharedProps} />
            <path d="M60 46 L78 54" {...sharedProps} />
            <path d="M60 76 L48 100" {...sharedProps} />
            <path d="M60 76 L72 100" {...sharedProps} />
            <path d="M24 102 H96" {...sharedProps} />
          </>
        );
    }
  };

  return (
    <div className="h-28 w-28 text-white">
      <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
        {renderSketch()}
      </svg>
    </div>
  );
};

export const LifeTimelinePanel = React.memo(function LifeTimelinePanel({
  entries,
  status,
  selectedIndex,
  currentAge,
  onIndexChange,
  showSupplementBadge,
}: {
  entries: LifeTimelineEntry[];
  status: LifeTimelineStatus;
  selectedIndex: number;
  currentAge: number;
  onIndexChange: (index: number) => void;
  showSupplementBadge: boolean;
}) {
  const isMobile = useMobile();
  const maxIndex = Math.max(entries.length - 1, 0);
  const safeSelectedIndex = clampNumber(selectedIndex, 0, maxIndex);
  const activeEntry = entries[safeSelectedIndex] ?? null;
  const isReady = status === 'ready' && entries.length > 0 && Boolean(activeEntry);

  return (
    <div className={`relative overflow-hidden comic-panel border-4 border-white bg-black/88 shadow-[12px_12px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'min-h-[420px] p-3' : 'min-h-[520px] p-6'}`}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(98,214,255,0.2),transparent_30%),radial-gradient(circle_at_82%_18%,rgba(255,93,162,0.18),transparent_28%),linear-gradient(180deg,rgba(255,255,255,0.05),rgba(0,0,0,0.58))]" />
      <div className="absolute inset-0 halftone-bg opacity-20 mix-blend-screen" />
      <div className="relative z-10">
        <div className={`flex flex-wrap items-start justify-between border-b-4 border-comic-accent ${isMobile ? 'gap-2 pb-3' : 'gap-3 pb-4'}`}>
          <div>
            <div className={`${isMobile ? 'text-xl' : 'text-2xl'} font-black italic text-comic-accent`}>// 人生时间轴 //</div>
            <div className={`${isMobile ? 'mt-1 text-[10px] tracking-[0.12em]' : 'mt-1 text-[11px] tracking-[0.16em]'} font-black uppercase text-white/65`}>
              {isReady ? `CURRENT AGE LOCK: ${currentAge}` : '人生轨迹数据加载中，请稍候...'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showSupplementBadge && (
              <div className={`border-[3px] border-white/10 bg-white/12 font-black italic uppercase text-white/78 ${isMobile ? 'px-2 py-1 text-[9px] tracking-[0.1em]' : 'px-3 py-1 text-[10px] tracking-[0.16em]'}`}>
                AI 补完
              </div>
            )}
            <div className={`border-[3px] border-black bg-comic-accent font-black italic uppercase text-black shadow-[5px_5px_0px_#000] ${isMobile ? 'px-2 py-1 text-[10px] tracking-[0.1em]' : 'px-3 py-1 text-[11px] tracking-[0.16em]'}`}>
              {isReady ? activeEntry?.ageLabel : 'LOCKED'}
            </div>
          </div>
        </div>

        <div className={`grid ${isMobile ? 'mt-3 gap-3' : 'mt-5 gap-5 lg:grid-cols-[220px_minmax(0,1fr)]'}`}>
          <div className={`border-[4px] border-white/18 bg-black/35 ${isMobile ? 'p-3' : 'p-4'}`}>
            <div className={`flex items-center justify-center border-[3px] border-white/20 bg-black/35 ${isMobile ? 'h-[120px]' : 'h-[180px]'}`}>
              <div className={isMobile ? 'scale-[0.72]' : ''}>
                <LifeTimelineGlyph stageKey={activeEntry?.ageLabel} />
              </div>
            </div>
            <div className={`${isMobile ? 'mt-3' : 'mt-4'} text-center`}>
              <div className={`${isMobile ? 'text-base leading-tight' : 'text-lg'} font-black italic text-white`}>
                {activeEntry?.title ?? '阶段数据加载中'}
              </div>
              <div className={`${isMobile ? 'mt-1 text-[10px] tracking-[0.1em]' : 'mt-1 text-[11px] tracking-[0.14em]'} font-black uppercase text-white/68`}>
                {activeEntry?.theme ?? '正在连接宇宙能量...'}
              </div>
            </div>
          </div>

          <div>
            <div className={`border-[4px] border-white/18 bg-black/35 ${isMobile ? 'p-3' : 'p-4'}`}>
              <div className={`${isMobile ? 'text-[9px] tracking-[0.08em]' : 'text-[11px] tracking-[0.14em]'} flex items-center justify-between font-black uppercase text-white/68`}>
                <span>STAGE 1</span>
                <span>{isReady ? activeEntry?.ageLabel : 'LOCKED'}</span>
                <span>STAGE {Math.max(entries.length, 1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={maxIndex}
                value={safeSelectedIndex}
                disabled={entries.length === 0}
                onChange={(event) => onIndexChange(Number(event.target.value))}
                className={`w-full cursor-pointer accent-[#62D6FF] disabled:cursor-not-allowed disabled:opacity-45 ${isMobile ? 'mt-3 h-2.5' : 'mt-4 h-3'}`}
              />
              <div className={`grid gap-2 ${isMobile ? 'mt-3 grid-cols-4' : 'mt-4 grid-cols-8'}`}>
                {entries.length > 0
                  ? entries.map((entry, index) => {
                      const selected = safeSelectedIndex === index;
                      return (
                        <div
                          key={`${entry.ageLabel}-${entry.title}-${index}`}
                          className={`min-w-0 border-[3px] text-center font-black uppercase ${isMobile ? 'px-1 py-1 text-[9px] tracking-[0.06em]' : 'px-1 py-1 text-[10px] tracking-[0.08em]'} ${
                            selected
                              ? 'border-black bg-comic-accent text-black shadow-[4px_4px_0px_#000]'
                              : 'border-white/20 bg-black/40 text-white/72'
                          }`}
                        >
                          {entry.ageLabel}
                        </div>
                      );
                    })
                  : Array.from({ length: 8 }, (_, index) => (
                      <div
                        key={`life-placeholder-${index}`}
                        className={`${isMobile ? 'h-6' : 'h-7'} border-[3px] border-dashed border-white/20 bg-black/25`}
                      />
                    ))}
              </div>
            </div>

            <div className={`border-[4px] border-white/18 bg-black/45 ${isMobile ? 'mt-3 min-h-[112px] p-3' : 'mt-4 min-h-[170px] p-4'}`}>
              <div className={`${isMobile ? 'text-[10px] tracking-[0.1em]' : 'text-[11px] tracking-[0.16em]'} font-black uppercase text-white/65`}>
                {status === 'ready' ? `AGE WINDOW // ${activeEntry?.ageLabel}` : 'TIMELINE SYNCING'}
              </div>
              <div className={`${isMobile ? 'mt-2 text-sm leading-6' : 'mt-3 text-lg leading-relaxed'} text-white`}>
                {status === 'loading'
                  ? '人生轨迹数据加载中，请稍候...'
                  : activeEntry?.summary ?? LIFE_TIMELINE_PAD_COPY}
              </div>
              {!isReady && (
                <div className={`${isMobile ? 'mt-3 text-[10px] tracking-[0.1em]' : 'mt-4 text-[11px] tracking-[0.14em]'} font-black uppercase text-white/55`}>
                  数据加载中，滑块暂不可拖动
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
