import React, { useEffect, useRef, useState } from 'react';
import { format, addDays } from 'date-fns';
import { useAppStore } from '../../store/useAppStore';
import { calculatePlanetsForDate, TransitEvent } from '../../api/astrology';
import { EyeOff, Eye, Play, Pause, FastForward } from 'lucide-react';
import { useMobile } from '../../hooks/useMobile';

const MAX_TIMELINE_DAYS = 14;
const TIMELINE_STEP = 0.01;
const PLAYBACK_SPEED_SCALE = 0.75;
const PLAYBACK_DAYS_PER_SECOND = 1.8 * PLAYBACK_SPEED_SCALE;
const MAX_PLAYBACK_DELTA_MS = 42;

const offsetDateByDays = (baseDate: Date, days: number) =>
  new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);

const formatOffset = (days: number) => {
  if (Number.isInteger(days)) return `${days}`;
  return days.toFixed(2).replace(/0$/, '');
};

interface TimelineSliderProps {
  events?: TransitEvent[];
}

export const TimelineSlider: React.FC<TimelineSliderProps> = ({ events = [] }) => {
  const isMobile = useMobile();
  // Store Sync
  const {
    timelineOffsetDays,
    setTimelineOffsetDays,
    setCurrentPlanets,
    setBasePlanets,
    isRealTime,
    setIsRealTime,
    setTargetDate,
    isTimelineOpen,
    setIsTimelineOpen,
    isTimelinePlaying,
    setIsTimelinePlaying,
    timelinePlaybackSpeed,
    setTimelinePlaybackSpeed,
  } = useAppStore();

  // Timeline Logic
  const playbackFrameRef = useRef<number | null>(null);
  const lastPlaybackTsRef = useRef<number | null>(null);
  const smoothedSpeedRef = useRef(timelinePlaybackSpeed);
  const [baseDate, setBaseDate] = useState(new Date());

  const timelineLogic = {
    clampDays(days: number, source: 'manual' | 'playback') {
      const precision = source === 'playback' ? 3 : 2;
      return Math.max(0, Math.min(MAX_TIMELINE_DAYS, parseFloat(days.toFixed(precision))));
    },
    getLabels() {
      return Array.from({ length: 15 }).map((_, i) => format(addDays(baseDate, i), 'MM/dd'));
    },
    getNextSpeed(currentSpeed: number) {
      const speeds = [1, 2, 4];
      const currentIndex = speeds.indexOf(currentSpeed);
      return speeds[(currentIndex + 1) % speeds.length];
    },
  };

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      if (
        now.getDate() !== baseDate.getDate() ||
        now.getMonth() !== baseDate.getMonth() ||
        now.getFullYear() !== baseDate.getFullYear()
      ) {
        setBaseDate(now);
      }
    }, 60000); // 每分钟检查一次
    return () => clearInterval(interval);
  }, [baseDate]);

  // Store Sync
  useEffect(() => {
    if (timelineOffsetDays === 0) {
      setBasePlanets(calculatePlanetsForDate(baseDate));
    }
  }, [baseDate, timelineOffsetDays, setBasePlanets]);

  // Timeline Logic
  const updateTimeline = (days: number, source: 'manual' | 'playback' = 'manual') => {
    const safeDays = timelineLogic.clampDays(days, source);
    setTimelineOffsetDays(safeDays);

    if (source === 'manual') {
      useAppStore.getState().setIsTimelineDragging(true);
      setTimeout(() => {
        useAppStore.getState().setIsTimelineDragging(false);
      }, 500);
    }

    if (isRealTime) {
      setIsRealTime(false);
    }

    const newDate = offsetDateByDays(baseDate, safeDays);
    setTargetDate(newDate);
    setCurrentPlanets(calculatePlanetsForDate(newDate));
  };

  // Timeline Logic
  useEffect(() => {
    if (!isTimelinePlaying) {
      if (playbackFrameRef.current !== null) {
        cancelAnimationFrame(playbackFrameRef.current);
        playbackFrameRef.current = null;
      }
      lastPlaybackTsRef.current = null;
      smoothedSpeedRef.current = timelinePlaybackSpeed;
      return;
    }

    setIsRealTime(false);

    const stepPlayback = (timestamp: number) => {
      if (lastPlaybackTsRef.current === null) {
        lastPlaybackTsRef.current = timestamp;
      }

      const elapsedMs = Math.min(MAX_PLAYBACK_DELTA_MS, timestamp - lastPlaybackTsRef.current);
      lastPlaybackTsRef.current = timestamp;

      if (elapsedMs > 0) {
        const deltaSeconds = elapsedMs / 1000;
        const { timelineOffsetDays: liveDays, timelinePlaybackSpeed: targetSpeed } = useAppStore.getState();
        const speedBlend = 1 - Math.exp(-deltaSeconds * 5.8);
        smoothedSpeedRef.current += (targetSpeed - smoothedSpeedRef.current) * speedBlend;

        const nextDays = liveDays + deltaSeconds * PLAYBACK_DAYS_PER_SECOND * smoothedSpeedRef.current;
        if (nextDays >= MAX_TIMELINE_DAYS) {
          updateTimeline(MAX_TIMELINE_DAYS, 'playback');
          setIsTimelinePlaying(false);
          return;
        }

        updateTimeline(nextDays, 'playback');
      }

      playbackFrameRef.current = requestAnimationFrame(stepPlayback);
    };

    playbackFrameRef.current = requestAnimationFrame(stepPlayback);

    return () => {
      if (playbackFrameRef.current !== null) {
        cancelAnimationFrame(playbackFrameRef.current);
        playbackFrameRef.current = null;
      }
      lastPlaybackTsRef.current = null;
    };
  }, [
    baseDate,
    isTimelinePlaying,
    timelinePlaybackSpeed,
    setCurrentPlanets,
    setIsRealTime,
    setIsTimelinePlaying,
    setTargetDate,
    setTimelineOffsetDays,
  ]);

  // Interactions
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setIsTimelinePlaying(false);
    updateTimeline(parseFloat(e.target.value), 'manual');
  };

  // Interactions
  const togglePlayback = () => {
    if (timelineOffsetDays >= MAX_TIMELINE_DAYS) {
      updateTimeline(0, 'playback');
    }
    smoothedSpeedRef.current = timelinePlaybackSpeed;
    setIsTimelinePlaying(!isTimelinePlaying);
  };

  // Interactions
  const cycleSpeed = () => {
    setTimelinePlaybackSpeed(timelineLogic.getNextSpeed(timelinePlaybackSpeed));
  };

  // UI Components
  const labels = timelineLogic.getLabels();
  const eventCards = Array.from({ length: 3 }, (_, index) => events[index] ?? null);

  // UI Components
  if (!isTimelineOpen) {
    return (
      <div className="flex flex-col items-end gap-4">
        {/* App Title still visible even when minimized for branding consistency */}
        {!isMobile && (
          <div className="text-right">
            <p className="text-right text-xl text-white font-black italic uppercase tracking-[0.2em] bg-black inline-block px-4 py-2 transform -skew-x-12 border-[4px] border-white shadow-[8px_8px_0_#FF00FF] neon-pink-glow">
              <span className="glitch-text" data-text="ACROSS THE STARVERSE">
                ACROSS THE STARVERSE
              </span>
            </p>
          </div>
        )}
        <button
          onClick={() => setIsTimelineOpen(true)}
          className={`rounded-none border-4 border-white comic-panel-offset bg-comic-black text-white flex items-center justify-center hover:-translate-y-1 hover:-translate-x-1 transition-transform stepped-transition pointer-events-auto shadow-[6px_6px_0px_#000] ${
            isMobile ? 'w-11 h-11' : 'w-12 h-12'
          }`}
          aria-label="展开时间轴"
        >
          <Eye className={isMobile ? 'w-5 h-5' : 'w-6 h-6'} />
        </button>
      </div>
    );
  }

  // UI Components
  return (
    <div className={`pointer-events-auto paper-texture flex flex-col items-end ${isMobile ? 'w-full' : 'max-w-[calc(100vw-3rem)]'}`}>
      {/* App Title - Always at top of the panel */}
      {!isMobile && (
        <div className="mb-4 text-right">
          <p className="text-right text-xl text-white font-black italic uppercase tracking-[0.2em] bg-black inline-block px-4 py-2 transform -skew-x-12 border-[4px] border-white shadow-[8px_8px_0_#FF00FF] neon-pink-glow">
            <span className="glitch-text" data-text="ACROSS THE STARVERSE">
              ACROSS THE STARVERSE
            </span>
          </p>
        </div>
      )}

      {/* Timeline Controls - Simplified structure without conditional wrapper since we use early return */}
      <div className={`${isMobile ? 'w-full' : 'w-[min(450px,calc(100vw-5rem))]'} comic-panel bg-comic-black ${isMobile ? 'p-4' : 'pl-7 pr-10 py-8'} rounded-none shadow-2xl halftone-bg-light comic-border-tear border-[#000]`}>
        <div className={`flex justify-between items-center border-b-[6px] border-black speedlines ${isMobile ? 'mb-4 pb-3' : 'mb-6 pb-4 pr-2'}`}>
          <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-3'}`}>
            <h3 className={`text-white font-black italic uppercase glitch-text ${isMobile ? 'text-[10px] tracking-[0.18em]' : 'text-xs tracking-[0.3em]'}`} data-text="// QUANTUM_TIMELINE //">
              // QUANTUM_TIMELINE //
            </h3>
            <button
              onClick={togglePlayback}
              className="text-white hover:text-comic-accent transition-colors stepped-transition"
              aria-label={isTimelinePlaying ? '暂停时间轴播放' : '播放时间轴'}
            >
              {isTimelinePlaying
                ? <Pause className={isMobile ? 'w-5 h-5 stroke-[3px]' : 'w-6 h-6 stroke-[3px]'} />
                : <Play className={isMobile ? 'w-5 h-5 stroke-[3px]' : 'w-6 h-6 stroke-[3px]'} />}
            </button>
            <button
              onClick={cycleSpeed}
              className={`flex items-center text-white hover:text-comic-accent transition-colors stepped-transition font-black italic ${isMobile ? 'gap-0 text-[10px]' : 'gap-1 text-xs'}`}
              aria-label="切换播放速度"
            >
              <FastForward className={isMobile ? 'w-4 h-4 stroke-[3px]' : 'w-5 h-5 stroke-[3px]'} />
              {!isMobile && `${timelinePlaybackSpeed}X`}
            </button>
            <button 
              onClick={() => setIsTimelineOpen(false)}
              className="text-white hover:text-comic-accent transition-colors stepped-transition"
            >
              <EyeOff className={isMobile ? 'w-5 h-5 stroke-[3px]' : 'w-7 h-7 stroke-[4px]'} />
            </button>
          </div>
          <span className={`text-comic-accent font-black italic bg-black border-[4px] border-comic-accent shadow-[6px_6px_0px_#00FFFF] neon-cyan-glow ${isMobile ? 'text-lg px-2 py-1' : 'text-3xl px-4'}`}>
            + {formatOffset(timelineOffsetDays)}D
          </span>
        </div>

        <div className={`relative ${isMobile ? 'pt-4 pb-2' : 'pt-8 pb-4'}`}>
          {/* Speedlines background for the slider area */}
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-12 speedlines opacity-20 pointer-events-none"></div>
          
          <input
            type="range"
            min="0"
            max={MAX_TIMELINE_DAYS}
            step={TIMELINE_STEP}
            value={timelineOffsetDays}
            onChange={handleSliderChange}
            className={`w-full bg-black border-[6px] border-white appearance-none cursor-pointer relative z-10 shadow-[6px_6px_0px_#000] ${isMobile ? 'h-6' : 'h-8'}`}
            style={{
              background: `linear-gradient(to right, #FF00FF 0%, #FF00FF ${(timelineOffsetDays / MAX_TIMELINE_DAYS) * 100}%, #000 ${(timelineOffsetDays / MAX_TIMELINE_DAYS) * 100}%, #000 100%)`
            }}
          />
          
          <div className={`flex justify-between px-0 ${isMobile ? 'mt-4' : 'mt-8'}`}>
            {labels.map((label, index) => (
              <div 
                key={index} 
                className={`flex flex-col items-center stepped-transition ${isMobile ? 'gap-1.5' : 'gap-3'} ${
                  Math.abs(index - timelineOffsetDays) < 0.35 ? 'text-white scale-150 chromatic-aberration' : 'text-gray-500'
                }`}
              >
                {/* Ticks: Alternate between large and small */}
                <div 
                  className={`w-2 border-black border-[2px] ${
                    index % 2 === 0 
                      ? (Math.abs(index - timelineOffsetDays) < 0.35 ? `${isMobile ? 'h-5' : 'h-8'} bg-comic-accent shadow-[3px_3px_0px_#000]` : `${isMobile ? 'h-5' : 'h-8'} bg-gray-400`) 
                      : (Math.abs(index - timelineOffsetDays) < 0.35 ? `${isMobile ? 'h-3' : 'h-4'} bg-comic-accent shadow-[3px_3px_0px_#000]` : `${isMobile ? 'h-3' : 'h-4'} bg-gray-600`)
                  }`}
                ></div>
                
                {/* Date Labels: Show all but keep them small to fit */}
                {!isMobile && (
                  <span className="text-[11px] font-black italic leading-none transform -rotate-45 mt-2 origin-top uppercase tracking-tighter">
                    {label}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`mt-3 ${isMobile ? 'w-full grid-cols-3' : 'mt-4 w-[min(450px,calc(100vw-5rem))] grid-cols-3'} grid border-[4px] border-black shadow-[8px_8px_0px_#000]`}>
        {eventCards.map((event, index) => (
          <div
            key={event?.key ?? `timeline-event-slot-${index}`}
            className={`border-r-[4px] border-black last:border-r-0 bg-comic-black/95 halftone-bg-light px-2 py-2 flex flex-col justify-between ${isMobile ? 'min-h-[78px]' : 'min-h-[98px] px-3 py-3'}`}
          >
            {event ? (
              <>
                <div
                  className="inline-block w-fit px-2 py-1 text-[9px] font-black italic tracking-[0.18em] text-white border-[3px] border-black shadow-[4px_4px_0px_#111827]"
                  style={{ backgroundColor: event.color }}
                >
                  EVENT
                </div>
                <div className={`${isMobile ? 'mt-1 text-[10px]' : 'mt-2 text-[12px]'} leading-tight font-black italic tracking-[0.14em] text-white uppercase break-words`}>
                  {event.label}
                </div>
                <div className={`${isMobile ? 'mt-2 text-[16px]' : 'mt-3 text-[22px]'} text-right font-black italic text-white`}>
                  {event.severity}
                </div>
              </>
            ) : (
              <>
                <div className="inline-block w-fit px-2 py-1 text-[9px] font-black italic tracking-[0.18em] text-[#F3F0F8] bg-black border-[3px] border-black shadow-[4px_4px_0px_#111827]">
                  IDLE
                </div>
                <div className={`${isMobile ? 'mt-1 text-[9px]' : 'mt-2 text-[11px]'} leading-tight font-black italic tracking-[0.14em] text-[#F3F0F8] uppercase opacity-70`}>
                  NO MAJOR EVENT
                </div>
                <div className={`${isMobile ? 'mt-2 text-[14px]' : 'mt-3 text-[18px]'} text-right font-black italic text-[#F3F0F8] opacity-55`}>
                  --
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
