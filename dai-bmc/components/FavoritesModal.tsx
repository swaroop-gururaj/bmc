import * as React from 'react';
import { StarIcon } from './icons';

interface FavoritesModalProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: Array<{
    scenarioId: string;
    alias: string;
    title: string;
  }>;
  onSelectFavorite: (scenarioId: string) => void;
}

const FavoritesModal: React.FC<FavoritesModalProps> = ({
  isOpen,
  onClose,
  favorites,
  onSelectFavorite,
}) => {
  const handleSelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value;
    if (!value) return;
    onSelectFavorite(value);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-2 text-amber-600">
            <StarIcon className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Favorites</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700"
            aria-label="Close favorites"
          >
            ✕
          </button>
        </div>
        <div className="p-5 space-y-4">
          {favorites.length === 0 ? (
            <p className="text-sm text-slate-500">
              No favorites yet. Add models to favorites from Scenario Planning.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Select a favorite model to load it instantly.
              </p>
              <select
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:ring-2 focus:ring-amber-400"
                defaultValue=""
                onChange={handleSelect}
              >
                <option value="">Choose favorite</option>
                {favorites.map((favorite) => (
                  <option key={favorite.scenarioId} value={favorite.scenarioId}>
                    {favorite.alias} • {favorite.title}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default FavoritesModal;


