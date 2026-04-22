import React from 'react';
import { CoinToss } from './CoinToss';
import { HexagramIllustration } from './HexagramIllustration';
import type { LiuyaoChart, LiuyaoLineCast } from '../../api/liuyao';
import type { LiuyaoStage } from '../../features/divination/types';

export const LiuyaoScene: React.FC<{
  isMobile: boolean;
  liuyaoStage: LiuyaoStage;
  liuyaoCasts: LiuyaoLineCast[];
  previewCoinValues: number[] | null;
  isCoinAnimating: boolean;
  liuyaoChart: LiuyaoChart | null;
  query: string;
  divinationResult: string | null;
  onLiuYaoToss: () => void | Promise<void>;
  onLiuYaoRead: () => void | Promise<void>;
}> = ({
  isMobile,
  liuyaoStage,
  liuyaoCasts,
  previewCoinValues,
  isCoinAnimating,
  liuyaoChart,
  query,
  divinationResult,
  onLiuYaoToss,
  onLiuYaoRead,
}) => {
  return (
    <div className={`w-full max-w-6xl flex flex-col items-center ${isMobile ? 'gap-4' : 'gap-6'}`}>
      {(liuyaoStage === 'casting' || liuyaoStage === 'ready') && (
        <>
          <CoinToss
            casts={liuyaoCasts}
            previewCoinValues={previewCoinValues}
            isAnimating={isCoinAnimating}
            onToss={onLiuYaoToss}
            readyForReading={liuyaoStage === 'ready'}
            onRead={onLiuYaoRead}
          />

          {liuyaoStage === 'ready' && liuyaoChart && (
            <div className="w-full grid grid-cols-1 gap-4 md:grid-cols-2">
              <HexagramIllustration
                title={liuyaoChart.mainHexagramName}
                subtitle={`世${liuyaoChart.shiLine} 应${liuyaoChart.yingLine} / ${liuyaoChart.palace}宫`}
                lines={liuyaoChart.originalLines}
              />
              <HexagramIllustration
                title={liuyaoChart.changedHexagramName}
                subtitle={`动爻 ${liuyaoChart.movingLines.length ? liuyaoChart.movingLines.join('、') : '静卦'}`}
                lines={liuyaoChart.originalLines}
                useChanged
              />
            </div>
          )}
        </>
      )}

      {liuyaoStage === 'reading' && (
        <div className={`flex flex-col items-center ${isMobile ? 'gap-6' : 'gap-12'}`}>
          <div className={`grid grid-cols-3 ${isMobile ? 'gap-3' : 'gap-8'}`}>
            {[1, 2, 3].map((index) => (
              <div
                key={index}
                className={`${isMobile ? 'w-14 h-14 text-lg' : 'w-20 h-20 text-2xl'} rounded-full border-4 border-white flex items-center justify-center bg-black animate-bounce`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <span className="font-black italic">通</span>
              </div>
            ))}
          </div>
          <p className={`${isMobile ? 'text-base text-center' : 'text-xl'} font-black italic glitch-text`} data-text="正在推演完整卦解...">正在推演完整卦解...</p>
        </div>
      )}

      {liuyaoStage === 'result' && (
        <div className={`relative z-10 comic-panel bg-black/90 border-4 border-white overflow-hidden w-full shadow-[16px_16px_0px_rgba(0,0,0,0.62)] ${isMobile ? 'max-h-[82vh]' : 'max-h-[80vh]'}`}>
          <div className={`shrink-0 border-b-4 border-comic-accent ${isMobile ? 'px-4 pb-3 pt-4' : 'px-8 pb-4 pt-8'}`}>
            <h2 className={`${isMobile ? 'text-xl leading-tight' : 'text-3xl'} font-black italic uppercase text-comic-accent text-black bg-white inline-block px-2`}>// 六爻量子解析 //</h2>
            <p className="text-xs text-gray-500 mt-2 font-mono text-white">QUERY: {query}</p>
          </div>
          <div className={`overflow-y-auto custom-scrollbar ${isMobile ? 'max-h-[calc(82vh-8.5rem)] px-4 py-4 pr-3' : 'max-h-[calc(80vh-13rem)] px-8 py-6 pr-5'}`}>
            {liuyaoChart && (
              <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                <HexagramIllustration
                  title={liuyaoChart.mainHexagramName}
                  subtitle={`世${liuyaoChart.shiLine} 应${liuyaoChart.yingLine} / ${liuyaoChart.palace}宫`}
                  lines={liuyaoChart.originalLines}
                />
                <HexagramIllustration
                  title={liuyaoChart.changedHexagramName}
                  subtitle={`动爻 ${liuyaoChart.movingLines.length ? liuyaoChart.movingLines.join('、') : '静卦'}`}
                  lines={liuyaoChart.originalLines}
                  useChanged
                />
              </div>
            )}
            <div className={`${isMobile ? 'text-sm leading-7' : 'text-lg leading-relaxed'} whitespace-pre-wrap font-bold`}>
              {divinationResult}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
