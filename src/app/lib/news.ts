import 'server-only';
import { unstable_cache } from 'next/cache';

export const NEWS_REPO = 'https://github.com/betweentwomidnights/patch-news';
const DEFAULT_SOURCE = 'https://raw.githubusercontent.com/betweentwomidnights/patch-news/main';
const POST_REVALIDATE_SECONDS = 600;
const FEED_REFRESH_MS = 60_000;

export interface NewsDiagram {
  title: string;
  steps: { label: string; detail: string; url: string }[];
  caption: string;
}

type Range = [number, number];

export interface NewsComparison {
  title: string;
  caption: string;
  url: string;
  unit: string;
  axis: Range;
  rows: { label: string; before: Range; after: Range }[];
}

const TOUR_ICONS = ['pencil', 'audio-lines', 'circle-dot', 'grid-2x2', 'plus', 'waves', 'download'] as const;
type TourIcon = (typeof TOUR_ICONS)[number];

export interface NewsTour {
  title: string;
  slides: { label: string; detail: string; icon: TourIcon }[];
  caption?: string;
}

export interface NewsKit {
  title: string;
  pads: string[];
  folders: string[];
  caption: string;
}

export interface NewsVideo {
  id: string;
  title: string;
}

interface NewsPost {
  videos?: NewsVideo[];
  date: string;
  title: string;
  /** One plain sentence anyone could follow, even someone who's never used gary. Optional. */
  summary?: string;
  diagram?: NewsDiagram;
  comparison?: NewsComparison;
  tour?: NewsTour;
  kit?: NewsKit;
}

interface NewsDay {
  status: 'posted' | 'quiet';
  releases: number;
  merges: number;
}

interface NewsFeed {
  checkedThrough: string | null;
  days: Record<string, NewsDay>;
  posts: NewsPost[];
}

let feedCache: {
  source: string;
  feed: NewsFeed | null;
  refreshAfter: number;
  refreshing?: Promise<NewsFeed | null>;
} | undefined;

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
const shortDateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function isNewsDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function newsDate(date: string, short = false): string {
  return (short ? shortDateFormat : dateFormat).format(new Date(date)).toLowerCase();
}

export function recentNewsDays(checkedThrough: string): string[] {
  const date = new Date(checkedThrough);
  date.setUTCDate(date.getUTCDate() - 6);
  return Array.from({ length: 7 }, () => {
    const day = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 1);
    return day;
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
}

function isGitHubLink(value: unknown): value is string {
  return isText(value, 500) && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\/[^\s]*)?$/.test(value);
}

function parseDiagram(raw: unknown): NewsDiagram | undefined {
  if (!isRecord(raw) || !isText(raw.title, 80) || !isText(raw.caption, 220) ||
      !Array.isArray(raw.steps) || raw.steps.length < 2 || raw.steps.length > 5) return;

  const steps: NewsDiagram['steps'] = [];
  for (const step of raw.steps) {
    if (!isRecord(step) || !isText(step.label, 60) || !isText(step.detail, 150) ||
        !isGitHubLink(step.url)) return;
    steps.push({ label: step.label, detail: step.detail, url: step.url });
  }
  return { title: raw.title, steps, caption: raw.caption };
}

function isRange(value: unknown): value is Range {
  return Array.isArray(value) && value.length === 2 && value.every(Number.isFinite) && value[0] <= value[1];
}

function parseComparison(raw: unknown): NewsComparison | undefined {
  if (!isRecord(raw) || !isText(raw.title, 80) || !isText(raw.caption, 320) ||
      !isText(raw.unit, 12) || !isGitHubLink(raw.url) || !isRange(raw.axis) ||
      !Number.isFinite(raw.axis[1] - raw.axis[0]) || raw.axis[0] === raw.axis[1] ||
      !Array.isArray(raw.rows) || raw.rows.length < 1 || raw.rows.length > 5) return;

  const rows: NewsComparison['rows'] = [];
  const [min, max] = raw.axis;
  for (const row of raw.rows) {
    if (!isRecord(row) || !isText(row.label, 50) || !isRange(row.before) || !isRange(row.after) ||
        row.before[0] < min || row.before[1] > max || row.after[0] < min || row.after[1] > max) return;
    rows.push({ label: row.label, before: row.before, after: row.after });
  }
  return { title: raw.title, caption: raw.caption, unit: raw.unit, url: raw.url, axis: raw.axis, rows };
}

function isTourIcon(icon: unknown): icon is TourIcon {
  return typeof icon === 'string' && TOUR_ICONS.some(allowed => allowed === icon);
}

function parseTour(raw: unknown): NewsTour | undefined {
  if (!isRecord(raw) || !isText(raw.title, 80) || !Array.isArray(raw.slides) ||
      raw.slides.length < 2 || raw.slides.length > 7 ||
      (raw.caption !== undefined && !isText(raw.caption, 220))) return;

  const slides: NewsTour['slides'] = [];
  for (const slide of raw.slides) {
    if (!isRecord(slide) || !isText(slide.label, 60) || !isText(slide.detail, 150) || !isTourIcon(slide.icon)) return;
    slides.push({ label: slide.label, detail: slide.detail, icon: slide.icon });
  }
  return { title: raw.title, slides, caption: raw.caption };
}

