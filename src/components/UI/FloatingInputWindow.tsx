import React, { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { Eye, EyeOff } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import {
  calculateAscendantLongitude,
  calculatePlanetsForDate,
  calculateRealTimePlanets,
  calculateSunSign,
  getZodiacSignFromLongitude,
  getPrimaryZodiac,
  parseLocationInput,
} from '../../api/astrology';
import { NeonButton } from './NeonButton';
import { useMobile } from '../../hooks/useMobile';

export const FloatingInputWindow: React.FC = () => {
  const isMobile = useMobile();
  // Input State Mapping
  const {
    birthDate,
    birthTime,
    birthLocation,
    gender,
    sunZodiac,
    timeUnknown,
    showAspects,
    isInputWindowOpen,
    isRealTime,
    ascendantLongitude,
    setBirthDate,
    setBirthTime,
    setBirthLocation,
    setGender,
    setTimeUnknown,
    setIsInputWindowOpen,
    setNatalPlanets,
    setAscendantCoordinates,
    setAscendantStatus,
    setAscendantLongitude,
    setCurrentPlanets,
    setIsRealTime,
    setTargetDate,
    setActiveSector,
    setSunZodiac,
    setUserZodiac,
    setShowAspects,
  } = useAppStore();

  // Input State Mapping
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(new Date());
  const lastComputedSignatureRef = useRef('');

  // Store Sync
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRealTime) {
      // Calculate immediately
      setCurrentPlanets(calculateRealTimePlanets());
      // Update every second to maintain real-time sync
      interval = setInterval(() => {
        setNow(new Date());
        setCurrentPlanets(calculateRealTimePlanets());
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRealTime, setCurrentPlanets]);

  // Birth Data Actions
  const birthDataActions = {
    getQueryTime() {
      return timeUnknown ? '12:00' : (birthTime || '12:00');
    },
    buildTargetDate() {
      return new Date(`${birthDate}T${birthDataActions.getQueryTime()}:00Z`);
    },
    applyBirthChart(targetDate: Date) {
      const natalPlanets = calculatePlanetsForDate(targetDate);
      const sunZodiac = calculateSunSign(targetDate);
      setSunZodiac(sunZodiac);
      setNatalPlanets(natalPlanets);
      return { natalPlanets, sunZodiac };
    },
    buildSignature() {
      return [birthDate, birthDataActions.getQueryTime(), timeUnknown ? 'unknown' : 'known', birthLocation.trim()].join('|');
    },
  };

  // Ascendant Preparation
  const ascendantPreparation = {
    clear(status: 'needs_birth_time' | 'needs_location' | 'needs_coordinates') {
      setAscendantCoordinates(null);
      setAscendantLongitude(null);
      setAscendantStatus(status);
    },
    resolve(targetDate: Date, sunZodiac: string) {
      const parsedLocation = parseLocationInput(birthLocation);

      if (timeUnknown) {
        ascendantPreparation.clear('needs_birth_time');
        return {
          ascendantLongitude: null,
          lockedZodiac: getPrimaryZodiac(sunZodiac, null),
        };
      }

      if (!birthLocation.trim()) {
        ascendantPreparation.clear('needs_location');
        return {
          ascendantLongitude: null,
          lockedZodiac: getPrimaryZodiac(sunZodiac, null),
        };
      }

      if (!parsedLocation) {
        ascendantPreparation.clear('needs_coordinates');
        return {
          ascendantLongitude: null,
          lockedZodiac: getPrimaryZodiac(sunZodiac, null),
        };
      }

      const ascendantLongitude = calculateAscendantLongitude(targetDate, parsedLocation);
      setAscendantCoordinates(parsedLocation);
      setAscendantLongitude(ascendantLongitude);
      setAscendantStatus(ascendantLongitude === null ? 'needs_coordinates' : 'ready');
      return {
        ascendantLongitude,
        lockedZodiac: getPrimaryZodiac(sunZodiac, ascendantLongitude),
      };
    },
  };

  // Interactions
  const runLockedChartCalculation = (signature = birthDataActions.buildSignature()) => {
    if (!birthDate) return;

    setLoading(true);

    const targetDate = birthDataActions.buildTargetDate();
    const { sunZodiac } = birthDataActions.applyBirthChart(targetDate);
    const { lockedZodiac } = ascendantPreparation.resolve(targetDate, sunZodiac);

    setUserZodiac(lockedZodiac);
    setActiveSector(sunZodiac);
    lastComputedSignatureRef.current = signature;

    setLoading(false);
  };

  const interactions = {
    toggleWindow(isOpen: boolean) {
      setIsInputWindowOpen(isOpen);
    },
    async handleSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (!birthDate) return;
      runLockedChartCalculation();
    },
  };

  useEffect(() => {
    const hasBirthDate = Boolean(birthDate);
    const hasBirthTime = timeUnknown || Boolean(birthTime);
    const signature = birthDataActions.buildSignature();

    if (!hasBirthDate || !hasBirthTime || loading || signature === lastComputedSignatureRef.current) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      runLockedChartCalculation(signature);
    }, 280);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [birthDate, birthTime, birthLocation, timeUnknown]);

  const ascendantSign = ascendantLongitude === null ? null : getZodiacSignFromLongitude(ascendantLongitude);

  // UI Components
  if (!isInputWindowOpen) {
    return (
      <div className={`relative pointer-events-none ${isMobile ? 'w-full h-12' : 'w-[260px] h-[92px]'}`}>
        <button
          onClick={() => interactions.toggleWindow(true)}
          className={`absolute rounded-none border-4 border-black bg-comic-black text-white flex items-center justify-center hover:-translate-y-1 hover:-translate-x-1 hover:text-[#00FFFF] transition-transform stepped-transition pointer-events-auto shadow-[5px_5px_0px_#000] ${
            isMobile ? 'top-0 right-0 w-11 h-11' : '-top-2 -right-2 w-11 h-11'
          }`}
          aria-label="展开输入窗"
        >
          <Eye className="w-5 h-5" />
        </button>
      </div>
    );
  }

  // UI Components
  return (
    <div className={`comic-panel halftone-bg comic-border-tear border-[#000] p-1 ${isMobile ? 'w-full max-w-none max-h-[calc(100vh-1rem)] overflow-hidden' : 'w-[18rem] max-h-[calc(100vh-3rem)] overflow-hidden'}`}>
      <div className={`bg-comic-accent border-b-[6px] border-black flex justify-between items-center speedlines ${isMobile ? 'px-3 py-2.5' : 'px-4 py-3'}`}>
        <div>
          {isRealTime ? (
            <div className={`${isMobile ? 'text-[9px] tracking-[0.12em]' : 'text-xs tracking-[0.2em]'} text-white font-black flex items-center gap-2 uppercase italic`}>
              <div className="w-2.5 h-2.5 bg-white rounded-none animate-ping"></div>
              LIVE: {format(now, 'HH:mm:ss')}
            </div>
          ) : (
            <div className={`${isMobile ? 'text-[9px] tracking-[0.12em]' : 'text-xs tracking-[0.2em]'} text-white font-black flex items-center gap-2 uppercase italic`}>
              <div className="w-2.5 h-2.5 bg-gray-500 rounded-none"></div>
              STATIC_DIMENSION
            </div>
          )}
        </div>
        <button
          onClick={() => interactions.toggleWindow(false)}
          className="text-white hover:text-[#00FFFF] transition-colors stepped-transition"
        >
          <EyeOff className="w-7 h-7 stroke-[4px]" />
        </button>
      </div>

      <form onSubmit={interactions.handleSubmit} className={`${isMobile ? 'px-3 py-2.5 space-y-2.5 max-h-[calc(100vh-4.75rem)] overflow-y-auto' : 'px-4 py-3.5 space-y-3 max-h-[calc(100vh-8rem)] overflow-y-auto'} bg-comic-black/40 relative custom-scrollbar`}>
        <div className="absolute inset-0 halftone-bg opacity-30 pointer-events-none"></div>
        
        <div className="relative z-10">
          <label className={`${isMobile ? 'text-[10px] mb-1 tracking-[0.12em]' : 'text-sm mb-2 tracking-[0.2em]'} block font-black text-white uppercase italic glitch-text`} data-text="// 出生日期 //">// 出生日期 //</label>
          <input
            type="date"
            required
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className={`w-full bg-white border-[6px] border-black text-black font-black focus:outline-none focus:ring-4 focus:ring-comic-violet transition-all stepped-transition italic shadow-[6px_6px_0px_#000] ${isMobile ? 'p-2 text-[13px]' : 'p-3'}`}
          />
        </div>

        <div className={`relative z-10 transition-all stepped-transition ${timeUnknown ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
          <label className={`${isMobile ? 'text-[10px] mb-1 tracking-[0.12em]' : 'text-sm mb-2 tracking-[0.2em]'} block font-black text-white uppercase italic glitch-text`} data-text="// 出生时间 //">// 出生时间 //</label>
          <input
            type="time"
            value={birthTime}
            onChange={(e) => setBirthTime(e.target.value)}
            className={`w-full bg-white border-[6px] border-black text-black font-black focus:outline-none focus:ring-4 focus:ring-comic-violet transition-all stepped-transition italic shadow-[6px_6px_0px_#000] ${isMobile ? 'p-2 text-[13px]' : 'p-3'}`}
            disabled={timeUnknown}
          />
        </div>

        <div className={`relative z-10 flex flex-col ${isMobile ? 'gap-1.5' : 'gap-2'}`}>
          <div className={`flex items-center bg-black/40 border-[3px] border-black/20 ${isMobile ? 'space-x-2.5 p-2.5' : 'space-x-3 p-3'}`}>
            <input
              type="checkbox"
              id="timeUnknown"
              checked={timeUnknown}
              onChange={(e) => setTimeUnknown(e.target.checked)}
              className={`${isMobile ? 'w-5 h-5' : 'w-6 h-6'} accent-comic-accent border-[4px] border-black cursor-pointer rounded-none`}
            />
            <label htmlFor="timeUnknown" className={`${isMobile ? 'text-[10px] tracking-[0.12em]' : 'text-[11px] tracking-[0.2em]'} font-black cursor-pointer text-white select-none uppercase italic`}>
              不详时辰
            </label>
          </div>

          <div className={`bg-black/40 border-[3px] border-black/20 ${isMobile ? 'flex items-center justify-between gap-3 p-2.5' : 'flex items-center justify-between p-3'}`}>
            <span className={`${isMobile ? 'text-[10px] tracking-[0.12em]' : 'text-[11px] tracking-[0.2em]'} font-black text-white select-none uppercase italic`}>
              性别
            </span>
            <div className={`flex items-center ${isMobile ? 'gap-3' : 'gap-4'}`}>
              <label className={`${isMobile ? 'text-[10px] tracking-[0.12em] gap-1.5' : 'text-[11px] tracking-[0.18em] gap-2'} flex items-center cursor-pointer font-black text-white uppercase italic`}>
                <input
                  type="checkbox"
                  checked={gender === 'female'}
                  onChange={() => setGender('female')}
                  className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'} accent-comic-accent border-[4px] border-black cursor-pointer rounded-none`}
                />
                女
              </label>
              <label className={`${isMobile ? 'text-[10px] tracking-[0.12em] gap-1.5' : 'text-[11px] tracking-[0.18em] gap-2'} flex items-center cursor-pointer font-black text-white uppercase italic`}>
                <input
                  type="checkbox"
                  checked={gender === 'male'}
                  onChange={() => setGender('male')}
                  className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'} accent-comic-accent border-[4px] border-black cursor-pointer rounded-none`}
                />
                男
              </label>
            </div>
          </div>

          <div className={`flex items-center bg-black/40 border-[3px] border-black/20 ${isMobile ? 'space-x-2.5 p-2.5' : 'space-x-3 p-3'}`}>
            <input
              type="checkbox"
              id="showAspects"
              checked={showAspects}
              onChange={(e) => setShowAspects(e.target.checked)}
              className={`${isMobile ? 'w-5 h-5' : 'w-6 h-6'} accent-comic-accent border-[4px] border-black cursor-pointer rounded-none`}
            />
            <label htmlFor="showAspects" className={`${isMobile ? 'text-[10px] tracking-[0.12em]' : 'text-[11px] tracking-[0.2em]'} font-black cursor-pointer text-white select-none uppercase italic`}>
              显示相位
            </label>
          </div>
        </div>

        <div className="relative z-10">
          <label className={`${isMobile ? 'text-[10px] mb-1 tracking-[0.12em]' : 'text-sm mb-2 tracking-[0.2em]'} block font-black text-white uppercase italic glitch-text`} data-text="// 出生地点 //">// 出生地点 //</label>
          <input
            type="text"
            value={birthLocation}
            onChange={(e) => setBirthLocation(e.target.value)}
            placeholder="城市名或经纬度，例如 北京 / 39.9042, 116.4074"
            className={`w-full bg-white border-[6px] border-black text-black font-black focus:outline-none focus:ring-4 focus:ring-comic-violet transition-all stepped-transition italic shadow-[6px_6px_0px_#000] placeholder:font-bold placeholder:text-black/45 ${isMobile ? 'p-2 text-[13px]' : 'p-3'}`}
          />
          {!isMobile && (
            <p className="mt-2 text-[10px] font-black uppercase tracking-[0.16em] italic text-[#D8D4E8] opacity-80">
              出生地点将用于自动计算上升星座；输入经纬度时结果会更精确。
            </p>
          )}
        </div>

        <div className={`relative z-10 flex flex-col ${isMobile ? 'space-y-2.5 mt-3 sticky bottom-0 bg-[linear-gradient(180deg,rgba(8,8,14,0)_0%,rgba(8,8,14,0.92)_20%,rgba(8,8,14,0.98)_100%)] pt-2 pb-1' : 'space-y-2.5 mt-4 pt-1 pb-1'}`}>
          {sunZodiac && (
            <div className={`relative overflow-hidden border-[4px] border-black bg-comic-black/95 shadow-[8px_8px_0px_#000] halftone-bg-light ${isMobile ? 'px-2.5 py-2' : 'px-3 py-2.5'}`}>
              {isMobile ? (
                <div className="relative flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="inline-block w-fit px-1.5 py-0.5 text-[8px] font-black italic tracking-[0.1em] text-white border-[2px] border-black shadow-[2px_2px_0px_#111827] bg-comic-violet">
                      SUN
                    </div>
                    <div className="mt-1 text-[16px] font-black italic leading-none text-white truncate">
                      {sunZodiac}
                    </div>
                  </div>
                  {ascendantSign && (
                    <div className="shrink-0 px-1.5 py-1 text-[8px] font-black italic tracking-[0.08em] text-white border-[2px] border-black shadow-[2px_2px_0px_#111827] bg-comic-black">
                      ASC {ascendantSign.replace('座', '')}
                    </div>
                  )}
                </div>
              ) : (
                <div className="relative flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="inline-block w-fit px-2 py-1 text-[8px] font-black italic tracking-[0.14em] text-white border-[3px] border-black shadow-[4px_4px_0px_#111827] bg-comic-violet">
                      SUN SIGN
                    </div>
                    {ascendantSign && (
                      <div className="inline-block w-fit px-2 py-1 text-[8px] font-black italic tracking-[0.12em] text-white border-[3px] border-black shadow-[4px_4px_0px_#111827] bg-comic-black">
                        ASC {ascendantSign.replace('座', '')}
                      </div>
                    )}
                  </div>

                  <div className="text-[24px] font-black italic leading-none text-white tracking-[0.02em]">
                    {sunZodiac}
                  </div>

                  <div className="text-[9px] font-black uppercase tracking-[0.1em] italic text-white/70">
                    {ascendantSign ? `RISING ${ascendantSign.replace('座', '')}` : 'SOLAR-LED DISPLAY'}
                  </div>
                </div>
              )}
            </div>
          )}
          <div className={isMobile ? '' : 'sticky bottom-0 bg-[linear-gradient(180deg,rgba(8,8,14,0)_0%,rgba(8,8,14,0.92)_28%,rgba(8,8,14,0.98)_100%)] pt-2 pb-1'}>
            <NeonButton
              type="submit"
              disabled={loading}
              className={`w-full shadow-[8px_8px_0px_#000] italic font-black ${isMobile ? 'py-2 text-[16px] tracking-[0.05em]' : 'py-2.5 text-[22px] tracking-[0.02em]'}`}
            >
            {loading ? 'CALC...' : 'SHOW ME'}
            </NeonButton>
          </div>
        </div>
      </form>
    </div>
  );
};
