import OpenAI from 'openai';
import { PlanetInSector } from '../store/useAppStore';
import type { BaziChart } from './bazi';
import type {
  AstrologyStructuredContext,
  LiuyaoStructuredContext,
  TarotStructuredContext,
} from './astrology';

const STREAM_FLUSH_INTERVAL_MS = 16;

// Request Types
interface StreamHandlers {
  onFirstChunk?: () => void;
  onDelta?: (delta: string) => void;
}

interface StreamRequestOptions extends StreamHandlers {
  prompt: string;
  maxTokens: number;
  temperature: number;
  fallbackMessage: string;
}

interface FortunePromptParams {
  planetName: string;
  zodiacSign: string;
  retrograde: boolean;
  isZodiac: boolean;
  timelineOffsetDays: number;
  deltaLongitude: number;
  notableAspects: string;
  planetsInSector: PlanetInSector[];
  astrologyContext?: AstrologyStructuredContext | null;
}

interface PreviousInsightsPayload {
  sourceMethod: 'tarot' | 'liuyao';
  text: string;
}

// Response Parsing
const getClientConfigError = (): string | null => {
  if (!import.meta.env.VITE_OPENAI_API_KEY) {
    return '系统未配置火山引擎 API Key。请在 .env 文件中设置 VITE_OPENAI_API_KEY 后重试。';
  }

  if (!import.meta.env.VITE_VOLCENGINE_MODEL) {
    return '系统未配置模型接入点。请在 .env 文件中设置 VITE_VOLCENGINE_MODEL（例如 ep-...）后重试。';
  }

  return null;
};

const shouldRetryWithoutReasoningEffort = (error: unknown): boolean => {
  const status = typeof error === 'object' && error !== null && 'status' in error
    ? Number((error as { status?: number }).status)
    : undefined;
  const message = error instanceof Error ? error.message : String(error);

  return (
    status === 400 &&
    /reasoning_effort|invalidparameter|unsupported|bad request|parse the json body/i.test(message)
  );
};

const extractStreamDelta = (chunk: any): string => chunk.choices[0]?.delta?.content || '';

const resolveStreamResult = (fullContent: string, fallbackMessage: string) => {
  return fullContent || fallbackMessage;
};

const formatAstrologyContextBlock = (context?: AstrologyStructuredContext | null) => {
  if (!context) return '';

  const headerLines = [
    `太阳星座：${context.summary.sunZodiac || '未知'}`,
    `主星座：${context.summary.primaryZodiac || '未知'}`,
    `ASC：${context.summary.ascendantSign || '未知'}`,
    `时间轴偏移：第 ${context.summary.timelineOffsetDays} 天`,
  ];

  const focusPlanetLines = context.focusPlanet
    ? [
        `聚焦行星：${context.focusPlanet.name} ${context.focusPlanet.retrograde ? '逆行' : '顺行'}`,
        `聚焦落点：${context.focusPlanet.zodiacSign}${context.focusPlanet.house ? ` / 第${context.focusPlanet.house}宫` : ''}`,
        `聚焦解读：${context.focusPlanet.interpretation || '暂无本地解释'}`,
      ]
    : [];

  const transitLines = context.transitPlanets
    .slice(0, 7)
    .map((planet) => `- ${planet.name}：${planet.zodiacSign}${planet.house ? ` / 第${planet.house}宫` : ''}${planet.retrograde ? ' / 逆行' : ''}`);
  const aspectLines = context.aspects
    .slice(0, 6)
    .map((aspect) => `- ${aspect.transitPlanet} x ${aspect.natalPlanet}：${aspect.label} / 分数 ${aspect.score100}${aspect.eventLabel ? ` / ${aspect.eventLabel}` : ''}`);
  const eventLines = context.summary.eventHighlights.map((event) => `- ${event}`);

  return [
    '【专业星盘上下文】',
    ...headerLines.map((line) => `- ${line}`),
    ...(focusPlanetLines.length ? ['【聚焦天体】', ...focusPlanetLines.map((line) => `- ${line}`)] : []),
    ...(transitLines.length ? ['【流运行星落点】', ...transitLines] : []),
    ...(aspectLines.length ? ['【关键相位】', ...aspectLines] : []),
    ...(eventLines.length ? ['【事件标签】', ...eventLines] : []),
  ].join('\n');
};

