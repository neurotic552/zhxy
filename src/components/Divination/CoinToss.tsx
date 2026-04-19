import React from 'react';
import type { LiuyaoLineCast } from '../../api/liuyao';
import { NeonButton } from '../UI/NeonButton';
import { useMobile } from '../../hooks/useMobile';

interface CoinTossProps {
  casts: LiuyaoLineCast[];
  previewCoinValues: number[] | null;
  isAnimating: boolean;
  onToss: () => void;
  readyForReading: boolean;
  onRead: () => void;
}

const lineLabelMap: Record<LiuyaoLineCast['value'], string> = {
  6: '老阴',
  7: '少阳',
  8: '少阴',
  9: '老阳',
};

const CoinGlyph: React.FC<{ face: 'yang' | 'yin' | 'sealed' }> = ({ face }) => {
  if (face === 'sealed') {
    return (
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-[3px] border-[#2a1205]" />
        <div className="absolute inset-[13px] rotate-45 border-[3px] border-[#2a1205]" />
        <div className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#2a1205]" />
      </div>
    );
  }

  if (face === 'yang') {
    return (
      <div className="relative h-14 w-14">
        <div className="absolute inset-[15px] rotate-45 border-[4px] border-[#2a1205]" />
        <div className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-[#2a1205]" />
        <div className="absolute left-1/2 top-1 h-4 w-[3px] -translate-x-1/2 bg-[#2a1205]" />
        <div className="absolute left-1/2 bottom-1 h-4 w-[3px] -translate-x-1/2 bg-[#2a1205]" />
        <div className="absolute left-1 top-1/2 h-[3px] w-4 -translate-y-1/2 bg-[#2a1205]" />
        <div className="absolute right-1 top-1/2 h-[3px] w-4 -translate-y-1/2 bg-[#2a1205]" />
      </div>
    );
  }

  return (
    <div className="relative h-14 w-14">
      <div className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[4px] border-[#2a1205]" />
      <div className="absolute left-2 top-[14px] h-[3px] w-10 rounded-full bg-[#2a1205]" />
      <div className="absolute left-[10px] top-[24px] h-[3px] w-8 rounded-full bg-[#2a1205]" />
      <div className="absolute left-2 top-[34px] h-[3px] w-10 rounded-full bg-[#2a1205]" />
      <div className="absolute left-1/2 top-[4px] h-2 w-2 -translate-x-1/2 rotate-45 bg-[#2a1205]" />
      <div className="absolute left-1/2 bottom-[4px] h-2 w-2 -translate-x-1/2 rotate-45 bg-[#2a1205]" />
    </div>
  );
};

const CoinFace: React.FC<{ value: number | null; isAnimating: boolean; index: number }> = ({
  value,
  isAnimating,
  index,
}) => {
  const isYangFace = value === 3;
  const face = value === null ? 'sealed' : isYangFace ? 'yang' : 'yin';

  return (
    <div
      className={`relative flex h-24 w-24 items-center justify-center rounded-full border-[5px] border-black shadow-[8px_8px_0px_rgba(0,0,0,0.7)] transition-transform duration-300 ${
        isAnimating ? 'animate-[coin-spin_0.8s_ease-in-out]' : ''
      }`}
      style={{
        animationDelay: `${index * 70}ms`,
        background:
          'radial-gradient(circle at 30% 25%, rgba(255,246,205,0.94), rgba(195,118,31,0.95) 58%, rgba(74,36,7,0.98) 100%)',
      }}
    >
      <div className="absolute inset-[7px] rounded-full border-[3px] border-[#2a1205]" />
      <div className="absolute inset-[22px] rounded-full border-[5px] border-[#2a1205]" />
      <div className="absolute inset-0 rounded-full halftone-bg opacity-20 mix-blend-overlay" />
      <div className="relative z-10 flex items-center justify-center">
        <CoinGlyph face={face} />
      </div>
    </div>
  );
};

const renderHexLine = (line: LiuyaoLineCast) => {
  const isYang = line.originalBinary === 1;
  const lineClassName = line.isMoving
    ? 'bg-comic-accent shadow-[0_0_12px_rgba(255,106,0,0.8)]'
    : 'bg-white';

  if (isYang) {
    return <div className={`h-3 w-full border border-black/30 ${lineClassName}`} />;
  }

  return (
    <div className="flex w-full items-center gap-2">
      <div className={`h-3 flex-1 border border-black/30 ${lineClassName}`} />
      <div className={`h-3 flex-1 border border-black/30 ${lineClassName}`} />
    </div>
  );
};

export const CoinToss: React.FC<CoinTossProps> = ({
  casts,
  previewCoinValues,
  isAnimating,
  onToss,
  readyForReading,
  onRead,
}) => {
  const isMobile = useMobile();
  const lastCast = casts[casts.length - 1] ?? null;
  const currentLineNumber = Math.min(casts.length + 1, 6);
  const orderedLines = [...casts].sort((left, right) => right.lineNumber - left.lineNumber);

  return (
    <div className="w-full max-w-5xl">
      <div className={`grid ${isMobile ? 'gap-4' : 'gap-6 lg:grid-cols-[220px_minmax(0,1fr)]'}`}>
        <div className={`comic-panel border-4 border-white bg-black/80 shadow-[10px_10px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'p-3' : 'p-4'}`}>
          <div className="border-b-[4px] border-comic-accent pb-3">
            <div className="text-sm font-black italic uppercase tracking-[0.2em] text-comic-accent">卦象进度</div>
            <div className="mt-1 text-[11px] font-black uppercase tracking-[0.14em] text-white/65">
              自下而上生成六爻
            </div>
          </div>
          <div className={`mt-4 flex flex-col justify-end gap-3 ${isMobile ? 'min-h-[180px]' : 'min-h-[260px]'}`}>
            {Array.from({ length: 6 }, (_, index) => 6 - index).map((lineNumber) => {
              const line = orderedLines.find((item) => item.lineNumber === lineNumber);
              return (
                <div key={`cast-line-${lineNumber}`} className="flex items-center gap-3">
                  <div className="w-6 text-[10px] font-black italic text-white/65">#{lineNumber}</div>
                  <div className="flex-1">{line ? renderHexLine(line) : <div className="h-3 w-full border border-dashed border-white/25 bg-black/30" />}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className={`comic-panel border-4 border-white bg-black/82 shadow-[12px_12px_0px_rgba(0,0,0,0.65)] ${isMobile ? 'p-4' : 'p-6'}`}>
          <div className="flex flex-col items-center">
            <div className="inline-block border-[3px] border-black bg-comic-accent px-3 py-1 text-[11px] font-black italic uppercase tracking-[0.18em] text-black shadow-[5px_5px_0px_#000]">
              量子铜钱仪式
            </div>

            <div className={`mt-5 grid grid-cols-3 ${isMobile ? 'gap-2' : 'gap-5'}`}>
              {[0, 1, 2].map((index) => (
                <div key={`coin-face-${index}`} className={isMobile ? 'scale-[0.78]' : ''}>
                  <CoinFace
                    value={previewCoinValues ? previewCoinValues[index] ?? null : null}
                    isAnimating={isAnimating}
                    index={index}
                  />
                </div>
              ))}
            </div>

            <div className={`mt-5 text-center ${isMobile ? 'min-h-[56px]' : 'min-h-[72px]'}`}>
              <div className={`${isMobile ? 'text-base' : 'text-lg'} font-black italic text-white`}>
                {readyForReading
                  ? '六爻已成，卦门已开'
                  : isAnimating
                    ? `铜钱摇动中... 第 ${currentLineNumber} 爻`
                    : `点击铜钱摇第 ${currentLineNumber} 爻`}
              </div>
              <div className={`${isMobile ? 'mt-1 text-[10px]' : 'mt-2 text-[12px]'} font-black uppercase tracking-[0.16em] text-white/68`}>
                {lastCast
                  ? `第${lastCast.lineNumber}爻：${lineLabelMap[lastCast.value]} ${lastCast.symbol}`
                  : 'THREE COINS / SIX CASTS / ONE HEXAGRAM'}
              </div>
            </div>

            <div className={`mt-5 flex flex-wrap items-center justify-center ${isMobile ? 'gap-2' : 'gap-3'}`}>
              <NeonButton
                onClick={onToss}
                disabled={isAnimating || readyForReading}
                className={`${isMobile ? 'px-5 py-2.5 text-base' : 'px-8 py-3 text-lg'} shadow-[8px_8px_0px_#000] italic font-black`}
              >
                {readyForReading ? '六爻完成' : isAnimating ? '摇卦中...' : '摇这一爻'}
              </NeonButton>
              {readyForReading && (
                <NeonButton
                  onClick={onRead}
                  className={`${isMobile ? 'px-5 py-2.5 text-base' : 'px-8 py-3 text-lg'} shadow-[8px_8px_0px_#000] italic font-black`}
                >
                  查看卦解
                </NeonButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
