export interface SkipSegment {
  start: number;
  end: number | null;
}

export interface SkipSegments {
  intro: SkipSegment | null;
  recap: SkipSegment | null;
  outro: SkipSegment | null;
  postCredits: SkipSegment | null;
}

export const EMPTY_SKIP_SEGMENTS: SkipSegments = {
  intro: null,
  recap: null,
  outro: null,
  postCredits: null,
};

function toSegment(value: unknown): SkipSegment | null {
  if (!value || typeof value !== 'object') return null;
  const item = value as Record<string, unknown>;
  const start = Number(item.start_sec);
  const end = item.end_sec == null ? null : Number(item.end_sec);
  if (!Number.isFinite(start) || start < 0) return null;
  if (end !== null && (!Number.isFinite(end) || end <= start)) return null;
  return { start, end };
}

export function normalizeSkipSegments(value: unknown): SkipSegments {
  if (!value || typeof value !== 'object') return EMPTY_SKIP_SEGMENTS;
  const data = value as Record<string, unknown>;
  return {
    intro: toSegment(data.intro),
    recap: toSegment(data.recap),
    outro: toSegment(data.outro),
    postCredits: toSegment(data.post_credits),
  };
}

export interface SkipAction {
  label: string;
  target: number | 'next';
}

export function getSkipAction(
  segments: SkipSegments,
  mediaType: 'movie' | 'series',
  currentTime: number,
  duration: number,
  hasNextEpisode: boolean
): SkipAction | null {
  if (!Number.isFinite(currentTime) || currentTime < 0) return null;

  const opening = mediaType === 'series' ? [segments.recap, segments.intro] : [segments.intro];
  for (const segment of opening) {
    if (!segment?.end || (mediaType === 'movie' && segment.start > 300)) continue;
    if (currentTime >= Math.max(0, segment.start - 3) && currentTime < segment.end - 2) {
      return { label: segment === segments.recap ? 'Skip Recap' : mediaType === 'movie' ? 'Skip Opening' : 'Skip Intro', target: segment.end };
    }
  }

  const outro = segments.outro;
  if (!outro || currentTime < outro.start - 3) return null;
  const end = outro.end ?? (duration > 0 ? duration - 2 : null);
  if (end === null || currentTime >= end - 2) return null;
  if (mediaType === 'series' && hasNextEpisode) return { label: 'Next Episode', target: 'next' };
  const postCredits = mediaType === 'movie' ? segments.postCredits?.start : undefined;
  if (postCredits && currentTime >= postCredits - 2) return null;
  return { label: mediaType === 'movie' ? 'Skip Credits' : 'Skip Outro', target: postCredits && postCredits > outro.start ? postCredits : end };
}