const formatTarotContextBlock = (context?: TarotStructuredContext | null) => {
  if (!context) return '';

  const cardLines = context.cards.map((card) => {
    return [
      `- ${card.card}`,
      `  正位：${card.uprightMeaning || '暂无本地牌义'}`,
      `  逆位：${card.reversedMeaning || '暂无本地牌义'}`,
      ...(card.examples.length ? [`  例句：${card.examples.join('；')}`] : []),
    ].join('\n');
  });

  return [
    '【专业塔罗上下文】',
    ...(context.dominantTags.length ? [`- 关键词：${context.dominantTags.join('、')}`] : []),
    '【牌义基础】',
    ...cardLines,
  ].join('\n');
};

const formatLiuyaoContextBlock = (context?: LiuyaoStructuredContext | null) => {
  if (!context) return '';

  const liuqinLines = context.liuqin.map((item) => `- ${item.title}：${item.content}`);
  const lineRelationLines = context.lineRelations
    .map((item) => `- 第${item.lineNumber}爻：${item.relation} / ${item.earthlyBranch} / ${item.element}${item.isShi ? ' / 世' : ''}${item.isYing ? ' / 应' : ''}`);
  return [
    '【专业六爻上下文】',
    `- 主卦：${context.guaName}`,
    `- 卦义：${context.overview || '暂无本地卦义'}`,
    ...(context.changedGuaName ? [`- 变卦：${context.changedGuaName}`] : []),
    ...(context.changedOverview ? [`- 变卦义：${context.changedOverview}`] : []),
    ...(context.movingLines.length ? [`- 动爻：第 ${context.movingLines.join('、')} 爻动`] : []),
    ...(context.shiLine ? [`- 世爻：第 ${context.shiLine} 爻`] : []),
    ...(context.yingLine ? [`- 应爻：第 ${context.yingLine} 爻`] : []),
    ...(context.tags.length ? [`- 标签：${context.tags.join('、')}`] : []),
    ...(context.examples.length ? [`- 常用断语：${context.examples.join('；')}`] : []),
    ...(lineRelationLines.length ? ['【世应六亲】', ...lineRelationLines] : []),
    ...(liuqinLines.length ? ['【六亲基础】', ...liuqinLines] : []),
  ].join('\n');
};

const formatBaziContextBlock = (chart?: BaziChart | null) => {
  if (!chart) return '';

  const pillarLine = [
    `年柱 ${chart.yearPillar.heavenlyStem}${chart.yearPillar.earthlyBranch}`,
    `月柱 ${chart.monthPillar.heavenlyStem}${chart.monthPillar.earthlyBranch}`,
    `日柱 ${chart.dayPillar.heavenlyStem}${chart.dayPillar.earthlyBranch}`,
    `时柱 ${chart.hourPillar.heavenlyStem}${chart.hourPillar.earthlyBranch}`,
  ].join(' / ');

  const tenGodLines = [
    `- 年干：${chart.tenGods.yearStem.tenGod}`,
    `- 月干：${chart.tenGods.monthStem.tenGod}`,
    `- 时干：${chart.tenGods.hourStem.tenGod}`,
  ];

  const hiddenStemLines = chart.tenGods.hiddenStems
    .slice(0, 6)
    .map((item) => `- ${item.target}：${item.stem} / ${item.tenGod}`);

  const dayunLines = chart.daYun.cycles
    .slice(0, 4)
    .map((cycle) => `- 第${cycle.index}运 ${cycle.ganZhi}：${cycle.startAgeYears}岁${cycle.startAgeMonths}个月起（${cycle.startYear}-${cycle.endYear}）`);

  return [
    '【专业八字上下文】',
    `- 性别：${chart.gender === 'male' ? '男' : '女'}`,
    `- 排盘时间：${chart.birthDate} ${chart.usedTime}`,
    `- 日主：${chart.dayMaster}`,
    `- 月令：${chart.seasonBranch}`,
    `- 四柱：${pillarLine}`,
    '【十神概览】',
    ...tenGodLines,
    '【地支藏干十神】',
    ...hiddenStemLines,
    '【大运】',
    `- 排运方向：${chart.daYun.direction === 'forward' ? '顺排' : '逆排'}`,
    `- 起运：${chart.daYun.startAge.years}岁${chart.daYun.startAge.months}个月（差 ${chart.daYun.startAge.offsetDays} 天）`,
    ...dayunLines,
  ].join('\n');
};

const formatPreviousInsightsBlock = (previousInsights?: PreviousInsightsPayload | null) => {
  if (!previousInsights?.text) return '';

  return [
    '【先前洞见】',
    `- 来源：${previousInsights.sourceMethod === 'tarot' ? '星座塔罗' : '量子六爻'}`,
    `- 内容：${previousInsights.text}`,
  ].join('\n');
};

