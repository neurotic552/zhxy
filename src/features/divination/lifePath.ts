import type { BaziChart } from '../../api/bazi';
import type { LifeTimelineEntry, LifeTimelineSummaryItem } from './types';

export const LIFE_TIMELINE_MARKER = '@@LIFE_TIMELINE_JSON@@';
export const LIFE_BASE_PLACEHOLDER = '正在解读人生底色...';
export const LIFE_TIMELINE_PAD_COPY = '此阶段命运尚在编织，静待星辰指引';

export const LIFE_TIMELINE_STAGE_TEMPLATE = [
  { ageStart: 0, ageEnd: 10, ageLabel: '0-10' },
  { ageStart: 11, ageEnd: 20, ageLabel: '11-20' },
  { ageStart: 21, ageEnd: 30, ageLabel: '21-30' },
  { ageStart: 31, ageEnd: 40, ageLabel: '31-40' },
  { ageStart: 41, ageEnd: 50, ageLabel: '41-50' },
  { ageStart: 51, ageEnd: 60, ageLabel: '51-60' },
  { ageStart: 61, ageEnd: 70, ageLabel: '61-70' },
  { ageStart: 71, ageEnd: 80, ageLabel: '71-80' },
] as const;

const LIFE_YEAR_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const LIFE_YEAR_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export const calculateAgeFromBirthDate = (birthDate: string) => {
  if (!birthDate) return 0;
  const today = new Date();
  const date = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 0;

  let age = today.getFullYear() - date.getFullYear();
  const hasBirthdayPassed =
    today.getMonth() > date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() >= date.getDate());

  if (!hasBirthdayPassed) age -= 1;
  return Math.max(age, 0);
};

const stripPotentialMarkerTail = (value: string, marker: string) => {
  for (let length = marker.length - 1; length > 0; length -= 1) {
    const partial = marker.slice(0, length);
    if (value.endsWith(partial)) {
      return value.slice(0, -length);
    }
  }

  return value;
};

const findPartialMarkerStart = (value: string, marker: string) => {
  for (let length = marker.length - 1; length > 0; length -= 1) {
    const partial = marker.slice(0, length);
    if (value.endsWith(partial)) {
      return value.length - length;
    }
  }

  return -1;
};

