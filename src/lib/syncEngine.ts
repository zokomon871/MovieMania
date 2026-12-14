import { getDb, getChannelsCollection, getCategoriesCollection, getCountriesCollection, ensureIndexes } from './mongodb';
import { invalidateCachePattern } from './redis';
import { syncMoviesPipeline } from './movieSync';
import { IChannel, ICategory, ICountry, IStream, ILogo } from './types';
import { checkChannelHealth } from './streamHealth';
import { ALLOWED_LIVE_COUNTRY_CODES, isAllowedLiveCountry } from './countryData';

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
  phase?: string;
  checkedChannels?: number;
  candidateChannels?: number;
  workingChannels?: number;
  progressPercent?: number;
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
  const startedAt = Date.now();
  syncStats = {
    ...syncStats,
    status: 'syncing',
    phase: 'Fetching IPTV-org feeds',
    checkedChannels: 0,
    candidateChannels: 0,
    workingChannels: 0,
    progressPercent: 0,
    error: undefined,
  };
  console.log('[Sync] [1/4] Fetching IPTV-org channels, streams, logos, categories, and countries...');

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
      if (!isAllowedLiveCountry(ch.country)) continue;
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
    const totalCandidates = candidateChannels.length;
    console.log(
      `[Sync] [2/4] Loaded ${channelsRes.length} channels & ${streamsRes.length} streams. Verifying ${totalCandidates} candidates...`
    );
    syncStats = {
      ...syncStats,
      phase: 'Checking stream health',
      candidateChannels: totalCandidates,
      totalStreams: streamsRes.length,
    };

    const joinedChannels: IChannel[] = [];
    for (let start = 0, batchIndex = 0; start < totalCandidates; start += HEALTH_CHECK_CONCURRENCY, batchIndex++) {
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

      const checkedCount = Math.min(start + batch.length, totalCandidates);
      const pct = totalCandidates > 0 ? Math.round((checkedCount / totalCandidates) * 100) : 100;
      syncStats = {
        ...syncStats,
        checkedChannels: checkedCount,
        workingChannels: joinedChannels.length,
        progressPercent: pct,
      };

      if (batchIndex % 5 === 0 || checkedCount === totalCandidates) {
        console.log(
          `[Sync] [2/4] Progress: ${checkedCount}/${totalCandidates} (${pct}%) | Working: ${joinedChannels.length}`
        );
      }
    }

    console.log(`[Sync] [3/4] Saving ${joinedChannels.length} working channels to MongoDB...`);
    syncStats = { ...syncStats, phase: 'Saving to MongoDB' };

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

    // Remove stale, failed, or non-India channels so the database contains only
    // currently verified India IPTV entries.
    await channelsCol.deleteMany({ country: { $nin: ALLOWED_LIVE_COUNTRY_CODES } });
    if (candidateChannels.length > 0 && joinedChannels.length > 0) {
      const workingIds = joinedChannels.map((channel) => channel.id);
      await channelsCol.deleteMany({ id: { $nin: workingIds } });
    }

    if (categoriesRes?.length > 0) {
      await categoriesCol.deleteMany({});
      await categoriesCol.insertMany(categoriesRes);
    }
    if (countriesRes?.length > 0) {
      const allowedCountries = countriesRes.filter((c: ICountry) => isAllowedLiveCountry(c.code));
      await countriesCol.deleteMany({});
      if (allowedCountries.length > 0) {
        await countriesCol.insertMany(allowedCountries);
      }
    }

    console.log('[Sync] [4/4] Refreshing top movies & clearing Redis cache...');
    syncStats = { ...syncStats, phase: 'Refreshing cache' };
    await syncMoviesPipeline(5).catch(console.warn);
    await invalidateCachePattern('*');

    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(`[Sync] Completed in ${elapsedSec}s — ${joinedChannels.length} working channels saved.`);

    syncStats = {
      status: 'completed',
      phase: 'Completed',
      totalChannels: joinedChannels.length,
      totalStreams: streamsRes.length,
      checkedChannels: totalCandidates,
      candidateChannels: totalCandidates,
      workingChannels: joinedChannels.length,
      progressPercent: 100,
      lastSyncTime: new Date().toISOString(),
    };
    return syncStats;
  } catch (err: any) {
    console.error('[Sync] Failed:', err?.message || err);
    syncStats = { ...syncStats, status: 'failed', phase: 'Failed', error: err.message };
    return syncStats;
  }
}

