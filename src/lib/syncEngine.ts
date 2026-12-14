import { getDb, getChannelsCollection, getCategoriesCollection, getCountriesCollection, ensureIndexes } from './mongodb';
import { invalidateCachePattern } from './redis';
import { syncMoviesPipeline } from './movieSync';
import { IChannel, ICategory, ICountry, IStream, ILogo } from './types';
import { checkChannelHealth } from './streamHealth';

const CHANNELS_URL = 'https://iptv-org.github.io/api/channels.json';
const STREAMS_URL = 'https://iptv-org.github.io/api/streams.json';
const LOGOS_URL = 'https://iptv-org.github.io/api/logos.json';
const CATEGORIES_URL = 'https://iptv-org.github.io/api/categories.json';
const COUNTRIES_URL = 'https://iptv-org.github.io/api/countries.json';
const HEALTH_CHECK_CONCURRENCY = 12;

export interface SyncStats {
  status: 'idle' | 'syncing' | 'completed' | 'failed';
  totalChannels: number;
  totalStreams: number;
  lastSyncTime: string | null;
  error?: string;
}

let syncStats: SyncStats = {
  status: 'idle',
  totalChannels: 0,
  totalStreams: 0,
  lastSyncTime: null,
};

export function getSyncStats(): SyncStats {
  return syncStats;
}

export async function runSyncPipeline(): Promise<SyncStats> {
  if (syncStats.status === 'syncing') return syncStats;
  syncStats = { ...syncStats, status: 'syncing', error: undefined };

  try {
    await ensureIndexes();
    const [channelsRes, streamsRes, logosRes, categoriesRes, countriesRes] = await Promise.all([
      fetch(CHANNELS_URL).then((r) => r.json()),
      fetch(STREAMS_URL).then((r) => r.json()),
      fetch(LOGOS_URL).then((r) => r.json()).catch(() => []),
      fetch(CATEGORIES_URL).then((r) => r.json()).catch(() => []),
      fetch(COUNTRIES_URL).then((r) => r.json()).catch(() => []),
    ]);

    const logosMap = new Map<string, string>();
    for (const l of logosRes as ILogo[]) {
      if (l.channel && l.url && !logosMap.has(l.channel)) logosMap.set(l.channel, l.url);
    }

    const streamsMap = new Map<string, IStream[]>();
    for (const s of streamsRes as IStream[]) {
      if (!s.channel || !s.url || s.status === 'offline') continue;
      const list = streamsMap.get(s.channel) || [];
      list.push({ channel: s.channel, url: s.url, quality: s.quality, status: s.status });
      streamsMap.set(s.channel, list);
    }

    const candidateChannels: IChannel[] = [];
    for (const ch of channelsRes) {
      if (ch.is_nsfw) continue;
      const streams = streamsMap.get(ch.id) || [];
      if (streams.length === 0) continue;

      const isVerified = streams.some((s) => s.url.startsWith('https://') || s.url.includes('akamaized'));
      candidateChannels.push({
        id: ch.id,
        name: ch.name || ch.id,
        country: ch.country ? ch.country.toUpperCase() : 'INT',
        network: ch.network,
        languages: ch.languages || [],
        categories: ch.categories || ['General'],
        is_nsfw: false,
        is_verified: isVerified,
        logo: logosMap.get(ch.id) || ch.logo,
        streams,
        updated_at: new Date(),
      });
    }

    // IPTV-org's status is only a hint. Probe every listed stream and keep
    // only channels with at least one stream that answers right now.
    const joinedChannels: IChannel[] = [];
    for (let start = 0; start < candidateChannels.length; start += HEALTH_CHECK_CONCURRENCY) {
      const batch = candidateChannels.slice(start, start + HEALTH_CHECK_CONCURRENCY);
      const checked = await Promise.all(
        batch.map(async (channel) => {
          // Reuse the same server-side health check used by /api/channels/health.
          // Cache is disabled so a sync always tests the newly downloaded data.
          const verified = await checkChannelHealth(channel, 3000, false);
          if (!verified.online || !verified.workingStream) return null;
          return { ...channel, streams: [verified.workingStream], online: true, last_checked: new Date() };
        })
      );
      joinedChannels.push(...(checked.filter(Boolean) as IChannel[]));
    }

    const channelsCol = await getChannelsCollection();
    const categoriesCol = await getCategoriesCollection();
    const countriesCol = await getCountriesCollection();

    const bulk = joinedChannels.map((c) => ({
      updateOne: { filter: { id: c.id }, update: { $set: c }, upsert: true },
    }));

    if (bulk.length > 0) {
      for (let i = 0; i < bulk.length; i += 1000) {
        await channelsCol.bulkWrite(bulk.slice(i, i + 1000));
      }
    }

    // Remove stale or failed channels so the database contains only the
    // currently verified IPTV entries. If the source produced no candidates,
    // keep the existing data rather than treating a provider outage as empty.
    if (candidateChannels.length > 0 && joinedChannels.length > 0) {
      const workingIds = joinedChannels.map((channel) => channel.id);
      await channelsCol.deleteMany({ id: { $nin: workingIds } });
    }

    if (categoriesRes?.length > 0) {
      await categoriesCol.deleteMany({});
      await categoriesCol.insertMany(categoriesRes);
    }
    if (countriesRes?.length > 0) {
      await countriesCol.deleteMany({});
      await countriesCol.insertMany(countriesRes);
    }

    await syncMoviesPipeline(5).catch(console.warn);
    await invalidateCachePattern('*');

    syncStats = {
      status: 'completed',
      totalChannels: joinedChannels.length,
      totalStreams: streamsRes.length,
      lastSyncTime: new Date().toISOString(),
    };
    return syncStats;
  } catch (err: any) {
    syncStats = { ...syncStats, status: 'failed', error: err.message };
    return syncStats;
  }
}

