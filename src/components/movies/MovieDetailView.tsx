'use client';

import React, { useState, useRef, useCallback } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ITMDBMovie } from '@/lib/types';
import { getImageUrl, formatRating, formatYear } from '@/lib/mediaUtils';
import { VODPlayer } from '@/components/player/VODPlayer';
import { RowMediaItem } from '@/components/home/NetflixRow';
import { MediaDetailView, DetailSpecRow } from '@/components/media/MediaDetailView';
import { useWatchHistory } from '@/hooks/useWatchHistory';

interface MovieDetailViewProps {
  movie: ITMDBMovie;
  relatedMovies: ITMDBMovie[];
}

export function MovieDetailView({ movie, relatedMovies }: MovieDetailViewProps) {
  const { history, updateHistory } = useWatchHistory();
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);

  const id = movie.id.toString();
  const existingProgress = history.find((h) => h.id === id)?.progressPercent;

  const backdropUrl = getImageUrl(movie.backdrop_path || movie.poster_path, 'original');
  const posterUrl = getImageUrl(movie.poster_path || movie.backdrop_path);
  const year = formatYear(movie.release_date);
  const ratingText = formatRating(movie.vote_average);
  const numericRating =
    typeof movie.vote_average === 'number'
      ? movie.vote_average
      : parseFloat(String(movie.vote_average || 0)) || 0;

  const handleOpenPlayer = () => {
    setIsPlayerOpen(true);
    updateHistory({
      id,
      type: 'movie',
      title: movie.title,
      poster: movie.poster_path,
      backdrop: movie.backdrop_path,
      progressPercent: existingProgress || 12,
    });
    setTimeout(() => {
      playerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleProgress = useCallback(
    (percent: number) => {
      updateHistory({
        id,
        type: 'movie',
        title: movie.title,
        poster: movie.poster_path,
        backdrop: movie.backdrop_path,
        progressPercent: percent,
      });
    },
    [id, movie.title, movie.poster_path, movie.backdrop_path, updateHistory]
  );

  const relatedItems: RowMediaItem[] = relatedMovies.map((m) => ({
    id: String(m.id),
    type: 'movie',
    title: m.title,
    poster: m.poster_path,
    backdrop: m.backdrop_path,
    rating: m.vote_average,
    year: formatYear(m.release_date),
  }));

  const specRows: DetailSpecRow[] = [
    { label: 'Format', value: 'Feature Film' },
    { label: 'Release', value: year !== 'N/A' ? year : 'Unavailable' },
    { label: 'Rating', value: ratingText !== 'NR' ? `${ratingText} / 10` : 'Unrated' },
    { label: 'Playback', value: 'Multi-Server Auto' },
    ...(movie.director && movie.director.length > 0
      ? [{ label: 'Director', value: movie.director[0] }]
      : []),
  ];

  return (
    <MediaDetailView
      id={id}
      mediaType="movie"
      title={movie.title}
      posterUrl={posterUrl}
      backdropUrl={backdropUrl}
      rawPosterPath={movie.poster_path}
      rawBackdropPath={movie.backdrop_path}
      year={year}
      ratingText={ratingText}
      numericRating={numericRating}
      genres={movie.genres}
      overview={movie.overview}
      cast={movie.cast}
      director={movie.director}
      specRows={specRows}
      extraMetaPills={
        <span className="detail-meta-pill">
          <ShieldCheck size={13} aria-hidden="true" />
          <span>5 Mirrors</span>
        </span>
      }
      playLabel={existingProgress ? 'Resume Movie' : 'Watch Now'}
      onPlayClick={handleOpenPlayer}
      isPlayerOpen={isPlayerOpen}
      onClosePlayer={() => setIsPlayerOpen(false)}
      theaterLabel={`Now Playing: ${movie.title}`}
      playerRef={playerRef}
      renderPlayer={() => (
        <VODPlayer
          imdbId={movie.id}
          tmdbId={movie.tmdbId}
          title={movie.title}
          onProgress={handleProgress}
        />
      )}
      relatedItems={relatedItems}
      relatedTitle="More Movies Like This"
      breadcrumbParent={{ label: 'Movies', href: '/movies' }}
    />
  );
}

export default MovieDetailView;
