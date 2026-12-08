import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchSeriesDetails, getTrendingSeries } from '@/lib/seriesService';
import { SeriesDetailView } from '@/components/series/SeriesDetailView';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const series = await fetchSeriesDetails(params.id).catch(() => null);
  if (!series) return { title: 'Series Not Found — MovieMania' };
  const year = series.year ? ` (${String(series.year).slice(0, 4)})` : '';
  return {
    title: `${series.title}${year} — Watch on MovieMania`,
    description: series.overview ? series.overview.slice(0, 155) : `Stream ${series.title} episodes in HD on MovieMania.`,
  };
}

export default async function SeriesDetailPage({ params }: { params: { id: string } }) {
  // Fetch series details and related trending in PARALLEL to avoid sequential waterfall delay
  const [series, trending] = await Promise.all([
    fetchSeriesDetails(params.id),
    getTrendingSeries(16),
  ]);

  if (!series) notFound();

  const related = trending.filter((s) => s.id !== series.id).slice(0, 12);

  return <SeriesDetailView series={series} relatedSeries={related} />;
}
