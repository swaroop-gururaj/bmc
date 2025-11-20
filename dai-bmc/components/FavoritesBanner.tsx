import * as React from 'react';
import { PencilIcon, StarIcon, TrashIcon } from './icons';

export interface FavoriteSummary {
  scenarioId: string;
  alias: string;
  title: string;
  createdAt: number;
}

interface FavoritesBannerProps {
  favorites: FavoriteSummary[];
  limit: number;
  onSelect: (scenarioId: string) => void;
  onRename: (scenarioId: string, alias: string) => void;
  onRemove: (scenarioId: string) => void;
  onAddFavorite?: () => void;
}

const FavoritesBanner: React.FC<FavoritesBannerProps> = ({
  favorites,
  limit,
  onSelect,
  onRename,
  onRemove,
  onAddFavorite,
}) => {
  const isAtLimit = favorites.length >= limit;

  return (
    <section
      aria-label="Bookmarked scenarios"
      className="bg-slate-900/60 dark:bg-slate-900/40 border border-amber-500/40 rounded-2xl px-5 py-4 shadow-lg shadow-amber-500/10 text-slate-100"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <StarIcon className="w-5 h-5 text-amber-300" />
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-amber-200">
              Bookmarks
            </p>
            <p className="text-xs text-amber-100/80">
              {favorites.length}/{limit} slots used
            </p>
          </div>
        </div>
        {onAddFavorite && (
          <button
            type="button"
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              isAtLimit
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-amber-400/90 text-slate-900 hover:bg-amber-300'
            }`}
            onClick={() => {
              if (!isAtLimit) {
                onAddFavorite();
              }
            }}
            disabled={isAtLimit}
          >
            <StarIcon className="w-4 h-4" />
            {isAtLimit ? 'All slots used' : 'Add favorite'}
          </button>
        )}
      </div>
      {favorites.length === 0 ? (
        <p className="text-sm text-slate-300">
          No bookmarks yet. Save a scenario as a favorite inside Scenario Planning to pin it here.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3 md:grid-cols-2">
          {favorites.map((favorite) => (
            <article
              key={favorite.scenarioId}
              className="relative overflow-hidden rounded-xl border border-amber-400/30 bg-gradient-to-br from-slate-900/70 to-slate-900/40 p-4 shadow-inner shadow-black/40"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-amber-400/60" aria-hidden />
              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wide text-amber-200/80">
                  {favorite.title}
                </p>
                <h3 className="text-lg font-semibold text-amber-50 truncate">
                  {favorite.alias}
                </h3>
              </div>
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  className="flex-1 rounded-lg bg-amber-500 text-slate-900 text-sm font-semibold py-1.5 hover:bg-amber-400 transition"
                  onClick={() => onSelect(favorite.scenarioId)}
                >
                  Load
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-md border border-slate-600/70 p-2 text-slate-200 hover:bg-slate-800/60 transition"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onRename(favorite.scenarioId, favorite.alias)}
                    title="Rename favorite"
                  >
                    <PencilIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center justify-center rounded-md border border-slate-600/70 p-2 text-red-300 hover:bg-red-900/40 transition"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onRemove(favorite.scenarioId)}
                    title="Remove favorite"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default FavoritesBanner;