const findIncompleteTimelineArrayStart = (raw: string) => {
  for (let index = raw.lastIndexOf('['); index >= 0; index = raw.lastIndexOf('[', index - 1)) {
    const candidate = raw.slice(index);
    if (/^\[\s*\{[\s\S]*$/.test(candidate)) {
      return index;
    }
  }

  return -1;
};

export const splitLifePathResponse = (raw: string) => {
  const markerIndex = raw.indexOf(LIFE_TIMELINE_MARKER);
  if (markerIndex >= 0) {
    return {
      displayText: raw.slice(0, markerIndex).trimEnd(),
      timelineText: raw.slice(markerIndex + LIFE_TIMELINE_MARKER.length).trim(),
      hasTimelinePayload: true,
    };
  }

  const partialMarkerStart = findPartialMarkerStart(raw, LIFE_TIMELINE_MARKER);
  if (partialMarkerStart >= 0) {
    return {
      displayText: raw.slice(0, partialMarkerStart).trimEnd(),
      timelineText: '',
      hasTimelinePayload: false,
    };
  }

  const trailingJsonMatch = raw.match(/(\[\s*\{[\s\S]*\}\s*\])\s*$/);
  if (trailingJsonMatch) {
    const timelineText = trailingJsonMatch[1];
    const displayText = raw.slice(0, raw.length - timelineText.length).trimEnd();
    return {
      displayText,
      timelineText,
      hasTimelinePayload: true,
    };
  }

  const incompleteArrayStart = findIncompleteTimelineArrayStart(raw);
  if (incompleteArrayStart >= 0) {
    return {
      displayText: raw.slice(0, incompleteArrayStart).trimEnd(),
      timelineText: raw.slice(incompleteArrayStart).trim(),
      hasTimelinePayload: true,
    };
  }

  return {
    displayText: stripPotentialMarkerTail(raw, LIFE_TIMELINE_MARKER).trimEnd(),
    timelineText: '',
    hasTimelinePayload: false,
  };
};

const normalizeTimelinePayload = (raw: string) =>
  raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

const parseAgeNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const matched = value.match(/\d+/);
  return matched ? Number(matched[0]) : null;
};

type TimelineSummarySource = {
  ageStart?: unknown;
  startAge?: unknown;
  start?: unknown;
  ageEnd?: unknown;
  endAge?: unknown;
  end?: unknown;
  summary?: unknown;
  content?: unknown;
  description?: unknown;
};

const parseLifeTimelineSummaryItem = (item: TimelineSummarySource, index: number): LifeTimelineSummaryItem => {
  const ageStart = parseAgeNumber(item.ageStart ?? item.startAge ?? item.start);
  const ageEnd = parseAgeNumber(item.ageEnd ?? item.endAge ?? item.end);
  const summary = typeof item.summary === 'string'
    ? item.summary.trim()
    : typeof item.content === 'string'
      ? item.content.trim()
      : typeof item.description === 'string'
        ? item.description.trim()
        : '';

  if (ageStart === null || ageEnd === null || ageEnd < ageStart || !summary) {
    throw new Error(`人生时间轴摘要第 ${index + 1} 项格式无效`);
  }

  return { ageStart, ageEnd, summary };
};
const extractCompleteTimelineObjects = (raw: string) => {
  const payload = normalizeTimelinePayload(raw);
  if (!payload.startsWith('[')) return [];

  const objects: string[] = [];
  let inString = false;
  let isEscaped = false;
  let braceDepth = 0;
  let objectStart = -1;

  for (let index = 0; index < payload.length; index += 1) {
    const char = payload[index];

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (char === '\\') {
        isEscaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === '{') {
      if (braceDepth === 0) {
        objectStart = index;
      }
      braceDepth += 1;
      continue;
    }

    if (char === '}') {
      braceDepth -= 1;
      if (braceDepth === 0 && objectStart >= 0) {
        objects.push(payload.slice(objectStart, index + 1));
        objectStart = -1;
      }
    }
  }

  return objects;
};

const parsePartialLifeTimelineSummaryItems = (raw: string): LifeTimelineSummaryItem[] => {
  const objectTexts = extractCompleteTimelineObjects(raw);
  if (!objectTexts.length) return [];

  return objectTexts.flatMap((objectText, index) => {
    try {
      return [parseLifeTimelineSummaryItem(JSON.parse(objectText), index)];
    } catch {
      return [];
    }
  });
};

export const parseLifeTimelineSummaryItems = (raw: string): LifeTimelineSummaryItem[] => {
  const payload = normalizeTimelinePayload(raw);
  if (!payload) {
    throw new Error('人生时间轴摘要 JSON 为空');
  }

  try {
    const parsed = JSON.parse(payload);
    if (!Array.isArray(parsed)) {
      throw new Error('人生时间轴摘要 JSON 不是数组');
    }

    return parsed.map((item, index) => parseLifeTimelineSummaryItem(item, index));
  } catch (error) {
    const partialItems = parsePartialLifeTimelineSummaryItems(payload);
    if (partialItems.length) {
      console.warn('[LifePathTimelineSummaryParseFallback]', error);
      return partialItems;
    }

    throw error;
  }
};

const normalizeLifeTextForCompare = (value: string) =>
  value
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .replace(/[，。！？、,.!?;；:：“”"'‘’（）()[\]【】{}《》<>`~…—_-]/g, '')
    .trim();

const getLifeTextSimilarity = (left: string, right: string) => {
  const a = normalizeLifeTextForCompare(left);
  const b = normalizeLifeTextForCompare(right);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const minLength = Math.min(a.length, b.length);
  let sameChars = 0;
  for (let index = 0; index < minLength; index += 1) {
    if (a[index] === b[index]) sameChars += 1;
  }

  return sameChars / Math.max(a.length, b.length);
};

const getDaYunStageAnchors = (chart: BaziChart | null, ageStart: number, ageEnd: number) => {
  if (!chart) return [];

  return chart.daYun.cycles.filter((cycle, index, cycles) => {
    const cycleStart = cycle.startAgeYears + cycle.startAgeMonths / 12;
    const nextCycle = cycles[index + 1];
    const cycleEnd = nextCycle
      ? nextCycle.startAgeYears + nextCycle.startAgeMonths / 12
      : cycleStart + 10;
    return cycleStart <= ageEnd && cycleEnd >= ageStart;
  });
};

const getLifeGanzhiYear = (year: number) => {
  const offset = year - 1984;
  return `${LIFE_YEAR_STEMS[((offset % 10) + 10) % 10]}${LIFE_YEAR_BRANCHES[((offset % 12) + 12) % 12]}`;
};

const buildLifeTimelineDiversifier = (
  entry: LifeTimelineEntry,
  index: number,
  chart: BaziChart | null,
  zodiacSummary?: {
    sunZodiac?: string | null;
    ascendantSign?: string | null;
  }
) => {
  if (!chart) return '';

  const overlappedCycles = getDaYunStageAnchors(chart, entry.ageStart, entry.ageEnd);
  const cycleText = overlappedCycles.length
    ? overlappedCycles.map((cycle) => `${cycle.ganZhi}大运`).join('、')
    : '';
  const shenshaText = chart.shensha
    .slice(index % Math.max(chart.shensha.length, 1), (index % Math.max(chart.shensha.length, 1)) + 2)
    .map((item) => item.name)
    .join('、');
  const tenGodText = [
    chart.tenGods.yearStem.tenGod,
    chart.tenGods.monthStem.tenGod,
    chart.tenGods.hourStem.tenGod,
  ]
    .slice(index % 2, (index % 2) + 2)
    .join('、');
  const birthYear = Number.parseInt(chart.birthDate.slice(0, 4), 10);
  const liunianYear = Number.isFinite(birthYear)
    ? birthYear + entry.ageStart + Math.min(2, entry.ageEnd - entry.ageStart)
    : null;
  const liunianText = liunianYear ? `${liunianYear}年${getLifeGanzhiYear(liunianYear)}` : '';
  const zodiacText = [zodiacSummary?.sunZodiac, zodiacSummary?.ascendantSign].filter(Boolean).join(' / ');

  const variants = [
    `从命理锚点看，这一段更容易被${cycleText || `日主${chart.dayMaster}与月令${chart.seasonBranch}` }牵动，判断时要把${tenGodText || '原局十神'}${liunianText ? `与${liunianText}` : ''}一起纳入；外在表现层还会带一点${zodiacText || '星盘性格底色'}的修正。`,
    `如果把这一阶段拆开看，真正起作用的不是泛泛的“成长”，而是${cycleText || `日主${chart.dayMaster}` }与${shenshaText || tenGodText || '原局结构'}${liunianText ? `在${liunianText}前后的触发` : '带出的课题'}，同时${zodiacText || '星盘气质'}会决定它呈现出来的方式。`,
    `这十年之所以和前一段不同，关键在于${cycleText || `月令${chart.seasonBranch}` }开始主导节奏，连带${shenshaText || tenGodText || '命理侧重点'}${liunianText ? `和${liunianText}` : ''}都会换挡，而${zodiacText || '太阳/ASC'}只负责表现层的放大。`,
    `命理结构上，这一段不能只按通用人生阶段理解，更该优先参考${cycleText || `日主${chart.dayMaster}` }，再结合${shenshaText || tenGodText || '十神关系'}${liunianText ? `以及${liunianText}` : ''}来落判断；星盘部分只作为约四分之一的修正信息。`,
  ];

  return variants[index % variants.length];
};

export const diversifyLifeTimelineEntries = (
  entries: LifeTimelineEntry[],
  chart: BaziChart | null,
  zodiacSummary?: {
    sunZodiac?: string | null;
    ascendantSign?: string | null;
  }
) => {
  return entries.map((entry, index) => {
    const previous = entries[index - 1];
    const titleSimilarity = previous ? getLifeTextSimilarity(entry.title, previous.title) : 0;
    const summarySimilarity = previous ? getLifeTextSimilarity(entry.summary.slice(0, 80), previous.summary.slice(0, 80)) : 0;
    const anchorText = buildLifeTimelineDiversifier(entry, index, chart, zodiacSummary);

    const nextTheme = titleSimilarity > 0.72 || entry.theme.length < 4
      ? `${entry.theme || '阶段重点'} / ${chart ? `日主${chart.dayMaster}` : entry.ageLabel}`
      : entry.theme;

    const shouldAppendAnchor =
      Boolean(anchorText) &&
      (summarySimilarity > 0.48 || entry.summary.length < 120 || /成长|沉淀|转折|积累|稳定|试错/.test(entry.summary));

    return {
      ...entry,
      theme: nextTheme,
      summary: shouldAppendAnchor && !entry.summary.includes(anchorText)
        ? `${entry.summary}${entry.summary.endsWith('。') ? '' : '。'}${anchorText}`
        : entry.summary,
    };
  });
};

export const getLifeTimelineIndexByAge = (entries: LifeTimelineEntry[], age: number) => {
  const matchedIndex = entries.findIndex((entry) => age >= entry.ageStart && age <= entry.ageEnd);
  return matchedIndex >= 0 ? matchedIndex : 0;
};

export const buildFallbackLifeTimelineEntries = (
  sunSign: string,
  narrativeText: string
): LifeTimelineEntry[] => {
  const excerpt = narrativeText.replace(/\s+/g, ' ').trim().slice(0, 72);

  return [
    {
      ageStart: 0,
      ageEnd: 10,
      ageLabel: '0-10',
      title: '初始感知期',
      theme: `${sunSign}底色萌发`,
      illustration: 'seed origin',
      summary: `这一阶段更像人格底色的底稿期，重点在感知力、家庭支持与安全感建立。${sunSign}的原始气质会先以直觉和兴趣表达出来，建议多保护好奇心与行动欲。`,
    },
    {
      ageStart: 11,
      ageEnd: 20,
      ageLabel: '11-20',
      title: '身份成形期',
      theme: '自我轮廓成形',
      illustration: 'identity forge',
      summary: '青春期会把自我表达、关系互动和现实比较同时推到前台，容易在关系、成绩和自我评价之间拉扯。关键课题是学会边界感、节奏感与自我确认。',
    },
    {
      ageStart: 21,
      ageEnd: 30,
      ageLabel: '21-30',
      title: '跃迁试炼期',
      theme: '当下主线任务',
      illustration: 'cosmic jump',
      summary: excerpt
        ? `你当前所处阶段最重要的主题是试错、定向与资源筛选。结合本次解读，${excerpt} 建议把精力集中到最有反馈的赛道，不要被无效比较拖慢。`
        : '你当前所处阶段最重要的主题是试错、定向与资源筛选。建议把精力集中到最有反馈的赛道，不要被无效比较拖慢。',
    },
    {
      ageStart: 31,
      ageEnd: 40,
      ageLabel: '31-40',
      title: '结构搭建期',
      theme: '事业与关系定盘',
      illustration: 'tower framework',
      summary: '这一阶段重点在长期结构：事业路径、情感模式和生活规则会逐渐定盘。适合建立可持续的合作关系、明确专业方向，并修正高消耗的人际模式。',
    },
    {
      ageStart: 41,
      ageEnd: 50,
      ageLabel: '41-50',
      title: '势能扩张期',
      theme: '影响力外放',
      illustration: 'radiant orbit',
      summary: '中段运势更强调影响力、资源整合和节奏掌控。机会通常来自之前积累的能力兑现，风险则在于过度承担与长期透支，需要保留可回撤空间。',
    },
    {
      ageStart: 51,
      ageEnd: 60,
      ageLabel: '51-60',
      title: '价值沉淀期',
      theme: '经验换挡',
      illustration: 'archive prism',
      summary: '这个阶段适合把经验沉淀为方法和判断力，把“会做事”转成“会定方向”。建议减少无效消耗，把注意力放到真正能放大价值的人和事上。',
    },
    {
      ageStart: 61,
      ageEnd: 70,
      ageLabel: '61-70',
      title: '回响整合期',
      theme: '生命母题回收',
      illustration: 'legacy horizon',
      summary: '后段更重视生命母题的回收与整合。重点不是速度，而是传承、关系质量和精神稳定度；越早建立健康节律，后续越能保持通透和从容。',
    },
    {
      ageStart: 71,
      ageEnd: 80,
      ageLabel: '71-80',
      title: '星辰回望期',
      theme: '经验余辉',
      illustration: 'starlit archive',
      summary: '这一阶段更适合把生命经验化成稳定的光，减少纷争与内耗，守住节律、关系和精神空间，让长期积累沉淀成更柔和的力量。',
    },
  ];
};

export const buildLocalLifeTimelineEntries = (
  sunSign: string,
  ascendantSign: string | null,
  chart: BaziChart | null
): LifeTimelineEntry[] => {
  return LIFE_TIMELINE_STAGE_TEMPLATE.map((stage, index) => {
    const overlappedCycles = getDaYunStageAnchors(chart, stage.ageStart, stage.ageEnd);
    const cycleText = overlappedCycles.length
      ? overlappedCycles.map((cycle) => cycle.ganZhi).join('、')
      : '原局';
    const tenGodText = chart
      ? [chart.tenGods.yearStem.tenGod, chart.tenGods.monthStem.tenGod, chart.tenGods.hourStem.tenGod]
          .filter(Boolean)
          .slice(index % 2, (index % 2) + 2)
          .join('、') || `日主${chart.dayMaster}`
      : sunSign;
    const shenshaText = chart?.shensha.length
      ? chart.shensha.slice(index % chart.shensha.length, (index % chart.shensha.length) + 1).map((item) => item.name).join('、')
      : '';
    const zodiacText = [sunSign, ascendantSign].filter(Boolean).join(' / ');

    return {
      ...stage,
      title: overlappedCycles.length ? `${cycleText}推进期` : `${stage.ageLabel}原局成形期`,
      theme: `${tenGodText}${shenshaText ? ` / ${shenshaText}` : ''}${zodiacText ? ` / ${zodiacText}` : ''}`,
      illustration: `timeline-${stage.ageLabel}`,
      summary: `该阶段先按${overlappedCycles.length ? `${cycleText}大运` : '原局主导'}建立时间轴骨架，等待命理摘要补全。`,
      isSupplemented: true,
    };
  });
};

export const mergeLifeTimelineSummaries = (
  baseEntries: LifeTimelineEntry[],
  summaryItems: LifeTimelineSummaryItem[]
) => {
  return baseEntries.map((entry) => {
    const matched = summaryItems.find(
      (item) => item.ageStart === entry.ageStart && item.ageEnd === entry.ageEnd
    );

    if (!matched) return entry;

    return {
      ...entry,
      summary: matched.summary,
      isSupplemented: false,
    };
  });
};

export const normalizeLifeTimelineEntries = (entries: LifeTimelineEntry[]) => {
  let supplemented = false;

  const normalized = LIFE_TIMELINE_STAGE_TEMPLATE.map((stage) => {
    const matched = entries.find(
      (entry) => entry.ageStart <= stage.ageEnd && entry.ageEnd >= stage.ageStart
    );

    if (!matched) {
      supplemented = true;
      return {
        ...stage,
        title: `${stage.ageLabel} 阶段`,
        theme: '人生轨迹补全',
        illustration: `supplement-${stage.ageLabel}`,
        summary: LIFE_TIMELINE_PAD_COPY,
        isSupplemented: true,
      };
    }

    const exactRange = matched.ageStart === stage.ageStart && matched.ageEnd === stage.ageEnd;
    if (!exactRange) supplemented = true;

    return {
      ...stage,
      title: matched.title,
      theme: matched.theme,
      illustration: matched.illustration,
      summary: matched.summary,
      isSupplemented: !exactRange || Boolean(matched.isSupplemented),
    };
  });

  return { entries: normalized, supplemented };
};
