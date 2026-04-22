import type { EventInsightMethod, EventInsightRecord } from '../../store/useAppStore';

const GENERIC_EVENT_QUERY_PATTERN = /^(复合|感情|事业|工作|考试|财运|关系|婚姻|跳槽|分手|学业|投资|创业|健康)$/;
const EVENT_QUERY_MIN_LENGTH = 8;
const EVENT_QUERY_DICE_MIN = 0.78;
const EVENT_QUERY_LENGTH_RATIO_MIN = 0.72;
const EVENT_QUERY_CONTAINMENT_MIN = 0.84;

export const normalizeEventQueryKey = (value: string) =>
  value
    .normalize('NFKC')
    .replace(/\u3000/g, ' ')
    .replace(/[，。！？、,.!?;；:：“”"'‘’（）()[\]【】{}《》<>`~…—_-]/g, '')
    .trim()
    .replace(/\s+/g, '');

const isQualifiedEventQueryKey = (value: string) => {
  const normalized = normalizeEventQueryKey(value);
  if (normalized.length < EVENT_QUERY_MIN_LENGTH) return false;
  if (GENERIC_EVENT_QUERY_PATTERN.test(normalized)) return false;
  return true;
};

const buildQueryBigrams = (value: string) => {
  const normalized = normalizeEventQueryKey(value);
  if (normalized.length < 2) return new Set([normalized]);

  const bigrams = new Set<string>();
  for (let index = 0; index < normalized.length - 1; index += 1) {
    bigrams.add(normalized.slice(index, index + 2));
  }
  return bigrams;
};

const getDiceSimilarity = (left: string, right: string) => {
  if (left === right) return 1;

  const leftBigrams = buildQueryBigrams(left);
  const rightBigrams = buildQueryBigrams(right);
  if (!leftBigrams.size || !rightBigrams.size) return 0;

  let intersection = 0;
  leftBigrams.forEach((token) => {
    if (rightBigrams.has(token)) intersection += 1;
  });

  return (2 * intersection) / (leftBigrams.size + rightBigrams.size);
};

const getLengthRatio = (left: string, right: string) => {
  const leftLength = normalizeEventQueryKey(left).length;
  const rightLength = normalizeEventQueryKey(right).length;
  if (!leftLength || !rightLength) return 0;
  return Math.min(leftLength, rightLength) / Math.max(leftLength, rightLength);
};

const getContainmentRatio = (left: string, right: string) => {
  const normalizedLeft = normalizeEventQueryKey(left);
  const normalizedRight = normalizeEventQueryKey(right);
  const shorter = normalizedLeft.length <= normalizedRight.length ? normalizedLeft : normalizedRight;
  const longer = shorter === normalizedLeft ? normalizedRight : normalizedLeft;

  if (!shorter || !longer.includes(shorter)) return 0;
  return shorter.length / longer.length;
};

export const resolveEventHistoryKey = (
  value: string,
  history: Record<string, EventInsightRecord>
) => {
  if (!isQualifiedEventQueryKey(value)) return null;

  const normalized = normalizeEventQueryKey(value);
  if (history[normalized]) return normalized;

  let bestMatchKey: string | null = null;
  let bestScore = 0;

  Object.keys(history).forEach((candidateKey) => {
    if (!isQualifiedEventQueryKey(candidateKey)) return;

    const dice = getDiceSimilarity(normalized, candidateKey);
    const lengthRatio = getLengthRatio(normalized, candidateKey);
    const containmentRatio = getContainmentRatio(normalized, candidateKey);
    const score = dice * 0.72 + containmentRatio * 0.2 + lengthRatio * 0.08;

    const qualifies =
      (dice >= EVENT_QUERY_DICE_MIN && lengthRatio >= EVENT_QUERY_LENGTH_RATIO_MIN) ||
      containmentRatio >= EVENT_QUERY_CONTAINMENT_MIN;

    if (qualifies && score > bestScore) {
      bestScore = score;
      bestMatchKey = candidateKey;
    }
  });

  return bestMatchKey ?? normalized;
};

export const getPreviousInsightPayload = (
  record: EventInsightRecord | undefined,
  currentMethod: EventInsightMethod
) => {
  if (!record) return null;

  if (currentMethod === 'tarot') {
    if (record.liuyao?.text) return { sourceMethod: 'liuyao' as const, text: record.liuyao.text };
    return null;
  }

  if (record.tarot?.text) return { sourceMethod: 'tarot' as const, text: record.tarot.text };
  return null;
};
