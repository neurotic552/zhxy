import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { buildBaziChart } from '../../api/bazi';
import {
  buildLiuyaoChartFromLines,
  generateCoinLineCast,
  type LiuyaoChart,
} from '../../api/liuyao';
import { buildAstrologyContext, buildLiuyaoContext, buildTarotContext } from '../../api/astrology';
import {
  getLifeNarrativePrediction,
  getLifeTimelineSummariesPrediction,
  getTarotDivination,
  getLiuYaoDivination,
} from '../../api/openai';
import { drawRandomTarotSpread } from '../../api/divinationData';
import { useMobile } from '../../hooks/useMobile';
import { useAppStore } from '../../store/useAppStore';
import { getPreviousInsightPayload, resolveEventHistoryKey } from './eventInsight';
import {
  LIFE_BASE_PLACEHOLDER,
  buildFallbackLifeTimelineEntries,
  buildLocalLifeTimelineEntries,
  calculateAgeFromBirthDate,
  diversifyLifeTimelineEntries,
  getLifeTimelineIndexByAge,
  mergeLifeTimelineSummaries,
  normalizeLifeTimelineEntries,
  parseLifeTimelineSummaryItems,
  splitLifePathResponse,
} from './lifePath';
import type {
  DivinationStep,
  LifePage,
  LifeTimelineEntry,
  LifeTimelineStatus,
  LiuyaoStage,
  TarotRevealCard,
  TarotStage,
} from './types';

