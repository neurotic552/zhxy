import React from 'react';
import { History, Play, Zap } from 'lucide-react';

export const DivinationMenu: React.FC<{
  isMobile: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onLifePath: () => void | Promise<void>;
  onTarot: () => void;
  onLiuYao: () => void;
}> = ({
  isMobile,
  query,
  onQueryChange,
  onLifePath,
  onTarot,
  onLiuYao,
}) => {
  return (
    <div className={`grid grid-cols-1 xl:grid-cols-2 w-full max-w-5xl items-stretch ${
      isMobile ? 'gap-4 px-0 pb-4' : 'gap-6 px-2 lg:px-10 translate-y-8'
    }`}>
      <div
        onClick={onLifePath}
        className={`relative overflow-hidden comic-panel cursor-pointer hover:scale-[1.03] transition-transform stepped-transition border-4 border-white group bg-[linear-gradient(140deg,rgba(255,255,255,0.2)_0%,rgba(255,245,255,0.14)_18%,rgba(126,80,255,0.22)_42%,rgba(10,8,20,0.94)_100%)] shadow-[18px_18px_0px_rgba(10,10,18,0.68)] before:absolute before:inset-y-0 before:left-0 before:w-[44%] before:bg-[linear-gradient(90deg,rgba(255,255,255,0.52),rgba(255,255,255,0.12)_52%,transparent)] after:absolute after:inset-0 after:bg-[radial-gradient(circle_at_12%_36%,rgba(145,225,255,0.42),transparent_34%)] ${
          isMobile ? 'min-h-[220px] p-5' : 'min-h-[320px] p-7 lg:p-8'
        }`}
      >
        <div className="relative z-10 flex h-full flex-col">
          <History className={`${isMobile ? 'w-10 h-10 mb-3' : 'w-12 h-12 mb-4'} text-comic-accent drop-shadow-[0_0_14px_rgba(255,255,255,0.42)]`} />
          <h2 className={`${isMobile ? 'text-[32px] leading-tight mb-2' : 'text-2xl lg:text-3xl mb-3'} font-black uppercase italic text-white drop-shadow-[0_3px_10px_rgba(255,255,255,0.18)]`}>人生轨迹预测</h2>
          <p className={`${isMobile ? 'text-[15px] max-w-none' : 'text-sm lg:text-base max-w-md'} text-white/78 leading-relaxed`}>
            结合星盘与八字，解析你的多重宇宙生命蓝图。
          </p>
          <div className={`mt-auto flex justify-end ${isMobile ? 'pt-4' : 'pt-8'}`}>
            <Play className={`${isMobile ? 'w-6 h-6 opacity-70' : 'w-8 h-8 opacity-0 group-hover:opacity-100'} text-white transition-opacity`} />
          </div>
        </div>
      </div>

      <div className={`relative overflow-hidden comic-panel border-4 border-white bg-[linear-gradient(145deg,rgba(255,255,255,0.14)_0%,rgba(255,181,116,0.12)_18%,rgba(22,16,32,0.88)_56%,rgba(8,6,14,0.96)_100%)] shadow-[14px_18px_0px_rgba(5,5,10,0.72)] before:absolute before:inset-y-0 before:left-0 before:w-[30%] before:bg-[linear-gradient(90deg,rgba(255,255,255,0.24),transparent)] after:absolute after:inset-0 after:bg-[radial-gradient(circle_at_4%_40%,rgba(255,255,255,0.16),transparent_26%)] ${
        isMobile ? 'min-h-[250px] p-5' : 'min-h-[320px] p-7 lg:p-8'
      }`}>
        <div className="relative z-10 flex h-full flex-col">
          <Zap className={`${isMobile ? 'w-10 h-10 mb-3' : 'w-12 h-12 mb-4'} text-comic-violet drop-shadow-[0_0_10px_rgba(255,255,255,0.16)]`} />
          <h2 className={`${isMobile ? 'text-[32px] leading-tight mb-2' : 'text-2xl lg:text-3xl mb-3'} font-black uppercase italic text-white`}>具体算一件事</h2>
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="在此输入你想占算的内容..."
            className={`w-full bg-white border-[4px] border-black text-black font-black italic placeholder:text-black/45 placeholder:font-bold focus:outline-none focus:ring-4 focus:ring-comic-accent shadow-[6px_6px_0px_#000] ${
              isMobile ? 'mt-3 p-3 text-sm' : 'mt-4 p-3 text-base'
            }`}
          />
          <div className={`grid mt-auto ${isMobile ? 'grid-cols-1 gap-3 pt-4' : 'grid-cols-2 gap-4 pt-6'}`}>
            <button
              onClick={onTarot}
              className={`bg-comic-violet font-black italic uppercase hover:bg-white hover:text-black transition-colors ${
                isMobile ? 'p-3 text-sm' : 'p-2 text-xs'
              }`}
            >
              星座塔罗
            </button>
            <button
              onClick={onLiuYao}
              className={`bg-comic-accent font-black italic uppercase hover:bg-white hover:text-black transition-colors text-black ${
                isMobile ? 'p-3 text-sm' : 'p-2 text-xs'
              }`}
            >
              量子六爻
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