function parseKit(raw: unknown): NewsKit | undefined {
  if (!isRecord(raw) || !isText(raw.title, 80) || !isText(raw.caption, 220) ||
      !Array.isArray(raw.pads) || raw.pads.length !== 8 || !raw.pads.every(pad => isText(pad, 24)) ||
      !Array.isArray(raw.folders) || raw.folders.length < 1 || raw.folders.length > 5 ||
      !raw.folders.every(folder => isText(folder, 40))) return;

  return { title: raw.title, pads: raw.pads, folders: raw.folders, caption: raw.caption };
}

function parseVideos(raw: unknown): NewsVideo[] | undefined {
  if (!Array.isArray(raw)) return;
  const videos = new Map<string, NewsVideo>();
  for (const video of raw) {
    if (isRecord(video) && typeof video.id === 'string' && video.id.length === 11 &&
        /^[A-Za-z0-9_-]{11}$/.test(video.id) && isText(video.title, 100)) {
      videos.set(video.id, { id: video.id, title: video.title.trim() });
    }
  }
  return videos.size ? Array.from(videos.values()) : undefined;
}

function parseFeed(raw: unknown): NewsFeed {
  if (!isRecord(raw) || raw.version !== 1 || !isRecord(raw.days) || !Array.isArray(raw.posts)) {
    throw new Error('invalid patch news index');
  }

  const { checkedThrough } = raw;
  if (checkedThrough !== null && !isNewsDate(checkedThrough)) throw new Error('invalid news check date');

  const days: NewsFeed['days'] = {};
  for (const [date, day] of Object.entries(raw.days)) {
    if (!isNewsDate(date) || !checkedThrough || date > checkedThrough || !isRecord(day) ||
        (day.status !== 'posted' && day.status !== 'quiet') || !isCount(day.releases) || !isCount(day.merges)) {
      throw new Error('invalid news day');
    }
    days[date] = { status: day.status, releases: day.releases, merges: day.merges };
  }
  if (checkedThrough && !days[checkedThrough]) throw new Error('missing latest news day');

  const postDates = new Set<string>();
  const posts = raw.posts.map((post: unknown) => {
    if (!isRecord(post) || !isNewsDate(post.date) || days[post.date]?.status !== 'posted' ||
        postDates.has(post.date) || !isText(post.title, 100)) {
      throw new Error('invalid news post');
    }
    postDates.add(post.date);
    // A missing or malformed summary is skipped rather than failing the feed.
    const summary = isText(post.summary, 200) ? post.summary.trim() : undefined;
    return {
      date: post.date, title: post.title, summary,
      diagram: parseDiagram(post.diagram), comparison: parseComparison(post.comparison), tour: parseTour(post.tour),
      kit: parseKit(post.kit), videos: parseVideos(post.videos),
    };
  });
  if (Object.entries(days).some(([date, day]) => day.status === 'posted' && !postDates.has(date))) {
    throw new Error('missing news post');
  }
  posts.sort((a, b) => b.date.localeCompare(a.date));
  return { checkedThrough, days, posts };
}

async function fetchNews(source: string, path: string, headers?: HeadersInit) {
  const response = await fetch(`${source}/${path}`, {
    cache: 'no-store',
    headers,
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`patch news ${path}: HTTP ${response.status}`);
  return response;
}

const readPost = unstable_cache(async (source: string, date: string) => {
  const response = await fetchNews(source, `posts/${date}.md`);
  const markdown = (await response.text()).trim();
  if (!markdown || markdown.length > 8000) throw new Error('invalid news markdown');
  return markdown;
}, ['patch-news-post'], { revalidate: POST_REVALIDATE_SECONDS });

function source() {
  return (process.env.PATCH_NEWS_SOURCE_URL || DEFAULT_SOURCE).replace(/\/+$/, '');
}

export async function getNewsFeed(): Promise<NewsFeed | null> {
  const feedSource = source();
  if (feedCache?.source !== feedSource) {
    feedCache = { source: feedSource, feed: null, refreshAfter: 0 };
  }
  const cache = feedCache;
  if (cache.refreshing) return cache.refreshing;
  if (Date.now() < cache.refreshAfter) return cache.feed;

  // Wait for the refresh so the first visitor after an overnight publish sees the new post.
  cache.refreshing = (async () => {
    try {
      const response = await fetchNews(feedSource, 'index.json', { 'Cache-Control': 'no-cache' });
      cache.feed = parseFeed(await response.json());
    } catch (error) {
      console.error('could not load patch news index', error);
    } finally {
      cache.refreshAfter = Date.now() + FEED_REFRESH_MS;
      cache.refreshing = undefined;
    }
    return cache.feed;
  })();
  return cache.refreshing;
}

export async function getNewsPost(date: string): Promise<string | null> {
  if (!isNewsDate(date)) return null;
  try {
    return await readPost(source(), date);
  } catch (error) {
    console.error('could not load patch news post', error);
    return null;
  }
}
