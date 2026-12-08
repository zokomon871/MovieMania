'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Layers } from 'lucide-react';
import { ISeries } from '@/lib/types';
import { getImageUrl, formatRating, formatYear } from '@/lib/mediaUtils';
import { SeriesVODPlayer } from '@/components/player/SeriesVODPlayer';
import { EpisodeSelector } from './EpisodeSelector';
import { RowMediaItem } from '@/components/home/NetflixRow';
import { MediaDetailView, DetailSpecRow } from '@/components/media/MediaDetailView';
import { useWatchHistory } from '@/hooks/useWatchHistory';

interface SeriesDetailViewProps {
  series: ISeries;
  relatedSeries: ISeries[];
}

export function SeriesDetailView({ series, relatedSeries }: SeriesDetailViewProps) {
  const { history, updateHistory } = useWatchHistory();
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  const episodes = series.episodes || [];
  const id = String(series.id);
  const savedItem = history.find((h) => h.id === id);

  const defaultSeason = savedItem?.season ?? (episodes.length > 0 ? episodes[0].season : 1);
  const defaultEpisode = savedItem?.episode ?? (episodes.length > 0 ? episodes[0].episode : 1);

  const [currentSeason, setCurrentSeason] = useState(defaultSeason);
  const [currentEpisode, setCurrentEpisode] = useState(defaultEpisode);

  useEffect(() => {
    if (savedItem?.season && savedItem?.episode && !isPlayerOpen) {
      setCurrentSeason(savedItem.season);
      setCurrentEpisode(savedItem.episode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const backdropUrl = getImageUrl(series.backdrop || series.poster || null, 'original');
  const posterUrl = getImageUrl(series.poster || series.backdrop || null);
  const year = formatYear(series.year);
  const ratingText = formatRating(series.rating);
  const numericRating =
    typeof series.rating === 'number' && series.rating > 0
      ? series.rating
      : parseFloat(String(series.rating || 0)) || 0;

  const hasPrevInSeason = episodes.some(
    (e) => e.season === currentSeason && e.episode === currentEpisode - 1
  );
  const prevSeasonEpisodes = episodes.filter((e) => e.season === currentSeason - 1);
  const prevSeasonLastEp =
    prevSeasonEpisodes.length > 0 ? prevSeasonEpisodes[prevSeasonEpisodes.length - 1] : null;
  const hasPrev = hasPrevInSeason || !!prevSeasonLastEp;

  const hasNextInSeason = episodes.some(
    (e) => e.season === currentSeason && e.episode === currentEpisode + 1
  );
  const nextSeasonFirstEp = episodes.find(
    (e) => e.season === currentSeason + 1 && e.episode === 1
  );
  const hasNext = hasNextInSeason || !!nextSeasonFirstEp;

  const logEpisodeProgress = useCallback(
    (season: number, episode: number, pct = 15) => {
      updateHistory({
        id,
        type: 'series',
        title: series.title,
        poster: series.poster,
        backdrop: series.backdrop,
        progressPercent: pct,
        season,
        episode,
      });
    },
    [id, series.title, series.poster, series.backdrop, updateHistory]
  );

  const handlePrevEpisode = () => {
    if (hasPrevInSeason) {
      const nextEp = currentEpisode - 1;
      setCurrentEpisode(nextEp);
      logEpisodeProgress(currentSeason, nextEp, 15);
    } else if (prevSeasonLastEp) {
      setCurrentSeason((s) => s - 1);
      setCurrentEpisode(prevSeasonLastEp.episode);
      logEpisodeProgress(currentSeason - 1, prevSeasonLastEp.episode, 15);
    }
  };

  const handleNextEpisode = () => {
    if (hasNextInSeason) {
      const nextEp = currentEpisode + 1;
      setCurrentEpisode(nextEp);
      logEpisodeProgress(currentSeason, nextEp, 15);
    } else if (nextSeasonFirstEp) {
      setCurrentSeason((s) => s + 1);
      setCurrentEpisode(1);
      logEpisodeProgress(currentSeason + 1, 1, 15);
    }
  };

  const handleSelectSeason = (season: number) => {
    setCurrentSeason(season);
    const firstEp = episodes.find((e) => e.season === season);
    if (firstEp) setCurrentEpisode(firstEp.episode);
  };

  const openAndScrollToPlayer = (season: number, episode: number) => {
    setCurrentSeason(season);
    setCurrentEpisode(episode);
    setIsPlayerOpen(true);
    logEpisodeProgress(season, episode, 20);
    setTimeout(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const currentEpData = episodes.find(
    (e) => e.season === currentSeason && e.episode === currentEpisode
  );
  const uniqueSeasons = Array.from(new Set(episodes.map((e) => e.season)));
  const totalSeasons = uniqueSeasons.length || series.seasonsCount || 1;
  const totalEpisodes = episodes.length;

  const relatedItems: RowMediaItem[] = relatedSeries.map((s) => ({
    id: String(s.id),
    type: 'series',
    title: s.title,
    poster: s.poster,
    backdrop: s.backdrop,
    rating: s.rating,
    year: formatYear(s.year),
  }));

  const specRows: DetailSpecRow[] = [
    { label: 'Format', value: 'TV Series' },
    { label: 'First Aired', value: year !== 'N/A' ? year : 'Unavailable' },
    { label: 'Seasons', value: String(totalSeasons) },
    { label: 'Episodes', value: totalEpisodes > 0 ? String(totalEpisodes) : 'Streaming' },
    { label: 'Playback', value: 'Multi-Server Auto' },
  ];

  return (
    <MediaDetailView
      id={id}
      mediaType="series"
      title={series.title}
      posterUrl={posterUrl}
      backdropUrl={backdropUrl}
      rawPosterPath={series.poster ?? null}
      rawBackdropPath={series.backdrop ?? null}
      year={year}
      ratingText={ratingText}
      numericRating={numericRating}
      genres={series.genres}
      overview={series.overview}
      cast={series.cast}
      specRows={specRows}
      extraMetaPills={
        <span className="detail-meta-pill">
          <Layers size={13} aria-hidden="true" />
          <span>
            {totalSeasons} {totalSeasons === 1 ? 'Season' : 'Seasons'}
          </span>
        </span>
      }
      playLabel={
        savedItem?.episode
          ? `Resume S${currentSeason} · E${currentEpisode}`
          : `Watch S${currentSeason} · E${currentEpisode}`
      }
      onPlayClick={() => openAndScrollToPlayer(currentSeason, currentEpisode)}
      isPlayerOpen={isPlayerOpen}
      onClosePlayer={() => setIsPlayerOpen(false)}
      theaterLabel={`S${currentSeason} E${currentEpisode}: ${currentEpData?.title || series.title}`}
      playerRef={playerRef}
      renderPlayer={() => (
        <SeriesVODPlayer
          seriesId={series.id}
          tmdbId={series.tmdbId}
          title={currentEpData?.title || series.title}
          season={currentSeason}
          episode={currentEpisode}
          hasPrevEpisode={hasPrev}
          onPrevEpisode={handlePrevEpisode}
          hasNextEpisode={hasNext}
          onNextEpisode={handleNextEpisode}
          onProgress={(pct) => logEpisodeProgress(currentSeason, currentEpisode, pct)}
        />
      )}
      afterPlayerSlot={
        episodes.length > 0 ? (
          <EpisodeSelector
            episodes={episodes}
            currentSeason={currentSeason}
            currentEpisode={currentEpisode}
            onSelectEpisode={openAndScrollToPlayer}
            onSelectSeason={handleSelectSeason}
          />
        ) : (
          <div className="empty-state-card" style={{ padding: '28px 20px' }}>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              Direct stream ready. Select <strong>Watch S{currentSeason} · E{currentEpisode}</strong> above to begin watching.
            </p>
          </div>
        )
      }
      relatedItems={relatedItems}
      relatedTitle="More TV Shows Like This"
      breadcrumbParent={{ label: 'TV Shows', href: '/series' }}
    />
  );
}

export default SeriesDetailView;