// Prompt Builders
const promptBuilders = {
  buildFortunePrompt({
    planetName,
    zodiacSign,
    retrograde,
    isZodiac,
    timelineOffsetDays,
    deltaLongitude,
    notableAspects,
    planetsInSector,
    astrologyContext,
  }: FortunePromptParams) {
    const astrologyContextBlock = formatAstrologyContextBlock(astrologyContext);
    if (isZodiac) {
      let sectorText = '';
      if (planetsInSector && planetsInSector.length > 0) {
        const details = planetsInSector.map(p => `${p.name}（位于该宫位 ${p.degree}°）`).join('、');
        sectorText = `探测到高能干扰！当前有 ${details} 正在你的 ${planetName} 领空内进行多维穿梭，形成了强烈的星象感应！`;
      } else {
        sectorText = `目前 ${planetName} 领空内暂时没有其他重型行星直接驻扎，能量场处于真空期。`;
      }

      return `你是中文赛博占星师，直接输出，不寒暄。
${astrologyContextBlock ? `请严格基于以下专业星盘数据回答：\n${astrologyContextBlock}\n` : ''}
目标：分析用户点击的黄道星座【${planetName}】。
时间轴：未来第 ${timelineOffsetDays} 天。
星象信息：${sectorText}

要求：
1. 先用一句 punchline 开场。
2. 重点解释宫内行星与度数带来的真实星象影响。
3. 最后补 1 句一周建议。
4. 控制在 120-160 字。`;
    }

    let movementText = timelineOffsetDays === 0
      ? `目前它的黄道经度处于【${zodiacSign}】领空。`
      : `在用户拖动的时间轴（未来第 ${timelineOffsetDays} 天）下，它相对今天移动了 ${deltaLongitude.toFixed(2)} 度，目前座落于【${zodiacSign}】领空。`;

    if (notableAspects) {
      movementText += `\n观测到高能相位：它与 ${notableAspects} 形成了强相互作用。`;
    }

    return `你是中文赛博占星师，直接输出，不寒暄。
${astrologyContextBlock ? `请严格基于以下专业星盘数据回答：\n${astrologyContextBlock}\n` : ''}
目标天体：【${planetName}】（${retrograde ? '逆行' : '顺行'}）。
星象信息：${movementText}

要求：
1. 首句必须是 punchline，并点明时间轴。
2. 重点解释位移、逆行、相位对能量状态的影响。
3. 结尾补 1 句一周建议。
4. 控制在 120-160 字。`;
  },

  buildLifePathPrompt(
    birthDate: string,
    birthTime: string,
    sunZodiac: string,
    primaryZodiac: string,
    astrologyContext?: AstrologyStructuredContext | null,
    baziChart?: BaziChart | null
  ) {
    const astrologyContextBlock = formatAstrologyContextBlock(astrologyContext);
    const baziContextBlock = formatBaziContextBlock(baziChart);
    return `你是中文赛博命理师，直接输出，不寒暄。
${astrologyContextBlock ? `请严格基于以下专业星盘数据回答：\n${astrologyContextBlock}\n` : ''}
${baziContextBlock ? `请严格基于以下专业八字数据回答：\n${baziContextBlock}\n` : ''}
出生信息：${birthDate} ${birthTime}
太阳星座：${sunZodiac}
主星座/默认落点：${primaryZodiac}

请先用 2 段正文输出：
// 人生底色 // 先写太阳星座性格底色，再写 ASC/八字修正后的优势 + 挑战
// 近期星象 // 当前星象影响 + 具体建议

然后另起一行，原样输出标记：
@@LIFE_TIMELINE_JSON@@

标记之后只输出 JSON 数组，不要代码块，不要解释，不要补充文字。JSON 数组用于人生时间轴，要求：
1. 必须严格输出以下 8 个年龄段，严禁遗漏、合并或跳过任何一段：
   - 0-10
   - 11-20
   - 21-30
   - 31-40
   - 41-50
   - 51-60
   - 61-70
   - 71-80
2. 必须为以上每个年龄段都生成一段解析，即使某些年龄段内容较少，也要用简短语句概括，严禁跳过任何年龄段。
3. 每项字段固定为：
   - "ageStart": number
   - "ageEnd": number
   - "title": string
   - "theme": string
   - "illustration": string
   - "summary": string
4. "summary" 必须写得更完整，至少 4-6 句，且总长度不少于 110 个中文字符；至少要比当前常见的两三句话明显更长，确保每个阶段额外补足两句话以上。
5. 每个 "summary" 都必须覆盖以下 4 个层面：机会、风险、核心课题、行动建议，不能只写泛泛判断。
6. 人生时间轴 JSON 严禁出现“上升星座”“ASC”“主星座/默认落点”等字样，也不得写任何上升星座解读；时间轴阶段内容只允许写太阳星座底色、八字信息与通用人生阶段主题。
7. 年龄区间必须与给定 8 段完全一致，不得改写范围。

要求：明确区分“太阳星座人格底色”和“上升/宫位/相位带来的外在表现与修正”；不要把 ASC 说成太阳星座；正文部分尽量写实、写满，给出更具体的性格侧写和近期趋势建议；人生时间轴的每个阶段都要展开写，不要偷懒压缩成两三句短评；专业、客观、少套话，保留赛博风格；正文总字数 260-360 字。`;
  },

  buildTarotPrompt(
    query: string,
    sunZodiac: string,
    risingZodiac: string,
    cards: string[],
    tarotContext?: TarotStructuredContext | null,
    previousInsights?: PreviousInsightsPayload | null
  ) {
    const tarotContextBlock = formatTarotContextBlock(tarotContext);
    const previousInsightsBlock = formatPreviousInsightsBlock(previousInsights);
    return `你是中文赛博塔罗师，直接输出，不寒暄。
${tarotContextBlock ? `请严格基于以下专业命理数据回答：\n${tarotContextBlock}\n` : ''}
${previousInsightsBlock ? `请把以下先前洞见作为已知背景吸收，但不要复述原话：\n${previousInsightsBlock}\n` : ''}
问题：${query}
太阳星座：${sunZodiac}
上升星座：${risingZodiac}
牌面：${cards.join('、')}

请按顺序输出：
1. 每张牌对当前问题的含义
2. 太阳星座如何影响内在动机与情绪反应
3. 上升星座如何影响外在表现与行动方式
4. 最终建议

要求：明确区分太阳星座与上升星座的作用，不要混写；如果存在先前洞见，只能把它当作背景线索，必须围绕当前牌面提出新的象征角度，不能直接复制或改写旧答案；客观、具体、少空话；每张牌都要解释得更完整，写出牌义、双星座放大点和现实建议；总字数 420-560 字。`;
  },

  buildLiuYaoPrompt(
    query: string,
    hexagram: string,
    changes: string,
    liuyaoContext?: LiuyaoStructuredContext | null,
    previousInsights?: PreviousInsightsPayload | null
  ) {
    const liuyaoContextBlock = formatLiuyaoContextBlock(liuyaoContext);
    const previousInsightsBlock = formatPreviousInsightsBlock(previousInsights);
    return `你是中文赛博易经师，直接输出，不寒暄。
${liuyaoContextBlock ? `请严格基于以下专业命理数据回答：\n${liuyaoContextBlock}\n` : ''}
${previousInsightsBlock ? `请把以下先前洞见作为已知背景吸收，但不要复述原话：\n${previousInsightsBlock}\n` : ''}
问题：${query}
主卦：${hexagram}
动爻：${changes}

请按顺序输出：
1. 卦义核心
2. 体用与五行生克
3. 动爻/变卦后的结果走向
4. 最后给一句行动建议

要求：冷静、硬核、客观；如果存在先前洞见，只能把它当作背景线索，必须以当前卦象、动爻、世应和卦义重新推演，形成新的判断角度，不能直接复制或换词复述旧答案；把卦义、体用生克、动爻变化、结果走向和落地建议展开写清楚；少空话，多给判断依据；总字数 420-560 字。`;
  },
};

