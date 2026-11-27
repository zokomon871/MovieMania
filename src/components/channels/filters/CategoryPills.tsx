import React from 'react';
import {
  Flame,
  Trophy,
  Newspaper,
  Film,
  Clapperboard,
  Music,
  Palette,
  Baby,
  Globe,
  FlaskConical,
  Compass,
  Tv,
} from 'lucide-react';
import { ICategory } from '@/lib/types';

interface CategoryPillsProps {
  categories: ICategory[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  totalChannels: number;
}

function getCategoryIcon(id: string) {
  switch (id.toLowerCase()) {
    case 'all':
      return <Flame size={14} aria-hidden="true" />;
    case 'sports':
      return <Trophy size={14} aria-hidden="true" />;
    case 'news':
      return <Newspaper size={14} aria-hidden="true" />;
    case 'movies':
      return <Film size={14} aria-hidden="true" />;
    case 'entertainment':
      return <Clapperboard size={14} aria-hidden="true" />;
    case 'music':
      return <Music size={14} aria-hidden="true" />;
    case 'animation':
      return <Palette size={14} aria-hidden="true" />;
    case 'kids':
      return <Baby size={14} aria-hidden="true" />;
    case 'documentary':
      return <Globe size={14} aria-hidden="true" />;
    case 'science':
      return <FlaskConical size={14} aria-hidden="true" />;
    case 'lifestyle':
      return <Compass size={14} aria-hidden="true" />;
    default:
      return <Tv size={14} aria-hidden="true" />;
  }
}

export function CategoryPills({
  categories,
  selectedCategory,
  onSelectCategory,
  totalChannels,
}: CategoryPillsProps) {
  return (
    <div className="filter-categories-pills" role="group" aria-label="Channel categories">
      <button
        type="button"
        onClick={() => onSelectCategory('all')}
        className={`category-pill ${selectedCategory === 'all' ? 'active' : ''}`}
        aria-pressed={selectedCategory === 'all'}
      >
        {getCategoryIcon('all')}
        <span>All Channels</span>
        {totalChannels > 0 && (
          <span className="category-pill-count">({totalChannels.toLocaleString()})</span>
        )}
      </button>

      {categories.map((cat) => {
        const isActive = selectedCategory === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`category-pill ${isActive ? 'active' : ''}`}
            aria-pressed={isActive}
          >
            {getCategoryIcon(cat.id)}
            <span>{cat.name}</span>
            {cat.count !== undefined && cat.count > 0 && (
              <span className="category-pill-count">({cat.count.toLocaleString()})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