const PAGE_BOOT_DELAY_MS = 180;
const TAROT_FLIP_REVEAL_MS = 420;
const COIN_TOSS_REVEAL_MS = 800;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const useDivinationController = () => {
  const navigate = useNavigate();
  const isMobile = useMobile();

  const {
    birthDate,
    birthTime,
    timeUnknown,
    gender,
    sunZodiac,
    userZodiac,
    currentPlanets,
    natalPlanets,
    ascendantLongitude,
    currentHouses,
    timelineOffsetDays,
    divinationResult,
    isDivining,
    liuyaoChart,
    eventInsightHistory,
    setBaziChart,
    setLiuyaoChart,
    setDivinationResult,
    appendDivinationResult,
    setIsDivining,
    setDivinationMode,
    upsertEventInsight,
  } = useAppStore();

  const [query, setQuery] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [step, setStep] = useState<DivinationStep>('menu');
  const [tarotStage, setTarotStage] = useState<TarotStage>('idle');
  const [liuyaoStage, setLiuyaoStage] = useState<LiuyaoStage>('idle');
  const [lifePage, setLifePage] = useState<LifePage>('narrative');
  const [tarotSpread, setTarotSpread] = useState<TarotRevealCard[]>([]);
  const [liuyaoCasts, setLiuyaoCasts] = useState<ReturnType<typeof generateCoinLineCast>[]>([]);
  const [previewCoinValues, setPreviewCoinValues] = useState<number[] | null>(null);
  const [isCoinAnimating, setIsCoinAnimating] = useState(false);
  const [lifeNarrativeText, setLifeNarrativeText] = useState(LIFE_BASE_PLACEHOLDER);
  const [lifeTimelineStatus, setLifeTimelineStatus] = useState<LifeTimelineStatus>('loading');
  const [lifeTimelineEntries, setLifeTimelineEntries] = useState<LifeTimelineEntry[]>([]);
  const [lifeSelectedStageIndex, setLifeSelectedStageIndex] = useState(0);
  const [lifeTimelineSupplemented, setLifeTimelineSupplemented] = useState(false);
  const lifeResponseBufferRef = useRef('');
  const lifeNarrativeRenderedRef = useRef(LIFE_BASE_PLACEHOLDER);
  const currentAge = useMemo(() => calculateAgeFromBirthDate(birthDate), [birthDate]);

  const reset = useCallback(() => {
    setStep('menu');
    setDivinationResult(null);
    setDivinationMode(null);
    setQuery('');
    setTarotStage('idle');
    setLiuyaoStage('idle');
    setLifePage('narrative');
    setTarotSpread([]);
    setLiuyaoCasts([]);
    setPreviewCoinValues(null);
    setIsCoinAnimating(false);
    setLiuyaoChart(null);
    setLifeNarrativeText(LIFE_BASE_PLACEHOLDER);
    setLifeTimelineStatus('loading');
    setLifeTimelineEntries([]);
    setLifeSelectedStageIndex(0);
    setLifeTimelineSupplemented(false);
    lifeResponseBufferRef.current = '';
    lifeNarrativeRenderedRef.current = LIFE_BASE_PLACEHOLDER;
  }, [setDivinationMode, setDivinationResult, setLiuyaoChart]);

  useEffect(() => {
    const timer = setTimeout(() => setIsTransitioning(false), PAGE_BOOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (
      step !== 'tarot' ||
      tarotStage !== 'selecting' ||
      tarotSpread.length !== 3 ||
      tarotSpread.some((card) => !card.revealed)
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTarotStage('revealed');
    }, TAROT_FLIP_REVEAL_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [step, tarotStage, tarotSpread]);

  const beginRequest = useCallback((nextMode: 'life' | 'tarot' | 'liuyao') => {
    setDivinationResult('');
    setIsDivining(true);
    setDivinationMode(nextMode);
  }, [setDivinationMode, setDivinationResult, setIsDivining]);

  const createStreamHandlers = useCallback((onFirstChunkVisible?: () => void) => {
    let streamed = false;
    let firstChunkHandled = false;

    return {
      handlers: {
        onFirstChunk: () => {
          setIsDivining(false);
          if (!firstChunkHandled) {
            firstChunkHandled = true;
            onFirstChunkVisible?.();
          }
        },
        onDelta: (delta: string) => {
          streamed = true;
          appendDivinationResult(delta);
        },
      },
      wasStreamed: () => streamed,
    };
  }, [appendDivinationResult, setIsDivining]);

  const runLifePath = useCallback(async () => {
    setStep('life');
    setLifePage('narrative');
    beginRequest('life');
    setLifeNarrativeText(LIFE_BASE_PLACEHOLDER);
    setLifeTimelineStatus('loading');
    setLifeTimelineEntries([]);
    setLifeSelectedStageIndex(0);
    setLifeTimelineSupplemented(false);
    lifeResponseBufferRef.current = '';
    lifeNarrativeRenderedRef.current = LIFE_BASE_PLACEHOLDER;

    const applyLifeTimelineState = (
      nextEntries: LifeTimelineEntry[],
      supplemented: boolean,
      status: LifeTimelineStatus = 'ready'
    ) => {
      setLifeTimelineEntries(nextEntries);
      setLifeSelectedStageIndex(getLifeTimelineIndexByAge(nextEntries, currentAge));
      setLifeTimelineSupplemented(supplemented);
      setLifeTimelineStatus(status);
    };

    let streamed = false;
    const streamHandlers = {
      onFirstChunk: () => {
        setIsDivining(false);
      },
      onDelta: (delta: string) => {
        streamed = true;
        lifeResponseBufferRef.current += delta;
        const { displayText } = splitLifePathResponse(lifeResponseBufferRef.current);
        const nextNarrative = displayText || LIFE_BASE_PLACEHOLDER;

        if (lifeNarrativeRenderedRef.current !== nextNarrative) {
          lifeNarrativeRenderedRef.current = nextNarrative;
          setLifeNarrativeText(nextNarrative);
        }
      },
    };

    const baziChart = buildBaziChart({
      birthDate,
      birthTime,
      timeUnknown,
      gender,
    });

    const astrologyContext = buildAstrologyContext({
      currentPlanets,
      natalPlanets: natalPlanets.length > 0 ? natalPlanets : currentPlanets,
      ascendantLongitude,
      currentHouses,
      sunZodiac,
      primaryZodiac: userZodiac,
      timelineOffsetDays,
    });

    setBaziChart(baziChart);
    if (import.meta.env.DEV) {
      console.info('[BaziChart]', JSON.stringify(baziChart, null, 2));
    }

    const localTimelineEntries = buildLocalLifeTimelineEntries(
      sunZodiac || '太阳星座',
      userZodiac,
      baziChart
    );
    applyLifeTimelineState(localTimelineEntries, true, 'loading');

    const timelinePromise = getLifeTimelineSummariesPrediction(
      birthDate,
      baziChart.usedTime,
      sunZodiac!,
      userZodiac!,
      baziChart
    );

    const result = await getLifeNarrativePrediction(
      birthDate,
      baziChart.usedTime,
      sunZodiac!,
      userZodiac!,
      astrologyContext,
      baziChart,
      streamHandlers
    );

    if (!streamed) {
      lifeResponseBufferRef.current = result;
    }

    const finalNarrative = lifeResponseBufferRef.current || result || LIFE_BASE_PLACEHOLDER;
    lifeNarrativeRenderedRef.current = finalNarrative;
    setLifeNarrativeText(finalNarrative);

    try {
      const timelineText = await timelinePromise;

      if (!timelineText || timelineText.trim() === '[]') {
        const fallbackEntries = buildFallbackLifeTimelineEntries(
          sunZodiac || '太阳星座',
          finalNarrative || result || ''
        );
        const normalizedFallback = normalizeLifeTimelineEntries(fallbackEntries);
        applyLifeTimelineState(normalizedFallback.entries, normalizedFallback.supplemented);
        setIsDivining(false);
        return;
      }

      const summaryItems = parseLifeTimelineSummaryItems(timelineText);
      const mergedEntries = mergeLifeTimelineSummaries(localTimelineEntries, summaryItems);
      const normalizedEntries = normalizeLifeTimelineEntries(mergedEntries);
      const diversifiedEntries = diversifyLifeTimelineEntries(normalizedEntries.entries, baziChart, {
        sunZodiac,
        ascendantSign: userZodiac,
      });
      applyLifeTimelineState(diversifiedEntries, normalizedEntries.supplemented);
    } catch (error) {
      console.error('[LifePathTimelineParse]', error);
      const fallbackEntries = buildFallbackLifeTimelineEntries(
        sunZodiac || '太阳星座',
        finalNarrative || result || ''
      );
      const normalizedFallback = normalizeLifeTimelineEntries(fallbackEntries);
      applyLifeTimelineState(normalizedFallback.entries, true);
    }

    setIsDivining(false);
  }, [
    ascendantLongitude,
    beginRequest,
    birthDate,
    birthTime,
    currentAge,
    currentHouses,
    currentPlanets,
    gender,
    natalPlanets,
    setBaziChart,
    setIsDivining,
    sunZodiac,
    timeUnknown,
    timelineOffsetDays,
    userZodiac,
  ]);

  const runTarot = useCallback(async (cards: TarotRevealCard[]) => {
    beginRequest('tarot');
    setTarotStage('reading');

    const eventKey = resolveEventHistoryKey(query, eventInsightHistory);
    const previousInsights = eventKey
      ? getPreviousInsightPayload(eventInsightHistory[eventKey], 'tarot')
      : null;
    const cardNames = cards.map((card) => card.name);
    const displayCards = cards.map((card) => `${card.name}（${card.orientation}）`);
    const tarotContext = buildTarotContext(cardNames);

    const streamState = createStreamHandlers(() => {
      setTarotStage('result');
    });
    const result = await getTarotDivination(
      query,
      sunZodiac || '未知',
      userZodiac || '未知',
      displayCards,
      tarotContext,
      previousInsights,
      streamState.handlers
    );

    if (!streamState.wasStreamed()) {
      setDivinationResult(result);
    }

    if (eventKey) {
      upsertEventInsight(eventKey, 'tarot', result);
    }

    if (!streamState.wasStreamed()) {
      setTarotStage('result');
    }
    setIsDivining(false);
  }, [
    beginRequest,
    createStreamHandlers,
    eventInsightHistory,
    query,
    setDivinationResult,
    setIsDivining,
    sunZodiac,
    upsertEventInsight,
    userZodiac,
  ]);

  const runLiuYao = useCallback(async (chart: LiuyaoChart) => {
    beginRequest('liuyao');
    setLiuyaoStage('reading');

    const eventKey = resolveEventHistoryKey(query, eventInsightHistory);
    const previousInsights = eventKey
      ? getPreviousInsightPayload(eventInsightHistory[eventKey], 'liuyao')
      : null;
    const liuyaoContext = buildLiuyaoContext(chart);
    const movingLineText = chart.movingLines.length
      ? `第${chart.movingLines.join('、')}爻动，变卦${chart.changedHexagramName}`
      : `静卦，变卦${chart.changedHexagramName}`;
    setLiuyaoChart(chart);
    if (import.meta.env.DEV) {
      console.info('[LiuyaoChart]', JSON.stringify(chart, null, 2));
    }

    const streamState = createStreamHandlers(() => {
      setLiuyaoStage('result');
    });
    const result = await getLiuYaoDivination(
      query,
      chart.mainHexagramName,
      movingLineText,
      liuyaoContext,
      previousInsights,
      streamState.handlers
    );

    if (!streamState.wasStreamed()) {
      setDivinationResult(result);
    }

    if (eventKey) {
      upsertEventInsight(eventKey, 'liuyao', result);
    }

    if (!streamState.wasStreamed()) {
      setLiuyaoStage('result');
    }
    setIsDivining(false);
  }, [
    beginRequest,
    createStreamHandlers,
    eventInsightHistory,
    query,
    setDivinationResult,
    setIsDivining,
    setLiuyaoChart,
    upsertEventInsight,
  ]);

  const handleBack = useCallback(() => {
    if (step === 'life' && lifePage === 'timeline') {
      setLifePage('narrative');
      return;
    }

    if (step === 'menu') {
      navigate('/');
      return;
    }

    reset();
  }, [lifePage, navigate, reset, step]);

  const handleLifePath = useCallback(async () => {
    if (!birthDate || !sunZodiac || !userZodiac) {
      alert('请先在主页输入出生信息并点击 SHOW ME！');
      navigate('/');
      return;
    }

    await runLifePath();
  }, [birthDate, navigate, runLifePath, sunZodiac, userZodiac]);

  const handleTarot = useCallback(() => {
    if (!query) return;
    const spread = drawRandomTarotSpread(3).map((entry, index) => ({
      id: `${entry.card}-${Date.now()}-${index}`,
      name: entry.card,
      orientation: entry.orientation,
      revealed: false,
    })) satisfies TarotRevealCard[];

    setStep('tarot');
    setDivinationResult(null);
    setDivinationMode('tarot');
    setTarotStage('selecting');
    setTarotSpread(spread);
  }, [query, setDivinationMode, setDivinationResult]);

  const handleTarotReveal = useCallback((cardId: string) => {
    if (tarotStage !== 'selecting') return;

    setTarotSpread((current) => {
      return current.map((card) =>
        card.id === cardId && !card.revealed ? { ...card, revealed: true } : card
      );
    });
  }, [tarotStage]);

  const handleTarotRead = useCallback(async () => {
    if (tarotSpread.length !== 3 || tarotSpread.some((card) => !card.revealed)) return;
    await runTarot(tarotSpread);
  }, [runTarot, tarotSpread]);

  const handleLiuYao = useCallback(() => {
    if (!query) return;
    setStep('liuyao');
    setDivinationResult(null);
    setDivinationMode('liuyao');
    setLiuyaoStage('casting');
    setLiuyaoCasts([]);
    setPreviewCoinValues(null);
    setIsCoinAnimating(false);
    setLiuyaoChart(null);
  }, [query, setDivinationMode, setDivinationResult, setLiuyaoChart]);

  const handleLiuYaoToss = useCallback(async () => {
    if (liuyaoStage !== 'casting' || isCoinAnimating || liuyaoCasts.length >= 6) return;

    const lineCast = generateCoinLineCast(liuyaoCasts.length + 1);
    setIsCoinAnimating(true);
    setPreviewCoinValues(null);
    await wait(COIN_TOSS_REVEAL_MS);

    const nextCasts = [...liuyaoCasts, lineCast];
    setPreviewCoinValues(lineCast.coinValues ?? null);
    setLiuyaoCasts(nextCasts);
    setIsCoinAnimating(false);

    if (nextCasts.length === 6) {
      const chart = buildLiuyaoChartFromLines(nextCasts, 'coins');
      setLiuyaoChart(chart);
      setLiuyaoStage('ready');
    }
  }, [isCoinAnimating, liuyaoCasts, liuyaoStage, setLiuyaoChart]);

  const handleLiuYaoRead = useCallback(async () => {
    if (!liuyaoChart) return;
    await runLiuYao(liuyaoChart);
  }, [liuyaoChart, runLiuYao]);

  return {
    isMobile,
    isTransitioning,
    step,
    query,
    birthDate,
    sunZodiac,
    userZodiac,
    divinationResult,
    isDivining,
    tarotStage,
    tarotSpread,
    liuyaoStage,
    liuyaoCasts,
    previewCoinValues,
    isCoinAnimating,
    liuyaoChart,
    lifePage,
    lifeNarrativeText,
    lifeTimelineStatus,
    lifeTimelineEntries,
    lifeSelectedStageIndex,
    lifeTimelineSupplemented,
    currentAge,
    actions: {
      handleBack,
      handleLifePath,
      handleTarot,
      handleTarotReveal,
      handleTarotRead,
      handleLiuYao,
      handleLiuYaoToss,
      handleLiuYaoRead,
      handleLifeAgeChange: setLifeSelectedStageIndex,
      handleLifePageChange: setLifePage,
      handleQueryChange: setQuery,
    },
  };
};