// Streaming Actions
// 初始化火山引擎（豆包）配置
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY || '',
  baseURL: 'https://ark.cn-beijing.volces.com/api/v3',
  dangerouslyAllowBrowser: true, // For demo/local purposes
});

const createCompletionStream = async (prompt: string, temperature: number, maxTokens: number) => {
  const model = import.meta.env.VITE_VOLCENGINE_MODEL!;
  const baseParams = {
    model,
    messages: [{ role: 'user' as const, content: prompt }],
    temperature,
    max_tokens: maxTokens,
    stream: true as const,
  };

  try {
    return await openai.chat.completions.create({
      ...baseParams,
      reasoning_effort: 'minimal',
    });
  } catch (error) {
    if (!shouldRetryWithoutReasoningEffort(error)) {
      throw error;
    }

    return openai.chat.completions.create(baseParams);
  }
};

const streamChatCompletion = async ({
  prompt,
  maxTokens,
  temperature,
  fallbackMessage,
  onFirstChunk,
  onDelta,
}: StreamRequestOptions): Promise<string> => {
  const configError = getClientConfigError();
  if (configError) {
    return configError;
  }

  try {
    const stream = await createCompletionStream(prompt, temperature, maxTokens);

    let fullContent = '';
    let pendingDelta = '';
    let firstChunkReceived = false;
    let lastFlushAt = 0;

    const flushPending = (force = false) => {
      if (!pendingDelta) return;

      const now = Date.now();
      if (!force && now - lastFlushAt < STREAM_FLUSH_INTERVAL_MS) {
        return;
      }

      const delta = pendingDelta;
      pendingDelta = '';
      fullContent += delta;
      lastFlushAt = now;
      onDelta?.(delta);
    };

    for await (const chunk of stream) {
      const delta = extractStreamDelta(chunk);
      if (!delta) continue;

      if (!firstChunkReceived) {
        firstChunkReceived = true;
        onFirstChunk?.();
      }

      pendingDelta += delta;
      flushPending(firstChunkReceived && fullContent.length === 0);
    }

    flushPending(true);

    return resolveStreamResult(fullContent, fallbackMessage);
  } catch (error) {
    console.error('Volcengine API Error:', error);
    return fallbackMessage;
  }
};

// Service Exports
export const getFortuneAdvice = async (
  planetName: string,
  zodiacSign: string,
  retrograde: boolean,
  isZodiac: boolean = false,
  timelineOffsetDays: number = 0,
  deltaLongitude: number = 0,
  notableAspects: string = '',
  planetsInSector: PlanetInSector[] = [],
  astrologyContext: AstrologyStructuredContext | null = null,
  handlers?: StreamHandlers
): Promise<string> => {
  const prompt = promptBuilders.buildFortunePrompt({
    planetName,
    zodiacSign,
    retrograde,
    isZodiac,
    timelineOffsetDays,
    deltaLongitude,
    notableAspects,
    planetsInSector,
    astrologyContext,
  });

  return streamChatCompletion({
    prompt,
    temperature: 0.55,
    maxTokens: 220,
    fallbackMessage: '多重宇宙干扰，星象解析失败。请检查 API Key 或模型接入点是否正确。',
    ...handlers,
  });
};

/**
 * Life Path Prediction (Zodiac + Bazi)
 * Updated for objectivity and professionalism with streaming.
 */
export const getLifePathPrediction = async (
  birthDate: string,
  birthTime: string,
  sunZodiac: string,
  primaryZodiac: string,
  astrologyContext: AstrologyStructuredContext | null = null,
  baziChart: BaziChart | null = null,
  handlers?: StreamHandlers
): Promise<string> => {
  const prompt = promptBuilders.buildLifePathPrompt(
    birthDate,
    birthTime,
    sunZodiac,
    primaryZodiac,
    astrologyContext,
    baziChart
  );

  return streamChatCompletion({
    prompt,
    temperature: 0.45,
    maxTokens: 1100,
    fallbackMessage: '多重宇宙干扰，解析失败。',
    ...handlers,
  });
};

/**
 * Zodiac Tarot Divination
 * Updated for card-focused objective interpretation with streaming.
 */
export const getTarotDivination = async (
  query: string,
  sunZodiac: string,
  risingZodiac: string,
  cards: string[],
  tarotContext: TarotStructuredContext | null = null,
  previousInsights: PreviousInsightsPayload | null = null,
  handlers?: StreamHandlers
): Promise<string> => {
  const prompt = promptBuilders.buildTarotPrompt(
    query,
    sunZodiac,
    risingZodiac,
    cards,
    tarotContext,
    previousInsights
  );

  return streamChatCompletion({
    prompt,
    temperature: 0.45,
    maxTokens: 980,
    fallbackMessage: '多重宇宙干扰，解析失败。',
    ...handlers,
  });
};

/**
 * Liu Yao Divination
 * Updated for strict I Ching logic and factual breakdown with streaming.
 */
export const getLiuYaoDivination = async (
  query: string,
  hexagram: string,
  changes: string,
  liuyaoContext: LiuyaoStructuredContext | null = null,
  previousInsights: PreviousInsightsPayload | null = null,
  handlers?: StreamHandlers
): Promise<string> => {
  const prompt = promptBuilders.buildLiuYaoPrompt(
    query,
    hexagram,
    changes,
    liuyaoContext,
    previousInsights
  );

  return streamChatCompletion({
    prompt,
    temperature: 0.35,
    maxTokens: 980,
    fallbackMessage: '多重宇宙干扰，解析失败。',
    ...handlers,
  });
};
